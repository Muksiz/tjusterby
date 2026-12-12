// Winter: snow on everything that faces up, sea ice, and falling snow.
// Snow is a TSL patch on WorldStandardMaterial (like gemify in gem.js): it whitens surfaces by how much
// they face up and fades in with uSnow, so nothing has to be repainted. A material with userData.noSnow
// (paved roads, rail, water) keeps its colour.
import * as THREE from 'three/webgpu'
import {
  uniform, renderGroup, Fn, If, float, vec2, vec3, sin, dot, cross, dFdx, dFdy, fract, floor,
  length, smoothstep, mix, max, clamp, uv, positionWorld, positionView, normalWorldGeometry,
  instancedBufferAttribute, varying, diffuseColor, materialColor,
} from 'three/tsl'
import { lerp } from './geo.js'
import { snowFall } from './speeds.js'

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
export function buildWinter(scene, { water, boats, quality, reduce }) {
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

  return {
    // now: skip the fade (when the map loads)
    set(v, now = false) { on = !!v; if (now) k = +on },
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
