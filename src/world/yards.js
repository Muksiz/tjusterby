// What stands round the houses: hedges and fences along the plots' edges, apple trees and sheds behind them. Worked out
// house by house, the same every time, only for those the camera comes near (yardmesh.js draws them). The kind of edge
// follows the house's design, so a street, whose houses are mostly alike (scripts/worldmap/districts.js), has one kind.
// No DOM, no three.js.
import { rng, offWalls } from './geo.js'
import { lotOf } from './board.js'
import { shapeD, rectAt } from './stands.js'

// (a piece of edge is SEG long, along its local x)
export const SEG = 2
export const THINGS = ['hedge', 'picket', 'plank', 'rail', 'apple', 'shed']
const EDGE = {}
const edge = (kind, ...styles) => { for (const s of styles) EDGE[s] = kind }
edge('picket', 'jugend', 'spetsvilla', 'veranda', 'mansard', 'empire', 'tradgard')
edge('hedge', 'frontman', 'egnahem', 'gambrel', 'bungalow', 'atrium', 'sax', 'lhouse', 'parhus', 'radhus', 'kedja', 'house')
edge('plank', 'funkis', 'nordic', 'solhus', 'pulpet', 'rundhus')
edge('rail', 'stuga', 'torp', 'allmoge', 'parstuga', 'herrgard', 'red')
export const edgeOf = h => EDGE[h.style ?? h.kind] ?? null
// the share of the houses with an edge at all, and with a shed
const EDGED = .8, SHED = .3
// the room round the house inside its edge [sides, front, back]: among neighbours, and on its own
const CLOSE = [2, 1.2, 3.4], OPEN = [4.5, 4, 6.5]
// a house with no other this near is on its own
const ALONE = 17

// the houses by place: near(x, z, r, out) fills out with those whose middle is within r
export function yardGrid(houses, C = 32) {
  const cells = new Map(), key = (i, j) => i * 100003 + j
  for (const h of houses) { const k = key(Math.floor(h.x / C), Math.floor(h.z / C)), c = cells.get(k); if (c) c.push(h); else cells.set(k, [h]) }
  return {
    near(x, z, r, out = []) {
      out.length = 0
      for (let i = Math.floor((x - r) / C); i <= Math.floor((x + r) / C); i++) for (let j = Math.floor((z - r) / C); j <= Math.floor((z + r) / C); j++) {
        const c = cells.get(key(i, j))
        if (c) for (const h of c) if ((h.x - x) ** 2 + (h.z - z) ** 2 < r * r) out.push(h)
      }
      return out
    },
  }
}

const NONE = () => []
// (what stands clear of the porches and steps, and an apple tree's crown of the eaves: how far)
const JUT_CLEAR = .4, CROWN = 1.15, EAVES = .6
// What stands round house h: a flat list of [thing (its place in THINGS), x, z, turn, size]. others: the houses about it
// (itself among them or not); free(x, z): no road, lane, water or anything else but houses there; juts(h): what stands
// out from a house's walls at the ground (porches, decks), as stands.js shapes, and the way in to each of its doors
// (way: true), which only its own edge keeps open
export function planYard(h, others, free, juts = NONE) {
  const kind = edgeOf(h), out = [], lot = lotOf(h)
  if (!kind) return out
  const r = rng(1 + (Math.imul(Math.round(lot[0] * 100), 73856093) ^ Math.imul(Math.round(lot[1] * 100), 19349663)) >>> 1)
  r(); r()
  const about = others.filter(o => o !== h), yard = Math.hypot(h.w, h.d) / 2 + OPEN[2] + 2
  const jut = [...juts(h), ...about.flatMap(o => juts(o)).filter(j => !j.way)].filter(j => shapeD(j, h.x, h.z) < yard)
  const doors = jut.some(j => j.way)
  const alone = about.every(o => Math.hypot(o.x - h.x, o.z - h.z) > ALONE)
  const [side, front, back] = alone ? OPEN : CLOSE
  const c = Math.cos(h.a), s = Math.sin(h.a), at = (u, v) => [h.x + u * c + v * s, h.z - u * s + v * c]
  // (nearer this house than any other, so two plots' edges don't cross, and clear of them all)
  const mine = (x, z, pad) => {
    if (!free(x, z)) return false
    const own = offWalls(h, x, z)
    if (own < pad) return false
    for (const j of jut) if (shapeD(j, x, z) < Math.max(JUT_CLEAR, pad - EAVES)) return false
    for (const o of about) if (offWalls(o, x, z) < Math.max(pad, own * .9)) return false
    return true
  }
  const U = h.w / 2 + side, F = h.d / 2 + front, B = -h.d / 2 - back
  if (r() < EDGED) {
    const thing = THINGS.indexOf(kind)
    const run = (u0, v0, u1, v1, turn, gap) => {
      const len = Math.hypot(u1 - u0, v1 - v0), n = Math.max(1, Math.round(len / SEG))
      for (let i = 0; i < n; i++) {
        const t = (i + .5) / n, u = u0 + (u1 - u0) * t, v = v0 + (v1 - v0) * t
        // (the way in to the door)
        if (gap && !doors && Math.abs(u) < 1.7) continue
        const du = (u1 - u0) / n / 2, dv = (v1 - v0) / n / 2
        if (![-1, -.5, 0, .5, 1].every(k => mine(...at(u + du * k, v + dv * k), .35))) continue
        out.push([thing, ...at(u, v), h.a + turn, len / n / SEG])
      }
    }
    run(-U, F, U, F, 0, true)
    run(-U, B, U, B, 0)
    run(-U, B, -U, F, Math.PI / 2)
    run(U, B, U, F, Math.PI / 2)
  }
  const clear = (u, v, pad) => [[0, 0], [pad, 0], [-pad, 0], [0, pad], [0, -pad]].every(([a, b]) => mine(...at(u + a, v + b), .3))
  const spots = []
  if (r() < SHED) {
    const u = (r() < .5 ? -1 : 1) * (U - 1.9), v = B + 1.5
    if (clear(u, v, 1.4)) { out.push([THINGS.indexOf('shed'), ...at(u, v), h.a, r.range(.9, 1.1)]); spots.push([u, v]) }
  }
  for (let n = r.int(0, alone ? 4 : 2); n > 0; n--) {
    const u = r.range(-U + 1.2, U - 1.2), v = r.range(B + 1, -h.d / 2 - 1.4), size = r.range(.8, 1.2)
    if (spots.some(p => Math.hypot(p[0] - u, p[1] - v) < 2.6) || !mine(...at(u, v), CROWN * size + EAVES) || !clear(u, v, 1.1)) continue
    out.push([THINGS.indexOf('apple'), ...at(u, v), r() * 6.28, size]); spots.push([u, v])
  }
  return out
}

// The yards of houses, each planned when first asked for (planYard; all: whatever stands there, the garages too):
// plan(h), its things; free(x, z, pad): no hedge, fence, shed or apple trunk within pad of (x, z), for the grass;
// forget(h): its ground has changed, plan it again
const LOT = 8, APPLES = 16, APPLE = THINGS.indexOf('apple')
const HALF = { hedge: [SEG / 2, .31], shed: [1.35, 1.25], apple: [.15, .15] }, FENCE = [SEG / 2, .06]
export function yardPlans(houses, { all = houses, free, juts = NONE }) {
  let own = yardGrid(houses), every = yardGrid(all)
  const plans = new Map(), lots = new Map(), about = [], near = []
  let version = 0
  // (as far as a yard reaches from the middle of the biggest house)
  const reachOf = () => houses.reduce((m, h) => edgeOf(h) ? Math.max(m, Math.hypot(h.w / 2 + OPEN[0], h.d / 2 + OPEN[2])) : m, 0) + SEG
  let reach = reachOf()
  const plan = h => {
    let p = plans.get(h)
    if (!p) plans.set(h, p = planYard(h, every.near(h.x, h.z, 34, about), free, juts))
    return p
  }
  function lotAt(i, j) {
    const k = i * 100003 + j, x = (i + .5) * LOT, z = (j + .5) * LOT
    let l = lots.get(k)
    if (l) return l
    l = []
    for (const h of own.near(x, z, reach + LOT, near)) for (const [t, tx, tz, a, size] of plan(h)) {
      if (Math.abs(tx - x) > LOT || Math.abs(tz - z) > LOT) continue
      const [hw, hd] = HALF[THINGS[t]] ?? FENCE, whole = t >= THINGS.indexOf('apple') ? size : 1
      l.push(rectAt(tx, tz, a, [-hw * size, hw * size, -hd * whole, hd * whole]))
    }
    lots.set(k, l)
    return l
  }
  return {
    get own() { return own }, plans, plan,
    free(x, z, pad) {
      const l = lotAt(Math.floor(x / LOT), Math.floor(z / LOT))
      for (let i = 0; i < l.length; i++) if (shapeD(l[i], x, z) < pad) return false
      return true
    },
    // the apple trees' trunks, for what bumps into them (trunks.js), a small square at a time: only the yards round it
    // are planned, and near the camera they are already
    trunkSource: {
      size: APPLES,
      get version() { return version },
      treesOf(ci, cj) {
        const out = [], x = (ci + .5) * APPLES, z = (cj + .5) * APPLES
        for (const h of own.near(x, z, reach + APPLES, near)) for (const [t, tx, tz, , size] of plan(h))
          if (t === APPLE && Math.floor(tx / APPLES) === ci && Math.floor(tz / APPLES) === cj) out.push({ x: tx, z: tz, r: HALF.apple[0] * size })
        return out
      },
    },
    forget(h) { plans.delete(h); lots.clear(); version++ },
    // the houses moved, or others stand there (the same two lists, changed): the yards near them are left to forget
    houses() {
      own = yardGrid(houses); every = yardGrid(all); reach = reachOf()
      const here = new Set(houses)
      for (const h of plans.keys()) if (!here.has(h)) plans.delete(h)
      lots.clear(); version++
    },
  }
}
