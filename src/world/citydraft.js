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
const mine = (x, z) => AREAS.some(b => inBox(uv(x, z), b))
export const southOfOld = (x, z) => !!CITY && uv(x, z)[1] > 1

// parks, squares: [u0, u1, v0, v1]
export const PARKS = {
  esplanad: [-26.4, -18.6, 19, 33.2],
  stads: [14, 25, 19, 33.2],
  alex: [-73.5, -67, 5, 46],
  lyceum: CITY === 'c' ? [-10.4, 10, 72, 86] : [-10.6, -3, 72.4, 86.2],
  runeberg: [-26.4, -23.2, 57.5, 69],
}

export const CEMETERY = [[1655, 332], [1676, 334], [1683, 343], [1668, 353], [1640, 366], [1622, 371], [1611, 370], [1625, 353], [1642, 341]]
export const KOKON = [[1716, 495], [1708, 463]]
export const HILL = { x: 1664, z: 232, rx: 19, rz: 25, h: 5.5 }

if (CITY) {
  STRANDBODAR.splice(-4)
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
  Object.assign(SIGHTS.find(s => s.id === 'kvarnbacken'), { x: 1773, z: 237 })
  const add = (id, name, tip, u, v, a, w, d) => { const [x, z] = xz(u, v); SIGHTS.push({ id, name, tip, x, z, a, w, d }) }
  const addXZ = (id, name, tip, x, z, a, w, d) => SIGHTS.push({ id, name, tip, x, z, a, w, d })
  add('stadshuset', 'Borgå stadshus', 'Utkast', 0, 41.4, NORTH, 15, 7.4)
  add('lundi', 'Lundi', 'Utkast', -.2, 9.6, NORTH, 19.4, 10.6)
  add('lukio', 'Linnankosken lukio', 'Utkast', -23, 43, EAST, 11.4, 8)
  add('sportplan', 'Centralidrottsplanen', 'Utkast', 50, 37, SOUTH, 14.6, 23.4)
  add('bollplan', 'Bollplanen', 'Utkast', 49.5, 65, SOUTH, 10, 14)
  add('gluckauf', 'Glückauf', 'Utkast', -38.2, 11, EAST, 13, 3.4)
  add('msruneberg', 'M/S J.L. Runeberg', 'Utkast', -37.6, 33, EAST, 17, 4)
  addXZ('station', 'Gamla järnvägsstationen', 'Utkast', 1673, 323.5, Math.PI - .05, 15, 6)
  addXZ('lattahattu', 'Museitåget', 'Utkast', 1673, 316, -.05, 24, 2.6)
  addXZ('kapell', 'Näsebackens kapell', 'Utkast', 1650, 345, 1.1, 5, 7.5)
  addXZ('ishall', 'Kokon ishall', 'Utkast', 1628, 497, .5, 22, 13)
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
  const keep = all.filter(l => !l.pts.some(p => mine(p[0], p[1])))
  const out = [NS(AG, 2, 51, QUAY), EW(17, AG, -16), EW(17, -13, 41), EW(35, AG, -16), EW(35, -13, 41), NS(12, 2, 51),
    // Västra åstranden
    NS(-82.8, 3, 47, 'kullersten'), EW(25.8, -91, -75, 'kullersten'), NS(-74.3, 5, 46, 'grus'), EW(16.6, -131, -98)]
  if (CITY === 'b') out.push(NS(25, 2, 51), NS(41.4, 2, 51), NS(59, 2, 51), EW(17, 41, 80), EW(40, 59, 80),
    NS(AG, 55, 104, QUAY), NS(-1, 55, 104), NS(12, 55, 104), NS(25, 55, 88), NS(41.4, 55, 88),
    EW(70.5, AG, -16), EW(70.5, -13, 41.4), EW(88, AG, -16), EW(88, -13, 41.4), EW(104, AG, -17), EW(104, -13, 12))
  if (CITY === 'c') out.push(NS(41.4, 2, 51), NS(AG, 55, 104, QUAY), NS(12, 55, 88), NS(41.4, 55, 88), EW(70.5, -13, 41.4), EW(79, AG, -16), EW(88, -13, 41.4))
  if (CITY === 'a') out.push(NS(25.5, 2, 51), NS(41.4, 17, 51), NS(AG, 55, 82, QUAY))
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
  // Näse: the blocks of flats between Västra Mannerheimleden and Alexandersbågen
  for (const [st, u, v, a] of [['lamell', -121, 9.5, NORTH], ['lamell', -105.6, 9.5, NORTH], ['walkup', -121, 23.5, SOUTH], ['lamell', -106, 24, SOUTH]]) out.push(house(st, u, v, a, undefined, undefined, undefined, pick(PAINT), pick(ROOFS)))
  return keep.concat(out.map(h => [h.kind, h.x, h.z, h.w, h.d, h.h, h.a, h.wall, h.roof, h.rh, h.style]))
}

// ---------- the ground picture ----------
const inPoly = (x, z, P) => { let i = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) if ((P[a][1] > z) !== (P[b][1] > z) && x < (P[b][0] - P[a][0]) * (z - P[a][1]) / (P[b][1] - P[a][1]) + P[a][0]) i = !i; return i }
export { inPoly }
const segD = (x, z) => { const [a, b] = KOKON, dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1.1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) }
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
