// Where everything bought stands on the map: one list in the save, S.things, of { id, kind, x, z, a, auto }.
// kind is a BUILD or PROJECTS id (game.js) or one added below, x and z are on the main map, a is the turn, and id is the
// thing's own number for good, however it is moved. auto: put there by the game and not by the player (a save from before
// things were placed, the simulator, a browser where the map fails), at its kind's first free spot in SPOTS.
// Whether a spot is free is the map's to say (world/placing.js); here it is only kept. No DOM, no three.js.

// What each kind is put on:
//   ground  anywhere there is room, w by d
//   field   a farm field: a tractor works the one it is put on
//   road    a road its fleet drives, or the railway (rail)
//   plot    its one place on the map, which the player presses to build there (SPOTS)
// A kind that isn't here (Lovisa's) has no place on this map.
const ground = (w, d) => ({ on: 'ground', w, d }), plot = { on: 'plot' }
export const KINDS = {
  traktor: { on: 'field' }, lastbil: { on: 'road' }, dumper: { on: 'road' }, buss: { on: 'road' }, tag: { on: 'rail' },
  grav: ground(13, 13), dc: ground(40, 28),
  p_press: ground(9, 7), p_turbo: ground(14, 10), p_kuvert: ground(14, 10), p_diesel: ground(12, 8), p_ensilage: ground(16, 10),
  p_kross: ground(14, 9), p_plog: ground(11, 8), p_kaffe: ground(6, 5), p_nattbuss: ground(9, 5), p_ville: ground(10, 7),
  p_hockey: ground(38, 24), p_benkku: ground(7, 7),
  p_krep1: ground(16, 16), p_krep2: ground(18, 16), p_krep3: ground(18, 16), p_krep4: ground(18, 18),
  p_arskort: ground(6, 5), p_kiosk: ground(7, 6), p_klickai: ground(8, 7), p_marbella: ground(22, 16), p_styrelse: ground(12, 9),
  p_lobby: ground(10, 8), p_bastu: ground(10, 8), p_val: ground(10, 4),
  grill: { ...ground(10, 8), village: true }, dunge: ground(14, 14), lekplats: ground(12, 9), // (what calms a village: game.js NICE)
  p_lastbil: plot, p_schakt: plot, p_buss: plot, p_biltema: plot, p_haxvag: plot, p_gupi: plot, p_krepst: plot, p_strom: plot,
  p_ostbanan: plot, p_googol: plot, p_pendel: plot, p_station: plot, p_godstag: plot, p_dubbel: plot, p_snabb: plot, p_lovisa: plot,
  p_air0: plot, p_air1: plot, p_air2: plot, p_air3: plot, p_air4: plot, p_flyg: plot, p_varme: plot, p_damm: plot, p_kylning: plot,
}
export const placeable = kind => !!KINDS[kind]

// The spots on the main map for what the player has not placed: [x, z, turn], the first free one taken. More of a kind than
// there are spots stand nowhere (data centres); vehicles share one.
const AIR = [539.8, -25.9], KREP = [2761.4, -119.3], STATION = [739.2, 701.9], HALL = [1700.5, 191.9]
const SHARED = new Set(['traktor', 'lastbil', 'dumper', 'buss', 'tag', 'grav'])
export const SPOTS = {
  traktor: [[840.9, 579.6]], lastbil: [[570.4, 1313.3]], dumper: [[-132.1, 1328.2]], grav: [[-132.1, 1328.2]], buss: [[916.3, 522.9]], tag: [STATION],
  dc: [[1054.06, 283.62, .3], [986.32, 155.9, -.2], [1057.78, 13.62, .5], [301.72, 1080.97, .1], [398.07, 1690.72, -.4], [83.13, 1437.66, .2], [2180.25, 342.94, -.1], [2616.05, 710.23, .4], [2203.44, 1203.21, -.3]],
  p_hockey: [[488.6, 284.1]], p_benkku: [[2024.1, 352, 2.09]],
  p_krep1: [[KREP[0] - 13, KREP[1] + 9, .35]], p_krep2: [[KREP[0] + 9, KREP[1] + 12, .35]], p_krep3: [[KREP[0] - 10, KREP[1] - 12, .35]], p_krep4: [[KREP[0] + 11, KREP[1] - 9, .35]],
  p_press: [[845, 614, 2.36]], p_turbo: [[810, 560, 1.57]], p_ensilage: [[864, 579, -.78]], p_kuvert: [[1600, 151, 3.14]], p_diesel: [[537, 1306, -1.31]], p_kross: [[-88, 1326, .79]],
  p_plog: [[532, 1284, -1.57]], p_kaffe: [[917, 540, 3.14]], p_nattbuss: [[950, 520, -1.31]], p_ville: [[968, 531, -1.04]], p_arskort: [[712, 703, -1.83]], p_kiosk: [[690, 690, .52]], p_klickai: [[827, 579, 1.83]],
  p_marbella: [[2672, -32, -1.57]], p_styrelse: [[2818, -143, -1.04]], p_lobby: [[1745, 170, 2.88]], p_bastu: [[940, 700, .26]], p_val: [[1682, 144, -2.35]],
  p_lastbil: [[570.4, 1313.3]], p_schakt: [[-132.1, 1328.2]], p_buss: [[916.3, 522.9]], p_biltema: [[1296.7, 466.2]], p_haxvag: [[1011.2, 102.3]], p_gupi: [[1525.6, 713.1]],
  p_krepst: [[2931.4, 127.8]], p_strom: [[1435.2, -50.4]], p_damm: [[1389.2, -45.5]], p_varme: [[1818.2, 400.1]], p_kylning: [[1054.1, 283.6]],
  p_ostbanan: [STATION], p_googol: [HALL], p_pendel: [STATION], p_station: [STATION], p_godstag: [STATION], p_dubbel: [STATION], p_snabb: [STATION], p_lovisa: [[1657.9, 330.1]],
  p_air0: [AIR], p_air1: [AIR], p_air2: [AIR], p_air3: [[AIR[0], AIR[1] + 63]], p_air4: [[AIR[0] + 68, AIR[1] + 60]], p_flyg: [AIR],
}

const near = (q, p) => Math.abs(q.x - p[0]) < 1 && Math.abs(q.z - p[1]) < 1
function spotFor(S, kind) {
  const all = SPOTS[kind]
  if (!all || SHARED.has(kind) || KINDS[kind].on === 'plot') return all?.[0] ?? null
  // (nor where the player has put something else)
  const size = k => KINDS[k]?.w ? Math.hypot(KINDS[k].w, KINDS[k].d) / 2 : 0
  return all.find(p => !S.things.some(t => t.kind === kind ? near(t, p) : !t.auto && size(t.kind) && Math.hypot(t.x - p[0], t.z - p[1]) < (size(t.kind) + size(kind)) * .85))
}
// at: { x, z, a }, where the player puts it, or none for its spot. → the thing, or null where it has none
export function put(S, kind, at = null, more = null) {
  const p = at ? [at.x, at.z, at.a] : spotFor(S, kind)
  if (!p) return null
  const t = { id: ++S.thingN, kind, x: p[0], z: p[1], a: p[2] || 0, ...more }
  if (!at) t.auto = true
  S.things.push(t)
  return t
}
export const thing = (S, id) => S.things.find(t => t.id === id) ?? null
// the kinds the player can move once they stand: not what has only one place, and not what has driven off
export const movable = kind => KINDS[kind]?.on === 'ground' || KINDS[kind]?.on === 'field'
export function move(S, id, at) {
  const t = thing(S, id)
  if (!t || !movable(t.kind)) return false
  t.x = at.x; t.z = at.z; t.a = at.a || 0; delete t.auto
  return true
}
export function take(S, id) {
  const i = S.things.findIndex(t => t.id === id)
  if (i < 0) return false
  S.things.splice(i, 1)
  return true
}
// The list brought in line with what is owned (S.own, S.done): what has no place gets its spot, and what is owned no more
// (a dump truck on its roof) goes, the last bought first. So does what the game no longer has
// (the headquarters in an old save).
// Called whenever the list is read, so it only counts until something differs.
const count = {}
export function settle(S) {
  if (S.things.some(t => !KINDS[t.kind])) S.things = S.things.filter(t => KINDS[t.kind])
  for (const k in count) count[k] = 0
  for (const t of S.things) count[t.kind] = (count[t.kind] || 0) + 1
  for (const kind in S.own) {
    if (!KINDS[kind]) continue
    let n = count[kind] || 0
    while (n > S.own[kind]) { S.things.splice(S.things.findLastIndex(t => t.kind === kind), 1); n-- }
    while (n < S.own[kind] && put(S, kind)) n++
  }
  for (const kind in S.done) if (S.done[kind] && KINDS[kind] && !count[kind]) put(S, kind)
}
// every thing that stands on the main map (for the villages' anger, and the map)
export function things(S) { settle(S); return S.things }
