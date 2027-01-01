// The villages' anger: pure rules, no DOM (game.js ticks it, src/world/protest.js shows it). Each village is as angry as what
// stands near it makes it, and calms down as that is moved or as something nice is put beside it. An angry one walks out
// and blocks a road for a while, and some of the income is lost on the way round.
// x and z are the main board's units (8 m each): where the map has the village's name (tests/villages.test.js).
export const VILLAGES = [
  { id: 'borga', n: 'Borgå', x: 1746, z: 323 },
  { id: 'tjusterby', n: 'Tjusterby', x: 937, z: 506 },
  { id: 'skoldvik', n: 'Sköldvik', x: 647, z: 1466 },
  { id: 'kullo', n: 'Kullo', x: 470, z: 969 },
  { id: 'aminsby', n: 'Åminsby', x: 875, z: 1011 },
  { id: 'hindhar', n: 'Hindhår', x: 488, z: 219 },
  { id: 'hammars', n: 'Hammars', x: 1598, z: 754 },
  { id: 'haiko', n: 'Haiko', x: 1452, z: 1002 },
  { id: 'tolkis', n: 'Tolkis', x: 1242, z: 1131 },
  { id: 'kroksnas', n: 'Kroksnäs', x: 1796, z: 1230 },
  { id: 'seitlax', n: 'Seitlax', x: 2360, z: 1289 },
  { id: 'kringelmalm', n: 'Kringelmalm', x: 313, z: 1838 },
  { id: 'orrby', n: 'Orrby', x: 1440, z: 1898 },
  { id: 'olstens', n: 'Ölstens', x: 1283, z: 660 },
  { id: 'gammelbacka', n: 'Gammelbacka', x: 1553, z: 605 },
  { id: 'hax', n: 'Hax', x: 936, z: 97 },
  { id: 'saxby', n: 'Saxby', x: 1352, z: -64 },
  { id: 'box', n: 'Box', x: -127, z: 1472 },
  { id: 'varberga', n: 'Vårberga', x: 2029, z: 403 },
  { id: 'kreppelby', n: 'Kreppelby', x: 2761, z: -119 },
]
const V = Object.fromEntries(VILLAGES.map(v => [v.id, v]))

// How much of a thing's nuisance (its ang) a village gets: all of it within NEAR, none from FAR. What calms reaches less far.
// The nuisances add up to a pressure p, which the anger (0–100) goes towards at PACE a second: 100 (1 − e^(−p / SOFT)), so
// the first things near a village are felt the most.
export const NEAR = 120, FAR = 450, CALM_NEAR = 80, CALM_FAR = 300, SOFT = 25, PACE = .8
// What happens once (an exposé, a party: bump) lifts or lowers it too, and is forgotten at FORGET a second
export const FORGET = .06
// From WATCH villagers stand by the road with signs. From PROTEST they block it, for BLOCK_T seconds or until they are down to
// CALM; then they rest REST seconds. At most BLOCKS roads at once. Each costs ROAD_COST of all income: everything takes the long way round.
export const WATCH = 20, PROTEST = 50, CALM = 35, BLOCK_T = 120, REST = 150, BLOCKS = 3, ROAD_COST = .05
// Going there and talking to them, once for each time they walk out
export const TALK = 15
// The villagers' tractors block the E18 from this much anger in Tjusterby, until it is BLOCKADE_GAP lower. Counts as two roads.
export const BLOCKADE = 80, BLOCKADE_GAP = 15
// A grill party: it lowers the anger of the village it is held in by GRILL, and by GRILL_WEAR of that the next time there
export const GRILL = 30, GRILL_WEAR = .65, GRILL_T = 60

export const freshVillages = () => Object.fromEntries(VILLAGES.map(v => [v.id, { a: 0, x: 0, block: 0, rest: 0, talked: false, grills: 0 }]))

const fall = (d, near, far) => d <= near ? 1 : d >= far ? 0 : (far - d) / (far - near)
// what one thing ({ x, z, ang }) does to a village: over 0 angers it, under 0 calms it
export const effect = (v, o) => o.ang * (o.ang > 0 ? fall(Math.hypot(o.x - v.x, o.z - v.z), NEAR, FAR) : fall(Math.hypot(o.x - v.x, o.z - v.z), CALM_NEAR, CALM_FAR))
// the anger the things standing round a village lead to
export function pressure(v, things) {
  let p = 0
  for (const o of things) if (o.ang) p += effect(v, o)
  return p <= 0 ? 0 : 100 * (1 - Math.exp(-p / SOFT))
}
// the village nearest a place, within reach of it, or null
export function villageAt(x, z, reach = FAR) {
  let best = null, bd = reach
  for (const v of VILLAGES) { const d = Math.hypot(v.x - x, v.z - z); if (d < bd) { bd = d; best = v } }
  return best
}
// which kinds of things near a village anger it, the worst first: [kind, how much]
export function causes(id, things) {
  const by = new Map()
  for (const o of things) { const e = o.ang > 0 ? effect(V[id], o) : 0; if (e > 0) by.set(o.kind, (by.get(o.kind) ?? 0) + e) }
  return [...by].sort((a, b) => b[1] - a[1])
}

const clamp = v => Math.max(0, Math.min(100, v))
export const anger = (S, id) => S.villages[id].a
// the angriest village: { id, n, a }
export function angriest(S) {
  let best = VILLAGES[0]
  for (const v of VILLAGES) if (S.villages[v.id].a > S.villages[best.id].a) best = v
  return { id: best.id, n: best.n, a: S.villages[best.id].a }
}
// something that happens once: v more anger (or less) in one village, or in all of them without an id
export function bump(S, v, id) {
  for (const k of id ? [id] : Object.keys(S.villages)) {
    const q = S.villages[k], was = q.a
    q.a = clamp(q.a + v); q.x += q.a - was
  }
}
export const blocking = S => VILLAGES.filter(v => S.villages[v.id].block > 0).map(v => v.id)
// what is left of the income while roads are blocked
export const roadFactor = S => 1 - ROAD_COST * (blocking(S).length + (S.blockade ? 2 : 0))

// One step of time. things: what stands on the map ([{ kind, x, z, ang }]). gone: a village with nobody left in it. Returns what happened: { out: [ids that walked
// out], home: [ids that went home], blockade: true or false when the tractors came or left }
export function villageStep(S, dt, things, gone = null) {
  const out = {}
  let n = blocking(S).length
  for (const v of VILLAGES) {
    if (v.id === gone) continue
    const q = S.villages[v.id]
    q.x = q.x > 0 ? Math.max(0, q.x - FORGET * dt) : Math.min(0, q.x + FORGET * dt)
    const to = clamp(pressure(v, things) + q.x)
    q.a = to > q.a ? Math.min(to, q.a + PACE * dt) : Math.max(to, q.a - PACE * dt)
    if (q.block > 0) {
      q.block -= dt
      if (q.block <= 0 || q.a < CALM) { q.block = 0; q.rest = REST; n--; (out.home ??= []).push(v.id) }
    } else if (q.rest > 0) q.rest = Math.max(0, q.rest - dt)
    else if (q.a >= PROTEST && n < BLOCKS) { q.block = BLOCK_T; q.talked = false; n++; (out.out ??= []).push(v.id) }
  }
  const t = S.villages.tjusterby.a
  if (!S.blockade && t >= BLOCKADE) S.blockade = out.blockade = true
  else if (S.blockade && t < BLOCKADE - BLOCKADE_GAP) S.blockade = out.blockade = false
  return out
}
// the player has gone to a road block and talks with them
export const canTalk = (S, id) => S.villages[id].block > 0 && !S.villages[id].talked
export function talk(S, id) {
  if (!canTalk(S, id)) return false
  S.villages[id].talked = true
  bump(S, -TALK, id)
  return true
}
// how much a grill party held in a village now would calm it
export const grillGain = (S, id) => Math.round(GRILL * GRILL_WEAR ** S.villages[id].grills)
