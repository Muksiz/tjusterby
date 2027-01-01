// The villagers' protests on the map (src/tycoon/villages.js says who is angry, protestplan.js where they stand): from WATCH a few
// stand on the verge with signs, from PROTEST they walk out on the road with a banner across it, and go home again after.
// Everyone is one of a few people drawn as instances, so all the crowds together cost some twenty draw calls, and only
// with one of them near the camera. They step aside for what has to come through (vehicles.js passing).
import * as THREE from 'three/webgpu'
import { signTexture, twoSided, mesh, merge, part, cyl } from './kit.js'
import { standardMat } from './material.js'
import { person } from '../assets/people/person.js'
import { crowdOf, standAt } from './protestplan.js'

const KINDS = 8, WALK = 2.6, SEEN = 520, LEGIBLE = 1100, HEIGHT = 1.3

// ground(x, z): the drawn ground. roadY(x, z, id): a street's surface. passing(x, z): something is on its way through there
export function createProtests(scene, { ground, roadY, passing = () => false }) {
  const root = new THREE.Group()
  root.name = 'protests'
  scene.add(root)
  // the crowds: village id → { v, spot, want: how many, out, folk: [{ x, z, a, k }], banner, open, hit }
  const at = new Map()
  // (made when the first villagers walk out: a game with none never pays for them)
  let pool = null
  const build = () => Array.from({ length: KINDS }, (_, i) => {
    const p = person(i)
    p.updateMatrixWorld(true)
    return p.children.map(m => {
      const im = new THREE.InstancedMesh(m.geometry, m.material, 32)
      im.castShadow = m === p.children[0]; im.receiveShadow = false; im.frustumCulled = false; im.count = 0; im.visible = false
      root.add(im)
      return { im, m: m.matrix.clone() }
    })
  })
  function bannerOf(c) {
    const w = c.spot.half * 2 - .4, h = HEIGHT, g = new THREE.Group(), cloth = new THREE.Group()
    const px = Math.round(150 * w / h), text = `${c.v.n.toUpperCase()} SÄGER NEJ!`, size = Math.min(84, Math.floor(px * .92 / (text.length * .68)))
    const tex = signTexture(text, { w: px, h: 150, bg: '#fbfaf4', fg: '#c8312a', font: `800 ${size}px Rubik, sans-serif`, border: null })
    const sheet = new THREE.Mesh(twoSided(w, h), standardMat({ map: tex, roughness: .8 }))
    sheet.position.set(w / 2, 2.9, 0); sheet.castShadow = true
    cloth.add(sheet, mesh(merge([part(cyl(.05, .05, 3.6, 5), 0x6b4a2a, {}), part(cyl(.05, .05, 3.6, 5), 0x6b4a2a, { x: w })])))
    g.add(cloth)
    // (hung from the verge, and swung in over the road like a gate)
    const s = c.spot, off = s.half - .2
    g.position.set(s.x - s.nx * off, roadY(s.x, s.z, s.id), s.z - s.nz * off)
    g.rotation.y = Math.atan2(-s.nz, s.nx)
    Object.assign(g.userData, { kind: 'protest', village: c.v.id, cloth, tex })
    root.add(g)
    return g
  }
  const dropBanner = c => {
    if (!c.banner) return
    root.remove(c.banner)
    c.banner.userData.tex.dispose()
    c.banner.traverse(m => { if (m.isMesh) { m.geometry.dispose(); if (m.material.map) m.material.dispose() } })
    c.banner = null
  }
  // (what the pointer finds of a crowd: a box round it, not drawn)
  const hitMat = new THREE.MeshBasicMaterial({ visible: false }), hitGeo = new THREE.BoxGeometry(1, 1, 1)
  const hitOf = c => {
    const m = new THREE.Mesh(hitGeo, hitMat), s = c.spot
    m.position.set(s.x, roadY(s.x, s.z, s.id) + 1.5, s.z); m.rotation.y = Math.atan2(-s.nz, s.nx); m.scale.set(s.half * 2 + 8, 3, 9)
    Object.assign(m.userData, { kind: 'protest', village: c.v.id })
    root.add(m)
    return m
  }
  const _m = new THREE.Matrix4(), _p = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _s = new THREE.Vector3(1, 1, 1), _v = new THREE.Vector3()
  let wasDrawn = false
  return {
    at, root,
    // how it stands now: [{ v, spot, a: its anger, out: on the road }]
    set(list) {
      const on = new Set()
      for (const { v, spot, a, out } of list) {
        on.add(v.id)
        let c = at.get(v.id)
        if (!c) { at.set(v.id, c = { v, spot, folk: [], banner: null, open: 0, out: false, want: 0, hit: null }); c.hit = hitOf(c) }
        c.want = crowdOf(a, out); c.out = out; c.gone = false
      }
      for (const [id, c] of at) if (!on.has(id)) { c.want = 0; c.out = false; c.gone = true }
    },
    // the crowd in the road nearest (x, z), within d: its village's id, or null
    near(x, z, d) {
      let best = null
      for (const c of at.values()) { const e = Math.hypot(c.spot.x - x, c.spot.z - z); if (c.out && e < d) { d = e; best = c.v.id } }
      return best
    },
    pickables() { return [...at.values()].map(c => c.hit) },
    update(t, dt, camera, still) {
      if (!at.size) { if (wasDrawn) { for (const k of pool) for (const q of k) q.im.visible = false; wasDrawn = false } return }
      pool ??= build()
      const n = Array.from({ length: KINDS }, () => 0), eye = camera.position
      let drawn = false
      for (const [id, c] of at) {
        const s = c.spot, far = Math.hypot(eye.x - s.x, eye.y - roadY(s.x, s.z, s.id), eye.z - s.z)
        // (stepped aside for something coming through)
        const block = c.out && !passing(s.x, s.z)
        while (c.folk.length < c.want) { const q = standAt(s, c.folk.length, false); c.folk.push({ x: q.x, z: q.z, a: q.a, k: 0 }) }
        // (off home once back on the verge)
        while (c.folk.length > c.want && c.folk.at(-1).k === 0) c.folk.pop()
        let onRoad = 0
        for (let j = 0; j < c.folk.length; j++) {
          const f = c.folk[j], out = block && j < c.want
          if (still || far > LEGIBLE) f.k = +out
          const go = standAt(s, j, out), d = Math.hypot(go.x - f.x, go.z - f.z), step = WALK * dt
          if (still || far > LEGIBLE || d <= step) { f.x = go.x; f.z = go.z; f.a = go.a; f.k = +out } else {
            f.x += (go.x - f.x) / d * step; f.z += (go.z - f.z) / d * step; f.a = Math.atan2(go.x - f.x, go.z - f.z); f.k = .5
          }
          if (f.k === 1) onRoad++
          if (far > SEEN) continue
          const i = (j * 3 + (j >> 1) + c.v.n.length) % KINDS, slot = n[i]
          if (slot >= 32) continue
          n[i]++; drawn = true
          const across = Math.abs((f.x - s.x) * s.nx + (f.z - s.z) * s.nz), hop = still ? 0 : f.k === .5 ? Math.abs(Math.sin(t * 9 + j)) * .06 : c.out ? Math.max(0, Math.sin(t * 5 + j * 1.7)) * .16 : 0
          _v.set(f.x, (across < s.half ? roadY(f.x, f.z, s.id) : ground(f.x, f.z)) + hop, f.z)
          _p.compose(_v, _q.setFromEuler(_e.set(0, f.a, still || !c.out ? 0 : Math.sin(t * 2.5 + j) * .05)), _s)
          for (const q of pool[i]) q.im.setMatrixAt(slot, _m.multiplyMatrices(_p, q.m))
        }
        // the banner: out with the first of them on the road, open while they stand aside
        const want = block && onRoad >= Math.min(4, c.want) ? 1 : 0
        c.open = still ? want : Math.max(0, Math.min(1, c.open + Math.sign(want - c.open) * dt / 1.2))
        if (c.out && !c.banner) c.banner = bannerOf(c)
        if (c.banner) {
          c.banner.visible = far < LEGIBLE && (c.out || c.open > 0)
          c.banner.userData.cloth.rotation.y = (1 - c.open) * Math.PI / 2
          if (!c.out && c.open === 0) dropBanner(c)
        }
        if (c.gone && !c.folk.length && !c.banner) { root.remove(c.hit); at.delete(id) }
      }
      if (drawn || wasDrawn) pool.forEach((k, i) => { for (const q of k) { q.im.count = n[i]; q.im.visible = n[i] > 0; if (n[i]) q.im.instanceMatrix.needsUpdate = true } })
      wasDrawn = drawn
    },
  }
}
