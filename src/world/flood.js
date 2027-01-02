// Hammars sinks: on the Googol route the data centres warm the climate and the sea rises, but only in Hammars.
// All of the ground inside a line round its houses by the shore (cuts.js inHammars) sinks below sea level (the ground's chunks rebuilt
// lower, the seabed repainted), and every house, barn and tree on it, or touching the new water, goes down with it, and so do its
// roads (cuts.js cutHammars). Afterwards it is just sea, with a rowboat from the Hammars boat hire.
import * as THREE from 'three/webgpu'
import { smooth, lerp } from './geo.js'
import { part, merge, box, cyl, MAT, mesh } from './kit.js'
import { rowboat, oar, ROWLOCK } from '../assets/nature/rowboat.js'
import { features, hand } from '../assets/people/features.js'
import { FISH_PERSON_SCALE } from './fishing.js'

// how deep the water must be under the rowboat's loop
export const BOAT_DEEP = 1.2

// An ellipse { x, z, rx, rz } round (cx, cz), within the sunk village (R), along which every point, and the boat's
// length (3 units) and beam each way round it, has ground deeper than BOAT_DEEP (y(x, z): the ground's height once the
// sea is up): the widest that fits, the nearest the middle among those; false if none does
export function rowingLoop(y, cx, cz, R) {
  const deep = (x, z) => [[0, 0], [3, 0], [-3, 0], [0, 3], [0, -3]].every(([u, v]) => y(x + u, z + v) < -BOAT_DEEP)
  const fits = (x, z, rx, rz) => { for (let i = 0; i < 36; i++) { const a = i / 36 * Math.PI * 2; if (!deep(x + Math.sin(a) * rx, z + Math.cos(a) * rz)) return false } return true }
  for (const f of [1, .85, .7, .55, .4, .3]) {
    const rx = 14 * f, rz = 10 * f
    let best = null
    // (centres every 4 units out from the middle, the middle itself first)
    const n = Math.floor(R * .6 / 4)
    for (let j = -n; j <= n; j++) for (let i = -n; i <= n; i++) {
      const dx = i * 4, dz = j * 4, d = Math.hypot(dx, dz)
      if (d + rx > R * .9 || (best && d >= best.d)) continue
      if (fits(cx + dx, cz + dz, rx, rz)) best = { x: cx + dx, z: cz + dz, rx, rz, d }
    }
    if (best) return { x: best.x, z: best.z, rx: best.rx, rz: best.rz }
  }
  return false
}
// FLOOR: the new sea bed; SHORE: how far in from the line it is all the way down
const FLOOR = -3.4, SHORE = 8

// at, R: about its middle, and how far from there it reaches; inside(x, z): how far inside what sinks a point is (cuts.js
// inHammars), less than 0 outside it. chunks: { refresh(x0, z0, x1, z1) } rebuilds the ground's chunks there, whose
// heights come from groundY (below); soon: the same over some frames, a promise; groundCanvas, groundTex, texScale, board: the ground's picture,
// where the sea bed is painted; material, top(x, z): the ground's, and its height as drawn, for the lid (below)
//
// The ground, the houses and the trees are made as they are once the sea is in all at once, as it begins. What is seen to
// sink is a copy: one group of everything standing there, lowered as a whole, and a lid of the old ground over the new sea
// bed. So a frame of it moves a few things and no more (it used to make the ground and the forest anew all the way down).
export function buildFlood(L, scene, { groundCanvas, groundTex, emit, texScale, board, at, R, inside, chunks, material = MAT.vc, top = (x, z) => L.height(x, z) }) {
  const [cx, cz] = at
  // how far the ground at (x, z) goes under (0: stays, 1: sea bed)
  const sinkW = (x, z) => Math.hypot(x - cx, z - cz) > R + 30 ? 0 : smooth(0, SHORE, inside(x, z)) * smooth(9, 15, L.railD(x, z))
  // touching the water: under it, or within a few units of it
  const wet = (x, z) => sinkW(x, z) > .05 || [[4, 0], [-4, 0], [0, 4], [0, -4]].some(([a, b]) => sinkW(x + a, z + b) > .3)

  // ---------- the lid: the ground there as it was, over the new sea bed ----------
  const LID = 2
  let lid = null, lidY = null
  function makeLid() {
    const n = Math.ceil(R * 2 / LID) + 1, pos = [], uv = [], at = [], idx = [], id = new Int32Array(n * n).fill(-1)
    const W = groundCanvas.width / texScale || 1, H = groundCanvas.height / texScale || 1, w = new Float32Array(n * n)
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const x = cx - R + i * LID, z = cz - R + j * LID; w[j * n + i] = L.height(x, z) < -.35 ? 0 : sinkW(x, z) }
    const point = k => {
      if (id[k] >= 0) return id[k]
      const x = cx - R + k % n * LID, z = cz - R + Math.floor(k / n) * LID, y = top(x, z) + .04
      pos.push(x, y, z); uv.push((x - board.x0) / W, 1 - (z - board.z0) / H); at.push([y, w[k]])
      return id[k] = at.length - 1
    }
    for (let j = 0; j + 1 < n; j++) for (let i = 0; i + 1 < n; i++) {
      const a = j * n + i, q = [a, a + 1, a + n, a + n + 1]
      if (!q.some(k => w[k] > 0)) continue
      const [A, B, C, D] = q.map(point)
      idx.push(A, C, B, B, C, D)
    }
    const g = new THREE.BufferGeometry()
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeVertexNormals()
    const m = new THREE.Mesh(g, material)
    m.receiveShadow = true; m.frustumCulled = false; m.name = 'flood lid'
    lidY = at
    return m
  }
  const setLid = k => { const P = lid.geometry.attributes.position; lidY.forEach(([y, w], i) => P.setY(i, lerp(y, Math.min(y, FLOOR - .1), w * k))); P.needsUpdate = true }

  // ---------- the sea bed, painted over the meadow ----------
  const g = groundCanvas.getContext('2d')
  const px0 = Math.floor((cx - R - board.x0) * texScale), pz0 = Math.floor((cz - R - board.z0) * texScale), pw = Math.ceil(R * 2 * texScale)
  let saved = null, painted = false
  const paint = on => {
    if (on === painted) return
    if (on) {
      saved = g.getImageData(px0, pz0, pw, pw)
      const img = g.getImageData(px0, pz0, pw, pw), D = img.data
      for (let j = 0; j < pw; j++) for (let i = 0; i < pw; i++) {
        const x = board.x0 + (px0 + i + .5) / texScale, z = board.z0 + (pz0 + j + .5) / texScale, w = sinkW(x, z)
        if (w <= 0) continue
        // sand at the new shore, sea-green further out (the same colours as the rest of the sea bed)
        // (what was sea already only takes on that green, no beach along the line out there)
        const k = (j * pw + i) * 4
        if (L.height(x, z) < -.35) { for (let n = 0; n < 3; n++) D[k + n] = lerp(D[k + n], [62, 141, 140][n], w); continue }
        const c = w < .5 ? [227, 213, 163].map((v, n) => lerp(v, [191, 199, 154][n], w * 2)) : [191, 199, 154].map((v, n) => lerp(v, [62, 141, 140][n], (w - .5) * 2))
        D[k] = c[0]; D[k + 1] = c[1]; D[k + 2] = c[2]
      }
      g.putImageData(img, px0, pz0)
    } else if (saved) g.putImageData(saved, px0, pz0)
    painted = on
    groundTex.needsUpdate = true
  }

  // ---------- houses, barns, trees: everything instanced that stands where the water comes ----------
  const items = new Map()
  const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), GONE = new THREE.Matrix4().makeScale(0, 0, 0)
  scene.traverse(o => {
    if (!o.isInstancedMesh || o.userData.dynamic) return
    // (a hidden one's world matrix is not kept up to date each frame: scenewalk.js)
    o.updateWorldMatrix(true, false)
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m4)
      p.setFromMatrixPosition(m4).applyMatrix4(o.matrixWorld)
      if (Math.abs(p.x - cx) > R + 6 || Math.abs(p.z - cz) > R + 6 || !wet(p.x, p.z)) continue
      if (!items.has(o)) items.set(o, [])
      items.get(o).push([i, m4.clone()])
    }
  })
  // (they stand, or are gone: written once)
  let gone = false
  const setItems = on => {
    if (on === gone) return
    gone = on
    for (const [o, L] of items) { for (const [i, m] of L) o.setMatrixAt(i, on ? GONE : m); o.instanceMatrix.needsUpdate = true }
  }
  // a copy of them all, to sink: a mesh for each of theirs, of only those that stand there
  const DROP = 18
  let sinking = null
  function makeSinking() {
    const g = new THREE.Group()
    g.name = 'sinking'
    for (const [o, L] of items) {
      if (!o.visible) continue
      const own = Object.entries(o.geometry.attributes).filter(([, a]) => a.isInstancedBufferAttribute)
      let geo = o.geometry
      // (what each has of its own in the geometry, picked out for these)
      if (own.length) {
        geo = o.geometry.clone()
        for (const [k, a] of own) { const A = new a.array.constructor(L.length * a.itemSize); L.forEach(([i], j) => { for (let c = 0; c < a.itemSize; c++) A[j * a.itemSize + c] = a.array[i * a.itemSize + c] }); geo.setAttribute(k, new THREE.InstancedBufferAttribute(A, a.itemSize, a.normalized)) }
      }
      const c = new THREE.InstancedMesh(geo, o.material, L.length)
      L.forEach(([i, m], j) => { c.setMatrixAt(j, m4.multiplyMatrices(o.matrixWorld, m)); if (o.instanceColor) { o.getColorAt(i, _col); c.setColorAt(j, _col) } })
      c.castShadow = false; c.receiveShadow = o.receiveShadow; c.frustumCulled = false; c.raycast = () => {}; c.userData.own = own.length > 0
      g.add(c)
    }
    return g
  }
  const _col = new THREE.Color()

  // ---------- a rowboat from the Hammars boat hire, with its rower (hireBoat) ----------
  const boat = hireBoat()
  boat.visible = false
  scene.add(boat)

  // other things that go under with Hammars (the bar and its screen): sunk with the ground, gone once it is under
  const extras = []
  const setExtras = k => { for (const e of extras) { e.o.position.y = e.y - e.drop * smooth(0, .85, k); e.o.visible = k < 1 } }
  // and what of a mesh that reaches over more of the map stands there (the car parks' slabs and kerbs, all in one): its points
  let melts = []
  const setMelts = k => {
    for (const m of melts) { const P = m.o.geometry.attributes.position; for (const [i, y] of m.at) P.setY(i, y - m.drop * smooth(0, .85, k)); P.needsUpdate = true }
  }

  // the boat's loop once the sea is up: an ellipse round the sunk village whose every point, the boat's length and beam
  // round it too, is over water BOAT_DEEP deep or more: the widest such, nearest the middle; false if there is none
  let loop = null
  const finalY = (x, z) => { const y0 = L.height(x, z); return lerp(y0, Math.min(y0, FLOOR), sinkW(x, z)) }
  const rowLoop = () => rowingLoop(finalY, cx, cz, R)

  // (k: how far down the copy is; low: the ground itself is down)
  let on = false, k = 0, low = false, ready = true
  const ground = (v, soon = false) => { if (low === v) return; low = v; setItems(v); return (soon && chunks.soon || chunks.refresh)(cx - R, cz - R, cx + R, cz + R) }
  // what sinks with the ground, k of the way
  const move = () => { setExtras(k); if (sinking) sinking.position.y = -DROP * smooth(0, .85, k); if (lid) setLid(k) }
  // the copy goes: it is under water, or the sea is out again
  function clear() {
    if (sinking) { scene.remove(sinking); for (const m of sinking.children) { if (m.userData.own) m.geometry.dispose(); m.dispose() } sinking = null }
    if (lid) { scene.remove(lid); lid.geometry.dispose(); lid = null }
  }
  return {
    // now: no animation (loading a saved game, or a new game; and the sea going out again is never shown)
    set(v, now = false) {
      on = !!v
      if (now || !on) { clear(); k = +on; ready = true; ground(on); setMelts(k); move(); paint(on); return }
      if (k >= 1) return
      // (the copy first, made of everything as it stands, then all of that is taken down, out of sight under it; the car parks
      // go under at once: a few dark slabs by the shore)
      sinking = makeSinking(); lid = makeLid(); scene.add(sinking, lid)
      setMelts(1)
      const made = ground(true, true)
      if (made?.then) { ready = false; made.then(() => { ready = true }) }
    },
    // the height of the ground at (x, z) (y0 as it is) with the sea as far up as it has come
    groundY(x, z, y0) {
      if (!low || Math.abs(x - cx) > R + 34 || Math.abs(z - cz) > R + 34) return y0
      return lerp(y0, Math.min(y0, FLOOR), sinkW(x, z))
    },
    // whether (x, z) is under the water, or by it, once the sea has risen (what goes under with Hammars)
    wet,
    box: [cx - R - 6, cz - R - 6, cx + R + 6, cz + R + 6],
    // the points of a group's meshes, lying as they are on the map, that take(x, z) picks sink with Hammars (called again if
    // the group is drawn anew: that one instead)
    melt(group, take) {
      melts = []
      group.traverse(o => {
        if (!o.isMesh) return
        const P = o.geometry.attributes.position, at = []
        for (let i = 0; i < P.count; i++) if (take(P.getX(i), P.getZ(i))) at.push([i, P.getY(i)])
        if (at.length) melts.push({ o, at, drop: 14 })
      })
      if (on) setMelts(1)
    },
    // o sinks with Hammars
    add(o) { extras.push({ o, y: o.position.y, drop: Math.max(4, o.position.y - FLOOR) + 8 }); setExtras(k) },
    // the rowboat's loop once the sea is up (rowingLoop), or false where it has none
    boatLoop: () => (loop ??= rowLoop()),
    get on() { return on },
    // done: the ground is down, and what stood on it gone (but for the copy, while it sinks)
    get done() { return on && low },
    update(t, dt, reduce, iceOn) {
      if (on && k < 1 && ready) {
        // the sea takes its time: about 12 seconds
        k = reduce ? 1 : Math.min(1, k + dt / 12)
        move()
        if (k > .6) paint(true)
        if (k >= 1) clear()
        else if (Math.random() < dt * 10) {
          const a = Math.random() * 6.28, r = Math.random() * R * .6
          emit.puff(cx + Math.cos(a) * r, .3, cz + Math.sin(a) * r, { color: 0xe8f4f8, size: 1.6, grow: 4, life: 1.2, rise: 2, alpha: .8 })
        }
      }
      boat.visible = k > .9 && !iceOn && (loop ??= rowLoop()) !== false
      if (boat.visible) {
        // (round its loop, bow first: rotation.y turns +x, the bow, to the way it goes)
        const a = t * .06, bx = loop.x + Math.sin(a) * loop.rx, bz = loop.z + Math.cos(a) * loop.rz
        boat.position.set(bx, -.05 + Math.sin(t * 1.7) * .06, bz)
        boat.userData.row(t, reduce)
        boat.rotation.set(Math.sin(t * 1.3) * .05, Math.atan2(Math.sin(a) * loop.rz, Math.cos(a) * loop.rx), Math.sin(t * 1.1) * .06)
      }
    },
  }
}

// the rower: on the boat's forward thwart (rowboat.js, its top at y = .55, x = .6), facing aft as rowers do, in a red
// IFK jersey (white collar, a blue band at the waist), brown hair in a mullet and no glasses; userData.torso leans about the seat
const JERSEY = 0xc8102e, SKIN = 0xf0c6a4, HAIR = 0x5a3a22, HAIR_LIGHT = 0x6e4a2c
// a mullet on the rower's head (its middle at y = 1.85, radius .42, the face towards +x): business in front, short and
// tufted over the crown, a fringe, trimmed above the ears with sideburns; party at the back, layered locks down the nape
// to the shoulders, their ends flicked out
function mullet() {
  const y = 1.85, ell = (r, c, o) => part(new THREE.SphereGeometry(r, 8, 6), c, o)
  return [
    // the crown, cut off above the ears, a little fuller on top
    part(new THREE.SphereGeometry(.452, 12, 6, 0, Math.PI * 2, 0, 1.05), HAIR, { y: y + .02, sy: 1.08 }),
    // tufts over the top, and the fringe over the forehead
    ...[[-.12, -.14], [.02, .12], [.1, -.04], [-.2, .1], [-.02, -.02]].map(([x, z], k) =>
      ell(.13, k % 2 ? HAIR_LIGHT : HAIR, { x, y: y + .41, z, sx: 1.3, sy: .55, sz: 1, ry: k })),
    ...[-.17, 0, .17].map((z, k) => ell(.12, k === 1 ? HAIR_LIGHT : HAIR, { x: .33, y: y + .26, z, sx: .55, sy: .75, sz: .9, rz: -.5 })),
    // short at the sides, down to the top of the ears, and the sideburns in front of them
    ...[-1, 1].flatMap(sd => [
      ell(.3, HAIR, { x: -.04, y: y + .14, z: sd * .27, sx: 1.15, sy: .62, sz: .6 }),
      part(box(.09, .2, .05), HAIR, { x: .1, y: y - .12, z: sd * .405 }),
    ]),
    // the back of the head, full down to the nape
    part(new THREE.SphereGeometry(.45, 10, 8, -Math.PI / 2, Math.PI, 0, 2), HAIR, { y, sz: 1.02 }),
    // the party: locks from the nape down over the collar onto the shoulders (the jersey's top is at y = 1.5, its back
    // at x = -.5), the outer ones longer, their ends flicked out
    ell(.3, HAIR, { x: -.4, y: y - .3, sx: .45, sy: .85, sz: 1.12, rz: -.5 }),
    ...[-.27, -.1, .1, .27].flatMap((z, k) => {
      const out = Math.sign(z), long = Math.abs(z) > .2 ? .05 : 0
      return [
        ell(.12, k % 2 ? HAIR_LIGHT : HAIR, { x: -.45, y: y - .3 - long, z, sx: .55, sy: 1.75, sz: .95, rz: -.54, rx: out * .15 }),
        ell(.1, HAIR, { x: -.56, y: y - .48 - long, z: z + out * .05, sx: .6, sy: .45, sz: 1.3, rz: -.9, rx: out * .5 }),
      ]
    }),
  ]
}
function rower() {
  const g = new THREE.Group(), s = FISH_PERSON_SCALE
  g.position.set(.6, .55, 0); g.rotation.y = Math.PI
  const legs = mesh(merge([
    part(box(.9, .45, .8), 0x2b3a55, { x: .35 }),
    part(box(.35, .9, .7), 0x2b3a55, { x: .75, y: -.9 }),
    part(box(.5, .2, .72), 0xf2f0e8, { x: .85, y: -1.42 }),
  ]).scale(s, s, s), MAT.vc)
  const torso = new THREE.Group()
  torso.add(mesh(merge([
    part(cyl(.5, .55, 1.3, 8), JERSEY, { y: .2 }),
    part(cyl(.52, .56, .14, 8), 0x1d3f8f, { y: .24 }),
    part(cyl(.3, .36, .1, 8), 0xf2f0e8, { y: 1.47 }),
    part(new THREE.SphereGeometry(.42, 10, 8), SKIN, { y: 1.85 }),
    ...features(SKIN, 1.85, .42, Math.PI / 2),
    ...mullet(),
    ...[-1, 1].flatMap(side => [
      part(cyl(.115, .14, .72, 6), JERSEY, { y: 1.21, z: side * .4, rz: -1.88, ry: side * .45 }),
      ...hand(SKIN, .62, .99, side * .088, .129, side),
    ]),
  ]).scale(s, s, s), MAT.vc))
  g.add(legs, torso)
  g.userData.torso = torso
  return g
}

// the Hammars boat hire's rowboat: the anglers' boat (rowboat.js) rowing, its rower on the forward thwart and the oars in
// the rowlocks. userData.row(t, still) pulls a stroke every STROKE seconds: the drive (the first 40 %) sweeps the blades
// aft through the water, the recovery lifts them and brings them forward again, and the rower leans with it
const STROKE = 2.6
export function hireBoat() {
  const boat = new THREE.Group()
  boat.add(rowboat(0, true))
  const rw = rower(), oars = [-1, 1].map(s => { const o = oar(0, s); o.position.set(ROWLOCK.x, ROWLOCK.y, s * ROWLOCK.z); return o })
  boat.add(rw, ...oars)
  boat.userData.rower = rw
  boat.userData.row = (t, still) => {
    const p = still ? .4 : (t / STROKE) % 1, drive = p < .4
    const u = drive ? p / .4 : (p - .4) / .6, e = .5 - .5 * Math.cos(Math.PI * u)
    const sweep = drive ? lerp(.5, -.4, e) : lerp(-.4, .5, e)
    // (how far the blades are tipped down from the rowlocks: into the water on the drive, just clear of it on the recovery)
    const lift = drive ? .33 : .14 - .08 * Math.sin(Math.PI * u)
    oars.forEach((o, k) => { const s = k ? 1 : -1; o.rotation.set(s * lift, s * sweep, 0) })
    // (leaning towards the stern at the catch, back at the finish: the rower faces aft)
    rw.userData.torso.rotation.z = -lerp(-.28, .18, (.5 - sweep) / .9)
  }
  boat.userData.row(0, true)
  return boat
}
