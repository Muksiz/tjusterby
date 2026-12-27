// The forest on the airport's plot, the boats and the gulls, and how they move: the models themselves are in src/assets/.
import { beachGoods } from './beachgoods.js'
import { beachThings, beachHut } from '../assets/nature/beach.js'
import { planCanoes, canoeAt } from './canoes.js'
import { canoe } from '../assets/people/canoe.js'
import * as THREE from 'three/webgpu'
import { standardMat, inViewZ } from './material.js'
import { BOARD, rng, smooth, clamp, inPoly } from './geo.js'
import { cyl, instanced } from './kit.js'
import { CHUNK } from './lod.js'
import { crownGeos, crownMat, LEAVES, trunkGeo, TRUNK_H, TRUNK_R, BARK, wind } from '../assets/nature/tree.js'
import { sailboat, HULLS } from '../assets/nature/sailboat.js'
import { motorboat } from '../assets/nature/motorboat.js'
import { gullFlock, wingPose, GULL_SCALE } from '../assets/nature/gull.js'

export { wind }

// no two trees closer than TREE_GAP, trunk to trunk: room(x, z) tests a spot against those taken, take(t) takes one
export const TREE_GAP = 3
function spacing(gap = TREE_GAP) {
  const grid = new Map(), key = (i, j) => i * 100003 + j
  return {
    room(x, z) {
      const i = Math.floor(x / gap), j = Math.floor(z / gap)
      for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) for (const t of grid.get(key(a, b)) ?? []) if (Math.hypot(t.x - x, t.z - z) < gap) return false
      return true
    },
    take(t) { const k = key(Math.floor(t.x / gap), Math.floor(t.z / gap)); if (!grid.has(k)) grid.set(k, []); grid.get(k).push(t); return t },
  }
}

const _o = new THREE.Object3D(), _c = new THREE.Color()

// Where the felled forest's log piles lie on the plot (at(u, v): its world point, within u0..u1, v0..v1): up to n of them,
// [x, z, a] (the logs lie along logDir(a)), each all its length clear of the roads, the
// small roads and the water, and none on another. r: the random numbers
export const LOG = { len: 7, half: 1.35, gap: 2.5 }
// (as an instance turned rx PI / 2, rz PI / 2 - a points: instanced's logs below)
export const logDir = a => [-Math.cos(a), Math.sin(a)]
export function logPiles(L, plot, r, n = 14) {
  const out = []
  for (let i = 0; i < n * 20 && out.length < n; i++) {
    const [x, z] = plot.at(r.range(plot.u0 + 10, plot.u1 - 10), r.range(plot.v0 + 10, plot.v1 - 10)), a = r() * 3, [dx, dz] = logDir(a)
    if (out.some(p => Math.hypot(p[0] - x, p[1] - z) < LOG.len + 3)) continue
    let ok = true
    for (let t = -LOG.len / 2; t <= LOG.len / 2 && ok; t++) {
      const px = x + dx * t, pz = z + dz * t
      ok = Math.min(L.roadD(px, pz), L.laneD?.(px, pz) ?? 99) > LOG.half + LOG.gap && !L.isWater(px, pz)
    }
    if (ok) out.push([x, z, a])
  }
  return out
}

// The forest round Hindhår, and on the airport plot (where L.builtUp keeps the ordinary forest out) standing until
// the first airport step (p_air0) fells it. setCut(p): p from 0 (standing) to 1 (all felled), each tree in turn tips over and
// is gone, leaving a stump; the stumps and log piles stay until the earthworks (hide()).
// polys: the whole forest round Hindhår; only the trees on the plot (plot.local gives runway coordinates) are felled.
// others: the trees already planted round it, to keep clear of
export function buildAirForest(L, scene, plot, polys, others = []) {
  const r = rng(61), trees = [], gap = spacing()
  for (const t of others) gap.take(t)
  const onPlot = (x, z) => { const [u, v] = plot.local(x, z); return u >= plot.u0 && u <= plot.u1 && v >= plot.v0 && v <= plot.v1 }
  const xs = polys.flat().map(p => p[0]), zs = polys.flat().map(p => p[1])
  for (let x0 = Math.min(...xs); x0 <= Math.max(...xs); x0 += 5.2) for (let z0 = Math.min(...zs); z0 <= Math.max(...zs); z0 += 5.2) {
    const x = x0 + r.range(-2, 2), z = z0 + r.range(-2, 2), p = onPlot(x, z)
    if (!(p || polys.some(P => inPoly(x, z, P)))) continue
    if (L.roadD(x, z) < 4 || L.isWater(x, z) || r() < .1 || x < BOARD.x0 + 3 || z < BOARD.z0 + 3 || (!p && L.haulD(x, z) < 9)) continue
    if (!p && (L.inField(x, z) || L.keepOut(x, z, 3) || L.railD(x, z) < 9 || L.riverD(x, z) < 8 || (L.builtUp(x, z) && !L.nearSite(x, z)))) continue
    const t = r(), kind = t < .55 ? 0 : t < .8 ? 1 : 2, [u] = plot.local(x, z)
    // order: when in the felling it falls (west to east across the plot); the rest never does
    const t2 = { x, z, kind, s: r.range(.75, 1.25), a: r() * 6.3, fall: r() * 6.3, order: p ? (u - plot.u0) / (plot.u1 - plot.u0) * .7 + r() * .3 : 9, y: L.height(x, z) - .2 }
    if (gap.room(x, z)) trees.push(gap.take(t2))
  }
  const geos = crownGeos(), pal = LEAVES.map(p => p.slice(0, 3)), trunkH = TRUNK_H, trunkR = TRUNK_R
  const g = new THREE.Group(), byKind = [[], [], []]
  for (const t of trees) byKind[t.kind].push(t)
  const ims = byKind.map((list, k) => {
    const im = new THREE.InstancedMesh(geos[k], crownMat(), Math.max(1, list.length))
    list.forEach((t, i) => im.setColorAt(i, _c.setHex(r.pick(pal[k]))))
    im.castShadow = im.receiveShadow = true; g.add(im); return im
  })
  const trunks = new THREE.InstancedMesh(trunkGeo(), standardMat({ roughness: 1, vertexColors: true }), trees.length)
  trees.forEach((t, i) => trunks.setColorAt(i, _c.setHex(BARK[t.kind])))
  trunks.castShadow = true; g.add(trunks)
  // stumps, and log piles here and there
  const stumps = [], logs = [], piles = logPiles(L, plot, r)
  // (no stump sticks up through a pile)
  const under = t => piles.some(([x, z, a]) => { const [dx, dz] = logDir(a), u = t.x - x, v = t.z - z; return Math.abs(u * dx + v * dz) < LOG.len / 2 + .5 && Math.abs(u * dz - v * dx) < LOG.half + .5 })
  for (const t of trees) if (t.order < 9 && !under(t)) stumps.push({ x: t.x, y: t.y + .1, z: t.z, sx: trunkR[t.kind] * t.s * 1.3, sy: .7, sz: trunkR[t.kind] * t.s * 1.3, color: 0xb08a5c })
  for (const [x, z, a] of piles) {
    // (side by side, square to the way they lie)
    const y = L.height(x, z), [dx, dz] = logDir(a)
    for (let k = 0; k < 6; k++) logs.push({ x: x + dz * ((k % 3) - 1) * .9, y: y + .45 + Math.floor(k / 3) * .8, z: z - dx * ((k % 3) - 1) * .9, rx: Math.PI / 2, rz: -a + Math.PI / 2, sx: .45, sy: 7, sz: .45, color: r.pick([0x8a6a48, 0x9b7650, 0x7a5c3e]) })
  }
  const rest = new THREE.Group()
  const logM = instanced(new THREE.CylinderGeometry(1, 1, 1, 7), standardMat({ roughness: 1 }), logs)
  rest.add(instanced(cyl(1, 1, 1, 7), standardMat({ roughness: 1 }), stumps), logM)
  rest.visible = false
  scene.add(g, rest)
  const idx = byKind.map(list => list.map(t => trees.indexOf(t)))
  let cut = -1
  function setCut(p) {
    if (p === cut) return
    cut = p
    byKind.forEach((list, k) => list.forEach((t, i) => {
      // this tree's own fall: it tips over in the felling direction, then lies there a moment and is gone
      const f = clamp((p - t.order * .85) / .15, 0, 1), tip = smooth(0, .6, f) * 1.5, gone = f >= 1
      _o.position.set(t.x, t.y, t.z)
      _o.rotation.set(Math.sin(t.fall) * tip, t.a, Math.cos(t.fall) * tip)
      const s = gone ? 0 : t.s
      _o.scale.set(s, s, s); _o.updateMatrix(); ims[k].setMatrixAt(i, _o.matrix)
      const j = idx[k][i]
      _o.position.set(t.x, t.y - .1, t.z)
      _o.scale.set(gone ? 0 : trunkR[k] * t.s, trunkH[k] * t.s + .3, gone ? 0 : trunkR[k] * t.s); _o.updateMatrix(); trunks.setMatrixAt(j, _o.matrix)
    }))
    ims.forEach(im => { im.instanceMatrix.needsUpdate = true; im.computeBoundingSphere() })
    trunks.instanceMatrix.needsUpdate = true; trunks.computeBoundingSphere()
    rest.visible = p > 0
    // (the logs piled once every tree is down: they would lie across the ones still standing)
    logM.visible = p >= 1
  }
  setCut(0)
  // the trees on the plot by square, for what bumps into them (trunks.js), and whether one still stands (setCut)
  const squares = Map.groupBy(trees, t => Math.floor(t.x / CHUNK) + ',' + Math.floor(t.z / CHUNK)), NONE = []
  const trunkSource = { size: CHUNK, version: 0, treesOf: (ci, cj) => squares.get(ci + ',' + cj) ?? NONE, stands: t => cut <= t.order * .85 }
  // hide: the earthworks have begun (the felled trees are long gone, the stumps and log piles too)
  return { trees, trunkSource, setCut, hide(on) { rest.visible = !on && cut > 0 }, get cut() { return cut } }
}

// ---------- boats ----------
// z0: the northmost the boats sail (the board's fjords and sea, not the river through Borgå); n: how many at most
export function buildBoats(L, scene, { z0 = 200, n = 11 } = {}) {
  const r = rng(77), boats = []
  // find loops that stay in deep enough water
  // loops in open water: the fjords and the sea in the south
  const tries = []
  for (let i = 0; i < 600 * Math.ceil(n / 11) && tries.length < 30 * Math.ceil(n / 11); i++) {
    const x = r.range(BOARD.x0 + 40, BOARD.x1 - 40), z = r.range(z0, BOARD.z1 - 30)
    if (L.sdf(x, z) < -20 && tries.every(([px, pz]) => Math.hypot(px - x, pz - z) > 70)) tries.push([x, z])
  }
  for (const [cx, cz] of tries) {
    if (boats.length >= n) break
    const rx = r.range(18, 40), rz = r.range(10, 26), rot = r() * 3
    let ok = true
    for (let a = 0; a < 6.28; a += .3) {
      const x = cx + Math.cos(a) * rx * Math.cos(rot) - Math.sin(a) * rz * Math.sin(rot), z = cz + Math.cos(a) * rx * Math.sin(rot) + Math.sin(a) * rz * Math.cos(rot)
      if (L.sdf(x, z) > -8 || L.nearSite?.(x, z, 8) || x < BOARD.x0 + 8 || x > BOARD.x1 - 8 || z > BOARD.z1 - 8) { ok = false; break }
    }
    if (!ok) continue
    const sail = boats.length % 3 !== 2
    const obj = sail ? sailboat(r.pick(HULLS)) : motorboat()
    obj.userData.kind = sail ? 'segelbåt' : 'motorbåt'
    scene.add(obj)
    boats.push({ obj, cx, cz, rx, rz, rot, w: r.range(.025, .05) * (r() < .5 ? -1 : 1), ph: r() * 6, sail })
  }
  // wake sprites are skipped; a gentle bob is enough at this scale
  const p = new THREE.Vector3()
  const update = t => {
    for (const b of boats) {
      const a = b.ph + t * b.w, c = Math.cos(b.rot), s = Math.sin(b.rot)
      const u = Math.cos(a) * b.rx, v = Math.sin(a) * b.rz
      const du = -Math.sin(a) * b.rx * Math.sign(b.w), dv = Math.cos(a) * b.rz * Math.sign(b.w)
      p.set(b.cx + u * c - v * s, Math.sin(t * 1.3 + b.ph) * .15, b.cz + u * s + v * c)
      b.obj.position.copy(p)
      const dx = du * c - dv * s, dz = du * s + dv * c
      b.obj.rotation.set((b.sail ? .12 : 0) * Math.sign(b.w) + Math.sin(t * 1.1 + b.ph) * .04, -Math.atan2(dz, dx), Math.sin(t * .9 + b.ph) * .03, 'YXZ')
    }
  }
  update.objects = boats.map(b => b.obj)
  return update
}

// ---------- canoes (canoes.js plans them) ----------
// update(t, out): t the clock (s); out: whether it is a summer day
export function buildCanoes(L, scene, { water, waterY, free }) {
  const canoes = planCanoes(BOARD, { water, waterY, free }).map((plan, i) => {
    const obj = canoe(i, plan.two)
    obj.userData.kind = 'kanot'
    obj.visible = false
    scene.add(obj)
    return { plan, obj }
  })
  const update = (t, out) => {
    for (const { plan, obj } of canoes) {
      obj.visible = out
      if (!obj.visible) continue
      const [x, z, dx, dz] = canoeAt(plan, plan.ph + t * plan.w), k = Math.sign(plan.w)
      obj.position.set(x, waterY(x, z) + Math.sin(t * 1.7 + plan.ph) * .02, z)
      obj.rotation.set(Math.sin(t * 2.2 + plan.ph) * .04, -Math.atan2(dz * k, dx * k), 0, 'YXZ')
      // (the blades go back and dip, then forward through the air)
      obj.userData.paddles.forEach((p, i) => {
        const a = t * 2.2 + plan.ph + i * .3
        p.rotation.set(0, 0, Math.sin(a) * .5)
        p.position.y = .6 + Math.max(0, Math.cos(a)) * .14
      })
    }
  }
  update.objects = canoes.map(c => c.obj)
  return update
}

// ---------- the beaches (the map's places.json: beachgoods.js) ----------
// update(out): whether it is a summer day, when the parasols, towels and bathers are out; the huts stand all year
export function buildBeaches(L, scene, beaches, water) {
  const days = beachGoods(beaches, water).map((b, i) => {
    const [x, z] = b.hut
    scene.add(beachHut(b.hut, beaches[i].a, L.height(x, z), i))
    const things = beachThings(b.goods, L.height)
    things.name = 'beach things'
    things.visible = false
    scene.add(things)
    return things
  })
  return out => { for (const m of days) m.visible = out }
}

// ---------- gulls ----------
// at(x, z): where the board's (x, z) is on the map shown (land.js oldAt)
// (all of them one flock of instanced meshes, assets/nature/gull.js gullFlock: five draw calls however many there are)
// update(t, night, still, dark): t the clock (s), night 0..1. The gulls sleep at night: at dusk they glide down one after another,
// still circling, to the ground or the water (ground(x, z), the land's height there), where they are gone from sight, and
// at dawn they rise again. It takes SETTLE s; still (reduced motion) hides and shows them at once and moves nothing
// dark(x, z): whether the map isn't open there (unseen.js): a gull over it is gone like one asleep, until it circles out again
// update.proxies: an empty object per gull that flies with it (userData.kind 'mås'), for the camera to follow (not visible while
// it sleeps or is over the dark, which ends the following);
// update.near(x, y, camera, rect): the proxy of the gull drawn nearest the screen point (x, y), within NEAR_PX, or null
// (never one asleep or over the dark)
export const GULLS = 14, NEAR_PX = 24, SETTLE = 14
const _s = new THREE.Vector3(), REST = { arm: 0, hand: 0 }
export function buildGulls(scene, at = (x, z) => [x, z], ground = () => 0) {
  const r = rng(5), gulls = [], flock = gullFlock(GULLS), o = new THREE.Object3D()
  const proxies = Array.from({ length: GULLS }, () => { const p = new THREE.Object3D(); p.userData.kind = 'mås'; flock.group.add(p); return p })
  scene.add(flock.group)
  for (let i = 0; i < GULLS; i++) {
    const [cx, cz] = at(r.range(330, 1000), r.range(380, 840))
    gulls.push({ cx, cz, rad: r.range(30, 90), y: r.range(26, 60), w: r.range(.12, .25) * (r() < .5 ? -1 : 1), ph: r() * 6 })
  }
  // asleep: how far the flock has settled, 0 all flying .. 1 all asleep; each gull goes down in its own half of that
  let asleep = 0, last = null, slept = false
  const gone = i => { proxies[i].visible = false; o.scale.setScalar(0); o.updateMatrix(); flock.set(i, o.matrix, REST) }
  function update(t, night = 0, still = false, dark = null) {
    const to = night > .5 ? 1 : 0
    if (still) t = 0
    // (the first time, and after a long time away, they are where they should be)
    if (still || last == null) asleep = to
    else asleep = clamp(asleep + Math.sign(to - asleep) * Math.max(0, t - last) / SETTLE, 0, 1)
    last = t
    // (all night nothing of them changes)
    if (asleep === 1 && slept) return
    slept = asleep === 1
    for (const m of Object.values(flock.meshes)) m.visible = asleep < 1
    gulls.forEach((k, i) => {
      const s01 = clamp(asleep * 2 - i / (GULLS - 1), 0, 1), down = s01 * s01 * (3 - 2 * s01)
      if (s01 === 1) return gone(i)
      const a = k.ph + t * k.w, pose = wingPose(t, k.ph)
      // (each wingbeat lifts the body a little; banked into the circle, a little less while it flaps)
      o.position.set(k.cx + Math.cos(a) * k.rad, k.y + Math.sin(t * .5 + k.ph) * 3 - pose.arm * .25 * pose.flap, k.cz + Math.sin(a) * k.rad)
      if (dark?.(o.position.x, o.position.z)) return gone(i)
      proxies[i].visible = true
      if (down) o.position.y += (Math.max(0, ground(o.position.x, o.position.z)) + .5 - o.position.y) * down
      const s = Math.sign(k.w)
      o.rotation.set(s * (.3 - .1 * pose.flap), -Math.atan2(Math.cos(a) * s, -Math.sin(a) * s), 0, 'YXZ')
      // (the last of the way down it goes out of sight)
      o.scale.setScalar(GULL_SCALE * Math.min(1, (1 - down) / .06))
      o.updateMatrix()
      flock.set(i, o.matrix, pose)
      proxies[i].position.copy(o.position)
    })
    flock.done()
  }
  function near(x, y, camera, rect) {
    let best = null, bd = NEAR_PX
    for (const p of proxies) {
      if (!p.visible) continue
      _s.copy(p.position).project(camera)
      if (!inViewZ(_s.z, camera)) continue
      const d = Math.hypot(rect.left + (_s.x + 1) / 2 * rect.width - x, rect.top + (1 - _s.y) / 2 * rect.height - y)
      if (d < bd) { bd = d; best = p }
    }
    return best
  }
  update(0)
  last = null
  return Object.assign(update, { flock, proxies, near })
}
