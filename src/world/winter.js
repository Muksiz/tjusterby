// Winter: snow on everything that faces up, sea ice, and falling snow.
// Snow is a TSL patch on WorldStandardMaterial: it whitens surfaces by how much
// they face up and fades in with uSnow, so nothing has to be repainted. A material with userData.noSnow
// (paved roads, rail, water) keeps its colour.
import * as THREE from 'three/webgpu'
import {
  uniform, renderGroup, Fn, If, float, vec2, vec3, sin, dot, cross, dFdx, dFdy, fract, floor,
  length, smoothstep, mix, max, clamp, uv, positionWorld, positionView, normalWorldGeometry,
  instancedBufferAttribute, varying, diffuseColor, materialColor, texture, attribute, mod, step,
} from 'three/tsl'
import { lerp } from './geo.js'
import { snowFall } from './speeds.js'
import { roadSnowField, W as SNOW_W, ROWS as SNOW_ROWS } from './roadsnow.js'
import { lit } from './unseen.js'

const uSnow = uniform(0).setGroup(renderGroup)
// how high over the sea the ground's snow starts and is whole: just above the water, so the low fields and the
// shores (a lot of the land here is under a unit up) are white too, the sea's edge left bare
export const SNOW_LINE = [0.02, 0.12]
export const snowUniforms = { uSnow }

// patch a standard material so it takes snow; runs in WorldStandardMaterial.setupDiffuseColor
// after vertexColor/instanceColor
export function snowify(m) {
  if (!m?.isWorldStandardMaterial || m.userData.snow || m.userData.noSnow) return
  m.userData.snow = true
  const masked = m.userData.snowMask
  m.fx.snow = {
    key: masked ? 'snow2-masked' : 'snow2',
    apply() {
      // Read the original texel alpha before the branch. Opaque surfaces already have diffuseColor.a = 1.
      const coverage = masked ? materialColor.a.toVar() : null
      If(uSnow.greaterThan(0.001), () => {
        const posW = positionWorld
        // smooth interpolated terrain normals avoid flat-triangle snow pleats on curved riverbanks and slopes;
        // flat screen-space normals preserve crisp facets on low-poly buildings, roofs, rocks and trees
        const sN = m.fx.terrain ? normalWorldGeometry : cross(dFdx(posW), dFdy(posW)).normalize()
        const sH = fract(sin(dot(floor(posW.xz.mul(0.35)), vec2(12.9898, 78.233))).mul(43758.5453))
        const sK = smoothstep(0.35, 0.78, sN.y)
          .mul(smoothstep(SNOW_LINE[0], SNOW_LINE[1], posW.y))
          .mul(float(0.86).add(sH.mul(0.14)))
          .mul(uSnow)
          .toVar()
        if (coverage) sK.mulAssign(coverage)
        const sL = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))
        diffuseColor.rgb.assign(
          mix(diffuseColor.rgb, vec3(0.76, 0.79, 0.83).mul(float(0.88).add(sL.mul(0.3))), sK)
        )
      })
    },
  }
  m.needsUpdate = true
}
// Snow on the paved roads (roadsnow.js), lane by lane: the cells' depths in a byte texture (texel(i, lane): W wide,
// each lane on a row of its own) taken at one level (uRoadAt), and the level now (uRoadLevel): the shader adds the rise
// since. Each road mesh's vertices carry their cell (the attribute snowCell, roadmesh.js snowTag): the cell along and
// where across the road (0..1; 2 on a junction, one cell for all of it). The main board's winter (buildWinter's roads)
// keeps them; uRoadOn is 0 while another board's on show (Lovisa's roads share the materials and take none)
const roadTex = new THREE.DataTexture(new Uint8Array(SNOW_W * SNOW_ROWS), SNOW_W, SNOW_ROWS, THREE.RedFormat, THREE.UnsignedByteType)
roadTex.magFilter = roadTex.minFilter = THREE.NearestFilter
roadTex.needsUpdate = true
const uRoadLevel = uniform(0).setGroup(renderGroup), uRoadAt = uniform(0).setGroup(renderGroup), uRoadOn = uniform(0).setGroup(renderGroup)
// a cell's depth in a lane (i: the cell, a whole number; l: 0 or 1)
const cellDepth = (i, l) => texture(roadTex, vec2(mod(i, SNOW_W).add(.5).div(SNOW_W), floor(i.div(SNOW_W)).mul(2).add(l).add(.5).div(SNOW_ROWS))).r
export function roadSnowify(m) {
  if (!m?.isWorldStandardMaterial || m.fx.roadSnow) return
  m.fx.roadSnow = {
    key: 'roadsnow',
    apply() {
      If(uRoadOn.mul(uSnow).greaterThan(0.001), () => {
        const posW = positionWorld, sc = attribute('snowCell', 'vec2')
        // (on a junction: its one cell; on a road: between the two cells either side, and the two lanes blended over
        // a narrow band at the middle)
        const onRoad = float(1).sub(step(1.5, sc.y)), c = sc.x.sub(.5), i = floor(c), f = fract(c).mul(onRoad)
        const lane = smoothstep(0.46, 0.54, sc.y).mul(onRoad)
        const dl = mix(cellDepth(i, 0), cellDepth(i.add(1), 0), f), dr = mix(cellDepth(i, 1), cellDepth(i.add(1), 1), f)
        const d = clamp(mix(dl, dr, lane).add(uRoadLevel.sub(uRoadAt)), 0, 1)
        // (the thin layer a plough leaves shows the asphalt; packed snow a little uneven in tone, in soft waves)
        const n = sin(posW.x.mul(0.9).add(sin(posW.z.mul(0.37)).mul(2))).mul(sin(posW.z.mul(0.8).add(posW.x.mul(0.21)))).mul(0.5).add(0.5)
        const k = smoothstep(0.16, 0.6, d).mul(uSnow).mul(uRoadOn)
        diffuseColor.rgb.assign(mix(diffuseColor.rgb, vec3(0.8, 0.83, 0.87).mul(float(0.95).add(n.mul(0.05))), k.mul(0.96)))
      })
    },
  }
  m.needsUpdate = true
}

export function snowifyScene(scene) {
  scene.traverse(o => {
    if (!o.material) return
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) snowify(m)
  })
}

// falling snow: an instanced box of flakes around the camera, scaled with the zoom and wrapped in the shader
// so the flakes stay put in the world while the camera pans (instanced Sprite + PointsNodeMaterial for WebGPU)
function snowfall(n) {
  const pos = new Float32Array(n * 3)
  for (let i = 0; i < pos.length; i++) pos[i] = Math.random()
  const seedAttr = new THREE.InstancedBufferAttribute(pos, 3)
  const aSeed = instancedBufferAttribute(seedAttr)
  const uOff = uniform(new THREE.Vector3()), uS = uniform(500), uT = uniform(0), uPx = uniform(1), uA = uniform(0), uB = uniform(1)
  const mat = new THREE.PointsNodeMaterial({
    transparent: true, depthWrite: false, fog: false, sizeAttenuation: false,
  })
  mat.positionNode = Fn(() => {
    const u = aSeed.toVar()
    u.y.subAssign(uT.mul(float(0.05).add(u.x.mul(0.03))))
    u.x.addAssign(sin(uT.mul(0.8).add(u.z.mul(40.0))).mul(0.012))
    return fract(u.sub(uOff)).sub(0.5).mul(uS)
  })()
  const negZ = max(float(1.0), positionView.z.negate())
  mat.sizeNode = clamp(uPx.mul(uS).mul(float(0.0009).add(fract(aSeed.z.mul(91.0)).mul(0.0009))).div(negZ), 1.0, 6.0)
  const vA = varying(uA.mul(smoothstep(uS.mul(0.04), uS.mul(0.14), positionView.z.negate())))
  const d = length(uv().sub(0.5))
  mat.colorNode = vec3(0.95, 0.97, 1.0).mul(uB)
  mat.opacityNode = vA.mul(float(1.0).sub(smoothstep(0.25, 0.5, d))).mul(lit()) // (none over what isn't open yet, unseen.js)
  mat.userData.noSnow = true
  mat.userData.uniforms = { uOff, uS, uT, uPx, uA, uB }
  const pts = new THREE.Sprite(mat)
  pts.count = n
  pts.userData.maxCount = n
  pts.userData.seedAttr = seedAttr
  pts.frustumCulled = false; pts.visible = false
  return pts
}

// set(on) switches the season; update() fades the snow, freezes the water and hides the boats on the ice
// renderer: sends the roads' snow texture to the GPU each time it changes (three refreshes a static mesh's shared
// uniforms every frame, but its textures only when something else about it changes, a turn of the camera say: the
// levels would run ahead of the texture, and the roads clear or fill as the view moves)
export function buildWinter(scene, { water, boats, quality, reduce, roads = false, renderer = null }) {
  const wm = water.material
  const summer = { color: wm.color.clone(), opacity: wm.opacity, roughness: wm.roughness, ns: wm.normalScale.x }
  const ice = new THREE.Color(0x8fb2c4)
  wm.userData.noSnow = true
  const flakes = reduce ? null : snowfall(5000)
  if (flakes) {
    flakes.count = quality === 'high' ? 5000 : 1000
    flakes.userData.roams = true // (rest.js)
    scene.add(flakes)
  }
  const centre = new THREE.Vector3(), lastCentre = new THREE.Vector3(), fwd = new THREE.Vector3()
  let on = false, k = 0, t = 0, first = true, fall = 0, roadShare = 1
  // the snow on the roads (roads: this board's; roadsnow.js), and how long since its texture was last sent
  // (all: since every row was last taken, at the level now; ALL: how often that is, to take in the rise)
  let field = null, sent = 0, all = 0, resting = false
  const ALL = 8
  const bytes = roadTex.image.data
  const upload = () => {
    const rows = field.take()
    if ((all += sent) > ALL || (rows && rows[0] === 0 && rows[1] === field.h - 1)) { all = 0; field.encode(bytes) }
    else if (rows) field.encode(bytes, rows[0], rows[1])
    else return
    roadTex.needsUpdate = true
    renderer?.initTexture?.(roadTex)
    uRoadAt.value = field.encLevel
  }
  const fieldFor = () => { if (!field) { field = roadSnowField(); field.reset() } }

  return {
    // now: skip the fade (when the map loads)
    set(v, now = false) {
      // (a new winter: the roads under fresh snow)
      if (roads && v && !on) { fieldFor(); field.reset() }
      on = !!v; if (now) k = +on
    },
    // the snow on the roads (roadsnow.js; null on a board without): the ploughs clear it
    get roadSnow() { if (roads) fieldFor(); return field },
    get on() { return on },
    // the board unloaded (index.js unloadMain: the player in Lovisa or in a first-person place): the snow goes on
    // settling on its roads, but the texture is not sent to the GPU until the board is loaded again, then all of it
    set resting(v) { if (resting && !v) all = Infinity; resting = !!v },
    // how much of it shows (0..1): it thins out on the way to Lovisa, whose roads show none (e18trip.js roadSnowShare)
    set roadShare(v) { roadShare = v },
    // how hard it snows now, 0..1 (speeds.js snowFall: showers that come and go; the cars slow down in them)
    get fall() { return k * fall },
    setQuality(q) { if (flakes) flakes.count = q === 'high' ? 5000 : 1000 },
    // k eases towards on/off; returns it for the lighting. at: how long the weather has run (weather.js time), which the
    // showers go by; without it they go by a time of their own
    update(dt, camera, dist, pxScale, night, override = null, at = null) {
      // Light autumn and manual flurries are visible in any season. Only winter has ice, snow on roads and winter speeds.
      t += dt
      fall = override ?? snowFall(at ?? t)
      k = reduce ? +on : Math.max(0, Math.min(1, k + (on ? dt : -dt) / 2.5))
      uSnow.value = k
      uRoadOn.value = roads ? roadShare : 0
      if (roads && k > 0) {
        fieldFor()
        field.grow(dt, this.fall)
        // (renormalising moves every base: all rows then)
        if ((sent += dt) > .25 && !resting) { upload(); sent = 0 }
        uRoadLevel.value = field.level
      }
      wm.color.copy(summer.color).lerp(ice, k)
      if (wm.userData.uIce) wm.userData.uIce.value = k
      wm.opacity = lerp(summer.opacity, .9, k)
      wm.roughness = lerp(summer.roughness, .22, k)
      wm.normalScale.setScalar(lerp(summer.ns, .03, k))
      for (const o of boats) o.visible = k < .5
      if (flakes) {
        const amount = override ?? (k * Math.sqrt(fall))
        flakes.visible = amount > .001
        if (flakes.visible) {
          const u = flakes.material.userData.uniforms, S = Math.max(80, Math.min(1600, dist * 1.1))
          camera.getWorldDirection(fwd)
          centre.copy(camera.position).addScaledVector(fwd, S * .5)
          // the box follows the camera; the offset keeps the flakes still in the world
          if (first) { lastCentre.copy(centre); first = false }
          u.uOff.value.addScaledVector(lastCentre.sub(centre).negate(), 1 / S)
          u.uOff.value.set(u.uOff.value.x % 1, u.uOff.value.y % 1, u.uOff.value.z % 1)
          lastCentre.copy(centre)
          flakes.position.copy(centre)
          u.uT.value = t; u.uS.value = S; u.uPx.value = pxScale; u.uA.value = amount * .85; u.uB.value = lerp(1, .45, night)
        }
      }
      return k
    },
  }
}
