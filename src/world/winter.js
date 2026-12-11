// Winter: snow on everything that faces up, sea ice, and falling snow.
// Snow is a shader patch on the standard materials (like gemify in gem.js): it whitens surfaces by how much
// they face up and fades in with uSnow, so nothing has to be repainted. A material with userData.noSnow
// (roads, rail, water) keeps its colour.
import * as THREE from 'three'
import { lerp } from './geo.js'
import { snowFall } from './speeds.js'

const uSnow = { value: 0 }
// Snäckviken: a little bay where it is always winter, whatever the season switch says (x, z, radius)
export const SNACKVIKEN = [716, 672, 46]
const uSpot = { value: new THREE.Vector3(...SNACKVIKEN) }
// the spot is a uniform shared by every map's materials: it is only there while the main map is on show
export const snowSpot = on => { uSpot.value.z = on ? SNACKVIKEN[2] : 0 }
// where the spot is on a map other than the board's (the map's bay): before buildWinter
export function setSnowSpot(x, z, r) {
  SNACKVIKEN.splice(0, 3, x, z, r)
  uSpot.value.set(x, z, uSpot.value.z > 0 ? r : 0)
}

// declared in the fragment shader; GEM_ON comes from gemify, which runs after snowify, so paperclips stay bare
const FRAG = `
if (uSnow > 0.001 || uSpot.z > 0.0) {
  // flat world normal from the screen derivatives; faces the camera, which is always above the board
  vec3 sN = normalize(cross(dFdx(vSnowW), dFdy(vSnowW)));
  float sH = fract(sin(dot(floor(vSnowW.xz * .35), vec2(12.9898, 78.233))) * 43758.5453);
  float sSpot = 0.0;
  if (uSpot.z > 0.0) {
    vec2 sD = vSnowW.xz - uSpot.xy;
    float sA = atan(sD.y, sD.x);
    // a ragged edge, not a circle
    float sR = length(sD) + sin(sA * 5.0 + 1.3) * 4.5 + sin(sA * 11.0 + 4.0) * 2.0 + (sH - .5) * 3.0;
    sSpot = 1.0 - smoothstep(uSpot.z * .72, uSpot.z, sR);
  }
  float sK = smoothstep(.35, .78, sN.y) * smoothstep(.1, .6, vSnowW.y) * (.86 + .14 * sH) * max(uSnow, sSpot);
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
  m.customProgramCacheKey = () => key + '|snow2'
  m.onBeforeCompile = (sh, r) => {
    prev?.call(m, sh, r)
    sh.uniforms.uSnow = uSnow
    sh.uniforms.uSpot = uSpot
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
      .replace('#include <common>', '#include <common>\nvarying vec3 vSnowW;\nuniform float uSnow;\nuniform vec3 uSpot;')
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

// Snäckviken's own winter: sea ice on the bay (a disc just above the water, hidden under the land) and a
// column of falling snow over it
function snackviken(scene, reduce) {
  const [x, z, r] = SNACKVIKEN
  const g = new THREE.Group()
  const cv = document.createElement('canvas'); cv.width = cv.height = 128
  const c = cv.getContext('2d'), gr = c.createRadialGradient(64, 64, 0, 64, 64, 64)
  gr.addColorStop(0, '#fff'); gr.addColorStop(.72, '#fff'); gr.addColorStop(1, 'rgba(255,255,255,0)')
  c.fillStyle = gr; c.fillRect(0, 0, 128, 128)
  const iceMat = new THREE.MeshStandardMaterial({ color: 0xc9dde6, roughness: .25, metalness: .05, transparent: true, alphaMap: new THREE.CanvasTexture(cv), depthWrite: false })
  iceMat.userData.noSnow = true
  const ice = new THREE.Mesh(new THREE.CircleGeometry(r * 1.05, 48).rotateX(-Math.PI / 2), iceMat)
  ice.position.y = .05; ice.renderOrder = 2; ice.receiveShadow = true
  g.add(ice)
  let flakes = null
  if (!reduce) {
    // (as thick a fall however big the bay)
    const n = Math.min(5000, Math.round(900 * (r / 46) ** 2)), p = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, d = Math.sqrt(Math.random()) * r * .9; p.set([Math.cos(a) * d, Math.random(), Math.sin(a) * d], i * 3) }
    const geo = new THREE.BufferGeometry()
    geo.setAttribute('position', new THREE.BufferAttribute(p, 3))
    const mat = new THREE.ShaderMaterial({
      uniforms: { uT: { value: 0 }, uPx: { value: 1 }, uB: { value: 1 } },
      vertexShader: `
uniform float uT, uPx;
void main() {
  vec3 p = position;
  float y = fract(p.y - uT * (.035 + .02 * fract(p.x * 7.13)));
  p.x += sin(uT * .9 + p.z) * 1.2;
  p.y = 1.0 + y * 46.0;
  vec4 mv = modelViewMatrix * vec4(p, 1.0);
  gl_Position = projectionMatrix * mv;
  gl_PointSize = clamp(uPx * .5 / -mv.z, 1.0, 5.0);
}`,
      fragmentShader: `
uniform float uB;
void main() {
  float d = length(gl_PointCoord - .5);
  gl_FragColor = vec4(vec3(.96, .98, 1.0) * uB, .85 * (1.0 - smoothstep(.25, .5, d)));
}`,
      transparent: true, depthWrite: false, fog: false,
    })
    mat.userData.noGem = mat.userData.noSnow = true
    flakes = new THREE.Points(geo, mat)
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
    const u = flakes.material.uniforms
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
    flakes.geometry.setDrawRange(0, quality === 'high' ? 5000 : 1000)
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
    setQuality(q) { if (flakes) flakes.geometry.setDrawRange(0, q === 'high' ? 5000 : 1000) },
    // k eases towards on/off; returns it for the lighting
    // gone: Snäckviken has turned to paperclips (or the board has), and its winter with it
    update(dt, camera, dist, pxScale, night, gone = false) {
      spot(dt, pxScale, night, gone)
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
          const u = flakes.material.uniforms, S = Math.max(80, Math.min(1600, dist * 1.1))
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
