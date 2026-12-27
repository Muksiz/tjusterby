// Sköldvik refinery from the inside: what grows there. The woods on its hills, the lindens along its avenues, and the
// abandoned corner: a deep Finnish forest over what the plant left behind, with a trail through it, a pump house without
// its roof, a column that fell, wagons nobody fetched, a pond and a lean-to with a fire. No DOM, no three.js.
import { UNITS } from '../refineryplan.js'
import { noise } from '../refinerygreen.js'
import { rng, dSeg } from '../geo.js'
import { PAINT as C, paint } from './oilkit.js'
import { catwalk, stairTower, LEVELS } from './oilunits.js'
import { BOX, HOUSES, OLD_AT, POND, POND_RIM, X, Z, hill, inR, inWild, inside, lift, mapX, mapZ, nearRack, onRoad, pave, pondTop, wildness, wooded } from './oilground.js'

const TAU = Math.PI * 2, WOOD = paint(0x6d5a43, .1, { keep: true }), GREY = paint(0x857c6d, .1, { keep: true }), WATER = paint(0x070d0c, 1, { keep: true }), IRON = C.iron
// the trail: kept clear of trees, stones and thicket. Pieces of [x, z] points
export const TRAIL = [
  [[-146, 404], [-128, 407], [-108, 401], [-88, 405], [-71, 411], [-48, 408], [-34, 410], [-20, 404], [-8, 399], [-2.5, 390], [-2.5, 356], [-14, 349], [-40, 347], [-62.5, 345], [-62.5, 318], [-62.5, 291], [-60, 284]],
  [[-20, 404], [-14, 418], [-11, 427]], [[-166, 398], [-180, 402], [-192, 392], [-203, 385]], [[-62.5, 345], [-90, 349], [-125, 350], [-146, 350]], [[-108, 401], [-112, 414], [-110, 426]],
]
// (paths: more of them, the story's: oilstory.js, oilkeys.js)
let paths = []
const offPath = (x, z) => { let d = 99; for (const p of paths) for (let i = 1; i < p.length; i++) d = Math.min(d, dSeg(x, z, p[i - 1], p[i])); return d }
const offTrail = (x, z) => { let d = offPath(x, z); for (const p of TRAIL) for (let i = 1; i < p.length; i++) d = Math.min(d, dSeg(x, z, p[i - 1], p[i])); return d }
export const LAAVU = { x: -11, z: 431.5 }

// ---------- what the plant left ----------
export function ruins(s) {
  const r = rng(616)
  s.rust(true)
  pumpHouse(s, -82, 422, r); fallen(s); wagons(s); wreck(s, -172, 389); pond(s); leaning(s, r)
  // a lookout in the old road, a bridge from it to the old frame's first floor
  const u = UNITS[12], bx = X(u.x) + 7, z0 = Z(u.z) + 17.6
  s.chunk('lookout').trim(C.steel).open(bx, z0 - .05, LEVELS[0])
  const zt = 352.4
  s.at(bx, 0, zt, 2, () => stairTower(s, [LEVELS[0], 12.6], 'e'))
  s.floor(bx - 6.2, zt + 2.35, bx - 1.35, zt + 7, 12.6, { rail: { n: true, s: true, w: true, e: [[zt + 2.4, zt + 3.75]] } })
  for (const [x, z] of [[-6, 2.5], [-6, 6.8], [-1.5, 6.8]]) { s.bar(bx + x, 0, zt + z, bx + x, 12.5, zt + z, .24, C.steel); s.post(bx + x, zt + z, .18, 0, 12) }
  // (from the tower's lower landing round its open side and in to the frame)
  s.floor(bx - 2.75, zt - 6, bx - 1.35, zt + 3.8, LEVELS[0], { rail: { w: [[zt - 5.95, zt - 4.65]], s: true, n: true, e: [[zt + 2.4, zt + 3.75]] } })
  s.floor(bx - 4, zt - 6, bx - 2.75, zt - 4.6, LEVELS[0], { rail: { w: true, s: true, n: [[bx - 4, bx - 2.7]] } })
  s.open(bx - 3.35, z0 - .05, LEVELS[0]); catwalk(s, bx - 3.35, z0, bx - 3.35, zt - 5.95, LEVELS[0])
  s.rust(false)
  laavu(s); boards(s)
  // storm lanterns somebody has hung along the trail, on stakes, few and faint
  s.chunk('lanterns')
  for (const [x, z] of [[-128, 408.4], [-88, 406.4], [-48, 409.4], [-7, 400], [-1.2, 372], [-40, 348.4], [-61, 318], [-100, 350.8], [-13, 419]]) {
    const y = hill(x, z); s.bar(x, y - .3, z, x + .06, y + 1.75, z, .07, WOOD); s.bar(x + .05, y + 1.68, z, x + .38, y + 1.74, z, .04, WOOD)
    s.lathe(x + .36, y + 1.3, z, [[.09, 0], [.1, .05], [.06, .07]], IRON, { seg: 8 }); s.lathe(x + .36, y + 1.37, z, [[.06, 0], [.075, .09], [.05, .18]], C.warm, { seg: 8 }); s.lathe(x + .36, y + 1.55, z, [[.09, 0], [.03, .07], [0, .08]], IRON, { seg: 8 })
    s.lamp(x + .36, y + 1.4, z, 'warm', .8, { body: false, dark: true })
  }
}
// brick walls the frost has been at, each piece as high as it has stayed
function pumpHouse(s, x, z, r) {
  s.chunk('pumphouse'); const w = 15, d = 10, brick = paint(0x7c4a38, .05, { keep: true }), h0 = 4.2
  s.at(x, 0, z, 0, () => {
    const run = (ax, az, bx, bz, gaps) => {
      const l = Math.hypot(bx - ax, bz - az), n = Math.round(l / 1.25), ux = (bx - ax) / l, uz = (bz - az) / l
      for (let k = 0; k < n; k++) {
        const t = (k + .5) * l / n, px = ax + ux * t, pz = az + uz * t, g = gaps.find(q => Math.abs(q[0] - t) < 1), h = h0 * (.55 + .5 * noise(px + 40, pz + 9, 3, 5)) + r() * .3, W = ux ? l / n : .38, D = ux ? .38 : l / n
        if (g?.[1] === 'door') { if (h > 3.4) s.box(px, 2.5, pz, W, h - 2.5, D, brick, { solid: true }); continue }
        if (g) { s.box(px, 0, pz, W, 1.1, D, brick); if (h > 3) s.box(px, 2.5, pz, W, h - 2.5, D, brick) } else for (let y = 0; y < h; y += .7) s.box(px, y - .5 * !y, pz, W, Math.min(.68, h - y) + .5 * !y, D, brick)
        s.wall(px, pz, W + .01, D, -1, h)
        if (r() < .5) s.plant('moss', px, h - .06, pz, .55)
      }
    }
    run(-w / 2, -d / 2, w / 2, -d / 2, [[3.8, 'door'], [10, 1]]); run(-w / 2, d / 2, w / 2, d / 2, [[3, 1], [7.5, 1], [12, 1]]); run(-w / 2, -d / 2, -w / 2, d / 2, [[5, 1]]); run(w / 2, -d / 2, w / 2, d / 2, [[6, 'door']])
    // (the machines nobody wanted, and the beams that came down)
    for (const e of [-3.6, 1.2]) { s.box(e, -.4, 1.4, 2.8, .8, 1.4, C.conc); s.lathe(e - .3, 1, 1.4, [[0, -.9], [.5, -.85], [.55, .6], [.2, .7], [.2, 1.2]], IRON, { axis: 'x', seg: 12, sharp: true }); s.lathe(e + 1, 1, 1.4, [[0, -.3], [.6, -.2], [.66, .1], [0, .3]], IRON, { axis: 'x', seg: 12 }); s.pipe([[e + 1, 1.5, 1.4], [e + 1, 3.1, 1.4], [e + 1, 3.1, 5.6], [e + 1, -.2, 5.6]], .16, IRON); s.wall(e, 1.4, 2.8, 1.4, -1, .4); s.wall(e + .1, 1.4, 2.4, 1.1, -1, 1.55, { along: 'x' }) }
    s.bar(-6.5, .1, -3, 4.6, 3.4, 3.8, .22, WOOD); s.bar(5.8, 3.1, -4.8, 1, .1, 1.8, .2, WOOD); s.bar(-7.4, 3.2, 1, -2.2, .1, -2.6, .18, WOOD)
    s.lathe(5, -.2, 2.4, [[.32, 0], [.32, .95], [0, .95]], C.blue, { seg: 12, sharp: true }); s.post(5, 2.4, .33, -1, .75)
    s.sign('PUMPHUS 3', -3.7, 2.86, -d / 2 - .21, 2.6, .5, Math.PI, { bg: '#5d5a4a', fg: '#c9bfa0' })
    s.spot('pumphouse', -3.7, 0, -2.6, 'Lyssna', 1.6)
  })
}
// the column that came down across the forest: open at both ends, and high enough to walk through
function fallen(s) {
  s.chunk('fallen'); const x0 = -133, x1 = -91, z = 431, rad = 2.3, h = 1.75
  const [ha, hb] = [x0, x1].map(x => hill(x, z) + lift(x, z))
  s.span(x0, z, ha, x1, z, hb, under => {
    const l = x1 - x0, m = (x0 + x1) / 2
    s.lathe(m, h, z, [[rad, -l / 2], [rad, l / 2]], IRON, { axis: 'x', seg: 22 }); s.lathe(m, h, z, [[rad - .12, l / 2], [rad - .12, -l / 2]], IRON, { axis: 'x', seg: 22 })
    for (const e of [-1, 1]) s.lathe(m + e * l / 2, h, z, [[rad - .12, e * .001], [rad, e * .001]].sort((a, b) => (b[0] - a[0]) * -e), IRON, { axis: 'x', seg: 22 })
    for (let q = -l / 2 + 4; q < l / 2; q += 7) s.lathe(m + q, h, z, [[rad, -.14], [rad + .14, -.14], [rad + .14, .14], [rad, .14]], IRON, { axis: 'x', seg: 22, sharp: true })
    for (const q of [-12, 3]) s.lathe(m + q, h + 1, z - 1.9, [[.5, .6], [.5, -.7], [.7, -.7], [.7, -.85], [0, -.85]], IRON, { axis: 'z', seg: 14, sharp: true })
    // (trodden earth inside it, and its sides; its back is walked along by whoever comes from above)
    for (let q = -l / 2; q < l / 2 - .1; q += l / 6) s.wall(m + q + l / 12, z, l / 6, rad * 2, h + rad - .3, h + rad, { along: 'x' })
    const n = 9; for (let k = 0; k < n; k++) { const a = x0 + l * k / n, b = x0 + l * (k + 1) / n; s.floor(a, z - 1.45, b, z + 1.45, .06, { see: false, p: paint(0x35301f, .05, { keep: true }), edge: false }) }
    for (const e of [-1, 1]) { s.line(x0, z + e * 1.95, x1, z + e * 1.95, -2, 2.95, .34); for (let x = x0 + 1; x < x1; x += 1.3) { if (Math.sin(x * 2.1) > -.4) s.plant('moss', x, h + Math.sqrt(rad * rad - 1.2) - .08, z + e * 1.05 + .3, .9); if (Math.sin(x * 5) > 0) s.plant('fern', x, Math.max(-.2, under(x, z + e * 2.8)), z + e * 2.8, 1.1) } }
    for (let x = x0 + 2; x < x1; x += 2.2) s.plant(Math.sin(x * 3) > .2 ? 'grass' : 'moss', x, h + rad - .04, z, .9)
  })
  s.spot('fallen', -112, 0, 428, 'Känn', 1.8)
}
function wagons(s) {
  s.chunk('wagons'); const z = 420, x0 = -211, x1 = -168
  const ha = hill(x0, z) + lift(x0, z), hb = hill(x1, z) + lift(x1, z)
  s.span(x0, z, ha + .1, x1, z, hb + .1, () => {
    for (let x = x0; x < x1; x += 1.1) if (Math.sin(x * 7.7) > -.75) s.box(x, -.2, z, .26, .24, 2.6, WOOD)
    for (const e of [-.76, .76]) s.bar(x0, .12, z + e, x1, .12, z + e, .08, IRON, { h: .15 })
    for (const [x, tank] of [[-201, 1], [-187, 1], [-174.5, 0]]) {
      s.box(x, 1, z, 11, .35, 2.5, IRON); for (const e of [-3.7, -2, 2, 3.7]) for (const q of [-.76, .76]) s.lathe(x + e, .62, z + q, [[0, -.07], [.46, -.07], [.46, .07], [0, .07]], IRON, { axis: 'z', seg: 14, sharp: true })
      if (tank) { s.vessel(x, 2.75, z, 1.4, 10.6, IRON); s.cyl(x, 4.05, z, .5, .5, IRON, { seg: 12 }); s.bar(x + .9, 1.2, z + 1.5, x + .9, 4.6, z + 1.2, .05, IRON); s.bar(x + 1.4, 1.2, z + 1.5, x + 1.4, 4.6, z + 1.2, .05, IRON); s.sign('NESTE', x - 2.6, 2.9, z + 1.42, 3, .8, 0, { bg: null, fg: '#b9b09a' }) } else { for (const e of [-1, 1]) s.box(x, 1.35, z + e * 1.2, 10.6, 1.3, .1, IRON); s.box(x - 5.25, 1.35, z, .1, 1.3, 2.4, IRON); s.box(x, 1.36, z, 10.4, .5, 2.2, paint(0x35301f, .05, { keep: true })); for (let k = -4; k < 5; k += 1.1) s.plant(k > 1 ? 'fern' : 'grass', x + k, 1.85, z + Math.sin(k * 3) * .6, 1); s.plant('birch', x + 1.5, 1.8, z + .1, .45) }
      if (tank) { s.wall(x, z, 11.4, 2.5, -1, 1.35); s.wall(x, z, 10.6, 2.8, 1, 4.15, { along: 'x' }) } else { s.wall(x, z, 11, 2.5, -1, 1.86); for (const e of [-1, 1]) s.wall(x, z + e * 1.2, 10.6, .1, 1, 2.65); s.wall(x - 5.25, z, .1, 2.4, 1, 2.65) }
      for (let k = -4.6; k < 5; k += .8) if (tank) s.plant('moss', x + k, 4.06, z + Math.sin(k * 5) * .4, .8)
    }
  })
  s.spot('wagons', -187, 0, 417.4, 'Läs', 2.2)
}
// an old lorry to its axles in the moss
function wreck(s, x, z) {
  s.chunk('wreck'); s.at(x, hill(x, z), z, 1, () => {
    s.box(0, .35, 0, 9.4, .3, 1.1, IRON); s.box(3.6, .5, 0, 2.1, 1.1, 2.3, IRON); s.box(3.1, 1.6, 0, 1.2, 1, 2.2, IRON); for (const q of [-1, 1]) { s.box(4.68, .7, q * .8, .06, .3, .4, C.black); for (const e of [3.6, -1.6, -3]) s.lathe(e, .3, q * 1.05, [[0, -.16], [.5, -.16], [.5, .16], [0, .16]], C.black, { axis: 'z', seg: 12, sharp: true }) }
    s.box(3.73, 1.7, 0, .04, .7, 1.9, C.black); s.vessel(-1.6, 1.75, 0, 1.12, 6.4, IRON); s.wall(0, 0, 9.4, 2.4, -1, .95); s.wall(-1.6, 0, 6.4, 2.24, -1, 2.87, { along: 'x' }); s.wall(2.9, 0, 1.8, 2.3, -1, 2.9); for (let k = -4; k < 2; k += .9) s.plant('moss', k, 2.76, Math.sin(k * 4) * .3, .8)
    s.plant('birch', 2.1, .5, .2, .7)
  })
}
// a settling basin: what the plant left has filled it, and it has grown reeds. One can wade in it (oilground.js pondBed), but nothing on wheels gets in
function pond(s) {
  const { x, z, w, d } = POND, R = POND_RIM, top = pondTop()
  s.wheels = [{ x, z, hw: w / 2, hd: d / 2, y0: top - 4, y1: top + .6 }]
  s.chunk('pond'); s.span(x, z, top, x + 1, z, top, under => {
    s.box(x, -.62, z, w, .5, d, WATER)
    for (const e of [-1, 1]) { s.box(x, -4, z + e * d / 2, w + R, 4, R, C.conc); s.box(x + e * w / 2, -4, z, R, 4, d, C.conc); s.wall(x, z + e * d / 2, w + R, R, -4, .02); s.wall(x + e * w / 2, z, R, d, -4, .02) }
    for (let k = 0; k < 70; k++) { const a = k * 2.4, e = .72 + (k % 7) * .035; s.plant('reed', x + Math.cos(a) * w * .5 * Math.min(1, e), -.5, z + Math.sin(a) * d * .5 * Math.min(1, e), .7 + (k % 5) * .13) }
    for (let k = 0; k < 40; k++) { const t = k / 40 * TAU, c = Math.cos(t), q = Math.sin(t), m = Math.max(Math.abs(c), Math.abs(q)); s.plant(k % 3 ? 'moss' : 'berry', x + c / m * w / 2, -.04, z + q / m * d / 2, .7); if (k % 2) s.plant('fern', x + c / m * (w / 2 + 1), under(x + c / m * (w / 2 + 1), z + q / m * (d / 2 + 1)), z + q / m * (d / 2 + 1), .9) }
    s.pipe([[x - w / 2 - 5, .7, z - 2], [x - w / 2 + 1.6, .7, z - 2], [x - w / 2 + 1.6, -.2, z - 2]], .42, IRON); s.wall(x - w / 2 - 2.4, z - 2, 5, .84, -1, 1.12, { along: 'x' })
  })
}
// pipe portals that have begun to lean, their pipes sagging from one to the next
function leaning(s, r) {
  s.chunk('leaning'); const pts = [[-140, 398], [-131, 396.5], [-121, 396], [-111, 394.6], [-101, 395.4], [-91, 397.4], [-80, 398], [-69, 396.6]]
  const tops = pts.map(([x, z]) => { const lx = r.range(-1, 1), lz = r.range(-1.1, 1.1), h = r.range(2.7, 4.4), g = hill(x, z); for (const e of [-1.3, 1.3]) { s.bar(x, g - .4, z + e, x + lx, g + h, z + e + lz, .22, C.steel); s.post(x + lx * .3, z + e + lz * .3, .16, -1, 3) } s.bar(x + lx, g + h, z - 1.5 + lz, x + lx, g + h + lz * .1, z + 1.5 + lz, .2, C.steel); return [x + lx, g + h, z + lz] })
  for (const [o, rad] of [[-.9, .26], [-.2, .16], [.4, .2], [1, .12]]) {
    const line = []; tops.forEach((t, i) => { if (i) { const p = tops[i - 1]; line.push([(p[0] + t[0]) / 2, (p[1] + t[1]) / 2 - .5 - rad, (p[2] + t[2]) / 2 + o]) } line.push([t[0], t[1] + rad + .1, t[2] + o]) })
    const cut = o > .3 ? 9 : line.length; const piece = line.slice(0, cut); if (cut < line.length) piece.push([piece.at(-1)[0] + 5, hill(piece.at(-1)[0] + 5, piece.at(-1)[2]) + .1, piece.at(-1)[2] + 1.4]); s.pipe(piece, rad, C.steel)
    for (let i = 1; i < piece.length; i++) for (let k = 0; k < 4; k++) { const t = r(), a = piece[i - 1], b = piece[i], at = a.map((v, j) => v + (b[j] - v) * t); if (r() < .8) s.plant('hang', at[0], at[1] + rad * .4, at[2] + (k % 2 ? rad : -rad), r.range(.5, 1.5), { a: k % 2 ? 0 : Math.PI }); if (r() < .4) s.plant('moss', at[0], at[1] + rad - .05, at[2], rad * 1.6 + .1) }
  }
}
// the night shift's own secret: a lean-to of logs, a fire that somebody has just left, and a coffee pot
function laavu(s) {
  const { x, z } = LAAVU, log2 = (x0, y0, z0, x1, y1, z1, r = .11) => s.pipe([[x0, y0, z0], [x1, y1, z1]], r, WOOD, { seg: 7 })
  s.chunk('laavu'); s.at(x, hill(x, z), z, 0, () => {
    const W = 2.4
    for (const e of [-W, W]) { log2(e, -.3, 0, e, 2.35, 0); log2(e, 2.3, -.3, e, .3, 3); s.post(e, 0, .13, -1, 2.4) }
    log2(-W - .4, 2.38, 0, W + .4, 2.38, 0)
    for (let k = 0; k < 16; k++) log2(-W - .5, 2.38 - k * .13, .1 + k * .19, W + .5, 2.38 - k * .13, .1 + k * .19, .1)
    for (let k = 0; k < 5; k++) for (const e of [-W, W]) log2(e, .1 + k * .2, 2.8 - k * .1, e, .1 + k * .2, .7 + k * .28, .1)
    s.box(0, -.3, 1.5, W * 2, .7, 2.4, WOOD); s.floor(-W, .3, W, 2.7, .4, { draw: false }); for (let k = 0; k < 9; k++) s.bar(-W, .41, .45 + k * .27, W, .41, .45 + k * .27, .24, GREY, { h: .04 })
    s.wall(0, 2.8, W * 2, .4, -1, .65)
    // the fire in its ring of stones, logs to sit on, the pot on its hook
    for (let k = 0; k < 9; k++) { const a = k / 9 * TAU; s.plant('rock', Math.cos(a) * .62, -.05, -2.4 + Math.sin(a) * .62, .24) }
    for (const a of [.3, 1.4, 2.5]) log2(-Math.cos(a) * .5, .05, -2.4 - Math.sin(a) * .5, Math.cos(a) * .4, .22, -2.4 + Math.sin(a) * .4, .07)
    s.fire(0, .08, -2.4, .2); s.box(0, .02, -2.4, .7, .05, .7, paint(0xff5a14, 0, { glow: .8, keep: true })); s.lamp(0, 1, -2.4, 'ember', 2.4, { body: false, dark: true }); s.steam(0, 1.2, -2.4, .4, { rise: 1.6, size: .5 })
    log2(-1, 0, -2.9, .1, 1.5, -2.4, .035); s.lathe(.08, .85, -2.4, [[.13, 0], [.15, .05], [.11, .24], [0, .26]], C.dark, { seg: 10 }); s.bar(.08, 1.1, -2.4, .08, 1.48, -2.4, .015, C.dark)
    for (const [a, b] of [[-2.2, -2.9], [2.2, -2.2]]) { log2(a, .22, b - 1, a, .22, b + 1, .22); s.wall(a, b, .5, 2, -1, .45) }
    for (let k = 0; k < 12; k++) s.lathe(3.6, .12 + (k / 4 | 0) * .22, -.6 + (k % 4) * .24, [[0, -.25], [.1, -.25], [.1, .25], [0, .25]], WOOD, { axis: 'x', seg: 6, sharp: true })
    s.spot('laavu', 0, .4, 1.1, 'Sätt dig', 1.7, { sit: [0, 1.1, -.4], yaw: 0, pitch: -.12, seat: 'Vindskyddet' }); s.spot('campfire', .3, 0, -3.8, 'Ta kaffe', 1.4)
  })
}
// planks laid end to end where the trail is wet
function boards(s) {
  s.chunk('boards')
  for (const p of [TRAIL[0].slice(0, 9), TRAIL[1], TRAIL[4]]) for (let i = 1; i < p.length; i++) {
    const [ax, az] = p[i - 1], [bx, bz] = p[i], l = Math.hypot(bx - ax, bz - az), ux = (bx - ax) / l, uz = (bz - az) / l, n = Math.round(l / 3)
    for (let k = 0; k < n; k++) { const at = t => [ax + ux * l * t, az + uz * l * t], [x0, z0] = at((k + .01) / n), [x1, z1] = at((k + .99) / n), y0 = hill(x0, z0) + .12, y1 = hill(x1, z1) + .12; for (const e of [-.17, .17]) s.bar(x0 - uz * e, y0, z0 + ux * e, x1 - uz * e, y1, z1 + ux * e, .3, GREY, { h: .06 }); s.bar(x0 - uz * .5, y0 - .09, z0 + ux * .5, x0 + uz * .5, y0 - .09, z0 - ux * .5, .16, WOOD) }
  }
}

// ---------- what grows ----------
const GREEN_ROOM = (x, z, r) => pave(x, z) > .6 + r * .5
// lindens in rows along the avenue and the office street, each in its iron grille, benches between
export function avenues(s) {
  s.chunk('avenues'); const rows = []
  for (let x = -195; x < 232; x += 11) { rows.push([x, -20.6]); if (x < -150 || x > 112) rows.push([x, 8.6]) }
  for (let z = 32; z < 334; z += 11) { rows.push([-167, z]); if (z < 140) rows.push([-146.4, z]) }
  const doors = Object.values(HOUSES).map(h => h.z)
  let n = 0
  for (const [x, z] of rows) {
    if (onRoad(x, z, 1.2) || nearRack(x, z, 7) || x === -167 && doors.some(d => Math.abs(d - z) < 4.6) || s.solids.some(o => o.ax === undefined && o.y0 - lift(x, z) < 6 && Math.abs(o.x - x) < (o.r ?? o.hw) + 1.7 && Math.abs(o.z - z) < (o.r ?? o.hd) + 1.7)) continue
    const y = hill(x, z)
    if (y > 1.4) continue
    s.plant('linden', x, y - .05, z, .86 + (n * 7 % 5) * .06); s.solids.push({ x, z, r: .2, y0: lift(x, z) - 1, y1: lift(x, z) + y + 8 })
    s.box(x, y - .3, z, 2.1, .34, 2.1, C.conc); s.box(x, y + .02, z, 1.8, .04, 1.8, C.dark); for (const [a, b] of [[-.45, -.45], [.45, -.45], [.45, .45], [-.45, .45]]) s.bar(x + a, y, z + b, x + a * .8, y + 1.5, z + b * .8, .04, C.dark, { fine: true }); s.ring(x, y + 1.5, z, .5, .04, C.dark, { seg: 8, fine: true })
    if (n % 3 === 1) { const v = Math.abs(x + 167) < 1 || Math.abs(x + 146.4) < 1, bx = v ? x : x + 3.2, bz = v ? z + 3.2 : z; s.box(bx, y + .42, bz, v ? .5 : 1.9, .07, v ? 1.9 : .5, WOOD); for (const e of [-.7, .7]) s.box(bx + (v ? 0 : e), y - .2, bz + (v ? e : 0), v ? .4 : .08, .62, v ? .08 : .4, C.dark); s.wall(bx, bz, v ? .5 : 1.9, v ? 1.9 : .5, -1, .5) }
    n++
  }
}
export function grow(s, more = []) {
  paths = more
  const r = rng(2026)
  // (what stands or is laid out there, a cell a metre and a half: nothing grows through it)
  const taken = new Set(), K = (x, z) => Math.floor(x / 1.5) * 4096 + Math.floor(z / 1.5), mark = (x0, x1, z0, z1) => { for (let x = x0; x <= x1 + 1.5; x += 1.5) for (let z = z0; z <= z1 + 1.5; z += 1.5) taken.add(K(Math.min(x, x1), Math.min(z, z1))) }
  for (const o of s.solids) if (o.ax === undefined ? o.y0 < lift(o.x, o.z) + 2 : false) { const w = o.r ?? o.hw, d = o.r ?? o.hd; mark(o.x - w - .4, o.x + w + .4, o.z - d - .4, o.z + d + .4) }
  for (const t of s.ramps) if (Math.min(t.y0, t.y1) - lift(t.x0, t.z0) < 3) mark(Math.min(t.x0, t.x1) - 1, Math.max(t.x0, t.x1) + 1, Math.min(t.z0, t.z1) - 1, Math.max(t.z0, t.z1) + 1)
  for (const d of s.decks) if (!d.r1 && d.y - lift(d.x0, d.z0) > .5 && Math.min(d.x1 - d.x0, d.z1 - d.z0) < 3) mark(d.x0, d.x1, d.z0, d.z1)
  mark(-134, -90, 428, 434); mark(-212, -167, 418.4, 421.6); mark(LAAVU.x - 4, LAAVU.x + 4.5, LAAVU.z - 5, LAAVU.z + 3.4); mark(POND.x - POND.w / 2 - .4, POND.x + POND.w / 2 + .4, POND.z - POND.d / 2 - .4, POND.z + POND.d / 2 + .4)
  for (const r of s.bare ?? []) mark(...r)
  const free = (x, z) => !taken.has(K(x, z)), tree = (kind, x, z, size, sunk = .1) => { if (s.noTree?.(x, z, lift(x, z) + hill(x, z), size)) return; s.plant(kind, x, hill(x, z) - sunk, z, size); s.solids.push({ x, z, r: .16 * size, y0: lift(x, z) - 2, y1: lift(x, z) + 30 }) }
  for (let x = BOX.x0; x < BOX.x1; x += 3.4) for (let z = BOX.z0; z < BOX.z1; z += 3.4) {
    const px = x + r() * 3.2, pz = z + r() * 3.2, a = r(), b = r()
    if (!inside(px, pz) || inWild(px, pz, -1) || offPath(px, pz) < 2.2) continue
    if (wooded(px, pz) && GREEN_ROOM(px, pz, 2) && free(px, pz) && !nearRack(px, pz)) {
      if (a < .72) tree(noise(mapX(px), mapZ(pz), 9, 21) > .56 ? 'birch' : b < .22 ? 'pine' : 'spruce', px, pz, r.range(.75, 1.35)); else if (a < .9) s.plant(b < .4 ? 'fern' : b < .75 ? 'berry' : 'bush', px, hill(px, pz), pz, r.range(.6, 1.2)); else if (a < .94) s.plant('rock', px, hill(px, pz), pz, r.range(.3, .8))
    } else if (pave(px, pz) > 1 && free(px, pz) && !nearRack(px, pz)) {
      if (a < .03) tree('birch', px, pz, r.range(.5, .9)); else if (a < .09) s.plant('bush', px, hill(px, pz), pz, r.range(.5, 1.1))
    }
  }
  // the grass, thick by the woods' edges, thin on the open lawns
  for (let x = BOX.x0; x < BOX.x1; x += 1.7) for (let z = BOX.z0; z < BOX.z1; z += 1.7) { const px = x + r() * 1.7, pz = z + r() * 1.7; if (r() < .25 + noise(mapX(px), mapZ(pz), 5, 33) && inside(px, pz) && !inWild(px, pz, -1) && pave(px, pz) > .4 && free(px, pz)) s.plant('grass', px, hill(px, pz), pz, r.range(.5, 1.15)) }
  // (dice of its own: what is built elsewhere on the site doesn't move the stones and trees one finds one's way between here)
  deep(s, rng(2027), free, tree)
  climbers(s, r)
}
// the abandoned corner. Old spruces close together, pines where it is dry, birches at the light's edge; between them moss,
// blueberry, ferns, stones and windfalls, and the trail
function deep(s, r, free, tree) {
  const caps = [paint(0xb3301f, .5), paint(0x8a5a30, .4), paint(0xd8a53a, .4)], stem = paint(0xe6dcc4, .2)
  s.chunk('mushrooms', { near: 45 })
  for (let x = -214; x < 14; x += 2.9) for (let z = OLD_AT[1]; z < 443; z += 2.9) {
    const px = x + r() * 2.8, pz = z + r() * 2.8, a = r(), b = r(), w = wildness(px, pz)
    if (w < 0 || !inside(px, pz) || !free(px, pz) || offTrail(px, pz) < 1.9 || inR([-164.5, 0, -147.5, 440], px, pz)) continue
    // (thinner where the units stand, so one still sees what one is climbing)
    const open = inR([OLD_AT[0], OLD_AT[1], OLD_AT[2], 394], px, pz), thick = (open ? .3 : .62) * Math.min(1, .5 + w / 12), dry = noise(px, pz, 22, 13) > .6
    if (a < thick) tree(w < 5 && b < .5 || b < .16 ? 'birch' : dry ? 'pine' : 'spruce', px, pz, r() < .2 ? r.range(1.5, 1.95) : r.range(.7, 1.45), .15)
    else if (a < thick + .025) tree('snag', px, pz, r.range(.7, 1.2))
    else if (a < thick + .08) { const q = r.range(.35, 1.5); s.plant('rock', px, hill(px, pz) - q * .1, pz, q); if (q > .6) s.solids.push({ x: px, z: pz, r: q * .85, y0: lift(px, pz) - 2, y1: lift(px, pz) + hill(px, pz) + q * .75, fall: [[0, 0], [q * .5, q * .12], [q * .85, q * .35]] }); for (let k = 0; k < 3; k++) s.plant('moss', px + Math.cos(k * 2) * q, hill(px, pz), pz + Math.sin(k * 2) * q, .8) }
    else if (a < thick + .1) { const t = r() * TAU, ex = px + Math.cos(t) * 6.5, ez = pz - Math.sin(t) * 6.5; if (free(ex, ez) && offTrail(ex, ez) > 1.4 && offTrail((px + ex) / 2, (pz + ez) / 2) > 1.4) s.plant('log', px, Math.min(hill(px, pz), hill(ex, ez)), pz, r.range(.8, 1.2), { a: t }) }
    else if (a < thick + .13) s.plant('stump', px, hill(px, pz), pz, r.range(.7, 1.2))
    else if (a < thick + .17 && b < .8) tree('spruce', px, pz, r.range(.1, .35), 0)
    if (b > .9 && !open) for (let k = 0; k < 5; k++) { const t = k * 1.9, mx = px + Math.cos(t) * .5, mz = pz + Math.sin(t) * .4, h = .1 + (k % 3) * .04, p = caps[(b * 1000 | 0) % 3], y = hill(mx, mz); s.lathe(mx, y, mz, [[.02, 0], [.016, h]], stem, { seg: 5 }); s.lathe(mx, y + h - .02, mz, [[.075, 0], [.055, .035], [0, .05]], p, { seg: 8 }) }
  }
  for (let x = -214; x < 14; x += 1.15) for (let z = OLD_AT[1]; z < 443; z += 1.15) {
    const px = x + r() * 1.15, pz = z + r() * 1.15, a = r(), w = wildness(px, pz)
    if (w < 0 || !inside(px, pz) || !free(px, pz) || inR([-164.5, 0, -147.5, 440], px, pz) && a > .2) continue
    const path = offTrail(px, pz) < .75, wild = noise(mapX(px), mapZ(pz), 6, 8), berry = noise(px, pz, 7, 52), y = Math.max(hill(px, pz), .06)
    if (path) { if (a < .12) s.plant('moss', px, y - .04, pz, r.range(.3, .6)); continue }
    if (a < .2) s.plant('moss', px, y - .03, pz, r.range(.6, 1.6)); else if (berry > .52 && a < .62) s.plant('berry', px, y, pz, r.range(.7, 1.5)); else if (a < .3 + .16 * wild) s.plant('fern', px, y, pz, r.range(.7, 1.7)); else if (a < .5 && wild > .45) s.plant('grass', px, y, pz, r.range(.7, 1.6)); else if (a > .985 - .02 * wild && w < 14) s.plant('fireweed', px, y, pz, r.range(.8, 1.3)); else if (a > .955 && a < .963) s.plant('bush', px, y, pz, r.range(.8, 1.7))
  }
}
// ivy up everything there that has stood still long enough, and moss and seedlings on the floors it reaches
function climbers(s, r) {
  const rel = (y, x, z) => y - lift(x, z)
  for (const o of s.olds) { const top = Math.min(o.h * .85, 30), m = Math.round(o.r * top * 1.7); for (let k = 0; k < m; k++) { const a = r() * TAU, u = r() ** 1.7, y = o.y + u * top, side = Math.sin(a * 2 + o.x) * .35 + .65; if (r() > side) continue; if (o.box) { const w = o.box[0] / 2 + .3, d = o.box[1] / 2 + .3, e = r() < .7, sg = r() < .5 ? -1 : 1, t = r.range(-1, 1); s.plant('ivy', o.x + (e ? t * w : sg * w), y, o.z + (e ? sg * d : t * d), r.range(.8, 1.7), { a: e ? (sg > 0 ? 0 : Math.PI) : sg * Math.PI / 2 }) } else s.plant('ivy', o.x + Math.cos(a) * (o.r + .06), y, o.z + Math.sin(a) * (o.r + .06), r.range(.7, 1.6), { a: Math.PI / 2 - a }) } }
  const posts = s.solids.filter(o => o.r && o.r < .3 && Math.abs(rel(o.y0, o.x, o.z)) < .01 && rel(o.y1, o.x, o.z) > 6 && inWild(o.x, o.z))
  for (const o of posts) { const top = r.range(3, Math.min(rel(o.y1, o.x, o.z), 15)); for (let y = .2; y < top; y += .45) for (const a of [r() * 6.28, r() * 6.28]) s.plant('ivy', o.x + Math.cos(a) * .24, y, o.z + Math.sin(a) * .24, r.range(.4, .95), { a: Math.PI / 2 - a }) }
  for (const d of s.decks) if (!d.r1 && d.x1 - d.x0 > 6 && d.z1 - d.z0 > 6 && inWild((d.x0 + d.x1) / 2, (d.z0 + d.z1) / 2)) {
    const y = rel(d.y, (d.x0 + d.x1) / 2, (d.z0 + d.z1) / 2)
    if (y < 3) continue
    for (let k = 0; k < 90 - y * 1.6; k++) { const e = r() < .5, u = r() ** 2 * 2.4, x = e ? r.range(d.x0, d.x1) : (r() < .5 ? d.x0 + .3 + u : d.x1 - .3 - u), z = e ? (r() < .5 ? d.z0 + .3 + u : d.z1 - .3 - u) : r.range(d.z0, d.z1), q = r(); s.plant(q < .4 ? 'grass' : q < .6 ? 'fern' : q < .93 ? 'moss' : 'berry', x, y, z, r.range(.4, .95)) }
    for (let k = 0; k < 64; k++) { const e = r() < .5, sg = r() < .5, x = e ? r.range(d.x0, d.x1) : sg ? d.x0 - .05 : d.x1 + .05, z = e ? (sg ? d.z0 - .05 : d.z1 + .05) : r.range(d.z0, d.z1); s.plant('hang', x, y, z, r.range(.8, 2.6), { a: e ? (sg ? Math.PI : 0) : sg ? -Math.PI / 2 : Math.PI / 2 }) }
  }
}
