// DRAFT (not for main): Borgå's centre closer to the real town plan. ?stad=a|b|c picks a proposal; none: as it is today.
// The real grid stands square in one frame: u along Mannerheimgatan (east), v towards the south-east down the river, from
// where Fredsgatan meets Mannerheimgatan. All positions from OpenStreetMap measured in it (units, 8 m each).
import { SIGHTS } from './sights.js'
import { MARKET, STRANDBODAR } from './props.js'
import { KIND as LANE, KINDS as LANES } from './lanes.js'
import { HOME_STYLES } from './homeStylesRef.js'
import { PITCHES, PLANTERS, BENCHES, LAMPS, FLAGS, BINS, CAFE, KIOSK, RACK, HALF } from './marketplan.js'

const q = typeof location === 'undefined' ? globalThis.__stad : new URLSearchParams(location.search).get('stad')
export const CITY = ['a', 'b', 'c'].includes(q) ? q : null

const O = [1759, 318.2], C = .899, S = .437
export const A0 = .4523
export const xz = (u, v) => [O[0] + u * C + v * S, O[1] - u * S + v * C]
export const uv = (x, z) => [(x - O[0]) * C - (z - O[1]) * S, (x - O[0]) * S + (z - O[1]) * C]
// turns: which way a front looks
const SOUTH = A0, NORTH = A0 + Math.PI, EAST = A0 + Math.PI / 2, WEST = A0 - Math.PI / 2
const inBox = (p, b) => p[0] >= b[0] && p[0] <= b[1] && p[1] >= b[2] && p[1] <= b[3]

// where the draft takes over the map's own houses and small streets: [u0, u1, v0, v1]
const AREAS = CITY && {
  a: [[-36, 25, 1, 53], [25, 59, 20, 51], [43, 56, 56, 74], [-94, -62, 1, 50], [-84, -66, 52, 80]],
  b: [[-36, 79, 1, 53], [43, 56, 56, 74], [-36, 58, 53, 104], [-94, -62, 1, 50], [-84, -66, 52, 80]],
  c: [[-36, 59, 1, 53], [43, 56, 56, 74], [-36, 41, 53, 104], [-94, -62, 1, 50], [-84, -66, 52, 80]],
}[CITY]
import PLAN from './cityplan.json'
const NASE = (x, z) => x > 1636 && x < 1706 && z > 300 && z < 345
const mine = (x, z) => AREAS.some(b => inBox(uv(x, z), b)) || (CITY === 'b' && inPoly(x, z, OUTLINE) && !oldTown(x, z) && !centre(x, z) && !NASE(x, z))
export const southOfOld = (x, z) => !!CITY && uv(x, z)[1] > 1

// ---------- the districts round the centre (cityplan.json, made by scripts/citygen.js) ----------
// the ground marked for the rework
export const OUTLINE = [[1546, 214], [1638, 113], [1680, 64], [1746, 41], [1806, 34], [1871, 98], [1946, 118], [2001, 223], [2075, 357], [2096, 421], [2098, 459], [2048, 500], [1976, 538], [1870, 571], [1759, 633], [1712, 680], [1667, 717], [1612, 738], [1482, 654], [1465, 531], [1437, 446], [1473, 414], [1461, 359], [1488, 289]]
export const centre = (x, z) => { const p = uv(x, z); return inBox(p, [-36, 79, -4, 54]) || inBox(p, [-36, 43.5, 53, 105.5]) || inBox(p, [43, 56, 55, 74]) || inBox(p, [-94, -56, -2, 50]) || inBox(p, [-84, -60, 50, 82]) }
// Old Borgå, which props.js plans itself
export const oldTown = (x, z) => uv(x, z)[1] < 1 && (x >= 1696 || z < 272) && (Math.hypot(x - 1754, z - 265) <= 78 || (x >= 1672 && x <= 1834 && z >= 160 && z <= 284))
// level grounds the districts' houses keep off: pitches
export const PADS = [{ x: 1645, z: 584, w: 47, d: 23, a: -.86 }]

// parks, squares: [u0, u1, v0, v1]
export const PARKS = {
  esplanad: [-26.4, -18.6, 19, 33.2],
  stads: [14, 25, 19, 33.2],
  alex: [-73.5, -67, 5, 46],
  lyceum: CITY === 'c' ? [-10.4, 10, 72, 86] : [-10.6, -3, 72.4, 86.2],
  runeberg: [-26.4, -23.2, 57.5, 69],
}

export const CEMETERY = [[1650, 329.5], [1663, 331], [1675, 328.5], [1680.5, 333], [1681, 341], [1668, 353], [1640, 366], [1625, 370.5], [1624, 364], [1631, 351], [1641, 340]]
export const KOKON = [[1715, 482], [1707, 460]]
export const HILL = { x: 1664, z: 232, rx: 19, rz: 25, h: 5.5 }

if (CITY) {
  STRANDBODAR.splice(-4)
  // (the last two a little apart, for Gamla bron between them)
  STRANDBODAR[7][1] = 307.5; STRANDBODAR[8][0] = 1721.5; STRANDBODAR[8][1] = 323
  // the square at its real place, before the town hall
  const [mx, mz] = xz(0, 26.1)
  Object.assign(MARKET, { site: [mx, mz, A0], w: 21, d: 14.2 })
  HALF.w = 10.5; HALF.d = 7.1
  const set = (a, ...b) => a.splice(0, a.length, ...b)
  set(PITCHES, ...[-8.4, -5.1, 5.1, 8.4].flatMap(x => [{ x, z: -4.7, dir: 1 }, { x, z: 4.7, dir: -1 }]))
  set(PLANTERS, ...[-9.7, 9.7].flatMap(x => [-6.3, 6.3].map(z => ({ x, z, s: .8 }))))
  set(BENCHES, [0, -5.2, Math.PI], [0, 5.2, 0], [-5.2, 0, Math.PI / 2], [5.2, 0, -Math.PI / 2])
  set(LAMPS, [-6.8, -2.2], [6.8, -2.2], [-6.8, 2.2], [6.8, 2.2]); set(FLAGS); set(BINS, [6.8, 0])
  CAFE.off = KIOSK.off = RACK.off = true
  const at = (id, u, v, a, w, d) => { const s = SIGHTS.find(s => s.id === id), [x, z] = xz(u, v); Object.assign(s, { x, z, a }, w && { w, d }) }
  at('staty', -22.5, 26.1, EAST)
  at('runeberg', CITY === 'a' ? -23 : -21.6, 63.6, EAST)
  Object.assign(SIGHTS.find(s => s.id === 'konst'), { x: 1712.5, z: 412.5, a: A0 - Math.PI / 2 - .12 })
  const add = (id, name, tip, u, v, a, w, d) => { const [x, z] = xz(u, v); SIGHTS.push({ id, name, tip, x, z, a, w, d }) }
  const addXZ = (id, name, tip, x, z, a, w, d) => SIGHTS.push({ id, name, tip, x, z, a, w, d })
  add('stadshuset', 'Borgå stadshus', 'Utkast', 0, 41.4, NORTH, 15, 7.4)
  add('lundi', 'Lundi', 'Utkast', -.2, 9.6, NORTH, 19.4, 10.6)
  add('lukio', 'Linnankosken lukio', 'Utkast', -23, 43, EAST, 11.4, 8)
  add('sportplan', 'Centralidrottsplanen', 'Utkast', 50, 37, SOUTH, 14.6, 23.4)
  add('bollplan', 'Bollplanen', 'Utkast', 49.5, 65, SOUTH, 10, 14)
  add('gluckauf', 'Glückauf', 'Utkast', -38.2, 11, EAST, 13, 3.4)
  add('msruneberg', 'M/S J.L. Runeberg', 'Utkast', -37.6, 33, EAST, 17, 4)
  addXZ('kapell', 'Näsebackens kapell', 'Utkast', 1661, 339, .45, 5, 7.5)
  if (CITY === 'b') {
    addXZ('kraftverk', 'Kraftverket i Johannisberg', 'Utkast', 1590, 262, .55, 15, 11)
    addXZ('gbcentrum', 'Gammelbacka centrum', 'Utkast', 1546, 606, .5, 20, 11)
    addXZ('vbcentrum', 'Vårberga centrum', 'Utkast', 1984, 419, A0 + Math.PI / 2, 18, 11)
    addXZ('vbskola', 'Vårberga skola', 'Utkast', 2012, 446, A0 + Math.PI / 2, 13, 9)
    for (const [i, x, z, a] of [[1, 2030, 446, A0], [2, 1631, 548, .28], [3, 1646, 544, .28]]) addXZ('bollplan' + i, 'Bollplan', 'Utkast', x, z, a, 10, 14)
  }
  addXZ('ishall', 'Kokon ishall', 'Utkast', 1628, 497, .5, 22, 13)
}

export const OLD_ROAD = [[1640.5, 320.5], [1646, 322.3], [1652, 324.6], [1658, 326.3], [1664, 326.8], [1670, 325.6], [1676, 322.6], [1682, 319], [1688, 316.6], [1694, 315], [1700, 314.4], [1707, 314.1], [1714, 313.9], [1721, 313.7], [1725.5, 313], [1730, 310.5], [1733.5, 306.5]]
// Näsebacken: a low round hill under the cemetery, and the bluff by the water taken down for the road to the bridge
export function draftHeight(h, water) {
  if (!CITY) return h
  return (x, z) => {
    let y = h(x, z)
    if (x < 1636 || x > 1712 || z < 298 || z > 366 || water(x, z)) return y
    const cap = 3.3 + Math.max(0, z - 338) * .12 + Math.max(0, 1676 - x) * .2
    if (y > cap) y = cap
    return y + 3.2 * Math.exp(-(((x - 1662) / 13) ** 2) - ((z - 335) / 11) ** 2)
  }
}

// roads taken away: Fredsgatan's wide twin beside Biskopsgatan (and south of Alexandersgatan where the grid is laid)
export const draftRoads = CITY ? [
  { op: 'remove', at: [1770.5, 344.5] },
  ...(CITY === 'a' ? [] : [{ op: 'remove', at: [1791, 389] }]),
] : []

// ---------- streets ----------
const lane = (k, pts) => ({ kind: LANE[k], w: LANES[LANE[k]].w, pts: pts.map(p => xz(...p)) })
const line = (a, b, n = 6) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(L / n)); return Array.from({ length: m + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / m, a[1] + (b[1] - a[1]) * i / m]) }
const NS = (u, v0, v1, k = 'gata') => lane(k, line([u, v0], [u, v1])), EW = (v, u0, u1, k = 'gata') => lane(k, line([u0, v], [u1, v]))
const AG = -28.6, QUAY = 'kullersten'
export function draftLanes(all) {
  if (!CITY) return all
  const keep = all.filter(l => l.pts.filter(p => mine(p[0], p[1])).length < (l.pts.some(p => AREAS.some(b => inBox(uv(...p), b))) ? 1 : l.pts.length * .5) && !(CITY === 'b' && l.pts.some(p => NASE(...p)) ))
  const out = [NS(AG, 2, 51, QUAY), EW(17, AG, -16), EW(17, -13, 41), EW(35, AG, -16), EW(35, -13, 41), NS(12, 2, 51),
    // Västra åstranden
    NS(-82.8, 3, 47, 'kullersten'), EW(25.8, -91, -75, 'kullersten'), NS(-74.3, 5, 46, 'grus')]
  if (CITY === 'b') out.push(NS(25, 2, 51), NS(41.4, 2, 51), NS(59, 2, 51), EW(17, 41, 80), EW(40, 59, 80),
    NS(AG, 55, 104, QUAY), NS(-1, 55, 104), NS(12, 55, 104), NS(25, 55, 88), NS(41.4, 55, 88),
    EW(70.5, AG, -16), EW(70.5, -13, 41.4), EW(88, AG, -16), EW(88, -13, 41.4), EW(104, AG, -17), EW(104, -13, 12))
  if (CITY === 'c') out.push(NS(41.4, 2, 51), NS(AG, 55, 104, QUAY), NS(12, 55, 88), NS(41.4, 55, 88), EW(70.5, -13, 41.4), EW(79, AG, -16), EW(88, -13, 41.4))
  if (CITY === 'a') out.push(NS(25.5, 2, 51), NS(41.4, 17, 51), NS(AG, 55, 82, QUAY))
  // Gamla bron and the gravel road over Näsebacken to it, and Näse gård's drive off that
  const over = (kind, w, pts, o = {}) => ({ kind: LANE[kind], w, pts, ...o })
  out.push(over('grus', 3, OLD_ROAD, { old: true }), over('grus', 2.2, [[1683.5, 319], [1684.5, 324], [1689, 329], [1696, 334.5]]))
  if (CITY === 'b') for (const [k, pts] of PLAN.lanes) out.push({ kind: LANE[k], w: LANES[LANE[k]].w, pts })
  return keep.concat(out)
}

// ---------- houses ----------
const PAINT = [0xf1e8d2, 0xe8cda4, 0xf0d37a, 0xd8a56c, 0xc68169, 0xbac2af, 0xf2f0ea, 0xa4503a, 0xc79a67, 0xd8968a]
const ROOFS = [0x2e3032, 0x60676b, 0x8e3b2b, 0x3f5f52]
let seed = 7
const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
const pick = a => a[Math.floor(rnd() * a.length)]
function house(style, u, v, a, w, d, h, wall, roof) {
  const H = HOME_STYLES[style], [x, z] = xz(u, v)
  return { kind: H.kind, x, z, w: w ?? H.w, d: d ?? H.d, h: h ?? H.h, a, wall: wall ?? pick(H.walls), roof: roof ?? pick(H.roofs), rh: -1, style, draft: true }
}
const clear = (u0, u1, v0, v1) => {
  const hit = [...SIGHTS.map(s => { const [u, v] = uv(s.x, s.z), t = Math.abs(Math.cos(s.a - A0)) > .7; return [u - (t ? s.w : s.d) / 2, u + (t ? s.w : s.d) / 2, v - (t ? s.d : s.w) / 2, v + (t ? s.d : s.w) / 2] }),
    ...Object.values(PARKS), [-11, 11, 18.6, 33.6]]
  return !hit.some(b => u0 < b[1] + .4 && u1 > b[0] - .4 && v0 < b[3] + .4 && v1 > b[2] - .4)
}
const SMALL = ['empire', 'jugend', 'mansard', 'allmoge', 'walkup', 'empire']
// a block of the grid, [u0, u1, v0, v1] between its streets: houses along its north and south sides (and its west and east
// when it is long), a yard between
function block(out, [u0, u1, v0, v1], mode) {
  const W = u1 - u0, D = v1 - v0, dp = mode === 'big' ? 6.2 : mode === 'wood' ? 4.7 : 5
  const row = (a0, a1, side) => {
    // side: 'n' 's' along u; 'w' 'e' along v
    const along = side === 'n' || side === 's', L = a1 - a0
    const n = Math.max(1, Math.round(L / (mode === 'big' ? 13 : 10))), g = .35, w = (L - g * (n - 1)) / n
    for (let i = 0; i < n; i++) {
      const c = a0 + w / 2 + i * (w + g)
      const u = along ? c : side === 'w' ? u0 + dp / 2 : u1 - dp / 2, v = along ? side === 'n' ? v0 + dp / 2 : v1 - dp / 2 : c
      const box = along ? [c - w / 2, c + w / 2, v - dp / 2, v + dp / 2] : [u - dp / 2, u + dp / 2, c - w / 2, c + w / 2]
      if (!clear(...box)) continue
      const face = { n: NORTH, s: SOUTH, w: WEST, e: EAST }[side]
      const st = mode === 'wood' ? pick(SMALL) : mode === 'big' ? pick(['lamell', 'lamell', 'trahus', 'terrass']) : pick(['walkup', 'arava', 'walkup', 'arava', 'empire'])
      const H = HOME_STYLES[st], tall = H.kind === 'block' ? H.h * (.85 + rnd() * .3) : H.h * 1.1
      out.push(house(st, u, v, face, w, dp, tall, H.kind === 'block' || st === 'empire' ? pick(PAINT) : undefined, pick(ROOFS)))
    }
  }
  row(u0, u1, 'n')
  if (D > dp * 2 + 1) row(u0, u1, 's')
  if (mode === 'big' && D > dp * 2 + 9) { row(v0 + dp + .8, v1 - dp - .8, 'w'); if (W > 18) row(v0 + dp + .8, v1 - dp - .8, 'e') }
}
export function draftHouses(rows) {
  if (!CITY) return rows
  const keep = rows.filter(r => !mine(r[1], r[2])), out = []
  // (the blocks between the streets, the streets' halves and a pavement taken off)
  const grid = (us, vs, mode) => { for (let i = 1; i < us.length; i++) for (let j = 1; j < vs.length; j++) block(out, [us[i - 1][1], us[i][0], vs[j - 1][1], vs[j][0]], typeof mode === 'function' ? mode(i, j) : mode) }
  const s = (c, half = 2.1) => [c - half, c + half], V = c => [c - 4.6, c + 4.6]
  if (CITY === 'b') {
    grid([s(AG), V(-14.5), s(-1), s(12), s(25), s(41.4)], [V(0), s(17), s(35), V(52.4)], 'town')
    grid([s(41.4), s(59), [77, 82]], [V(0), s(17)], 'wood')
    grid([s(59), [77, 82]], [s(17), s(40), V(52.4)], 'wood')
    grid([s(AG), V(-14.5), s(-1), s(12), s(25), s(41.4)], [V(52.4), s(70.5), s(88)], (i, j) => j === 1 || i < 3 ? 'town' : 'wood')
    grid([s(AG), V(-14.5), s(-1), s(12)], [s(88), s(104)], 'wood')
  }
  if (CITY === 'c') {
    grid([s(AG), V(-14.5), s(12), s(41.4)], [V(0), s(17), s(35), V(52.4)], 'big')
    grid([V(-14.5), s(12), s(41.4)], [V(52.4), s(70.5), s(88)], 'big')
    grid([s(AG), V(-14.5)], [V(52.4), s(79), [103, 104]], 'big')
  }
  if (CITY === 'a') {
    grid([s(AG), V(-14.5), s(12), s(25.5)], [V(0), s(17), s(35), V(52.4)], 'town')
  }
  // Västra åstranden: narrow wooden houses, gables to the lane, in red, ochre and grey
  const wood = [0x8c2a20, 0xb64932, 0xd9a441, 0x9c3b2a, 0xbd6344, 0x7d827f, 0xc98a4b]
  for (const [u, a] of [[-88, EAST], [-78.4, WEST]]) for (let v = 7; v < 46; v += 5.55) {
    if (Math.abs(v - 25.8) < 3.6) continue
    out.push(house('strandhus', u, v, a, 4.9, 6.6, 4.3 + rnd() * 1.2, wood[out.length % wood.length], 0x2e3032))
  }
  return keep.concat(CITY === 'b' ? PLAN.houses : [], out.map(h => [h.kind, h.x, h.z, h.w, h.d, h.h, h.a, h.wall, h.roof, h.rh, h.style]))
}

// ---------- the ground picture ----------
export function inPoly(x, z, P) { let i = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) if ((P[a][1] > z) !== (P[b][1] > z) && x < (P[b][0] - P[a][0]) * (z - P[a][1]) / (P[b][1] - P[a][1]) + P[a][0]) i = !i; return i }
export const segD = (x, z) => { const [a, b] = KOKON, dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1.1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) }
export function draftGround(idx, G, KIND) {
  if (!CITY) return
  const wet = new Set([KIND.water, KIND.sea, KIND.shore])
  const town = { a: [[-31, 24, 2, 51]], b: [[-31, 79, 2, 51], [-31, 41, 51, 103]], c: [[-31, 41, 2, 51], [-31, 41, 51, 103]] }[CITY]
  for (let z = 180; z < 540; z++) for (let x = 1590; x < 1880; x++) {
    const i = (z - G.z0 | 0) * G.w + (x - G.x0 | 0), px = x + .5, pz = z + .5, p = uv(px, pz)
    if (wet.has(idx[i])) continue
    if (Object.values(PARKS).some(b => inBox(p, b))) idx[i] = KIND.park
    else if (segD(px, pz) < 9) idx[i] = segD(px, pz) < 5 ? KIND.golf : KIND.meadow
    else if (inPoly(px, pz, CEMETERY)) idx[i] = KIND.cemetery
    else if (((px - HILL.x) / HILL.rx) ** 2 + ((pz - HILL.z) / HILL.rz) ** 2 < 1.25) idx[i] = KIND.park
    else if (inBox(p, [-92, -75, 4, 47])) idx[i] = KIND.yard
    else if (town.some(b => inBox(p, b))) idx[i] = KIND.yard
  }
}
