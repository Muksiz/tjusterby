// Winter: snow on everything that faces up, sea ice, and falling snow.
// Snow is a shader patch on the standard materials (like gemify in gem.js): it whitens surfaces by how much
// they face up and fades in with uSnow, so nothing has to be repainted. A material with userData.noSnow
// (roads, rail, water) keeps its colour.
import * as THREE from 'three'
import { lerp } from './geo.js'

const uSnow = { value: 0 }

// declared in the fragment shader; GEM_ON comes from gemify, which runs after snowify, so paperclips stay bare
const FRAG = `
{
  // flat world normal from the screen derivatives; faces the camera, which is always above the board
  vec3 sN = normalize(cross(dFdx(vSnowW), dFdy(vSnowW)));
  float sH = fract(sin(dot(floor(vSnowW.xz * .35), vec2(12.9898, 78.233))) * 43758.5453);
  float sK = smoothstep(.35, .78, sN.y) * smoothstep(.1, .6, vSnowW.y) * (.86 + .14 * sH) * uSnow;
#ifdef GEM_ON
  sK *= 1.0 - gemK;
#endif
  float sL = dot(diffuseColor.rgb, vec3(.3, .59, .11));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.76, .79, .83) * (.88 + .3 * sL), sK);
}`

// patch a standard material so it takes snow; must run before gemify on the same material
export function snowify(m) {
  if (!m?.isMeshStandardMaterial || m.userData.snow || m.userData.noSnow || m.userData.gem) return
  m.userData.snow = true
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey()
  m.customProgramCacheKey = () => key + '|snow1'
  m.onBeforeCompile = (sh, r) => {
    prev?.call(m, sh, r)
    sh.uniforms.uSnow = uSnow
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSnowW;')
      .replace('#include <project_vertex>', `#include <project_vertex>
{
  vec4 sw = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  sw = instanceMatrix * sw;
#endif
  vSnowW = (modelMatrix * sw).xyz;
}`)
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vSnowW;\nuniform float uSnow;')
      .replace('#include <color_fragment>', '#include <color_fragment>' + FRAG)
  }
  m.needsUpdate = true
}
export function snowifyScene(scene) {
  scene.traverse(o => {
    if (!o.material) return
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) snowify(m)
  })
}

// falling snow: a box of flakes around the camera, scaled with the zoom and wrapped in the shader so the
// flakes stay put in the world while the camera pans
function snowfall(n) {
  const pos = new Float32Array(n * 3)
  for (let i = 0; i < pos.length; i++) pos[i] = Math.random()
  const geo = new THREE.BufferGeometry()
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3))
  const mat = new THREE.ShaderMaterial({
    uniforms: { uOff: { value: new THREE.Vector3() }, uS: { value: 500 }, uT: { value: 0 }, uPx: { value: 1 }, uA: { value: 0 }, uB: { value: 1 } },
    vertexShader: `
uniform vec3 uOff; uniform float uS, uT, uPx, uA;
varying float vA;
void main() {
  vec3 u = position;
  u.y -= uT * (.05 + .03 * u.x);
  u.x += sin(uT * .8 + u.z * 40.0) * .012;
  vec3 p = (fract(u - uOff) - .5) * uS;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(uPx * uS * (.0009 + .0009 * fract(u.z * 91.0)) / -mv.z, 1.0, 6.0);
  vA = uA * smoothstep(.04 * uS, .14 * uS, -mv.z);
}`,
    fragmentShader: `
uniform float uB;
varying float vA;
void main() {
  float d = length(gl_PointCoord - .5);
  gl_FragColor = vec4(vec3(.95, .97, 1.0) * uB, vA * (1.0 - smoothstep(.25, .5, d)));
}`,
    transparent: true, depthWrite: false, fog: false,
  })
  mat.userData.noGem = mat.userData.noSnow = true
  const pts = new THREE.Points(geo, mat)
  pts.frustumCulled = false; pts.visible = false
  return pts
}

// set(on) switches the season; update() fades the snow, freezes the water and hides the boats on the ice
export function buildWinter(scene, { water, boats, quality, reduce }) {
  const wm = water.material
  const summer = { color: wm.color.clone(), opacity: wm.opacity, roughness: wm.roughness, ns: wm.normalScale.x }
  const ice = new THREE.Color(0x8fb2c4)
  wm.userData.noSnow = true
  const flakes = reduce ? null : snowfall(quality === 'high' ? 5000 : 2500)
  if (flakes) scene.add(flakes)
  const centre = new THREE.Vector3(), lastCentre = new THREE.Vector3(), fwd = new THREE.Vector3()
  let on = false, k = 0, t = 0, first = true

  return {
    // now: skip the fade (when the map loads)
    set(v, now = false) { on = !!v; if (now) k = +on },
    get on() { return on },
    // k eases towards on/off; returns it for the lighting
    update(dt, camera, dist, pxScale, night) {
      k = reduce ? +on : Math.max(0, Math.min(1, k + (on ? dt : -dt) / 2.5))
      uSnow.value = k
      wm.color.copy(summer.color).lerp(ice, k)
      wm.opacity = lerp(summer.opacity, .9, k)
      wm.roughness = lerp(summer.roughness, .22, k)
      wm.normalScale.setScalar(lerp(summer.ns, .03, k))
      for (const o of boats) o.visible = k < .5
      if (flakes) {
        flakes.visible = k > .01
        if (flakes.visible) {
          const u = flakes.material.uniforms, S = Math.max(80, Math.min(1600, dist * 1.1))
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
