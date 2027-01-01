// Borgå and the districts round it, closer to the real town plan: streets, lots, houses and sights laid over the map's own
// as the board is built (index.js). On in the browser; ?stad=0 shows the town as public/map/main/ has it, which is also
// what scripts and tests build without a browser (globalThis.__stad = 'b' gives them this one). a, c: earlier proposals.
// The real grid stands square in one frame: u along Mannerheimgatan (east), v towards the south-east down the river, from
// where Fredsgatan meets Mannerheimgatan. All positions from OpenStreetMap measured in it (units, 8 m each).
import { SIGHTS } from './sights.js'
import { NYBY, yardSights } from './industry.js'
import { MARKET, STRANDBODAR, CATHEDRAL_HILL, BELL_TOWER_OFFSET } from './props.js'
import { CHURCH_SCALE, OLD_STREETS } from './oldstreets.js'
import { BUS_ST, kungsAtGate, snigelAtGate } from './land.js'
import { KIND as LANE, KINDS as LANES } from './lanes.js'
import { HOME_STYLES } from '../assets/buildings/homeStyles.js'
import { PITCHES, PLANTERS, BENCHES, LAMPS, FLAGS, BINS, CAFE, KIOSK, RACK, HALF } from './marketplan.js'

const q = typeof location === 'undefined' ? globalThis.__stad : new URLSearchParams(location.search).get('stad')
export const CITY = ['a', 'b', 'c'].includes(q) ? q : typeof location === 'undefined' || q === '0' ? null : 'b'

const O = [1759, 318.2], C = .899, S = .437
export const A0 = .4523
export const xz = (u, v) => [O[0] + u * C + v * S, O[1] - u * S + v * C]
export const uv = (x, z) => [(x - O[0]) * C - (z - O[1]) * S, (x - O[0]) * S + (z - O[1]) * C]
// turns: which way a front looks
const SOUTH = A0, NORTH = A0 + Math.PI, EAST = A0 + Math.PI / 2, WEST = A0 - Math.PI / 2
// the cathedral's and the old town hall's middles (u, v), and the wooden town round them
export const CHURCH = [-11.5, -48.5], HALL = [-12.7, -27.1]
export const coreIn = (x, z) => { const p = uv(x, z); return !(p[0] < -19 && p[1] < -57) && !(p[0] < -26 && p[1] < -49) && (inBox(p, [-40, 11.5, -97, 1]) || inBox(p, [11, 43.5, -97, -54.5])) }
const inBox = (p, b) => p[0] >= b[0] && p[0] <= b[1] && p[1] >= b[2] && p[1] <= b[3]

// where the draft takes over the map's own houses and small streets: [u0, u1, v0, v1]
const AREAS = CITY && {
  a: [[-36, 25, 1, 53], [25, 59, 20, 51], [43, 56, 56, 74], [-94, -62, 1, 50], [-84, -66, 52, 80]],
  b: [[-40, 43.5, -98, 1], [12, 43.5, -54, 1], [-36, 79, 1, 53], [43, 56, 56, 74], [-36, 58, 53, 104], [-94, -62, 1, 50], [-84, -66, 52, 80]],
  c: [[-36, 59, 1, 53], [43, 56, 56, 74], [-36, 41, 53, 104], [-94, -62, 1, 50], [-84, -66, 52, 80]],
}[CITY]
import PLAN from './cityplan.json'
import SPLAN from './southplan.json'
const NASE = (x, z) => x > 1636 && x < 1706 && z > 300 && z < 345
const mine = (x, z) => AREAS.some(b => inBox(uv(x, z), b)) || (CITY === 'b' && inPoly(x, z, OUTLINE) && !oldTown(x, z) && !centre(x, z) && !NASE(x, z)) || inSouth(x, z)
export const southOfOld = (x, z) => !!CITY && uv(x, z)[1] > 1

// ---------- the districts round the centre (cityplan.json, made by scripts/citygen.js) ----------
// the ground marked for the rework
export const OUTLINE = [[1546, 214], [1638, 113], [1680, 64], [1746, 41], [1806, 34], [1871, 98], [1946, 118], [2001, 223], [2075, 357], [2096, 421], [2098, 459], [2048, 500], [1976, 538], [1870, 571], [1759, 633], [1712, 680], [1667, 717], [1612, 738], [1482, 654], [1465, 531], [1437, 446], [1473, 414], [1461, 359], [1488, 289]]
// the districts south and west of the town (southplan.json, `bun scripts/citygen.js south`): Estbacka, Ernestas and Ölstens;
// Hammars; Haikko; Tolkis
export const SOUTHS = [
  [[1366, 512], [1392, 452], [1412, 440], [1436, 446], [1465, 531], [1482, 654], [1462, 650], [1434, 694], [1410, 740], [1225, 760], [1228, 610], [1240, 576], [1262, 540], [1300, 522], [1360, 520]],
  [[1482, 654], [1612, 738], [1667, 717], [1660, 760], [1640, 900], [1530, 880], [1470, 835], [1449, 835], [1432, 800], [1400, 780], [1434, 694], [1462, 650]],
  [[1400, 780], [1432, 800], [1449, 835], [1470, 835], [1530, 880], [1560, 900], [1520, 1000], [1480, 1060], [1480, 1110], [1372, 1110], [1372, 1054], [1325, 1030], [1325, 960], [1300, 930], [1315, 905]],
  [[1300, 930], [1325, 960], [1325, 1030], [1372, 1054], [1340, 1060], [1300, 1240], [1200, 1262], [1145, 1262], [1145, 1095], [1186, 1092], [1186, 1000], [1240, 985], [1278, 944]],
]
export const inSouth = (x, z) => CITY === 'b' && x > 1140 && z > 435 && z < 1265 && SOUTHS.some(P => inPoly(x, z, P)) && !inPoly(x, z, OUTLINE)
// the hover texts: a shop's name off its sign (BYGG-BENGT: Bygg-Bengt), and what is said of it
const signName = sign => sign.toLowerCase().replace(/(^|[ -])(\p{L})/gu, (_, a, b) => a + b.toUpperCase())
const SHOP_TIPS = {
  'BYGG-BENGT': 'Har skruven du söker', 'DÄCK-NISSE': 'Kö två gånger om året',
  'KAKEL & KLINKER': 'Köp tio procent extra.',
  'SKO-OUTLET': 'Billigt',
  'TRÄGLÄDJE': 'Plank, lister', 'BIL-SAKEN': 'Torkarblad, vax', 'BILPALATSET': 'Provkör gärna.',
  'KRANCENTRALEN': 'Högst i byn',
  'BURGARBORGEN': 'Kronan på pålen är av plast',
  'KULLO RÖR': 'Hål med stål omkring',
  'SKRUV-VERNER': 'Säljer per kilo.', 'BRANDSTATIONEN': 'Bilarna tvättas oftare än de rycker ut',
}
// every shop, hall and school on a lot of its own, [id, lot]
export const LOTS = [...(PLAN.biz ?? []).map((b, i) => ['biz' + i, b]), ...(SPLAN.biz ?? []).map((b, i) => ['biz' + (100 + i), b]), ...(CITY === 'b' ? NYBY : []).map((b, i) => ['biz' + (200 + i), b])]
export const centre = (x, z) => { const p = uv(x, z); return (CITY === 'b' && (inBox(p, [-60, 43.5, -97, 1]) || inBox(p, [12, 43.5, -54, 1]))) || inBox(p, [-36, 79, -4, 54]) || inBox(p, [-36, 43.5, 53, 105.5]) || inBox(p, [43, 56, 55, 74]) || inBox(p, [-94, -56, -2, 50]) || inBox(p, [-84, -60, 50, 82]) }
// Old Borgå, which props.js plans itself
export const oldTown = (x, z) => CITY !== 'b' && uv(x, z)[1] < 1 && (x >= 1696 || z < 272) && (Math.hypot(x - 1754, z - 265) <= 78 || (x >= 1672 && x <= 1834 && z >= 160 && z <= 284))
// level grounds the districts' houses keep off: pitches
export const PADS = [{ x: 1645, z: 584, w: 47, d: 23, a: -.86 }]
// Kokonniemi's riding track: its middle, how it is turned, half its straights' length, how wide its grass and how far out its rail are
export const TRACK = { x: 1645, z: 584, a: -.86, half: 12, inner: 6.5, outer: 10.1 }
// whether (x, z) is on it, or within pad of it
export const onTrack = (x, z, pad = 0) => {
  const { a, half, outer } = TRACK, dx = x - TRACK.x, dz = z - TRACK.z, u = dx * Math.cos(a) - dz * Math.sin(a), v = dx * Math.sin(a) + dz * Math.cos(a)
  return CITY === 'b' && Math.hypot(Math.max(0, Math.abs(u) - half), v) < outer + pad
}

// parks, squares: [u0, u1, v0, v1]
export const PARKS = {
  esplanad: [-26.4, -18.6, 19, 33.2],
  ...(CITY === 'b' ? {} : { stads: [14, 25, 19, 33.2] }),
  alex: [-73.5, -67, 5, 46],
  lyceum: CITY === 'c' ? [-10.4, 10, 72, 86] : [-10.6, -3, 72.4, 86.2],
  runeberg: [-26.4, -23.2, 57.5, 69],
}

// Näsebacken's woods: the hill and the ground round the cemetery between the roads and the river, and the slope west of
// Gamla Helsingforsvägen (the cemetery's own trees: cityscene.js)
export const NASE_WOODS = [
  [[1618, 350], [1628, 340], [1648, 313], [1684, 309], [1694, 314], [1699, 330], [1697, 343], [1680, 352], [1668, 357], [1640, 369], [1618, 372]],
  [[1608, 311.5], [1625, 306.5], [1637, 317.4], [1632, 325], [1620, 331.7], [1603, 326], [1597, 321.6]],
]
export const CEMETERY = [[1646, 341], [1655, 339], [1662, 341], [1663.5, 347], [1654, 355.5], [1641, 362], [1630, 366], [1628.5, 361], [1634, 351.5]]
// The two big stores' lots, laid out to the roads beside them: at, a: the lot's middle and turn (its front, +z, to the
// parking); w, d: the ground kept clear; poly: the asphalt in its own frame, run in under the roads' edges; gates: where
// it opens onto them, as the real shops' do; bays: its rows of parking bays, [x, z, n, turn, side] (citymodels.js lot)
export const ASSA = { at: [1680.6, 433.6], a: -1.373, w: 27, d: 34,
  poly: [[-17.5, 20], [-17.5, -15.6], [13, -15.6], [13, 24], [-6, 23]], gates: [[-13.6, 9], [9.4, 19.4]],
  bays: [[-11.2, 3.4, 9, 0, 1], [-11.2, 12.7, 9, 0, 0]] }
export const KGUPI = { at: [1916.5, 238.6], a: -2.256, w: 29, d: 21,
  poly: [[-14.6, 16.5], [15, 17], [19.6, 10.6], [23.6, 6], [26.4, 0], [27, -6], [24, -10.6], [15, -14.6], [14.6, -10.6], [-14.6, -10.6]], gates: [[-5, 13], [21.6, -6.6]],
  bays: [[-13.8, 8.2, 3, 0, 0], [-1.6, 8.2, 7, 0, 0], [16.7, -6.6, 6, 1, 0]] }
export const lotXZ = (L, x, z) => { const c = Math.cos(L.a), n = Math.sin(L.a); return [L.at[0] + x * c + z * n, L.at[1] - x * n + z * c] }
const lotUV = (L, x, z) => { const c = Math.cos(L.a), n = Math.sin(L.a), dx = x - L.at[0], dz = z - L.at[1]; return [dx * c - dz * n, dx * n + dz * c] }
export const onBigLot = (x, z) => [ASSA, KGUPI].some(L => Math.hypot(x - L.at[0], z - L.at[1]) < 45 && inPoly(...lotUV(L, x, z), L.poly))
// the lots' surface: level, easing to the height of the road beside it. roads: [[x, z, y]], their middles' points
export function lotSurface(roads) {
  const near = L => roads.filter(p => Math.hypot(p[0] - L.at[0], p[1] - L.at[1]) < 48)
  const all = [ASSA, KGUPI].map(L => { const R = near(L), e = L.gates.map(g => { const [x, z] = lotXZ(L, ...g); return R.reduce((b, p) => { const d = Math.hypot(p[0] - x, p[1] - z); return !b || d < b.d ? { d, y: p[2] } : b }, null).y }); return { L, R, y: e.reduce((a, b) => a + b, 0) / e.length } })
  return (x, z) => {
    const q = all.find(q => Math.hypot(x - q.L.at[0], z - q.L.at[1]) < 45 && inPoly(...lotUV(q.L, x, z), q.L.poly))
    if (!q) return null
    // (the mean of the road's points near, by distance, so it runs smooth)
    let d = 99, s = 0, w = 0
    for (const p of q.R) { const e = Math.hypot(p[0] - x, p[1] - z); if (e < d) d = e; const k = 1 / (e * e * e + .5); s += p[2] * k; w += k }
    const t = Math.max(0, Math.min(1, (d - 3.6) / 7)), k = t * t * (3 - 2 * t)
    return (s / w) * (1 - k) + q.y * k
  }
}
export const KOKON = [[1715, 482], [1707, 460]]
// Borgbacken, between Finnbyvägen and the river's bend: its half axes, a: the turn of the long one (rz; as rotation.y)
export const HILL = { x: 1678, z: 250.5, rx: 16, rz: 18.5, a: .42, h: 5.5 }
// how far out on it (x, z) is: 0 its top, 1 its foot
export const onHill = (x, z) => { const c = Math.cos(HILL.a), n = Math.sin(HILL.a), dx = x - HILL.x, dz = z - HILL.z; return Math.hypot((dx * c - dz * n) / HILL.rx, (dx * n + dz * c) / HILL.rz) }
// a point r out on it (as above) at angle t round it
export const hillAt = (t, r) => { const c = Math.cos(HILL.a), n = Math.sin(HILL.a), u = Math.cos(t) * r * HILL.rx, v = Math.sin(t) * r * HILL.rz; return [HILL.x + u * c + v * n, HILL.z - u * n + v * c] }
// the brook that ran out from under Biltema's car park to the motorway: gone, woods where it was
// (and the puddle on the lawn before Haikko gård: PUDDLE [x0, x1, z0, z1])
const PUDDLE = [1462, 1476, 907, 919], DRIED = [[1312, 428], [1332, 428], [1372, 494], [1384, 512], [1362, 522], [1312, 480]]

if (CITY) {
  STRANDBODAR.splice(-4)
  if (CITY === 'b') {
    // the red sheds in a row along the new bank, most of them below Gamla bron
    STRANDBODAR.splice(0, STRANDBODAR.length, ...[-46.6, -40.7, -34.8, -28.9, -23, -16.9, -10.4].map((v, i) => [...xz([-31.2, -31.3, -31.1, -31.3, -31.5, -32.4, -33][i], v), A0 + [-.04, .03, -.05, .04, .1, .06, .03][i], 5.5, [5.6, 5.5, 5.7, 5.4, 5.6, 5.8, 5.8][i]]))
    // the cathedral and its belfry in step with the houses, where the real ones stand: straight up from the bridge
    CATHEDRAL_HILL.splice(0, 3, ...xz(...CHURCH), A0)
    BELL_TOWER_OFFSET.splice(0, 2, -21, 20.5)
    globalThis.__church = CHURCH_SCALE
    globalThis.__townhall = { x: xz(...HALL)[0], z: xz(...HALL)[1], a: WEST, w: 6.6, d: 4.3, h: 5 }
    globalThis.__core = coreIn
    // the lanes, from the real ones (citygen.js): the main ones, and narrow alleys
    OLD_STREETS.splice(0, OLD_STREETS.length, ...(PLAN.old ?? []).map(([w, pts]) => { const k = LANE[w > 2 ? 'grand' : 'smalgrand']; return { kind: k, w: LANES[k].w, pts } }))
    for (let i = 0; i < 4; i++) OLD_STREETS.push({ kind: LANE.grand, w: 2.15, square: true, pts: line([-23.9 + i * 1.95, -30.4], [-23.9 + i * 1.95, -23], 2).map(p => xz(...p)) })
  }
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
  Object.assign(SIGHTS.find(s => s.id === 'konst'), { x: 1712.5, z: 412.5, a: A0 - Math.PI / 2 - .12, w: 27, d: 19 }) // (room for the spruces' crowns by its black hall)
  if (CITY === 'b') {
    at('holm', -12.5, -16.9, WEST, 7.4, 4.4)
    at('sparre', 5.2, -12.6, WEST, 11.6, 8.6)
    at('bibliotek', 34.2, -10.6, NORTH, 13.6, 9)
    at('kvarnbacken', 54.2, -75.2, SOUTH)
  }
  const add = (id, name, tip, u, v, a, w, d) => { const [x, z] = xz(u, v); SIGHTS.push({ id, name, tip, x, z, a, w, d }) }
  const addXZ = (id, name, tip, x, z, a, w, d) => SIGHTS.push({ id, name, tip, x, z, a, w, d })
  add('stadshuset', 'Borgå stadshus', 'Här föds planerna.', 0, 41.4, NORTH, 15, 7.4)
  add('lundi', 'Lundi', 'Köpcentret vid torget.', -.2, 9.6, NORTH, 19.4, 10.6)
  add('lukio', 'Linnankosken lukio', 'Finskspråkigt gymnasium.', -23, 43, EAST, 11.4, 8)
  add('sportplan', 'Centralidrottsplanen', 'Åtta banor', 50, 37, SOUTH, 14.6, 23.4)
  add('bollplan', 'Bollplanen', 'Grus.', 49.5, 65, SOUTH, 10, 14)
  add('rosteribaten', 'Rosteribåten', 'Kaffe på däck', -38.2, 11.5, EAST, 13, 3.4)
  add('gluckauf', 'Glückauf', 'Skonare från 1913, numera restaurang.', -37.6, 33, EAST, 17, 3.9)
  // (downstream of Alexandersgatan's bridge, at a quay of her own: cityscene.js)
  add('msruneberg', 'M/S J.L. Runeberg', 'Går till Helsingfors om somrarna', -36.3, 69, EAST, 17, 4)
  // (the ships lie on the water, not on the river's bed: places.js)
  for (const s of SIGHTS.slice(-3)) s.afloat = true
  addXZ('kapell', 'Näsebackens kapell', '', 1654.6, 345.4, .45, 5, 7.5)
  if (CITY === 'b') {
    addXZ('kraftverk', 'Kraftverket i Johannisberg', 'Värmer halva stan.', 1590, 262, .55, 15, 11)
    addXZ('gbcentrum', 'Gammelbacka centrum', 'Butik, pizzeria', 1545, 603, 2.6, 22, 17)
    addXZ('assa', 'ÄSSÄ-market', 'Allt under ett tak', ...ASSA.at, ASSA.a, ASSA.w, ASSA.d)
    addXZ('kgupi', 'K-gupimarket', 'Gupi på extrapris varje dag', ...KGUPI.at, KGUPI.a, KGUPI.w, KGUPI.d)
    addXZ('gupikulma', 'Gupikulma', 'Datorer, kablar', 1890.8, 225.4, .885, 20, 16)
    add('bokhus', 'Bokförlagshuset', 'Här blev manus böcker.', 18.6, -11.7, SOUTH, 8.4, 13)
    for (const [id, b] of LOTS) SIGHTS.push({ id, name: b.sign ? signName(b.sign) : { ind: 'Industrihall', skola: 'Skola', kontor: 'Kontor', parkering: 'Simhallens parkering' }[b.type], tip: b.sign ? SHOP_TIPS[b.sign] ?? '' : b.type === 'ind' ? 'Något tillverkas här.' : '', x: b.x, z: b.z, a: b.a, w: b.w, d: b.d, by: b.by })
    addXZ('haikkogard', 'Haikko gård', 'Kejsare har sovit här.', 1473.5, 909, -Math.PI / 2 - .06, 17, 11)
    addXZ('haikkospa', 'Haikko spa', '', 1480.5, 929, -Math.PI / 2 - .06, 21, 9.4)
    // (on ground of its own, level: the slope down to the sea falls 4 across it)
    Object.assign(SIGHTS.at(-1), { level: 2.5, plot: [-12, 12, -6.5, 8.5] })
    addXZ('tolkisbruk', 'Tolkis bruk', 'Sågen har gått sedan 1898', 1178, 1153, 1.05, 27, 19)
    addXZ('vbcentrum', 'Vårberga centrum', 'Allt man behöver', 1988.7, 428, NORTH, 21, 16.5)
    addXZ('vbskola', 'Vårberga skola', '', 2007, 446, A0 + Math.PI / 2, 13, 9)
    addXZ('kulloskola', 'Kullo skola', 'Här ringer klockan för byns barn', 463.15, 1072.02, -.59, 13, 9)
    for (const [i, x, z, a] of [[1, 2026, 438, A0], [2, 1631, 548, .28], [3, 1646, 544, .28]]) addXZ('bollplan' + i, 'Bollplan', '', x, z, a, 10, 14)
  }
  addXZ('ishall', 'Kokon ishall', 'Här tränar juniorerna sex på morgonen.', 1628, 497, .5, 22, 13)
}

// the river narrowed by Gamla bron: the new shorelines (the west one as drawn by hand), and the ground filled in behind them
const WEST_SHORE = [[-112, -82], [-109.6, -78.3], [-99.3, -68.3], [-89.9, -63], [-81.7, -58.5], [-70.9, -55.8], [-62.8, -53.4], [-56, -54.2], [-52.8, -52.6], [-52, -46], [-52.2, -36], [-53, -28], [-55.6, -20], [-58.6, -12], [-60, -6]]
const EAST_SHORE = [[-36.5, -72], [-35, -64], [-34.4, -52], [-34.4, -40], [-34.6, -28], [-35.6, -20], [-36.4, -12], [-36.6, -6]]
const WEST_FILL = [...WEST_SHORE, [-75, -6], [-75, -20], [-125, -40], [-125, -82]], EAST_FILL = [...EAST_SHORE, [-22, -6], [-22, -72]]
const segDist = (p, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(p[0] - a[0] - dx * t, p[1] - a[1] - dz * t) }
const lineDist = (p, L) => { let m = 1e9; for (let i = 1; i < L.length; i++) m = Math.min(m, segDist(p, L[i - 1], L[i])); return m }
// how far (x, z) is inside the filled land from its new shore, or null
export function filled(x, z) {
  if (CITY !== 'b' || x < 1600 || x > 1745 || z < 230 || z > 350) return null
  const p = uv(x, z)
  return inPoly(...p, WEST_FILL) ? lineDist(p, WEST_SHORE) : inPoly(...p, EAST_FILL) ? lineDist(p, EAST_SHORE) : null
}
export const OLD_ROAD = [[-107.5, -49.7], [-102, -47.4], [-96, -45], [-90, -43.2], [-84, -42.4], [-78, -42.6], [-72, -43.8], [-66, -45.8], [-60.5, -47.8], [-56, -49], [-52, -50], [-47, -51], [-42, -51.8], [-37, -52.4], [-33, -52.7], [-29.4, -52.9], [-25.7, -53.2]].map(p => xz(...p))
// Näsebacken: a low round hill under the cemetery, and the bluff by the water taken down for the road to the bridge
export function draftHeight(h, water) {
  if (!CITY) return h
  return (x, z) => {
    let y = h(x, z)
    // (Kungsporten's shops and their loop on one level, eased out over the ground round it)
    if (CITY === 'b' && x > 1300 && x < 1400 && z > 360 && z < 466 && !water(x, z)) {
      const out = Math.min(...[[1354, 1384, 372, 424], [1318, 1356, 372, 452]].map(([x0, x1, z0, z1]) => Math.hypot(Math.max(x0 - x, 0, x - x1), Math.max(z0 - z, 0, z - z1)))), t = Math.max(0, 1 - out / 9), k = t * t * (3 - 2 * t)
      y += (4.7 - y) * k
    }
    const f = filled(x, z)
    if (f != null && !water(x, z)) {
      const [u] = uv(x, z), top = .3 + f * (u > -45 ? 1.5 : .85)
      y = f < 9 ? Math.min(Math.max(y, Math.min(top, 2.9)), top + 1.2) : Math.max(y, 2.9)
    }
    if (x < 1636 || x > 1704 || z < 298 || z > 366 || water(x, z)) return y
    const cap = 3.3 + Math.max(0, z - 338) * .12 + Math.max(0, 1676 - x) * .2
    if (y > cap) y = cap
    // (Näsebacken: one broad hill between the cemetery, the road north of it and the river, its top about half way along
    // the small gravel road over it, a little steeper down to the river)
    const dx = x - 1679, edge = Math.min(1, (1704 - x) / 5, (x - 1636) / 8, (z - 298) / 6, (366 - z) / 8)
    return y + 5.6 * edge * Math.exp(-((dx / (dx > 0 ? 13 : 18)) ** 2) - ((z - 325) / 13.5) ** 2)
  }
}

// roads taken away: Fredsgatan's wide twin beside Biskopsgatan (and south of Alexandersgatan where the grid is laid)
// Brunnsgatan's line: as near its real one as the square and Lundi leave a landsväg room
export const BRUNN = 13.9
const V = (at, to, via, on = [true, true]) => ({ op: 'build', type: 'vag', at, to, via, on })
export const draftRoads = !CITY ? [] : [
  { op: 'remove', at: [1770.5, 344.5] },
  ...(CITY === 'a' ? [] : [{ op: 'remove', at: [1791, 389] }]),
  ...(CITY !== 'b' ? [] : [
    V(xz(BRUNN, 0), xz(BRUNN, 52.4), null),   // Brunnsgatan, between Lundi, the square and the bus station
    // Råportsvägen in Hammars and August Eklöfs väg in Tolkis: landsvägar, as they run
    { ...V([1505.2, 746.5], [1445.6, 829.4], [[1496.4, 757.8], [1485.9, 771.4], [1478.5, 786], [1468, 797.4], [1456.9, 807.7], [1450.9, 819.6]]), street: 'Råportsvägen' },
    { ...V([1255.6, 1026.8], [1233.4, 1177], [[1247.2, 1040.9], [1243.9, 1058.5], [1231.9, 1069.7], [1234.8, 1086.4], [1240.1, 1104.5], [1248.4, 1119.2], [1250.4, 1136.6], [1242.1, 1150.8], [1239.3, 1168]]), street: 'August Eklöfs väg' },
    V([1791, 419], [1804, 417], null),   // Pellingevägen on to Biskopsgatan, as Fredsgatan no longer takes it
    { op: 'remove', at: [1719, 279.5] }, { op: 'remove', at: [1713, 270] },
    { op: 'move', at: [1712, 267], to: xz(-22, -61).map(v => +v.toFixed(2)), late: true },
    // Tarmola: Mannerheimgatan runs on as Lovisavägen, Wittenbergsgatan as Veckjärvivägen, a short street between them
    { op: 'move', at: [1891, 264], to: [1898.5, 268.5] },
    { op: 'remove', at: [1846, 277.2] }, { op: 'remove', at: [1917, 219] },
    V([1833, 282], [1926, 204], [[1848, 275.2], [1862, 268.8], [1873, 262.6], [1882, 254.6], [1891, 244], [1901, 231.6], [1911, 219.6], [1919, 211]]),
    V([1884, 252.3], [1898.5, 268.5], null),
    // Vårberga: Havsvindsvägen, Sampovägen, Viltvägen, and Skaftkärrsvägen that joins the last two
    V([1942, 366], [2015, 332], [[1956, 360], [1970, 353.4], [1983, 347], [2000, 339]]),
    V([1991, 472], [2056, 380.5], [[2006, 464.6], [2026, 455.2], [2048, 444.8], [2064, 437], [2075, 431], [2081, 423], [2081.6, 413], [2077, 403.6], [2070.6, 394.6], [2063.6, 386.4]], [true, false]),
    V([1968, 423], [2056, 380.5], [[1980, 417.6], [1995, 410.6], [2017, 400.3], [2038, 390.6]]),
    // Gammelbacka: the ring from Hammarsvägen, and the two roads in to it off Tolkisvägen
    V([1496, 650], [1577, 637], [[1502, 640], [1505.6, 625], [1509.5, 610], [1519, 601], [1530, 593], [1542, 586.6], [1558, 583.4], [1573, 582.4], [1587, 585], [1597, 594.6], [1605.6, 606], [1604.6, 617], [1597.6, 625.6], [1588.6, 634]], [true, false]),
    V([1522, 580], [1530, 593], null),
    V([1570, 533.6], [1588, 585.4], [[1577, 542.6], [1586, 552.6], [1591.6, 564.6], [1591.8, 576]]),
  ]),
]

// ---------- Kungsporten ----------
// The loop of Ryttmästargatan and Sprutmästaregatan south of Kungsvägen, the shops round it as they stand there: the long
// row on its west side (the game's own three stores and their car park), two inside it, the car dealers north of
// Kungsvägen, and the ones by the roundabout. Laid before the car parks' roads (lots.js), so those meet it
export const KUNGS_ROADS = [
  V([1358.3, 361.8], [1383.6, 396], [[1358.9, 370], [1358.5, 384], [1358.6, 398], [1360, 412], [1363.6, 420.6], [1368.4, 426.2], [1374, 426.4], [1379.2, 421.6], [1382.8, 411]], [true, false]),
  V([1383.6, 396], [1358.7, 376], [[1382.4, 388], [1378.4, 381], [1371.6, 377.2], [1365, 376.2]]),
]
// and two new arms of the roundabout: Harabackagatan out past Snigel to the bus depot, and the short street in to Snigel
export const KUNGS_ARMS = [
  { name: 'Harabackagatan', type: 'vag', at: (x, z) => [x, z], end: [1431, 267], via: [[1379, 333.6], [1384.4, 326], [1391.4, 319], [1398.4, 312], [1404.4, 303.4], [1409.6, 294.4], [1414.6, 285.4], [1421, 275.6]] },
]
export const KUNGS_SHOPS = CITY !== 'b' ? [] : [
  { id: 'kp0', sign: 'TRÄGLÄDJE', x: 1370.6, z: 388.6, a: -Math.PI / 2, w: 14.4, d: 15, col: 0xd9861f },
  { id: 'kp1', sign: 'BIL-SAKEN', x: 1371, z: 404, a: -Math.PI / 2 + .04, w: 13.4, d: 14, col: 0x23282f },
  { id: 'kp2', sign: 'BEGAGNAT & BRA', x: 1331.6, z: 352, a: .13, w: 18, d: 14.5, col: 0xb5382d },
  { id: 'kp3', sign: 'BILPALATSET', x: 1350, z: 350.4, a: .1, w: 14, d: 13.4, col: 0x2f63a6 },
  { id: 'kp4', sign: 'SKRUV-VERNER', x: 1375.6, z: 315.6, a: Math.PI / 4, w: 16, d: 13.4, col: 0xa8322a },
  { id: 'kp6', sign: 'BRANDSTATIONEN', x: 1383.6, z: 366.4, a: Math.PI - .5, w: 14, d: 11.6, type: 'brand', col: 0xb5382d },
]
// the bus station's lot, across the landsväg from Lundi and the square, its front to it, with a way in at its south end and one
// out at its north (cityaprons.js)
export const STATION = CITY !== 'b' ? null : { id: 'station', x: xz(23, 19.2)[0], z: xz(23, 19.2)[1], a: A0 - Math.PI / 2, w: 28.4, d: 7.6, flat: true, gates: [[11, 3], [-9.2, 3]] }
export function draftPlaces(places, SITES, SPURS) {
  if (CITY !== 'b') return
  places.sites.kungsporten = [1338.4, 390.4, 1.52]
  if (places.game?.kungsporten) places.game.kungsporten = [1338.4, 390.4]
  // (its road is laid for the map edits, cityedits.json, which take it away again)
  SPURS[0].out = [19, 20]
  // (the cars turn in off the street by the pylon, gateways.js, where the front row's last bay was: kungsAtGate)
  SITES.kungsGate = [10.3, 2.9]; kungsAtGate()
  // (Biltema in line with the store row, a lane's width south of it)
  if (places.game?.biltema) places.game.biltema = [1335, 433.8]
  globalThis.__biltemaA = 1.52
  Object.assign(SPURS[2], { site: null, end: [12.4, 18], out: [12.4, 30] })
  // (Snigel over towards the E18, along it; the bus depot up Harabackagatan, where the truck centre is)
  if (places.game?.snigel) places.game.snigel = [1414.8, 332]
  globalThis.__snigelA = Math.atan2(-.818, -.575) - .04
  // (the swimming hall a little smaller, with its car park before its doors, industry.js NYBY)
  SITES.swimK = .75
  SITES.snigelK = .82; SITES.snigelGates = [7, -37.5]; snigelAtGate()
  // (no road of its own: straight in off Harabackagatan, cityaprons.js, gateways.js)
  SPURS.splice(1, 1)
  // (the bus station's lane: in off the landsväg at the south end, north along the platform, out at the north end)
  places.game.busSt = xz(21.1, 18.6); if (places.rooms) places.rooms.busSt = 3; SITES.busStA = A0; globalThis.__busFixed = true
  Object.assign(BUS_ST, {
    inn: [[-5.9, 18], [-5.6, 15.5], [-4.4, 12.6], [-2.4, 10], [-.7, 7], [0, 3.5], [0, 0], [0, -2]], inE: [[-8.5, 2], [-8.3, 7], [-6.6, 11], [-3.4, 12.3], [-.8, 10], [0, 6], [0, 2], [0, -2]],
    stop: [0, -2], outt: [[0, -2], [0, -4], [-.9, -6.4], [-2.7, -9], [-4.9, -11.4], [-5.9, -14]], outE: [[0, -2], [0, -5], [-1, -8], [-3.4, -9.9], [-6.4, -9.2], [-8.2, -6.6], [-8.5, -3]] })
}
if (CITY === 'b') SIGHTS.push(...yardSights())
if (CITY === 'b') SIGHTS.push({ id: 'depa', name: 'Borgå bussdepå', tip: 'Här sover bussarna', x: 1394.2, z: 283.6, a: 1.058, w: 33, d: 25 })
if (CITY === 'b') for (const b of KUNGS_SHOPS) SIGHTS.push({ id: b.id, name: signName(b.sign), tip: SHOP_TIPS[b.sign] ?? '', x: b.x, z: b.z, a: b.a, w: b.w, d: b.d })

// ---------- corners and levels ----------
// the kerbs at the city's junctions turn round small corners, as in a town: this much of a country road's
// (and out of town none is drawn out further than a lane's width: MAX_CORNER of the 7 a country road's reach)
export const CITY_CORNER = .2, MAX_CORNER = .36
export function cityCorners(N, types) {
  if (CITY !== 'b') return
  const at = new Map()
  for (const s of Object.values(N.segs)) for (const n of [s.a, s.b]) at.set(n, [...(at.get(n) ?? []), s])
  for (const [id, segs] of at) {
    const n = N.nodes[id]
    if (!n || n.kind === 'ring' || n.kind === 'merge' || segs.length < 3 || segs.some(s => types[s.type]?.kind !== 'road')) continue
    n.tune = { corners: n.tune?.corners ?? {}, round: inPoly(n.x, n.z, OUTLINE) || inSouth(n.x, n.z) ? CITY_CORNER : Math.min(MAX_CORNER, n.tune?.round ?? 1) }
  }
}
// Brunnsgatan level with Mannerheimgatan all the way past the bus station's lot and the square, then down to Alexandersgatan
export function levelBrunn(seg) {
  const P = seg?.pts
  if (!P) return
  const v = P.map(p => uv(p[0], p[1])[1]), flip = v[0] > v.at(-1), y0 = P[flip ? P.length - 1 : 0][2], y1 = P[flip ? 0 : P.length - 1][2], S = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t) }
  P.forEach((p, i) => { p[2] = y0 + (y1 - y0) * S((v[i] - 33) / 17) })
}

// ---------- streets ----------
const lane = (k, pts) => ({ kind: LANE[k], w: LANES[LANE[k]].w, pts: pts.map(p => xz(...p)) })
function line(a, b, n = 6) { const L = Math.hypot(b[0] - a[0], b[1] - a[1]), m = Math.max(1, Math.round(L / n)); return Array.from({ length: m + 1 }, (_, i) => [a[0] + (b[0] - a[0]) * i / m, a[1] + (b[1] - a[1]) * i / m]) }
const NS = (u, v0, v1, k = 'gata') => lane(k, line([u, v0], [u, v1])), EW = (v, u0, u1, k = 'gata') => lane(k, line([u0, v], [u1, v]))
const AG = -28.6, QUAY = 'kullersten'
export function draftLanes(all) {
  if (!CITY) return all
  const keep = all.filter(l => l.pts.filter(p => mine(p[0], p[1])).length < (l.pts.some(p => AREAS.some(b => inBox(uv(...p), b))) ? 1 : l.pts.length * .5) && !(CITY === 'b' && l.pts.some(p => NASE(...p)) ))
  const out = [NS(AG, 2, 51, QUAY), EW(17, AG, -16), ...(CITY === 'b' ? [EW(17, -11, 10.4), EW(17, 27, 41), EW(35, -11, 10.4), EW(35, 17.4, 41)] : [EW(17, -13, 41), EW(35, -13, 41), NS(12, 2, 51)]), EW(35, AG, -16),
    // Västra åstranden
    NS(-82.8, 3, 47, 'kullersten'), EW(25.8, -91, -75, 'kullersten'), NS(-74.3, 5, 46, 'grus')]
  if (CITY === 'b') out.push(NS(12, -40.4, -2), NS(25, -52, -2), NS(41.4, -52, -2), EW(-21, 11, 41.4), EW(-40.4, 12, 41.4), EW(-52, 25, 41.4), NS(25, 35, 51), NS(41.4, 2, 51), NS(59, 2, 51), EW(17, 41, 80), EW(40, 59, 80),
    NS(AG, 55, 104, QUAY), NS(-1, 55, 104), NS(12, 55, 104), NS(25, 55, 88), NS(41.4, 55, 88),
    EW(70.5, AG, -16), EW(70.5, -13, 41.4), EW(88, AG, -16), EW(88, -13, 41.4), EW(104, AG, -17), EW(104, -13, 12))
  if (CITY === 'c') out.push(NS(41.4, 2, 51), NS(AG, 55, 104, QUAY), NS(12, 55, 88), NS(41.4, 55, 88), EW(70.5, -13, 41.4), EW(79, AG, -16), EW(88, -13, 41.4))
  if (CITY === 'a') out.push(NS(25.5, 2, 51), NS(41.4, 17, 51), NS(AG, 55, 82, QUAY))
  // Gamla bron and the gravel road over Näsebacken to it, and Näse gård's drive off that
  const over = (kind, w, pts, o = {}) => ({ kind: LANE[kind], w, pts, ...o })
  out.push(over('grus', 3, OLD_ROAD, { old: true }))
  if (CITY === 'b') for (const [k, pts] of [...PLAN.lanes, ...SPLAN.lanes]) out.push({ kind: LANE[k], w: LANES[LANE[k]].w, pts })
  return keep.concat(out)
}

// Gamla stan's dirt roads in round stones, and the one over the river on Gamla bron
export function oldTownStones(lanes) {
  const D = LANE.grus
  for (const l of lanes) {
    if (l.kind !== D || !l.pts.every(([x, z]) => x > 1683 && x < 1766 && z > 222 && z < 346)) continue
    const over = l.pts.some(p => p[0] < 1692) && l.pts.some(p => p[0] > 1702)
    l.kind = LANE[over ? 'kullersten' : 'grand']; l.w = over ? 3 : LANES[l.kind].w
    if (over) l.old = true
  }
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
    ...Object.values(PARKS), [-11, 11, 18.6, 33.6], ...(CITY === 'b' ? [[10, 18, 2, 50.6], [18, 26.6, 2, 34]] : [])]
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
  const keep = rows.filter(r => !mine(r[1], r[2]) && !(CITY === 'b' && Math.hypot(r[1] - 1689, r[2] - 337.8) < 4)), out = []
  // (the blocks between the streets, the streets' halves and a pavement taken off)
  const grid = (us, vs, mode) => { for (let i = 1; i < us.length; i++) for (let j = 1; j < vs.length; j++) block(out, [us[i - 1][1], us[i][0], vs[j - 1][1], vs[j][0]], typeof mode === 'function' ? mode(i, j) : mode) }
  const s = (c, half = 2.1) => [c - half, c + half], V = c => [c - 4.6, c + 4.6]
  if (CITY === 'b') {
    grid([s(AG), V(-14.5), s(-1), s(12), s(25), s(41.4)], [V(0), s(17), s(35), V(52.4)], 'town')
    out.push(house('walkup', 20.5, 42.6, WEST, 10.4, 4.8, undefined, 0xe8cda4, 0x8e3b2b))
    grid([s(12), s(25), s(41.4)], [s(-40.4), s(-21), V(0)], 'town')
    grid([s(25), s(41.4)], [s(-52), s(-40.4)], 'wood')
    grid([s(-1.8), s(12)], [s(-40.4), s(-31), s(-21)], 'wood')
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
  return keep.concat(CITY === 'b' ? [...PLAN.houses, ...SPLAN.houses] : [], out.map(h => [h.kind, h.x, h.z, h.w, h.d, h.h, h.a, h.wall, h.roof, h.rh, h.style]))
}

// ---------- the ground picture ----------
export function inPoly(x, z, P) { let i = false; for (let a = 0, b = P.length - 1; a < P.length; b = a++) if ((P[a][1] > z) !== (P[b][1] > z) && x < (P[b][0] - P[a][0]) * (z - P[a][1]) / (P[b][1] - P[a][1]) + P[a][0]) i = !i; return i }
export const segD = (x, z) => { const [a, b] = KOKON, dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1.1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t) }
// (moves: where the map editor has put a one-off, by its id)
export function draftGround(idx, G, KIND, wlev, W, moves = {}) {
  if (!CITY) return
  if (wlev) for (let j = 0; j < W.h; j++) { const z = W.z0 + j + .5; if (z > 230 && z < 350) for (let i = 0; i < W.w; i++) { const x = W.x0 + i + .5; if (filled(x, z) != null) wlev[j * W.w + i] = -32768 } }
  for (let z = 230; z < 350; z++) for (let x = 1600; x < 1745; x++) { const f = filled(x + .5, z + .5), i = (z - G.z0 | 0) * G.w + (x - G.x0 | 0); if (f != null && (f < .6 || [KIND.water, KIND.sea, KIND.shore].includes(idx[i]))) idx[i] = f < .6 ? KIND.shore : KIND.meadow }
  const wet = new Set([KIND.water, KIND.sea, KIND.shore])
  if (CITY === 'b') {
    if (wlev) for (let j = Math.floor(428 - W.z0); j < 522 - W.z0; j++) for (let i = Math.floor(1312 - W.x0); i < 1384 - W.x0; i++) if (inPoly(W.x0 + i + .5, W.z0 + j + .5, DRIED)) wlev[j * W.w + i] = -32768
    for (let z = 428; z < 522; z++) for (let x = 1312; x < 1384; x++) { const i = (z - G.z0 | 0) * G.w + (x - G.x0 | 0); if (wet.has(idx[i]) && inPoly(x + .5, z + .5, DRIED)) idx[i] = KIND.forest }
  }
  if (CITY === 'b') {
    const [x0, x1, z0, z1] = PUDDLE
    for (let z = z0; z < z1; z++) for (let x = x0; x < x1; x++) { const i = (z - G.z0 | 0) * G.w + (x - G.x0 | 0); if (wet.has(idx[i])) idx[i] = KIND.meadow; if (wlev) wlev[Math.floor(z - W.z0) * W.w + Math.floor(x - W.x0)] = -32768 }
  }
  // (no grain on the bus depot's asphalt)
  if (CITY === 'b') for (const L of SIGHTS.filter(s => !moves[s.id]?.gone).map(s => ({ ...s, ...moves[s.id] }))) if (/^(biz|kp|gupikulma|gbcentrum|vbcentrum|depa|assa|kgupi)/.test(L.id)) {
    const c = Math.cos(L.a), n = Math.sin(L.a), R = Math.ceil(Math.hypot(L.w, L.d) / 2) + 12
    for (let j = -R; j <= R; j++) for (let i = -R; i <= R; i++) {
      const x = Math.floor(L.x) + i, z = Math.floor(L.z) + j, dx = x + .5 - L.x, dz = z + .5 - L.z, u = Math.abs(dx * c - dz * n) - L.w / 2, v = Math.abs(dx * n + dz * c) - L.d / 2, k = (z - G.z0 | 0) * G.w + (x - G.x0 | 0)
      if (onBigLot(x + .5, z + .5) || Math.max(u, v) < -.6) idx[k] = KIND.parking
      else if (Math.max(u, v) < 3 && !wet.has(idx[k])) idx[k] = KIND.park
    }
  }
  const town = { a: [[-31, 24, 2, 51]], b: [[-31, 79, 2, 51], [-31, 41, 51, 103]], c: [[-31, 41, 2, 51], [-31, 41, 51, 103]] }[CITY]
  for (let z = 180; z < 540; z++) for (let x = 1590; x < 1880; x++) {
    const i = (z - G.z0 | 0) * G.w + (x - G.x0 | 0), px = x + .5, pz = z + .5, p = uv(px, pz)
    if (wet.has(idx[i])) continue
    if (Object.values(PARKS).some(b => inBox(p, b))) idx[i] = KIND.park
    else if (segD(px, pz) < 9) idx[i] = segD(px, pz) < 5 ? KIND.golf : KIND.meadow
    else if (inPoly(px, pz, CEMETERY)) idx[i] = KIND.cemetery
    else if (CITY === 'b' && NASE_WOODS.some(P => inPoly(px, pz, P))) idx[i] = KIND.forest
    else if (onHill(px, pz) < 1.12) idx[i] = KIND.park
    else if (inBox(p, [-92, -75, 4, 47])) idx[i] = KIND.yard
    else if (town.some(b => inBox(p, b))) idx[i] = KIND.yard
  }
}
