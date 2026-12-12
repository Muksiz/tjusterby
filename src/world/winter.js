// Winter: snow on everything that faces up, sea ice, and falling snow.
// Snow is a TSL patch on WorldStandardMaterial (like gemify in gem.js): it whitens surfaces by how much
// they face up and fades in with uSnow, so nothing has to be repainted. A material with userData.noSnow
// (paved roads, rail, water) keeps its colour.
import * as THREE from 'three/webgpu'
import {
  uniform, renderGroup, Fn, If, float, vec2, vec3, sin, dot, cross, dFdx, dFdy, fract, floor,
  atan, length, smoothstep, mix, max, clamp, uv, positionWorld, positionView,
  instancedBufferAttribute, varying, diffuseColor, materialColor,
} from 'three/tsl'
import { standardMat } from './material.js'
import { lerp } from './geo.js'

const uSnow = uniform(0).setGroup(renderGroup)
// Snäckviken: a little bay where it is always winter, whatever the season switch says (x, z, radius)
export const SNACKVIKEN = [716, 672, 46]
const uSpot = uniform(new THREE.Vector3(...SNACKVIKEN)).setGroup(renderGroup)
// the spot is a uniform shared by every map's materials: it is only there while the main map is on show
export const snowSpot = on => { uSpot.value.z = on ? SNACKVIKEN[2] : 0 }
// where the spot is on a map other than the board's (the map's bay): before buildWinter
export function setSnowSpot(x, z, r) {
  SNACKVIKEN.splice(0, 3, x, z, r)
  uSpot.value.set(x, z, uSpot.value.z > 0 ? r : 0)
}

export const snowUniforms = { uSnow, uSpot }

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
      If(uSnow.greaterThan(0.001).or(uSpot.z.greaterThan(0.0)), () => {
        const posW = positionWorld
        // flat world normal from screen derivatives; faces the camera, which is always above the board
        const sN = cross(dFdx(posW), dFdy(posW)).normalize()
        const sH = fract(sin(dot(floor(posW.xz.mul(0.35)), vec2(12.9898, 78.233))).mul(43758.5453))
        const sSpot = float(0.0).toVar()
        If(uSpot.z.greaterThan(0.0), () => {
          const sD = posW.xz.sub(uSpot.xy)
          const sA = atan(sD.y, sD.x)
          // a ragged edge, not a circle
          const sR = length(sD)
            .add(sin(sA.mul(5.0).add(1.3)).mul(4.5))
            .add(sin(sA.mul(11.0).add(4.0)).mul(2.0))
            .add(sH.sub(0.5).mul(3.0))
          sSpot.assign(float(1.0).sub(smoothstep(uSpot.z.mul(0.72), uSpot.z, sR)))
        })
        const sK = smoothstep(0.35, 0.78, sN.y)
          .mul(smoothstep(0.1, 0.6, posW.y))
          .mul(float(0.86).add(sH.mul(0.14)))
          .mul(max(uSnow, sSpot))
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

// Snäckviken's own winter: sea ice on the bay (a disc just above the water, hidden under the land) and a
// column of falling snow over it
function snackviken(scene, reduce) {
  const [x, z, r] = SNACKVIKEN
  const g = new THREE.Group()
  const cv = document.createElement('canvas'); cv.width = cv.height = 128
  const c = cv.getContext('2d'), gr = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  gr.addColorStop(0, '#fff'); gr.addColorStop(.72, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)')
  c.fillStyle = gr; c.fillRect(0, 0, 128, 128)
  const iceMat = standardMat({ color: 0xc9dde6, roughness: .25, metalness: .05, transparent: true, alphaMap: new THREE.CanvasTexture(cv), depthWrite: false })
  iceMat.userData.noSnow = true
  const ice = new THREE.Mesh(new THREE.CircleGeometry(r * 1.05, 48).rotateX(-Math.PI / 2), iceMat)
  ice.position.y = .05; ice.renderOrder = 2; ice.receiveShadow = true
  g.add(ice)
  let flakes = null
  if (!reduce) {
    // (as thick a fall however big the bay)
    const n = Math.min(5000, Math.round(900 * (r / 46) ** 2)), p = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * r * .9; p.set([Math.cos(a) * d, Math.random(), Math.sin(a) * d], i * 3) }
    const seedAttr = new THREE.InstancedBufferAttribute(p, 3)
    const aSeed = instancedBufferAttribute(seedAttr)
    const uT = uniform(0), uPx = uniform(1), uB = uniform(1)
    const mat = new THREE.PointsNodeMaterial({
      transparent: true, depthWrite: false, fog: false, sizeAttenuation: false,
    })
    mat.positionNode = Fn(() => {
      const q = aSeed.toVar()
      const y = fract(q.y.sub(uT.mul(float(0.035).add(fract(q.x.mul(7.13)).mul(0.02)))))
      return vec3(q.x.add(sin(uT.mul(0.9).add(q.z)).mul(1.2)), float(1.0).add(y.mul(46.0)), q.z)
    })()
    mat.sizeNode = clamp(uPx.mul(0.5).div(max(float(1.0), positionView.z.negate())), 1.0, 5.0)
    const d = length(uv().sub(0.5))
    mat.colorNode = vec3(0.96, 0.98, 1.0).mul(uB)
    mat.opacityNode = float(0.85).mul(float(1.0).sub(smoothstep(0.25, 0.5, d)))
    mat.userData.noGem = mat.userData.noSnow = true
    mat.userData.uniforms = { uT, uPx, uB }
    flakes = new THREE.Sprite(mat)
    flakes.count = n
    flakes.frustumCulled = false
    g.add(flakes)
  }
  g.position.set(x, 0, z)
  scene.add(g)
  let t = 0
  return (dt, pxScale, night, gone) => {
    g.visible = !gone
    if (!flakes) return
    t += dt
    const u = flakes.material.userData.uniforms
    u.uT.value = t; u.uPx.value = pxScale; u.uB.value = lerp(1, .45, night)
  }
}

// set(on) switches the season; update() fades the snow, freezes the water and hides the boats on the ice
// spot: Snäckviken's own winter (on the main map only)
export function buildWinter(scene, { water, boats, quality, reduce, spot: hasSpot = true }) {
  const wm = water.material
  const summer = { color: wm.color.clone(), opacity: wm.opacity, roughness: wm.roughness, ns: wm.normalScale.x }
  const ice = new THREE.Color(0x8fb2c4)
  wm.userData.noSnow = true
  const spot = hasSpot ? snackviken(scene, reduce) : () => {}
  const flakes = reduce ? null : snowfall(5000)
  if (flakes) {
    flakes.count = quality === 'high' ? 5000 : 1000
    scene.add(flakes)
  }
  const centre = new THREE.Vector3(), lastCentre = new THREE.Vector3(), fwd = new THREE.Vector3()
  let on = false, k = 0, t = 0, first = true

  return {
    // now: skip the fade (when the map loads)
    set(v, now = false) { on = !!v; if (now) k = +on },
    get on() { return on },
    setQuality(q) { if (flakes) flakes.count = q === 'high' ? 5000 : 1000 },
    // k eases towards on/off; returns it for the lighting
    // gone: Snäckviken has turned to paperclips (or the board has), and its winter with it
    update(dt, camera, dist, pxScale, night, gone = false) {
      spot(dt, pxScale, night, gone)
      k = reduce ? +on : Math.max(0, Math.min(1, k + (on ? dt : -dt) / 2.5))
      uSnow.value = k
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
          t += dt
          u.uT.value = t; u.uS.value = S; u.uPx.value = pxScale; u.uA.value = k * .85; u.uB.value = lerp(1, .45, night)
        }
      }
      return k
    },
  }
}
