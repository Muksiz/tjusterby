// Hammars sinks: on the Googol route the data centres warm the climate and the sea rises, but only in Hammars.
// The village's low ground sinks below sea level (the ground's chunks rebuilt lower, the seabed repainted), and every
// house, barn and tree on it, or touching the new water, goes down with it. Afterwards it is just sea, with a
// rowboat from the Hammars boat hire. Roads and the railway keep their ground (they become causeways), all but the
// road down to the bar, which goes under with it.
import * as THREE from 'three/webgpu'
import { smooth, clamp, lerp } from './geo.js'
import { part, merge, box, cyl, MAT, mesh } from './kit.js'
import { rowboat, oar, ROWLOCK } from '../assets/nature/rowboat.js'
import { features, hand } from '../assets/people/features.js'
import { FISH_PERSON_SCALE } from './fishing.js'

export const HAMMARS = [556, 243]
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
// R: reach of the sea; H: how high it rises in the middle (land lower than that goes under); FLOOR: new sea bed
const FLOOR = -3.4, ISLE = .3

// at, R, H: where, how far and how high (the board's by default); sunk: the road that goes under (the rest keep their
// ground; a list of ids for several). chunks: { refresh(x0, z0, x1, z1) } rebuilds the ground's chunks there, whose
// heights come from groundY (below); groundCanvas, groundTex, texScale, board: the ground's picture, where the sea bed
// is painted
export function buildFlood(L, scene, { groundCanvas, groundTex, emit, texScale, board, at = HAMMARS, R = 58, H = 6.6, sunk = 'r22', chunks }) {
  const [cx, cz] = at
  // how far the ground at (x, z) goes under (0: stays, 1: sea bed)
  const level = (x, z) => H * (1 - smooth(R * .6, R, Math.hypot(x - cx, z - cz)))
  // the roads that keep their ground: all but those that go under with the village (sunk: a road's id, or a list of
  // them: cuts.js)
  const gone = new Set([sunk].flat())
  const segs = []
  for (const r of L.roads) if (!gone.has(r.id)) r.line.forEach((p, i) => { if (i && Math.hypot(p[0] - cx, p[1] - cz) < R + 20) segs.push([r.line[i - 1], p, r.w / 2]) })
  const roadD = (x, z) => {
    if (L.roadD(x, z) > 11) return L.roadD(x, z)
    let m = 1e9
    for (const [a, b, h] of segs) {
      const dx = b[0] - a[0], dz = b[1] - a[1], t = clamp(((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1), 0, 1)
      m = Math.min(m, Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) - h)
    }
    return Math.max(0, m)
  }
  // (h: the ground's height there, if not as it is)
  const sinkW = (x, z, h = L.height(x, z)) => {
    if (Math.hypot(x - cx, z - cz) > R) return 0
    return clamp((level(x, z) - h) / 1.2, 0, 1) * smooth(5, 11, roadD(x, z)) * smooth(9, 15, L.railD(x, z))
  }
  // touching the water: under it, or within a few units of it
  const wet = (x, z) => sinkW(x, z) > .05 || [[4, 0], [-4, 0], [0, 4], [0, -4]].some(([a, b]) => sinkW(x + a, z + b) > .3)

  // ---------- the ground ----------
  // (the chunks rebuilt now and then as the sea rises, and when it is done; their heights from groundY, below). An
  // island (Teleberget, under Radio Gupi's mast: island()): the hill goes under too, all but a sliver round the mast's
  // foot, ISLE above the sea; isleAt(x, z, y0): its ground's height there, or null away from it
  let isleAt = null, refreshedK = -1
  const setGround = k => {
    if (Math.abs(k - refreshedK) > .04 || ((k === 0 || k === 1) && k !== refreshedK)) { refreshedK = k; chunks.refresh(cx - R, cz - R, cx + R, cz + R) }
  }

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
        const c = w < .5 ? [227, 213, 163].map((v, n) => lerp(v, [191, 199, 154][n], w * 2)) : [191, 199, 154].map((v, n) => lerp(v, [62, 141, 140][n], (w - .5) * 2))
        const k = (j * pw + i) * 4
        D[k] = c[0]; D[k + 1] = c[1]; D[k + 2] = c[2]
      }
      g.putImageData(img, px0, pz0)
    } else if (saved) g.putImageData(saved, px0, pz0)
    painted = on
    groundTex.needsUpdate = true
  }

  // ---------- houses, barns, trees: everything instanced that stands where the water comes ----------
  const items = []
  const m4 = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), sc = new THREE.Vector3()
  scene.traverse(o => {
    if (!o.isInstancedMesh || o.userData.dynamic) return
    // (a hidden one's world matrix is not kept up to date each frame: scenewalk.js)
    o.updateWorldMatrix(true, false)
    for (let i = 0; i < o.count; i++) {
      o.getMatrixAt(i, m4)
      p.setFromMatrixPosition(m4).applyMatrix4(o.matrixWorld)
      if (Math.abs(p.x - cx) > R + 6 || Math.abs(p.z - cz) > R + 6 || !wet(p.x, p.z)) continue
      items.push({ o, i, m: m4.clone(), drop: Math.max(4, L.height(p.x, p.z) - FLOOR) + 8 })
    }
  })
  const setItems = k => {
    const touched = new Set()
    for (const it of items) {
      it.m.decompose(p, q, sc)
      // they sink a little ahead of the ground, tilting as they go
      const e = smooth(0, .85, k)
      p.y -= it.drop * e
      if (k >= 1) sc.setScalar(0)
      m4.compose(p, q, sc)
      it.o.setMatrixAt(it.i, m4)
      touched.add(it.o)
    }
    for (const o of touched) { o.instanceMatrix.needsUpdate = true; o.computeBoundingSphere?.() }
  }

  // ---------- a rowboat from the Hammars boat hire, with its rower (hireBoat) ----------
  const boat = hireBoat()
  boat.visible = false
  scene.add(boat)

  // other things that go under with Hammars (the bar and its screen): sunk with the ground, gone once it is under
  const extras = []
  const setExtras = k => { for (const e of extras) { e.o.position.y = e.y - e.drop * (e.keep ? k : smooth(0, .85, k)); if (!e.keep) e.o.visible = k < 1 } }

  // the boat's loop once the sea is up: an ellipse round the sunk village whose every point, the boat's length and beam
  // round it too, is over water BOAT_DEEP deep or more (the islands left, the mast's and the causeways, stay out of its
  // way): the widest such, nearest the middle; false if there is none
  let loop = null
  const finalY = (x, z) => { const y0 = L.height(x, z), t = isleAt?.(x, z, y0); return t ?? lerp(y0, Math.min(y0, FLOOR), sinkW(x, z, y0)) }
  const rowLoop = () => rowingLoop(finalY, cx, cz, R)

  let on = false, k = 0
  const apply = () => {
    setGround(k); setItems(k); setExtras(k)
    paint(k > .45)
  }
  return {
    // now: no animation (loading a saved game, or a new game)
    set(v, now = false) {
      on = !!v
      if (now) { k = +on; apply() }
    },
    // the height of the ground at (x, z) (y0 as it is) with the sea as far up as it has come
    groundY(x, z, y0) {
      if (k <= 0 || Math.abs(x - cx) > R + 34 || Math.abs(z - cz) > R + 34) return y0
      const t = isleAt?.(x, z, y0)
      return t != null ? lerp(y0, t, k) : lerp(y0, Math.min(y0, FLOOR), sinkW(x, z, y0) * k)
    },
    // whether (x, z) is under the water, or by it, once the sea has risen (what goes under with Hammars)
    wet,
    box: [cx - R - 6, cz - R - 6, cx + R + 6, cz + R + 6],
    // o, on a hill in Hammars (Radio Gupi's mast and hut, the hut `hut` out along its x): the hill sinks with Hammars, but
    // for a low ellipse round o's foot and its hut, ISLE above the sea, with o standing on it
    island(o, hut = 7) {
      const a = o.rotation.y, ux = Math.cos(a), uz = -Math.sin(a), mx = o.position.x + ux * hut / 2, mz = o.position.z + uz * hut / 2
      const e = (x, z) => { const dx = x - mx, dz = z - mz, u = dx * ux + dz * uz, v = -dx * uz + dz * ux; return Math.hypot(u / (hut / 2 + 3.2), v / 3.6) }
      // away from it the ground as it would be without the hill (L.map.hills: the one o stands on), sunk like the rest
      const hill = (L.map.hills ?? []).find(([x, z, r]) => Math.hypot(o.position.x - x, o.position.z - z) < r)
      const bump = (x, z) => { if (!hill) return 0; const d = Math.hypot(x - hill[0], z - hill[1]); return d < hill[2] ? hill[3] * (.5 + .5 * Math.cos(Math.PI * d / hill[2])) : 0 }
      const target = (x, z, y0) => {
        const hb = y0 - bump(x, z), low = lerp(hb, Math.min(hb, FLOOR), sinkW(x, z, hb))
        return lerp(ISLE, low, smooth(1, 2, e(x, z)))
      }
      // (round it, the island's ground, the sinking further out included)
      isleAt = (x, z, y0) => Math.abs(x - mx) > 34 || Math.abs(z - mz) > 34 ? null : target(x, z, y0)
      extras.push({ o, y: o.position.y, drop: o.position.y - ISLE, keep: true }); setExtras(k)
    },
    // o sinks with Hammars
    add(o) { extras.push({ o, y: o.position.y, drop: Math.max(4, o.position.y - FLOOR) + 8 }); setExtras(k) },
    // the rowboat's loop once the sea is up (rowingLoop), or false where it has none
    boatLoop: () => (loop ??= rowLoop()),
    get on() { return on },
    // done: the water has finished rising
    get done() { return on && k >= 1 },
    update(t, dt, reduce, iceOn) {
      const to = +on
      if (k !== to) {
        // the sea takes its time: about 14 seconds
        k = reduce ? to : Math.max(0, Math.min(1, k + (on ? dt : -dt * 3) / 14))
        apply()
        if (on && !reduce && Math.random() < dt * 10) {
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
    ...features(SKIN, 1.85, .42, Math.PI / 2, false, false),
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
