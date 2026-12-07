// The bad ending: GEM-1 turns the model into paperclips.
//
// Every standard material on the board gets a small shader patch: inside the "front" (a few growing
// circles) the surface becomes a heap of steel paperclips, with a cold glow where the front is moving.
// On top of that, real 3D paperclips pop up as the front passes, and at the very end a giant one rises
// where the data centres stood.
import * as THREE from 'three'
import { BOARD, rng, clamp, smooth } from './geo.js'
import { DC_SPOTS, TJ } from './land.js'

// where the conversion spreads from: the data centres, Tjusterby, Borgå, Sköldvik
const BLOBS = [DC_SPOTS[0].slice(0, 2), TJ, [630, 110], [270, 545]]
// radius of each blob per stage (-1 = not yet); stage -1 is GEM-1 just switched on
const RADII = {
  '-1': [55, -1, -1, -1],
  0: [95, -1, -1, -1],
  1: [140, 125, -1, -1],
  2: [200, 130, 140, -1],
  3: [330, 135, 150, 180],
  4: [800, 135, 150, 180],
  5: [4700, 135, 150, 180],
  6: [4700, 135, 150, 180],
}
// camera views that show each stage happen: [x, z, distance]
export const STAGE_VIEW = { 1: [320, 170, 420], 2: [620, 120, 440], 3: [280, 500, 520], 4: [520, 400, 1450], 5: [520, 400, 1800] }

const uGem = { value: BLOBS.map(([x, z]) => new THREE.Vector3(x, z, -1)) }
const uGemOn = { value: 0 }
const wob = (x, z) => (Math.sin(x * .031) + Math.sin(z * .027 + 1.3) + Math.sin((x + z) * .019 + 2.1)) * 7
// signed distance to the front, negative inside; the same sum as in the shader
function front(x, z) {
  let d = 1e5
  for (const v of uGem.value) if (v.z > 0) d = Math.min(d, Math.hypot(x - v.x, z - v.y) - v.z)
  return d + wob(x, z)
}

const GLSL_COMMON = /* glsl */`
uniform vec3 uGem[4];
uniform float uGemOn;
varying vec3 vGemW;
varying vec3 vGemN;
float gemHash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float gemFront(vec3 w) {
  float d = 1e5;
  for (int i = 0; i < 4; i++) if (uGem[i].z > 0.0) d = min(d, length(w.xz - uGem[i].xy) - uGem[i].z);
  return d + (sin(w.x * .031) + sin(w.z * .027 + 1.3) + sin((w.x + w.z) * .019 + 2.1)) * 7.0;
}
float gemSeg(vec2 p, vec2 a, vec2 b) { vec2 pa = p - a, ba = b - a; return length(pa - ba * clamp(dot(pa, ba) / dot(ba, ba), 0.0, 1.0)); }
// two nested loops of wire: a paperclip, seen from above, in a unit cell
float gemClip(vec2 p) {
  float d = abs(gemSeg(p, vec2(-.2, 0.0), vec2(.2, 0.0)) - .16);
  return min(d, abs(gemSeg(p, vec2(-.12, .035), vec2(.17, .035)) - .095));
}
vec3 gemPattern(vec2 q) {
  float px = length(fwidth(q));
  vec3 col = vec3(.12, .14, .18);
  for (int l = 0; l < 2; l++) {
    vec2 o = vec2(float(l) * .5, float(l) * .37);
    vec2 c = floor(q + o), f = fract(q + o) - .5;
    float h = gemHash(c + o * 13.0), a = h * 6.2832, cs = cos(a), sn = sin(a);
    vec2 p = mat2(cs, -sn, sn, cs) * (f + (vec2(gemHash(c + 3.1), gemHash(c + 7.7)) - .5) * .25);
    float m = 1.0 - smoothstep(.032 - px, .032 + px, gemClip(p));
    vec3 c2 = vec3(.7, .76, .83) * (.75 + .35 * gemHash(c + 9.0));
    if (h > .95) c2 = h > .985 ? vec3(.85, .2, .2) : h > .97 ? vec3(.2, .45, .85) : vec3(.95, .78, .2);
    col = mix(col, c2, m);
  }
  return mix(col, vec3(.4, .45, .53), smoothstep(.1, .35, px));
}
`

// patch a standard material so that it turns to paperclips inside the front
export function gemify(m) {
  if (!m?.isMeshStandardMaterial || m.userData.gem || m.userData.noGem) return false
  m.userData.gem = true
  const prev = m.onBeforeCompile, key = m.customProgramCacheKey()
  m.customProgramCacheKey = () => key + '|gem1'
  m.onBeforeCompile = (sh, r) => {
    prev?.call(m, sh, r)
    sh.uniforms.uGem = uGem
    sh.uniforms.uGemOn = uGemOn
    sh.vertexShader = sh.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vGemW;\nvarying vec3 vGemN;')
      .replace('#include <project_vertex>', `#include <project_vertex>
{
  vec4 gw = vec4(transformed, 1.0);
  vec3 gn = objectNormal;
#ifdef USE_INSTANCING
  gw = instanceMatrix * gw;
  gn = mat3(instanceMatrix) * gn;
#endif
  vGemW = (modelMatrix * gw).xyz;
  vGemN = normalize(mat3(modelMatrix) * gn);
}`)
    sh.fragmentShader = sh.fragmentShader
      .replace('#include <common>', '#include <common>\n' + GLSL_COMMON)
      .replace('#include <color_fragment>', `#include <color_fragment>
float gemK = 0.0, gemE = 0.0;
if (uGemOn > 0.5) {
  float gd = gemFront(vGemW);
  gemK = 1.0 - smoothstep(-1.5, 1.5, gd);
  gemE = 1.0 - smoothstep(0.0, 6.0, abs(gd));
  vec3 an = abs(vGemN);
  vec2 q = (an.y > .55 ? vGemW.xz : an.x > an.z ? vGemW.zy : vGemW.xy) * .42;
  diffuseColor.rgb = mix(diffuseColor.rgb, gemPattern(q), gemK);
  diffuseColor.a = mix(diffuseColor.a, 1.0, gemK);
}`)
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, .3, gemK);')
      .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, .88, gemK);')
      .replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += vec3(.45, .85, 1.0) * gemE * 1.4;')
  }
  m.needsUpdate = true
  return true
}
export function gemifyScene(scene) {
  scene.traverse(o => {
    if (!o.material) return
    for (const m of Array.isArray(o.material) ? o.material : [o.material]) gemify(m)
  })
}

// a paperclip as a tube, standing in the xy plane, centred on the origin, about 3.8 units tall
export function clipGeometry(wire = .12, tubular = 64, radial = 5) {
  const pts = []
  const line = (x, y0, y1, n) => { for (let i = 0; i < n; i++) pts.push(new THREE.Vector3(x, y0 + (y1 - y0) * i / n, 0)) }
  const arc = (cx, cy, r, a0, a1, n) => { for (let i = 0; i < n; i++) { const a = a0 + (a1 - a0) * i / n; pts.push(new THREE.Vector3(cx + Math.cos(a) * r, cy + Math.sin(a) * r, 0)) } }
  line(.3, 1.2, .9, 2); arc(0, .9, .3, 0, -Math.PI, 8)
  line(-.3, .9, 3.4, 10); arc(.1, 3.4, .4, Math.PI, 0, 10)
  line(.5, 3.4, .5, 12); arc(0, .5, .5, 0, -Math.PI, 12)
  line(-.5, .5, 2.6, 8); pts.push(new THREE.Vector3(-.5, 2.6, 0))
  const curve = new THREE.CatmullRomCurve3(pts, false, 'centripetal')
  return new THREE.TubeGeometry(curve, tubular, wire, radial).translate(0, -1.9, 0)
}

export function buildGem(L, scene, emit, { low = false } = {}) {
  const steel = new THREE.MeshStandardMaterial({ color: 0xe8eef4, metalness: .9, roughness: .24 })
  steel.userData.noGem = true

  // loose paperclips and heaps, lying on the board; they appear as the front passes
  const N = low ? 700 : 1300, r = rng(91)
  const geo = clipGeometry(.13, 48, 4).rotateX(-Math.PI / 2)
  const clips = new THREE.InstancedMesh(geo, steel, N)
  clips.receiveShadow = true
  clips.frustumCulled = false
  const items = []
  const heaps = Array.from({ length: 50 }, () => [r.range(BOARD.x0 + 20, BOARD.x1 - 20), r.range(BOARD.z0 + 20, BOARD.z1 - 20)])
  const _o = new THREE.Object3D(), _c = new THREE.Color()
  for (let i = 0; i < N; i++) {
    let x, z
    if (i % 3 === 0) { const [hx, hz] = heaps[i % heaps.length], a = r() * 6.28, d = r() * r() * 26; x = hx + Math.cos(a) * d; z = hz + Math.sin(a) * d }
    else { x = r.range(BOARD.x0 + 4, BOARD.x1 - 4); z = r.range(BOARD.z0 + 4, BOARD.z1 - 4) }
    const big = r() < .04
    const s = big ? r.range(5, 9) : r.range(1.4, 3.2)
    items.push({ x, z, y: Math.max(0, L.height(x, z)) + .14 * s, s, yaw: r() * 6.28, tilt: r.range(-.25, .25), t: -1 })
    const h = r()
    clips.setColorAt(i, _c.setHex(h > .97 ? 0xd84040 : h > .94 ? 0x3a72d0 : h > .92 ? 0xf0c030 : 0xd9dee3))
    _o.scale.setScalar(0); _o.updateMatrix(); clips.setMatrixAt(i, _o.matrix)
  }
  clips.visible = false
  scene.add(clips)

  // the monument: one giant paperclip where the data centres stood
  const mon = new THREE.Mesh(clipGeometry(.12, 220, 14), steel)
  mon.castShadow = true
  const MON = { x: DC_SPOTS[0][0], z: DC_SPOTS[0][1] - 4, s: 22 }
  const monY = Math.max(0, L.height(MON.x, MON.z)) + 1.9 * MON.s - .4 * MON.s
  mon.scale.setScalar(MON.s)
  mon.rotation.set(0, .5, .08)
  mon.position.set(MON.x, monY, MON.z)
  mon.visible = false
  scene.add(mon)

  const target = [-1, -1, -1, -1]
  let stage = null, monT = -1
  function setItem(i, k) {
    const it = items[i]
    _o.position.set(it.x, it.y, it.z)
    _o.rotation.set(it.tilt, it.yaw, it.tilt * .6)
    _o.scale.setScalar(Math.max(.001, it.s * k))
    _o.updateMatrix()
    clips.setMatrixAt(i, _o.matrix)
  }

  return {
    get stage() { return stage },
    // stage: null (no GEM-1), -1 … 6; instant = jump straight there (loading a save)
    set(st, instant = false) {
      if (st === stage) return
      stage = st
      uGemOn.value = st == null ? 0 : 1
      clips.visible = st != null
      const R = st == null ? [-1, -1, -1, -1] : RADII[st]
      R.forEach((v, i) => { target[i] = v; if (instant || st == null || v < 0) uGem.value[i].z = v })
      if (st == null || instant) {
        items.forEach((it, i) => { const on = st != null && front(it.x, it.z) < 0; it.t = on ? 9 : -1; setItem(i, on ? 1 : 0) })
        clips.instanceMatrix.needsUpdate = true
      }
      if (st == null) { mon.visible = false; monT = -1 }
    },
    // the giant paperclip: rise() animates it, show() puts it there
    rise(dur = 5) { mon.visible = true; monT = 0; mon.userData.dur = dur },
    show(on) { mon.visible = on; monT = on ? 1e9 : -1; mon.position.y = monY },
    update(dt, still) {
      if (stage == null) return
      // grow the front towards the stage's radii
      let moving = false
      uGem.value.forEach((v, i) => {
        const tgt = target[i]
        if (tgt < 0 || v.z >= tgt) return
        if (v.z < 0) v.z = 0
        v.z = still ? tgt : Math.min(tgt, v.z + clamp((tgt - v.z) * .3, 22, 120) * dt)
        moving = true
      })
      // paperclips pop up just behind the front
      let dirty = false
      items.forEach((it, i) => {
        if (it.t < 0) {
          if (!moving || front(it.x, it.z) > -2) return
          it.t = 0
          if (!still && Math.random() < .08) emit.burst(it.x, it.y + 1, it.z, 4, { color: 0xcfe4f2, size: 1.2, life: .8, rise: 4, speed: 5, bright: true, alpha: .9 })
        }
        if (it.t >= .6) return
        it.t = still ? .6 : it.t + dt
        setItem(i, smooth(0, .6, it.t)); dirty = true
      })
      if (dirty) clips.instanceMatrix.needsUpdate = true
      if (monT >= 0 && monT < 1e9) {
        monT += dt
        const k = clamp(monT / mon.userData.dur, 0, 1), e = 1 - (1 - k) ** 3
        mon.position.y = monY - 3.8 * MON.s * (1 - e)
        mon.rotation.y = .5 + (1 - e) * 1.4
        if (!still && Math.random() < dt * 30 && k < 1) emit.puff(MON.x + (Math.random() - .5) * 40, Math.max(0, L.height(MON.x, MON.z)) + 2, MON.z + (Math.random() - .5) * 30, { color: 0xb8c4cc, size: 6, grow: 16, life: 2.4, rise: 3, drift: 4 })
      }
    },
  }
}
