// Hammars sinks: on the Googol route the data centres warm the climate and the sea rises, but only in Hammars.
// The village's low ground sinks below sea level (the terrain mesh is lowered, the seabed repainted), and every
// house, barn and tree on it, or touching the new water, goes down with it. Afterwards it is just sea, with a
// rowboat from the Hammars boat hire. Roads and the railway keep their ground (they become causeways), all but the
// road down to the bar, which goes under with it.
import * as THREE from 'three'
import { smooth, clamp, lerp } from './geo.js'
import { part, merge, box, MAT, mesh } from './kit.js'

export const HAMMARS = [556, 243]
// R: reach of the sea; H: how high it rises in the middle (land lower than that goes under); FLOOR: new sea bed
const FLOOR = -3.4, ISLE = .3

// at, R, H: where, how far and how high (the board's by default); sunk: the road that goes under (the rest keep their
// ground; a list of ids for several). terrain: the ground's one mesh, lowered point by point; or, on a ground drawn in chunks (the simplified map),
// chunks: { refresh(x0, z0, x1, z1) } rebuilds the chunks there, whose heights come from groundY (below)
export function buildFlood(L, scene, { terrain, groundCanvas, groundTex, emit, texScale, board, at = HAMMARS, R = 58, H = 6.6, sunk = 'r22', chunks = null }) {
  const [cx, cz] = at
  // how far the ground at (x, z) goes under (0: stays, 1: sea bed)
  const level = (x, z) => H * (1 - smooth(R * .6, R, Math.hypot(x - cx, z - cz)))
  // the roads that keep their ground: all but the one down to the bar (r22), which goes under with the village (sunk:
  // a road's id, or a list of them: the simplified map's, simple/cuts.js)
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
  const geo = terrain?.geometry, pos = geo?.attributes.position
  const verts = []
  for (let i = 0; i < (pos?.count ?? 0); i++) {
    const x = pos.getX(i), z = pos.getZ(i)
    if (Math.abs(x - cx) > R || Math.abs(z - cz) > R) continue
    const w = sinkW(x, z)
    if (w > 0) verts.push([i, pos.getY(i), w])
  }
  // an island (Teleberget, under Radio Gupi's mast: island()): the hill goes under too, all but a sliver round the mast's
  // foot, ISLE above the sea; isle: [i, y0, target] for its ground
  let isle = [], isleAt = null, refreshedK = -1
  const setGround = k => {
    if (chunks) {
      // (the chunks rebuilt now and then as the sea rises, and when it is done)
      if (Math.abs(k - refreshedK) > .04 || ((k === 0 || k === 1) && k !== refreshedK)) { refreshedK = k; chunks.refresh(cx - R, cz - R, cx + R, cz + R) }
      return
    }
    for (const [i, y0, w] of verts) pos.setY(i, lerp(y0, Math.min(y0, FLOOR), w * k))
    for (const [i, y0, y1] of isle) pos.setY(i, Math.min(pos.getY(i), lerp(y0, y1, k)))
    pos.needsUpdate = true
    terrain.userData.refreshDepth?.(cx - R, cz - R, cx + R, cz + R)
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

  // ---------- a rowboat with someone in it, for the Hammars boat hire ----------
  const boat = new THREE.Group()
  boat.add(mesh(merge([
    part(box(5, .8, 2), 0xb5452e), part(box(5.2, .25, 2.2), 0xf4f1ea, { y: .8 }), part(box(.4, .3, 2), 0x6b4a2a, { y: .7 }),
    part(box(.25, .25, 4.2), 0x8a6a4a, { x: .2, y: 1.1 }),
    part(box(.9, 1.4, .9), 0xe9c35a, { x: -.4, y: 1 }), part(new THREE.SphereGeometry(.45, 8, 6), 0xf0c8a0, { x: -.4, y: 2.1 }),
  ]), MAT.vc))
  boat.visible = false
  scene.add(boat)

  // other things that go under with Hammars (the bar and its screen): sunk with the ground, gone once it is under
  const extras = []
  const setExtras = k => { for (const e of extras) { e.o.position.y = e.y - e.drop * (e.keep ? k : smooth(0, .85, k)); if (!e.keep) e.o.visible = k < 1 } }

  let on = false, k = 0, normAcc = 0
  const apply = () => {
    setGround(k); setItems(k); setExtras(k)
    paint(k > .45)
  }
  return {
    // now: no animation (loading a saved game, or a new game)
    set(v, now = false) {
      on = !!v
      if (now) { k = +on; apply(); geo?.computeVertexNormals() }
    },
    // on a ground drawn in chunks: the height of the ground at (x, z) (y0 as it is) with the sea as far up as it has come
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
      // away from it the ground as it would be without the hill (MAIN.hills: the one o stands on), sunk like the rest
      const hill = (L.map.hills ?? []).find(([x, z, r]) => Math.hypot(o.position.x - x, o.position.z - z) < r)
      const bump = (x, z) => { if (!hill) return 0; const d = Math.hypot(x - hill[0], z - hill[1]); return d < hill[2] ? hill[3] * (.5 + .5 * Math.cos(Math.PI * d / hill[2])) : 0 }
      const target = (x, z, y0) => {
        const hb = y0 - bump(x, z), low = lerp(hb, Math.min(hb, FLOOR), sinkW(x, z, hb))
        return lerp(ISLE, low, smooth(1, 2, e(x, z)))
      }
      isle = []
      // (on a ground in chunks: round it, the island's ground, the sinking further out included)
      isleAt = (x, z, y0) => Math.abs(x - mx) > 34 || Math.abs(z - mz) > 34 ? null : target(x, z, y0)
      for (let i = 0; i < (pos?.count ?? 0); i++) {
        const x = pos.getX(i), z = pos.getZ(i)
        if (Math.abs(x - mx) > 34 || Math.abs(z - mz) > 34) continue
        const y0 = pos.getY(i), y1 = target(x, z, y0)
        if (y1 < y0) isle.push([i, y0, y1])
      }
      extras.push({ o, y: o.position.y, drop: o.position.y - ISLE, keep: true }); setExtras(k)
    },
    // o sinks with Hammars
    add(o) { extras.push({ o, y: o.position.y, drop: Math.max(4, o.position.y - FLOOR) + 8 }); setExtras(k) },
    get on() { return on },
    // done: the water has finished rising
    get done() { return on && k >= 1 },
    update(t, dt, reduce, iceOn) {
      const to = +on
      if (k !== to) {
        // the sea takes its time: about 14 seconds
        k = reduce ? to : Math.max(0, Math.min(1, k + (on ? dt : -dt * 3) / 14))
        apply()
        normAcc += dt
        if (normAcc > .5 || k === to) { normAcc = 0; geo?.computeVertexNormals() }
        if (on && !reduce && Math.random() < dt * 10) {
          const a = Math.random() * 6.28, r = Math.random() * R * .6
          emit.puff(cx + Math.cos(a) * r, .3, cz + Math.sin(a) * r, { color: 0xe8f4f8, size: 1.6, grow: 4, life: 1.2, rise: 2, alpha: .8 })
        }
      }
      boat.visible = k > .9 && !iceOn
      if (boat.visible) {
        const bx = cx - 6 + Math.sin(t * .09) * 14, bz = cz + 4 + Math.cos(t * .07) * 10
        boat.position.set(bx, -.35 + Math.sin(t * 1.7) * .12, bz)
        boat.rotation.set(Math.sin(t * 1.3) * .05, t * .09, Math.sin(t * 1.1) * .06)
      }
    },
  }
}
