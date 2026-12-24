// The bicycle in the garage (garage.js), a green town bike: lugged frame, mudguards on stays, a sprung leather saddle, bell,
// lamp and basket, a guard over its chain and a carrier behind. Built upright round the point between its wheels, side on
// along z with its nose towards +z, and then leant over towards the wall at its right (+x).
import * as THREE from 'three/webgpu'
import { cloth, drum, orb, pipe, ring, rod, soft, slab, turned } from './pieces.js'

const HALF = Math.PI / 2, TAU = Math.PI * 2
const GREEN = 0x2f7a68, CREAM = 0xefe7d4, STEEL = 0xc3cacf, BLACK = 0x222427, GUM = 0xb08a5c, LEATHER = 0x6b3f26, BRASS = 0xcfa456, WICKER = 0xb58d58
const PAINT = { rough: .22 }, RUBBER = { rough: .85 }, HIDE = { rough: .42 }

// add(geometry, colour, place, surface, options): garage.js's; x: where its wheels stand, y0: the floor, lean: radians
export function bicycle(add, { x, z }, y0, lean = .1) {
  const over = new THREE.Matrix4().makeRotationZ(-lean).setPosition(x, y0, z)
  const put = (geo, color, surf = 'plain', o) => add(geo.applyMatrix4(over), color, {}, surf, o)
  const tube = (a, b, r, color = GREEN, surf = 'plain', o = PAINT, r2 = r) => put(rod(a, b, r, 12, r2), color, surf, o)
  const steel = (a, b, r, r2 = r) => put(rod(a, b, r, 8, r2), STEEL, 'brushed')
  const line = (pts, r, color, surf = 'plain', o = PAINT, seg = 22, sides = 8) => put(pipe(pts, r, seg, sides), color, surf, o)
  const HUB = .352, R = .334, front = .54, back = -.5, bb = [0, .29, -.07], chain = -.048
  const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t)

  // ---------- the wheels ----------
  for (const wz of [front, back]) {
    const wheel = (r, t, color, surf, o, sides = 9) => put(new THREE.TorusGeometry(r, t, sides, 44).rotateY(HALF).translate(0, HUB, wz), color, surf, o)
    wheel(R, .018, BLACK, 'plain', RUBBER); wheel(R - .011, .0165, GUM, 'plain', RUBBER)
    // (the rim: two edges and the well between them)
    put(new THREE.CylinderGeometry(R - .024, R - .024, .024, 52, 1, true).rotateZ(HALF).translate(0, HUB, wz), STEEL, 'brushed')
    for (const s of [-1, 1]) put(new THREE.TorusGeometry(R - .021, .0036, 6, 52).rotateY(HALF).translate(s * .0125, HUB, wz), STEEL, 'brushed')
    const wide = wz === front ? .034 : .044
    put(drum(.013, .013, wide * 2, 14).translate(0, -wide, 0).rotateZ(HALF).translate(0, HUB, wz), STEEL, 'brushed')
    for (const s of [-1, 1]) { put(drum(.026, .026, .004, 18).rotateZ(HALF).translate(s * wide * .82, HUB, wz), STEEL, 'brushed'); put(drum(.0095, .0095, .012, 6).rotateZ(HALF).translate(s * (wide + .022), HUB, wz), STEEL, 'brushed') }
    for (let i = 0; i < 32; i++) {
      const s = i % 2 ? 1 : -1, a = i * TAU / 32, b = a + (i % 4 < 2 ? .85 : -.85)
      put(rod([s * wide * .82, HUB + Math.sin(b) * .022, wz + Math.cos(b) * .022], [s * .004, HUB + Math.sin(a) * (R - .025), wz + Math.cos(a) * (R - .025)], .0011, 3), 0xdde2e5, 'brushed')
    }
    steel([0, HUB - R + .024, wz + .02], [0, HUB - R + .062, wz + .022], .0028); put(slab(.006, .022, .06).translate(0, HUB + R * .52, wz), 0xe8902e, 'plain', { rough: .2 })
    // the mudguard, rounded across, a cream line along it, held by two stays
    const g = wz === front ? [.5, 2.62] : [.62, 3.12], ahead = wz === front ? 1 : -1, arc = t => g[0] + (g[1] - g[0]) * t
    const on = (t, r, side) => [side, HUB + Math.sin(arc(t)) * r, wz + ahead * -Math.cos(arc(t)) * r]
    put(cloth(30, 6, (u, v) => { const q = v * 2 - 1; return on(u, R + .043 - .013 * q * q, q * .028) }), GREEN, 'plain', PAINT)
    line(Array.from({ length: 9 }, (_, i) => on(.01 + i / 8 * .98, R + .0425, 0)), .0022, CREAM, 'plain', PAINT, 34, 5)
    for (const t of wz === front ? [.03, .97] : [.6, .97]) for (const s of [-1, 1]) steel([s * (wide + .012), HUB, wz], on(t, R + .031, s * .026), .0024)
  }

  // ---------- the frame ----------
  const seat = [0, .845, -.212], headTop = [0, .905, .388], headLow = [0, .735, .435], fork = [0, .712, .4415], down = mix(headLow, headTop, .16), top = mix(headLow, headTop, .8)
  tube(bb, seat, .0145); tube(bb, down, .016); tube(mix(bb, seat, .965), top, .0135); tube(headLow, headTop, .0185)
  for (const [a, b, r] of [[seat, bb, .0175], [down, bb, .019], [top, seat, .0165], [bb, seat, .0175], [bb, down, .019]]) tube(a, mix(a, b, .075), r, 0x276655)
  tube([-.036, bb[1], bb[2]], [.036, bb[1], bb[2]], .023); for (const s of [-1, 1]) steel([s * .036, bb[1], bb[2]], [s * .042, bb[1], bb[2]], .019)
  for (const p of [headLow, headTop]) put(ring(.0215, .0045, 22, 8).rotateX(-.27).translate(...p), STEEL, 'brushed')
  put(orb(.013, 1).scale(1, 1.3, .35).translate(...mix(headLow, headTop, .5)).translate(0, .005, .019), BRASS, 'brushed')
  for (const s of [-1, 1]) {
    // the stays to the back wheel, and the fork's blades, drawn out forward at the foot
    line([[s * .02, bb[1], bb[2] - .01], [s * .034, .305, -.2], [s * .054, HUB, back]], .0085, GREEN); line([[s * .012, seat[1] - .015, seat[2]], [s * .036, .72, -.29], [s * .054, HUB, back]], .0068, GREEN)
    put(soft(.006, .034, .04, .003).translate(s * .054, HUB - .017, back), GREEN, 'plain', PAINT)
    line([[s * .012, fork[1], fork[2]], [s * .034, .69, .449], [s * .043, .5, .492], [s * .043, HUB, front]], .0105, GREEN); put(orb(.0125, 1).translate(s * .043, HUB, front), GREEN, 'plain', PAINT)
  }
  put(soft(.066, .022, .032, .009).translate(0, fork[1] - .012, fork[2]), GREEN, 'plain', PAINT)

  // ---------- what turns: the chain, its wheel and guard, cranks and pedals ----------
  const disc = (px, r) => put(new THREE.TorusGeometry(r, .0035, 6, 40).rotateY(HALF).translate(px, bb[1], bb[2]), STEEL, 'brushed')
  disc(chain, .088); disc(chain, .036)
  for (let i = 0; i < 40; i++) { const a = i * TAU / 40; put(slab(.003, .009, .0055).translate(0, .087, 0).rotateX(a).translate(chain, bb[1], bb[2]), STEEL, 'brushed') }
  for (let i = 0; i < 5; i++) put(slab(.004, .056, .013).translate(0, .033, 0).rotateX(i * TAU / 5 + .2).translate(chain, bb[1], bb[2]), STEEL, 'brushed')
  put(drum(.034, .034, .008, 18).rotateZ(HALF).translate(chain + .006, HUB, back), 0x8f979c, 'brushed')
  for (const s of [-1, 1]) put(rod([chain, bb[1] + s * .088, bb[2]], [chain, HUB + s * .034, back], .0032, 5), 0x6d7478, 'brushed')
  {
    // (the guard: a cover over the upper half of it, from in front of the big wheel back to the hub)
    const p = [], s = new THREE.Shape(), big = .112, small = .05
    for (let i = 0; i <= 12; i++) { const a = -.35 + i / 12 * 1.95; p.push([bb[2] + Math.cos(a) * big, bb[1] + Math.sin(a) * big]) }
    for (let i = 0; i <= 8; i++) { const a = 1.68 + i / 8 * 1.6; p.push([back + Math.cos(a) * small, HUB + Math.sin(a) * small]) }
    p.push([back, HUB + .006], [bb[2] - .06, bb[1] + .034], [bb[2] + .05, bb[1] + .02])
    s.setFromPoints(p.map(q => new THREE.Vector2(...q)))
    const plate = (depth, at, k) => new THREE.ExtrudeGeometry(s, { depth, bevelSize: .002, bevelThickness: .002, bevelSegments: 1 }).scale(-1, 1, 1).rotateY(HALF).translate(at, k, 0)
    const g = plate(.003, chain - .017, 0), index = Array.from({ length: g.attributes.position.count }, (_, i) => i % 3 === 1 ? i + 1 : i % 3 === 2 ? i - 1 : i)
    g.setIndex(index); put(g.toNonIndexed(), GREEN, 'plain', PAINT)
    line(p.slice(2, 20).map(([a, b]) => [chain - .0205, b - .013 * (b > bb[1] + .05 ? 1 : 0), a]), .0018, CREAM, 'plain', PAINT, 40, 5)
  }
  for (const [s, a] of [[-1, -.75], [1, -.75 + Math.PI]]) {
    const px = s * .064, e = [px, bb[1] + Math.sin(a) * .165, bb[2] + Math.cos(a) * .165]
    steel([s * .038, bb[1], bb[2]], [s * .072, bb[1], bb[2]], .011); put(rod([px, bb[1], bb[2]], e, .0085, 10, .0065), STEEL, 'brushed'); put(orb(.012, 1).translate(...e), STEEL, 'brushed')
    steel(e, [s * .15, e[1], e[2]], .004)
    for (const d of [-.028, .028]) { put(soft(.082, .02, .018, .006).translate(s * .108, e[1] - .01, e[2] + d), BLACK, 'plain', RUBBER); put(slab(.034, .01, .002).translate(s * .108, e[1] - .005, e[2] + d * 1.36), 0xe8902e, 'plain', { rough: .2 }) }
    for (const d of [.066, .15]) put(slab(.003, .016, .06).translate(s * d, e[1] - .008, e[2]), STEEL, 'brushed')
  }

  // ---------- the saddle ----------
  const post = [0, .985, -.252], S = [0, 1.012, -.262]
  steel(seat, post, .0115); put(drum(.018, .018, .02, 16).translate(seat[0], seat[1] + .002, seat[2]), STEEL, 'brushed'); steel([-.026, seat[1] + .012, seat[2] - .012], [.026, seat[1] + .012, seat[2] - .012], .0045)
  // (broad behind and narrow in front, its sides drawn down over the rails)
  const half = t => .017 + .066 * (1 - THREE.MathUtils.smoothstep(t, .1, .62)) * Math.min(1, .55 + t * 6), hide = (u, v) => {
    const q = u * 2 - 1, w = half(v), fall = Math.pow(Math.abs(q), 3.2)
    return [Math.sign(q) * w * Math.sin(Math.min(1, Math.abs(q) * 1.15) * HALF), S[1] + .043 - fall * .045 - .011 * Math.sin(v * Math.PI) + .01 * (1 - v), S[2] - .115 + v * .262]
  }
  put(cloth(16, 20, (u, v) => hide(1 - u, v)), LEATHER, 'plain', HIDE)
  put(cloth(16, 3, (u, v) => { const a = hide(u, 0), b = [a[0] * .97, a[1] - .022 * v, a[2] - .006 * Math.sin(v * Math.PI)]; return b }), LEATHER, 'plain', HIDE)
  for (const [dx, v] of [[-.05, .05], [0, .03], [.05, .05], [0, .97]]) put(orb(.0052, 1).scale(1, .5, 1).translate(dx, S[1] + (dx ? .047 : .053), S[2] - .115 + v * .262), BRASS, 'brushed')
  for (const s of [-1, 1]) {
    line([[s * .012, S[1] + .02, S[2] + .13], [s * .02, S[1] - .004, S[2] + .05], [s * .022, S[1] - .006, S[2] - .04], [s * .048, S[1] - .022, S[2] - .09]], .0036, STEEL, 'brushed', {})
    // (a coil of spring under each side)
    line(Array.from({ length: 33 }, (_, i) => { const a = i / 32 * TAU * 4; return [s * .05 + Math.cos(a) * .014, S[1] - .022 + i / 32 * .046, S[2] - .09 + Math.sin(a) * .014] }), .0026, STEEL, 'brushed', {}, 56, 4)
  }
  put(soft(.05, .02, .034, .006).translate(0, S[1] - .018, S[2] + .008), STEEL, 'brushed')

  // ---------- the handlebar ----------
  const stem = [0, 1.02, .357], bar = [0, 1.028, .398]
  steel(headTop, stem, .0115); put(drum(.017, .019, .018, 6).rotateX(-.27).translate(...headTop), STEEL, 'brushed'); line([[0, 1.012, .359], [0, 1.03, .366], bar], .0125, STEEL, 'brushed', {}, 8); put(drum(.017, .017, .034, 16).translate(0, -.017, 0).rotateZ(HALF).translate(...bar), STEEL, 'brushed')
  const end = s => [s * .262, 1.075, .17]
  line([end(-1), [-.262, 1.076, .25], [-.232, 1.072, .335], [-.12, 1.038, .392], bar, [.12, 1.038, .392], [.232, 1.072, .335], [.262, 1.076, .25], end(1)], .011, STEEL, 'brushed', {}, 48, 10)
  for (const s of [-1, 1]) {
    const [ex, ey, ez] = end(s)
    // grips with a ring at each end, stitched leather; a brake lever before each and its cable down to the frame
    put(rod([ex, ey, ez - .012], [ex, ey + .001, ez + .1], .0165, 14, .0155), LEATHER, 'plain', HIDE); for (const d of [-.012, .1]) put(new THREE.TorusGeometry(.0155, .0032, 7, 18).translate(ex, ey, ez + d), BRASS, 'brushed')
    for (let i = 0; i < 7; i++) put(new THREE.TorusGeometry(.0166, .0011, 4, 16).translate(ex, ey, ez + .004 + i * .0135), 0x4c2b19, 'plain', HIDE)
    put(soft(.026, .024, .024, .006).translate(ex - s * .004, ey - .012, ez + .13), STEEL, 'brushed')
    line([[ex - s * .006, ey - .008, ez + .142], [ex - s * .01, ey - .034, ez + .125], [ex - s * .008, ey - .043, ez + .05], [ex - s * .004, ey - .046, ez - .012]], .0044, STEEL, 'brushed', {}, 18, 7); put(orb(.0068, 1).translate(ex - s * .004, ey - .046, ez - .014), STEEL, 'brushed')
    line([[ex - s * .008, ey - .004, ez + .142], [ex - s * .04, ey + .03, ez + .25], [s * .1, 1.03, .47], [s * .03, .9, .45], s > 0 ? [.014, .73, .47] : [-.017, .73, .37]], .0028, BLACK, 'plain', { rough: .5 }, 30, 6)
  }
  line([[-.017, .73, .37], [-.018, .52, .17], [-.018, .34, -.03]], .0024, BLACK, 'plain', { rough: .5 }, 10, 5)
  // the bell, its striker
  put(turned([[0, .021], [.012, .0195], [.021, .013], [.0245, .003], [.0245, 0], [.0225, 0]].reverse(), 26).translate(-.17, 1.074, .368), BRASS, 'brushed'); put(drum(.02, .02, .006, 18).translate(-.17, 1.067, .368), BLACK, 'plain', { rough: .4 }); put(orb(.0045, 1).translate(-.17, 1.096, .368), BRASS, 'brushed'); steel([-.17, 1.07, .352], [-.137, 1.074, .34], .0026)
  // the lamp on its bracket, a bullet of steel with a ribbed glass, and the red one behind
  const lamp = [0, .795, .512]
  steel([0, .76, .438], [0, .772, .5], .005); put(turned([[0, -.062], [.014, -.058], [.028, -.036], [.036, -.004], [.0375, .018], [.034, .02]], 26).rotateX(HALF).translate(...lamp), STEEL, 'brushed')
  put(turned([[.034, .0185], [.026, .024], [.012, .028], [0, .029]], 24).rotateX(HALF).translate(...lamp), 0xf6f2df, 'plain', { rough: .06 }); for (const s of [-.017, 0, .017]) put(slab(.0018, .056, .003).translate(s, lamp[1] - .028, lamp[2] + .0265), 0xdcd8c4, 'plain', { rough: .1 })
  put(soft(.03, .042, .02, .008).translate(0, .552, -.838), 0xb3231d, 'plain', { rough: .12 })

  // ---------- the carrier and the basket ----------
  const cy = HUB + R + .068
  for (const s of [-1, 1]) { line([[s * .012, cy + .012, -.27], [s * .058, cy + .004, -.33], [s * .06, cy, -.5], [s * .058, cy, -.68], [0, cy, -.708]], .005, STEEL, 'brushed', {}, 24, 7); steel([s * .058, HUB, back], [s * .06, cy, -.62], .004); steel([s * .058, HUB, back], [s * .06, cy, -.44], .004) }
  for (const d of [-.4, -.47, -.54, -.61]) steel([-.06, cy, d], [.06, cy, d], .0036)
  line([[-.03, cy + .008, -.66], [-.034, cy + .022, -.5], [-.03, cy + .03, -.36], [.03, cy + .03, -.36], [.034, cy + .022, -.5], [.03, cy + .008, -.66]], .0032, STEEL, 'brushed', {}, 30, 6)
  const by = .795, bz = .665, H = .2, oval = (a, t, r = 1) => [Math.cos(a) * (.128 + .034 * t) * r, by + H * t, bz + Math.sin(a) * (.088 + .024 * t) * r]
  // (stakes, and withies going in front of one and behind the next)
  for (let j = 0; j < 13; j++) line(Array.from({ length: 41 }, (_, i) => oval(i / 40 * TAU, (j + .5) / 13, 1 + (i % 4 < 2 ? 1 : -1) * (j % 2 ? 1 : -1) * .012)), .0076, j % 5 === 3 ? 0x8d6538 : WICKER, 'plain', { rough: .75 }, 60, 4)
  for (let i = 0; i < 24; i++) { const a = i / 24 * TAU; put(rod(oval(a, 0), oval(a, 1.02), .0042, 5), 0xa47c49, 'plain', { rough: .8 }) }
  for (const s of [-1, 1]) line(Array.from({ length: 65 }, (_, i) => { const a = i / 64 * TAU, p = oval(a, 1.03), k = a * 14 + s * HALF; return [p[0] + Math.cos(a) * Math.cos(k) * .007, p[1] + Math.sin(k) * .007, p[2] + Math.sin(a) * Math.cos(k) * .007] }), .0068, WICKER, 'plain', { rough: .75 }, 112, 4)
  put(drum(1, 1, .008, 28).scale(.127, 1, .087).translate(0, by, bz), 0xa47c49, 'wicker')
  for (const s of [-1, 1]) {
    // its straps round the handlebar, and the rests under it
    line([[s * .07, by + H * .72, bz - .105], [s * .072, 1.0, .53], [s * .074, 1.052, .42], [s * .074, 1.03, .385], [s * .072, .985, .47], [s * .07, by + H * .6, bz - .102]], .0055, LEATHER, 'plain', HIDE, 26, 6)
    steel([s * .046, HUB + .004, front + .004], [s * .075, by, bz + .02], .0038)
  }
}
