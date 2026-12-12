// Winter: snow on everything that faces up, sea ice, and falling snow.
// Snow is a TSL patch on WorldStandardMaterial (like gemify in gem.js): it whitens surfaces by how much
// they face up and fades in with uSnow, so nothing has to be repainted. A material with userData.noSnow
// (paved roads, rail, water) keeps its colour.
import * as THREE from 'three/webgpu'
import {
  uniform, renderGroup, Fn, If, float, vec2, vec3, sin, dot, cross, dFdx, dFdy, fract, floor,
  length, smoothstep, mix, max, clamp, uv, positionWorld, positionView, normalWorldGeometry,
  instancedBufferAttribute, varying, diffuseColor, materialColor, texture,
} from 'three/tsl'
import { lerp, BOARD } from './geo.js'
import { snowFall } from './speeds.js'
import { roadSnowField, N as SNOW_N } from './roadsnow.js'

const uSnow = uniform(0).setGroup(renderGroup)
export const snowUniforms = { uSnow }

// patch a standard material so it takes snow; runs in WorldStandardMaterial.setupDiffuseColor
// after vertexColor/instanceColor and respects gemK so paperclips stay bare
export function snowify(m) {
  if (!m?.isWorldStandardMaterial || m.userData.snow || m.userData.noSnow || m.userData.gem) return
  m.userData.snow = true
  const masked = m.userData.snowMask
  m.fx.snow = {
    key: masked ? 'snow2-masked' : 'snow2',
    apply(_builder, st) {
      // Read the original texel alpha before the branch. Opaque surfaces already have diffuseColor.a = 1.
      const coverage = masked ? materialColor.a.toVar() : null
      If(uSnow.greaterThan(0.001), () => {
        const posW = positionWorld
        // smooth interpolated terrain normals avoid flat-triangle snow pleats on curved riverbanks and slopes;
        // flat screen-space normals preserve crisp facets on low-poly buildings, roofs, rocks and trees
        const sN = m.fx.terrain ? normalWorldGeometry : cross(dFdx(posW), dFdy(posW)).normalize()
        const sH = fract(sin(dot(floor(posW.xz.mul(0.35)), vec2(12.9898, 78.233))).mul(43758.5453))
        const sK = smoothstep(0.35, 0.78, sN.y)
          .mul(smoothstep(0.1, 0.6, posW.y))
          .mul(float(0.86).add(sH.mul(0.14)))
          .mul(uSnow)
          .toVar()
        if (coverage) sK.mulAssign(coverage)
        if (st.gemK) sK.mulAssign(float(1.0).sub(st.gemK))
        const sL = dot(diffuseColor.rgb, vec3(0.3, 0.59, 0.11))
        diffuseColor.rgb.assign(
          mix(diffuseColor.rgb, vec3(0.76, 0.79, 0.83).mul(float(0.88).add(sL.mul(0.3))), sK)
        )
      })
    },
  }
  m.needsUpdate = true
}
// Snow on the paved roads (roadsnow.js): the field's bases in a half-float texture over the board, its level in a
// uniform; the depth is how far the level stands over a texel's base. The main board's winter (buildWinter's roads)
// keeps them; uRoadOn is 0 while another board's on show (Lovisa's roads share the materials and take none)
const roadTex = new THREE.DataTexture(new Uint16Array(SNOW_N * SNOW_N), SNOW_N, SNOW_N, THREE.RedFormat, THREE.HalfFloatType)
roadTex.magFilter = roadTex.minFilter = THREE.LinearFilter
roadTex.needsUpdate = true
const uRoadLevel = uniform(0).setGroup(renderGroup), uRoadOn = uniform(0).setGroup(renderGroup)
// the board's rectangle: x0, z0 and the width and depth of a cell
const uRoadRect = uniform(new THREE.Vector4(0, 0, 1, 1)).setGroup(renderGroup)
export function roadSnowify(m) {
  if (!m?.isWorldStandardMaterial || m.fx.roadSnow) return
  m.fx.roadSnow = {
    key: 'roadsnow',
    apply() {
      If(uRoadOn.mul(uSnow).greaterThan(0.001), () => {
        const posW = positionWorld
        // (a texel's middle on its cell's: cell i at x0 + i * cx)
        const tuv = posW.xz.sub(uRoadRect.xy).div(uRoadRect.zw).add(.5).div(SNOW_N)
        const d = clamp(uRoadLevel.sub(texture(roadTex, tuv).r), 0, 1)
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
  mat.opacityNode = vA.mul(float(1.0).sub(smoothstep(0.25, 0.5, d)))
  mat.userData.noGem = mat.userData.noSnow = true
  mat.userData.uniforms = { uOff, uS, uT, uPx, uA, uB }
  const pts = new THREE.Sprite(mat)
  pts.count = n
  pts.userData.maxCount = n
  pts.userData.seedAttr = seedAttr
  pts.frustumCulled = false; pts.visible = false
  return pts
}

// set(on) switches the season; update() fades the snow, freezes the water and hides the boats on the ice
export function buildWinter(scene, { water, boats, quality, reduce, roads = false }) {
  const wm = water.material
  const summer = { color: wm.color.clone(), opacity: wm.opacity, roughness: wm.roughness, ns: wm.normalScale.x }
  const ice = new THREE.Color(0x8fb2c4)
  wm.userData.noSnow = true
  const flakes = reduce ? null : snowfall(5000)
  if (flakes) {
    flakes.count = quality === 'high' ? 5000 : 1000
    scene.add(flakes)
  }
  const centre = new THREE.Vector3(), lastCentre = new THREE.Vector3(), fwd = new THREE.Vector3()
  let on = false, k = 0, t = 0, first = true
  // the snow on the roads (roads: this board's; roadsnow.js), and how long since its texture was last sent
  let field = null, sent = 0
  const half = roadTex.image.data
  const upload = () => {
    const rows = field.take()
    if (!rows) return
    const b = field.base, lv = field.level
    // (clamped to the level less 1: deeper than that shows no different, and the half floats keep their precision)
    for (let i = rows[0] * SNOW_N; i < (rows[1] + 1) * SNOW_N; i++) half[i] = THREE.DataUtils.toHalfFloat(Math.max(b[i], lv - 1.5))
    roadTex.needsUpdate = true
  }
  const fieldFor = () => {
    if (field && field.board.x0 === BOARD.x0 && field.board.x1 === BOARD.x1 && field.board.z0 === BOARD.z0 && field.board.z1 === BOARD.z1) return
    field = roadSnowField(BOARD); field.reset()
  }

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
    // how hard it snows now, 0..1 (speeds.js snowFall: showers that come and go; the cars slow down in them)
    get fall() { return k * snowFall(t) },
    setQuality(q) { if (flakes) flakes.count = q === 'high' ? 5000 : 1000 },
    // k eases towards on/off; returns it for the lighting
    update(dt, camera, dist, pxScale, night) {
      // (the showers' clock runs all winter, falling snow on show or not: the cars slow in them, speeds.js)
      t += dt
      k = reduce ? +on : Math.max(0, Math.min(1, k + (on ? dt : -dt) / 2.5))
      uSnow.value = k
      uRoadOn.value = roads ? 1 : 0
      if (roads && k > 0) {
        fieldFor()
        field.grow(dt, this.fall)
        // (renormalising moves every base: all rows then)
        if ((sent += dt) > .25) { sent = 0; upload() }
        uRoadLevel.value = field.level
        uRoadRect.value.set(field.x0, field.z0, field.cx, field.cz)
      }
      wm.color.copy(summer.color).lerp(ice, k)
      if (wm.userData.uIce) wm.userData.uIce.value = k
      wm.opacity = lerp(summer.opacity, .9, k)
      wm.roughness = lerp(summer.roughness, .22, k)
      wm.normalScale.setScalar(lerp(summer.ns, .03, k))
      for (const o of boats) o.visible = k < .5
      if (flakes) {
        flakes.visible = k > .01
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
          u.uT.value = t; u.uS.value = S; u.uPx.value = pxScale; u.uA.value = k * .85 * lerp(.12, 1, snowFall(t)); u.uB.value = lerp(1, .45, night)
        }
      }
      return k
    },
  }
}
