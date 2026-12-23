// Where Näste's own vans and bicycles stand at the refinery: painted bays with a sign by the houses, the units, the tanks and
// the quay, and racks of works bicycles. Whoever finds one may take it (oildrive.js). Nothing of the plant's, no tree and no
// tanker's way comes over them (tests/oilrides.test.js). No DOM, no three.js.
import { PAINT as C, paint } from './oilkit.js'
import { hill } from './oilground.js'

const E = 0, N = Math.PI / 2, W = Math.PI, Sth = -Math.PI / 2
// h: the way it points, as rotation.y with its nose at +x (0 east, a quarter turn north)
export const VANS = [
  { x: -178.5, z: 8.7, h: W, at: 'Porten' }, { x: -170.3, z: 70, h: Sth, at: 'Kontrollbyggnaden' }, { x: -170.2, z: 100, h: Sth, at: 'Huvudkontoret' },
  { x: -170.2, z: 181, h: Sth, at: 'Matsalen' }, { x: -170, z: 289, h: Sth, at: 'Verkstaden' }, { x: -178, z: 330.5, h: E, at: 'Laboratoriet' },
  { x: -100, z: 13, h: E, at: 'Lastningen' }, { x: 115, z: 57.4, h: W, at: 'Lastbilsparkeringen' }, { x: 268, z: -14, h: W, at: 'Kajen' },
  { x: -100.4, z: -180, h: N, at: 'Avsvavlingen' }, { x: 39.8, z: -110, h: N, at: 'Cisternparken' }, { x: 150, z: -204.6, h: W, at: 'Råoljecisternerna' },
  { x: 88, z: 163, h: W, at: 'Klotcisternerna' },
]
// a rack: its middle, the way its bicycles point, and how many stand in it
export const RACKS = [
  { x: -202.5, z: 9.6, h: Sth, n: 4, at: 'Porten' }, { x: -171.3, z: 62.5, h: W, n: 3, at: 'Kontrollbyggnaden' }, { x: -170.6, z: 119, h: W, n: 4, at: 'Huvudkontoret' },
  { x: -170.6, z: 163, h: W, n: 3, at: 'Matsalen' }, { x: -169.4, z: 203, h: W, n: 3, at: 'Aulan' }, { x: -168, z: 356, h: W, n: 3, at: 'Laboratoriet' },
  { x: -115.5, z: -114, h: W, n: 3, at: 'Destillationen' }, { x: -94.8, z: -240, h: E, n: 3, at: 'Tvillingreaktorerna' }, { x: 46.5, z: -99, h: E, n: 3, at: 'Cisternparken' },
  { x: 262, z: -24, h: N, n: 4, at: 'Kajen' }, { x: 104, z: 82, h: N, n: 3, at: 'Lastbilsparkeringen' }, { x: -20, z: 13, h: Sth, n: 3, at: 'Lastningen' },
]
const GAP = .78
// every bicycle's own place, side by side in its rack
export const bikesIn = racks => racks.flatMap(r => Array.from({ length: r.n }, (_, i) => { const o = (i - (r.n - 1) / 2) * GAP; return { x: r.x + Math.sin(r.h) * o, z: r.z + Math.cos(r.h) * o, h: r.h, at: r.at } }))
export const BIKES = bikesIn(RACKS)
// the patches they take up: [x, z, half x, half z]
export const PATCHES = [
  ...VANS.map(v => { const lx = Math.abs(Math.cos(v.h)) > .5; return [v.x, v.z, lx ? 3.3 : 1.7, lx ? 1.7 : 3.3] }),
  ...RACKS.map(r => { const lx = Math.abs(Math.cos(r.h)) > .5, l = r.n * GAP / 2 + .5; return [r.x, r.z, lx ? 1.4 : l, lx ? l : 1.4] }),
]
export const onStand = (x, z, m = 0) => PATCHES.some(([a, b, w, d]) => Math.abs(x - a) < w + m && Math.abs(z - b) < d + m)

const MARK = paint(0xe9e6da, .1), SLAB = paint(0x4b4e4f, .12), GREEN = paint(0x1f7a46, .3), SIGN = { bg: '#1f7a46', fg: '#ffffff', glow: .8 }
// more: racks besides these (the story's, oilstory.js)
export function stands(s, more = []) {
  s.chunk('stands', { near: 260 })
  const quarter = h => ((Math.round(h / (Math.PI / 2)) % 4) + 4) % 4
  for (const v of VANS) s.at(v.x, hill(v.x, v.z), v.z, quarter(v.h), () => {
    // the bay: a slab in the grass or on the asphalt, its lines, a stop for the wheels, the sign on its post in front
    s.box(0, -.3, 0, 6.6, .325, 3.2, SLAB)
    for (const e of [-1.45, 1.45]) s.box(0, .025, e, 6.2, .008, .1, MARK)
    s.box(-3.1, .025, 0, .1, .008, 3, MARK)
    for (let k = 0; k < 6; k++) s.box(-2.2 + k * .9, .025, 1.68, .45, .008, .14, k % 2 ? MARK : GREEN)
    s.bar(-3.2, 0, -1.55, -3.2, 2.5, -1.55, .07, C.steel); s.post(-3.2, -1.55, .06, 0, 2.5)
    s.sign('TJÄNSTEBILAR', -3.2, 2.32, -1.5, 1.35, .24, 0, { ...SIGN, double: true }); s.sign('Nycklarna sitter i', -3.2, 2.12, -1.5, 1.35, .15, 0, { bg: '#f2efe2', fg: '#16221d', glow: .3, double: true })
    s.lamp(-3.2, 2.75, -1.55, 'warm', .8)
  })
  for (const r of [...RACKS, ...more]) s.at(r.x, hill(r.x, r.z), r.z, quarter(r.h), () => {
    const l = r.n * GAP
    // the bicycles' front wheels in hoops, a glass roof on two posts, a pump and the sign
    s.box(0, -.3, 0, 2.6, .325, l + .9, SLAB)
    for (let i = 0; i < r.n; i++) { const z = (i - (r.n - 1) / 2) * GAP; for (const e of [-.07, .07]) s.pipe([[.42, .02, z + e], [.42, .5, z + e], [.98, .5, z + e], [.98, .02, z + e]], .016, C.alu2, { seg: 6, fine: true }) }
    s.bar(1.02, .06, -l / 2, 1.02, .06, l / 2, .06, C.alu2, { fine: true })
    for (const e of [-1, 1]) { s.pipe([[1.24, 0, e * (l / 2 + .3)], [1.24, 2.35, e * (l / 2 + .3)], [-.9, 2.5, e * (l / 2 + .3)]], .035, C.dark, { seg: 7 }); s.post(1.24, e * (l / 2 + .3), .05, 0, 2.4) }
    s.bar(1.24, 2.35, -l / 2 - .3, 1.24, 2.35, l / 2 + .3, .05, C.dark); s.bar(-.9, 2.5, -l / 2 - .3, -.9, 2.5, l / 2 + .3, .05, C.dark)
    s.glass([1.35, 2.38, -l / 2 - .45], [1.35, 2.38, l / 2 + .45], [-1.05, 2.55, l / 2 + .45], [-1.05, 2.55, -l / 2 - .45]); s.bar(.1, 2.4, -l / 2, .1, 2.4, l / 2, .06, C.cool, { h: .03 })
    s.lamp(.1, 2.3, 0, 'cold', .7, { body: false })
    s.sign('NÄSTECYKLAR', 1.3, 2.02, 0, Math.min(l, 1.9), .26, Math.PI / 2, { ...SIGN, double: true }); s.sign('Ta en. Lämna tillbaka den. Nån gång.', 1.3, 1.8, 0, Math.min(l, 1.9), .13, Math.PI / 2, { bg: '#f2efe2', fg: '#16221d', glow: .3, double: true })
    s.lathe(1.1, 0, l / 2 + .12, [[.09, 0], [.09, .03], [.03, .04], [.03, .62], [.012, .64], [.012, .8]], C.naste, { seg: 8, fine: true }); s.bar(1.1, .8, l / 2, 1.1, .8, l / 2 + .24, .025, C.black, { fine: true })
  })
}
