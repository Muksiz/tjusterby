// The three ships at Borgå's quays: M/S J.L. Runeberg, the white steamer that goes to Helsingfors in summer, and two old
// sailing ships laid up between the bridges: Glückauf, a white schooner, a restaurant now, and the coffee roastery's black one. All face +x and float with y = 0 at the water, their hulls shaped from
// their lines (nature/hull.js). Built with the sights' kit (sights.js), so each is a mesh and its glass, and its name.
import * as THREE from 'three/webgpu'
import { clamp, lerp } from '../../world/geo.js'
import { ball, box, cyl, part, signMesh } from '../../world/kit.js'
import { deck, rod, sheet, shell } from '../nature/hull.js'
import { kit } from './sights.js'

const WHITE = 0xf6f2e8, TEAK = 0x94602f, TEAK_DARK = 0x6e4524, PLANK = 0xc29a66, RED = 0x9c3a2c, IRON = 0x2b3136, STEEL = 0x8f989d, BUFF = 0xe2b23a, CANVAS = 0xece4cf, ROPE = 0x5b4a34, BUOY = 0xe8702a, SPAR = 0xb7854c
const N = 24, K = Array.from({ length: N + 1 }, (_, i) => i / N)

// The lines of a hull len long and wide wide: at(y, { in, stern, stem, sheer }): one of them, y high amidships: `in` how much
// narrower, stern and stem how far in from the ends it stops, sheer how much of the deck's curve (up at both ends) it has
function lines(len, wide, { bow = 2.2, lift = .7, aft = .3, tuck = .45 } = {}) {
  const half = (k, w) => wide / 2 * w * (1 - tuck * clamp((.22 - k) / .22, 0, 1) ** 2) * (k === 1 ? 0 : Math.pow(1 - clamp((k - .55) / .45, 0, 1) ** bow, .85))
  const rise = k => lift * clamp((k - .4) / .6, 0, 1) ** 2 + aft * clamp((.35 - k) / .35, 0, 1) ** 2
  return (y, { w = 1, stern = 0, stem = 0, sheer = 1 } = {}) => K.map(k => [lerp(-len / 2 + stern, len / 2 - stem, k), y + rise(k) * sheer, half(k, w)])
}
const port = l => l.map(([x, y, z]) => [x, y, -z]), up = (l, d) => l.map(([x, y, z]) => [x, y + d, z])
// how high and how wide a line is at x
const on = (l, x) => { const i = clamp(l.findIndex(q => q[0] >= x), 1, l.length - 1), [p, q] = [l[i - 1], l[i]], k = clamp((x - p[0]) / (q[0] - p[0]), 0, 1); return [lerp(p[1], q[1], k), lerp(p[2], q[2], k)] }
// a bulwark up from the deck's line to h over it, its inside a shade of its own, and a rail along its top
function bulwark(edge, h, outside, inside, rail) {
  const top = up(edge, h), inn = edge.map(([x, y, z], i) => [i === N ? x - .22 : x, y, Math.max(0, z - .1)]), parts = []
  for (const s of [1, -1]) { const m = l => s > 0 ? l : port(l), f = s < 0; parts.push(sheet([m(edge), m(top)], outside, f), sheet([m(up(inn, h)), m(inn)], inside, f)) }
  for (const m of [l => l, port]) for (let i = 0; i < N; i++) { const a = m(top)[i], b = m(top)[i + 1]; parts.push(rod([a[0], a[1], a[2]], [b[0], b[1], b[2]], .075, rail)) }
  parts.push(rod(top[0], port(top)[0], .075, rail), sheet([[port(edge)[0], edge[0]], [port(top)[0], top[0]]], outside), sheet([[inn[0], port(inn)[0]], [up(inn, h)[0], up(port(inn), h)[0]]].map(r => r.map(([x, y, z]) => [x + .1, y, z])), inside))
  return parts
}
// a railing round points [x, y, z]
const railing = (pts, h = .62, color = WHITE) => [...pts.map(q => rod(q, [q[0], q[1] + h, q[2]], .028, color)), ...pts.slice(1).flatMap((q, i) => [1, .5].map(k => rod([pts[i][0], pts[i][1] + h * k, pts[i][2]], [q[0], q[1] + h * k, q[2]], k === 1 ? .035 : .018, color)))]
const round = (x0, x1, y, z, step = 1) => { const n = Math.max(1, Math.round((x1 - x0) / step)), out = []; for (let i = 0; i <= n; i++) out.push([lerp(x0, x1, i / n), y, z]); return out }
const ring = (x, y, z, r = .2, color = BUOY) => part(new THREE.TorusGeometry(r, .055, 6, 14), color, { x, y, z })
// the portholes along a side: brass rims round dark glass, on the line l, dy under it
const portholes = (l, xs, dy) => xs.flatMap(x => { const [y, z] = on(l, x); return [1, -1].flatMap(s => [part(cyl(.15, .15, .06, 10), 0xb08d4a, { x, y: y - dy, z: s * (z - .03), rx: s * Math.PI / 2 }), part(cyl(.105, .105, .075, 10), 0x26343d, { x, y: y - dy, z: s * (z - .03), rx: s * Math.PI / 2 })]) })
// Finland's flag on its staff at the stern
const flag = (x, y) => [rod([x, y, 0], [x - .45, y + 1.7, 0], .035, SPAR), part(box(1.1, .68, .03), 0xf7f7f4, { x: x - .98, y: y + .98 }), part(box(1.11, .2, .04), 0x1f4f97, { x: x - .98, y: y + 1.22 }), part(box(.2, .69, .04), 0x1f4f97, { x: x - .8, y: y + .98 })]
const named = (g, text, w, h, at, look) => { for (const s of [1, -1]) { const m = signMesh(text, w, h, { w: 512, h: Math.round(512 * h / w), ...look }); m.position.set(at[0], at[1], s * at[2]); m.rotation.y = s > 0 ? 0 : Math.PI; g.add(m) } }

export function msruneberg() {
  const { put, b, add, win, done } = kit(), L = lines(17, 4, { bow: 2.1, lift: .75, aft: .3 })
  // the hull: a straight stem, a counter stern, red under the water, a brown strake along the white
  const low = L(-.9, { w: .62, stern: 2.2, stem: .9, sheer: 0 }), water = L(.02, { w: .95, stern: .9, stem: .25, sheer: 0 }), boot = L(.16, { w: .96, stern: .7, stem: .22, sheer: 0 }), mid = L(.78, { w: 1, stern: .12, stem: .08, sheer: .7 }), strake = L(.9, { w: 1.012, stern: .06, stem: .06, sheer: .74 }), edge = L(1.25)
  put(...shell([low, water, boot, mid, strake, edge], [RED, RED, WHITE, TEAK, WHITE]), deck(up(edge, -.02), PLANK), ...bulwark(edge, .45, WHITE, WHITE, TEAK), ...portholes(edge, [-6.2, -4.9, -3.6, 1, 2.3, 3.6, 4.9], .72))
  for (const s of [1, -1]) { const [y, z] = on(edge, 6.9); put(part(box(.12, .5, .1), IRON, { x: 6.9, y: y - .75, z: s * (z + .03) }), part(box(.5, .1, .1), IRON, { x: 6.9, y: y - .8, z: s * (z + .03) })) }
  // the saloon on the main deck, varnished, its front rounded off, and the boat deck over it out to the sides
  const D = 1.3
  b(TEAK, -1.35, D, 0, 9.3, 1.75, 3); b(TEAK, 3.5, D, 0, .5, 1.75, 2.3); b(TEAK_DARK, -1.35, D, 0, 9.36, .28, 3.06); b(TEAK_DARK, -1.35, D + 1.6, 0, 9.36, .12, 3.06)
  for (let i = 0; i < 8; i++) for (const ry of [0, Math.PI]) win((-5.3 + i * 1.13) * (ry ? -1 : 1), D + .55, 1.5, .8, .8, ry, { cross: false, bars: 0 })
  for (const u of [-.7, 0, .7]) win(u, D + .55, 3.75, .5, .8, Math.PI / 2, { cross: false, bars: 0 })
  b(TEAK_DARK, -6.02, D, 0, .06, 1.5, .8)
  const B = D + 1.75
  b(WHITE, -1.7, B, 0, 11.6, .14, 3.75); b(PLANK, -1.7, B + .14, 0, 11.4, .02, 3.55)
  for (const x of [-7.3, -6.6]) for (const s of [-1, 1]) put(rod([x, D, s * 1.45], [x, B, s * 1.65], .05, WHITE))
  for (const x of [-4.4, -2, .4, 2.8]) for (const s of [-1, 1]) put(rod([x, D + .4, s * 1.78], [x, B, s * 1.78], .04, WHITE))
  put(...railing([...round(-7.4, 4, B + .16, 1.8, 1.05), [4, B + .16, 0], ...round(-7.4, 4, B + .16, -1.8, 1.05).reverse(), [-7.4, B + .16, 0], [-7.4, B + .16, 1.8]]))
  // on it: the wheelhouse with its lamps, the smoking room, the funnel between them, the lifeboats on their davits
  b(TEAK, 2.5, B + .14, 0, 1.7, 1.55, 2.1); b(WHITE, 2.55, B + 1.69, 0, 2.2, .12, 2.6); b(TEAK_DARK, 2.5, B + .14, 0, 1.74, .22, 2.14)
  for (const u of [-.7, 0, .7]) win(u, B + .75, 3.35, .55, .65, Math.PI / 2, { cross: false, bars: 0 })
  for (const ry of [0, Math.PI]) win(ry ? -2.7 : 2.7, B + .75, 1.05, .75, .65, ry, { cross: false, bars: 0 })
  put(ring(1.95, B + .85, 1.09), ring(1.95, B + .85, -1.09), part(cyl(.11, .11, .22, 8), BUFF, { x: 2.6, y: B + 1.81 }))
  for (const s of [-1, 1]) b(s > 0 ? 0x2f8f4d : 0xc4342b, 2.7, B + 1.3, s * 1.14, .3, .2, .14)
  b(TEAK, -2.9, B + .14, 0, 2.5, 1.35, 1.7); b(WHITE, -2.9, B + 1.49, 0, 2.8, .1, 2)
  for (const x of [-3.6, -2.9, -2.2]) for (const ry of [0, Math.PI]) win(ry ? -x : x, B + .65, .85, .45, .55, ry, { cross: false, bars: 0 })
  add(cyl(.52, .58, 2.5, 18), BUFF, { x: .05, y: B + .14, rz: .07 }); add(cyl(.545, .53, .5, 18), IRON, { x: -.13, y: B + 2.6, rz: .07 }); add(cyl(.62, .66, .14, 18), WHITE, { x: .05, y: B + .14 }); add(cyl(.055, .055, 2.7, 6), STEEL, { x: .68, y: B + .14, rz: .07 })
  for (const s of [-1, 1]) {
    const boat = lines(2.2, .8, { bow: 1.8, lift: .12, aft: .1, tuck: .8 }), y = B + .5, move = l => l.map(([x, v, z]) => [x - .4 - 4.75, v + y, z])
    const a = move(boat(0, { w: .5, stern: .35, stem: .3, sheer: 0 })), c = move(boat(.42))
    const side = l => l.map(([x, v, z]) => [x, v, z + s * 1.25]), other = l => l.map(([x, v, z]) => [x, v, -z + s * 1.25])
    put(sheet([side(a), side(c)], WHITE), sheet([other(a), other(c)], WHITE, true), sheet([side(c), other(c)], CANVAS), sheet([side(a), other(a)], WHITE, true))
    for (const x of [-6, -4.3]) put(rod([x, B + .14, s * 1.7], [x, B + 1.25, s * 1.72], .04, WHITE), rod([x, B + 1.25, s * 1.72], [x, B + 1.45, s * 1.25], .04, WHITE), rod([x, B + 1.45, s * 1.25], [x, B + .95, s * 1.25], .02, ROPE))
    // (ventilators, their mouths ahead)
    add(cyl(.12, .14, .9, 10), BUFF, { x: 1.15, y: B + .14, z: s * .75 }); add(ball(.24, 2), BUFF, { x: 1.18, y: B + 1.1, z: s * .75 }); add(cyl(.17, .17, .1, 10), RED, { x: 1.4, y: B + 1.1, z: s * .75, rz: -Math.PI / 2 })
  }
  // benches on the foredeck, the hatch, the winch, the mast with its stays and the staff at the stern
  const [fy] = on(edge, 5.2)
  b(TEAK, 5, fy - .05, 0, 1.1, .3, 1.1); b(CANVAS, 5, fy + .25, 0, 1.2, .08, 1.2); add(cyl(.17, .17, .8, 8), IRON, { x: 6.35, y: fy + .35, z: -.4, rx: Math.PI / 2 }); b(IRON, 6.35, fy, 0, .4, .3, .5)
  const [my] = on(edge, 4.1), top = [4.1, my + 5.6, 0]
  put(rod([4.1, my, 0], top, .075, SPAR), rod(top, [8.3, 2.5, 0], .018, IRON), rod(top, [-.9, B + 2.3, 0], .018, IRON), part(ball(.1, 1), WHITE, { x: 4.2, y: my + 4.2 }))
  for (const s of [-1, 1]) for (const dx of [-.5, .3]) put(rod(top, [4.1 + dx, my + .45, s * 1.6], .016, IRON))
  for (const x of [-7.7, -7.1]) for (const s of [-1, 1]) b(TEAK, x + .3, on(edge, -7)[0], s * .8, .5, .32, .9)
  put(...flag(-8.25, on(edge, -8.3)[0] + .4))
  const g = done()
  named(g, 'J.L. RUNEBERG', 3.4, .42, [-1.7, B + .5, 1.86], { bg: '#f6f2e8', fg: '#2b3136', font: '700 46px Rubik, sans-serif' })
  return g
}

// An old sailing ship len long and wide wide, laid up and serving guests on deck. sheer: how much her deck rises to [the bow,
// the stern]; paint: { hull, strake, boot }; masts: each [x, height, how far back its boom goes, whether it has a gaff too]; houses: the deckhouses, each { x, w (along her), h, wall, roof, windows }; tables: [x0,
// x1], where the guests sit, awning: under one or in the open, round a low skylight; board: what is painted along her side, and at which x
function sailer({ len, wide, sheer: [lift, aft], paint, masts, houses = [], tables, awning = false, board, look }) {
  const { put, b, add, win, done, glass } = kit(), { hull: HULL, strake: BAND, boot: BOOT } = paint, E = len / 2, L = lines(len, wide, { bow: 1.7, lift, aft, tuck: .3 })
  // the hull with its strake, and a clipper bow under the bowsprit
  const low = L(-.9, { w: .5, stern: 1.6, stem: 2.1, sheer: 0 }), water = L(.02, { w: .92, stern: .7, stem: 1.25, sheer: 0 }), boot = L(.18, { w: .94, stern: .6, stem: 1.1, sheer: 0 }), mid = L(.98, { w: 1, stern: .1, stem: .36, sheer: .85 }), strake = L(1.1, { w: 1.01, stern: .05, stem: .28, sheer: .9 }), edge = L(1.35), W = wide / 2 - .3
  put(...shell([low, water, boot, mid, strake, edge], [BOOT, BOOT, HULL, BAND, HULL]), deck(up(edge, -.02), PLANK), ...bulwark(edge, .42, HULL, WHITE, SPAR), ...portholes(edge, round(-E + 2.7, E - 4, 0, 0, 1.25).map(q => q[0]).filter(x => Math.abs(x - board.x) > .1), .72))
  const [by] = on(edge, E - .3), tip = [E + 2.4, by + 1.35, 0]
  put(rod([E - 1.4, by + .25, 0], tip, .1, SPAR), rod([E - .05, by - .5, 0], tip, .02, IRON), part(ball(.17, 2), BUFF, { x: E - .05, y: by + .05, sx: 1.5 }))
  // the masts with their topmasts, and what they carry: a gaff and a boom each, the sail furled between them
  for (const [x, h, back, gaff] of masts) {
    const [y] = on(edge, x), at = v => y + v, head = [x, at(h), 0]
    put(rod([x, y, 0], [x, at(h * .68), 0], .12, SPAR), rod([x + .1, at(h * .6), 0], head, .07, SPAR), part(ball(.1, 1), WHITE, { x, y: at(h) }), part(box(.5, .06, .7), SPAR, { x: x + .05, y: at(h * .62) }))
    put(rod([x - .1, at(2.75), 0], [x - back, at(2.95), 0], .075, SPAR))
    if (gaff) put(rod([x - .1, at(3.35), 0], [x - back * .8, at(3.7), 0], .06, SPAR), rod([x, at(h * .66), 0], [x - back * .8, at(3.7), 0], .014, IRON))
    for (let i = 0; i < 5; i++) { const t = (i + .5) / 5; put(part(cyl(.17 + .03 * (i % 2), .19, back * .19, 8), CANVAS, { x: x - .25 - back * .72 * t + back * .09, y: at(3.08 + .28 * t), rz: Math.PI / 2 - .08 })) }
    put(rod([x, at(h * .66), 0], [x - back, at(2.95), 0], .014, IRON), rod([x - back + .1, at(2.95), 0], [x - back + .1, on(edge, x - back)[0], 0], .02, ROPE))
    // the shrouds down to the sides, with the ratlines across them
    for (const s of [-1, 1]) {
      const feet = [-.55, 0, .55].map(d => { const [q, z] = on(edge, x + d); return [x + d, q + .42, s * z] }), hound = [x, at(h * .62), 0]
      for (const f of feet) put(rod(f, hound, .018, IRON))
      for (let k = 1; k < 9; k++) { const t = k / 10, p = feet.map(f => f.map((v, j) => lerp(v, hound[j], t))); put(rod(p[0], p[2], .011, ROPE)) }
    }
  }
  const [[fx, fh], [mx, mh] = [-E + .3, .9]] = masts, fore = on(edge, fx)[0], main = on(edge, mx)[0]
  put(rod([fx, fore + fh - .2, 0], tip, .016, IRON), rod([fx, fore + fh * .63, 0], [E + 1.1, by + .95, 0], .016, IRON), rod([fx, fore + fh - .2, 0], [mx, main + mh - .4, 0], .012, IRON), part(cyl(.12, .16, 3, 8), CANVAS, { x: E + .9, y: by + 1, rz: 1.05 }))
  // the deckhouses, a door forward in each
  for (const { x, w, h, wall, roof, windows } of houses) {
    const [y] = on(edge, x), d = Math.min(W * 2 - .9, 2.1)
    b(wall, x, y - .1, 0, w, h + .1, d); b(roof, x, y + h, 0, w + .3, .12, d + .3); b(TEAK_DARK, x + w / 2 + .03, y, .3, .06, h - .1, .7)
    for (let i = 0; i < windows; i++) for (const ry of [0, Math.PI]) { const u = x + ((i + .5) / windows - .5) * (w - .4); win(ry ? -u : u, y + h * .38, d / 2, Math.min(.62, (w - .4) / windows - .34), .6, ry, { cross: false, bars: 0 }) }
  }
  // the guests under their awning: tables, benches, a string of lamps
  const [a0, a1] = tables, am = (a0 + a1) / 2, al = a1 - a0, [ay] = on(edge, am), A = ay + 1.95, n = Math.round(al / .5), t = Math.max(2, Math.round(al / 1.4))
  if (awning) for (let i = 0; i <= 2; i++) for (const s of [-1, 1]) put(rod([a0 + .15 + i * (al - .3) / 2, ay, s * W], [a0 + .15 + i * (al - .3) / 2, A, s * W], .035, WHITE))
  if (awning) for (const s of [-1, 1]) { put(part(box(al, .05, W + .22), CANVAS, { x: am, y: A + .2, z: s * (W + .22) / 2 * .94, rx: s * .3 })); for (let i = 0; i < n; i++) put(part(box(al / n - .08, .22, .03), i % 2 ? CANVAS : BOOT, { x: a0 + (i + .5) * al / n, y: A - .24, z: s * (W + .14) })) }
  for (let i = 0; i < t; i++) for (const s of [-1, 1]) {
    const x = a0 + (i + .5) * al / t, z = s * W * .56
    b(TEAK, x, ay + .55, z, .75, .06, .6); b(IRON, x, ay, z, .08, .55, .08); b(0xf4efe2, x + .15, ay + .61, z, .16, .03, .16)
    for (const d of [-.6, .6]) b(TEAK_DARK, x + d, ay, z, .3, .34, .5)
  }
  if (awning) for (let i = 0; i < n; i++) for (const s of [-1, 1]) glass.push(part(ball(.055, 1), 0xffffff, { x: a0 + (i + .5) * al / n, y: A - .12, z: s * (W - .04) }))
  else {
    // (in the open: the skylight between the tables, the stairs down aft, and lamps on a line from the mast to the stern)
    b(TEAK, am, ay, 0, al * .42, .42, .8); for (const s of [-1, 1]) glass.push(part(box(al * .38, .03, .3), 0xffffff, { x: am, y: ay + .44, z: s * .2 })); b(TEAK_DARK, am, ay + .42, 0, al * .43, .05, .06)
    const top = [fx, fore + 3.9], end = [-E + .3, on(edge, -E + .3)[0] + 1.7]
    put(rod([...end.slice(0, 1), end[1] - 1.7, 0], [...end, 0], .035, SPAR))
    for (let i = 0; i < 12; i++) { const q = k => [lerp(top[0], end[0], k), lerp(top[1], end[1], k) - 1.2 * 4 * k * (1 - k) * .35, .5 * Math.sin(k * 3.14)], a = q(i / 12), c = q((i + 1) / 12); put(rod(a, c, .01, ROPE)); if (i) glass.push(part(ball(.06, 1), 0xffffff, { x: a[0], y: a[1] - .08, z: a[2] })) }
  }
  // the wheel, the capstan, a coiled rope, a ring on each side
  const [hy] = on(edge, -E + .8)
  put(part(new THREE.TorusGeometry(.32, .045, 6, 14), TEAK_DARK, { x: -E + .75, y: hy + .85, ry: Math.PI / 2 }), part(box(.2, .8, .25), TEAK_DARK, { x: -E + .9, y: hy }))
  add(cyl(.2, .26, .5, 10), IRON, { x: E - 1.9, y: on(edge, E - 1.9)[0] }); add(cyl(.28, .28, .14, 12), ROPE, { x: E - 2.6, y: on(edge, E - 2.6)[0], z: .75 })
  for (const s of [-1, 1]) put(ring(a1 + .1, ay + .75, s * W, .18))
  put(...flag(-E + .2, on(edge, -E + .2)[0] + .35))
  const g = done(), [ny, nz] = on(edge, board.x)
  named(g, board.text, board.w, .32, [board.x, ny + .21, nz + .05], look)
  return g
}

// Glückauf: white, the longer of the two, a saloon aft and a galley forward
export const gluckauf = () => sailer({
  len: 17, wide: 3.9, sheer: [.95, .45], paint: { hull: WHITE, strake: 0x2c5a86, boot: 0x2c5a86 }, masts: [[4, 9.4, 4.6, true], [-2.9, 10.2, 4, true]], tables: [-2.1, 3.3], awning: true, board: { text: 'GLÜCKAUF', x: -.4, w: 2.2 },
  houses: [{ x: -5.2, w: 3.8, h: 1.55, wall: TEAK, roof: WHITE, windows: 5 }, { x: 5.4, w: 1.1, h: 1.15, wall: TEAK, roof: WHITE, windows: 1 }], look: { bg: '#f6f2e8', fg: '#2c5a86', font: '700 60px Rubik, sans-serif' },
})
// and the coffee roastery's boat, black: one mast far forward with a long boom, her deck flat and open
export const rosteribaten = () => sailer({
  len: 13, wide: 3.4, sheer: [.28, .08], paint: { hull: 0x22303b, strake: WHITE, boot: RED }, masts: [[2.9, 8.8, 7]], tables: [-4.6, 1.6], board: { text: 'ROSTERIET', x: -.9, w: 2 },
  look: { bg: '#22303b', fg: '#e2b23a', font: '700 60px Rubik, sans-serif' },
})
