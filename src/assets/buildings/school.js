// The schools' building, for a kit (sights.js kit): two floors, w wide and d deep about z, its front towards +z; three looks (brick under a
// hipped roof, yellow brick with the sixties' long bands of windows, plaster with a turret). schoolYard: what stands on the
// asphalt before it. col: the doors' colour and the play things'
import { box, cyl, cone, gable } from '../../world/kit.js'
import { hip } from './sights.js'

const WHITE = 0xf4f0e4, GRANITE = 0x8b8880, DARK = 0x2f3336, IRON = 0x5b666c, WOOD = 0xa87a4a, SKIRT = 2.5
const LOOKS = [{ wall: 0x9c4a38, trim: 0x7d3a2c, roof: 0x4a4f52 }, { wall: 0xc9a565, trim: 0xf0ead9, roof: 0x3b3f42, flat: true }, { wall: 0xe5d9ba, trim: WHITE, roof: 0x8a3f2f, turret: true }]

export function schoolHouse({ add, b, win }, { w, d, z = 0, look = 0, col = 0x2f63a6 }) {
  const { wall, trim, roof, flat, turret } = LOOKS[look % LOOKS.length], W = w / 2, F = z + d / 2, B = z - d / 2, y0 = .55, H = 5.7, top = y0 + H, E = 1.8
  b(GRANITE, 0, -SKIRT, z, w + .24, SKIRT + y0, d + .24); b(wall, 0, y0, z, w, H, d)
  // the band between the floors, the cornice, the corners
  b(trim, 0, y0 + 2.78, z, w + .14, .2, d + .14); b(flat ? DARK : WHITE, 0, top, z, w + .5, .26, d + .5)
  if (!flat) for (const x of [-W, W]) for (const q of [B, F]) b(trim, x, y0, q, .5, H, .5)
  if (flat) { b(roof, 0, top + .26, z, w + .2, .16, d + .2); b(0x9a9f9f, w * .26, top + .4, z - d * .1, 2.4, 1, 1.8); for (let i = 0; i < 4; i++) b(DARK, w * .26, top + .56 + i * .2, z - d * .1 + .92, 2, .08, .04); for (const x of [-.3, -.18]) add(cyl(.18, .18, .8, 8), 0xaab0b2, { x: w * x, y: top + .3, z: z - d * .2 }) } else {
    const h = Math.min(2.1, d * .28); add(hip(w + .9, d + .9, h), roof, { y: top + .26, z })
    for (const s of [-1, 1]) { b(0x8d4a3a, s * Math.max(0, w - d) * .42 - s * .1, top + h * .5, z - .5, .7, h * .5 + 1.1, .7); b(DARK, s * Math.max(0, w - d) * .42 - s * .1, top + h + 1.1, z - .5, .84, .14, .84) }
    if (turret) { b(WHITE, 0, top + h * .6, z, 1.4, 1.9, 1.4); b(trim, 0, top + h * .6 + 1.9, z, 1.7, .16, 1.7); add(cone(1.15, 1.5, 4), roof, { y: top + h * .6 + 2.06, z, ry: Math.PI / 4 }); for (const s of [-1, 1]) for (let k = 0; k < 3; k++) b(IRON, 0, top + h * .6 + 1 + k * .24, z + s * .72, .8, .1, .05) }
  }
  // the windows on all four sides, clear of the entrance
  const o = { frame: flat ? DARK : WHITE, bars: flat ? 2 : 1, cross: !flat }, ww = flat ? 1.9 : 1.15, row = (len, out, ry, skip) => { const n = Math.max(1, Math.floor((len - .9) / (ww + .55))), st = (len - .5) / n; for (let i = 0; i < n; i++) { const u = (i - (n - 1) / 2) * st; if (Math.abs(u) < skip + ww / 2 + .1) continue; for (const y of [y0 + .75, y0 + 3.55]) win(u, y, out, ww, 1.6, ry, o) } }
  row(w, F, 0, E); row(w, -B, Math.PI, .9); for (const s of [-1, 1]) for (const y of [0, 1]) { const n = Math.floor((d - 1) / (ww + .7)); for (let i = 0; i < n; i++) win(-s * z + (i - (n - 1) / 2) * (d - .6) / n, y0 + .75 + y * 2.8, W, ww, 1.6, s * Math.PI / 2, o) }
  // the back door, up two steps
  b(GRANITE, 0, -.3, B - .5, 1.9, y0 + .3, 1); b(DARK, 0, y0, B - .03, 1.3, 2.2, .1); b(IRON, 0, y0 + 2.45, B - .55, 1.9, .1, 1.1)
  // the entrance: a bay up through both floors with the stairs' tall window, doors under a canopy, a clock over them
  b(wall, 0, y0, F + .45, E * 2, H + .5, .9); b(GRANITE, 0, -SKIRT, F + .5, E * 2 + .2, SKIRT + y0, 1.1)
  for (const s of [-1, 1]) b(trim, s * E, y0, F + .75, .32, H + .5, .4)
  if (flat) b(DARK, 0, top + .5, F + .4, E * 2 + .4, .22, 1.3); else { b(WHITE, 0, top + .5, F + .4, E * 2 + .5, .18, 1.4); add(gable(E * 2 + .5, 2.6, 1.1), roof, { y: top + .68, z: F - .2, ry: Math.PI / 2, sx: 2.6 / (E * 2 + .5), sz: (E * 2 + .5) / 2.6 }) }
  win(0, y0 + 3.3, F + .9, 1.5, 1.5, 0, { ...o, bars: 2 })
  add(cyl(.44, .44, .1, 16), DARK, { y: y0 + 5.42, z: F + .92, rx: Math.PI / 2 }); add(cyl(.37, .37, .1, 16), 0xffffff, { y: y0 + 5.42, z: F + .96, rx: Math.PI / 2 }); b(DARK, 0, y0 + 5.42, F + 1.06, .06, .26, .02); b(DARK, .1, y0 + 5.4, F + 1.06, .2, .05, .02)
  for (let i = 0; i < 3; i++) b(0xa19d94, 0, -.1, F + 1.2 + i * .3, 3 + i * .3, y0 + .1 - i * .18, .5)
  b(WHITE, 0, y0, F + .92, 2.3, 2.5, .08); for (const s of [-1, 1]) { b(col, s * .52, y0, F + .97, .96, 2.3, .08); win(s * .52, y0 + 1, F + .98, .5, 1, 0, { frame: col, bars: 0, cross: false }); b(0xd8d8d2, s * .12, y0 + 1, F + 1.05, .05, .4, .06) }
  b(col, 0, y0 + 2.72, F + 1.5, 3.4, .16, 1.4); for (const s of [-1, 1]) b(IRON, s * 1.55, -.05, F + 2.1, .1, y0 + 2.75, .1)
}

// w × d: the lot about its middle; F: how far out the house comes; free: half the way in, kept clear
export function schoolYard({ add, b }, { w, d, F, col, free = 2.8 }) {
  const W = w / 2, D = d / 2, y = .12, mid = (F + 2.6 + D) / 2
  // the bikes' rack along the house, some of its places taken
  const X = Math.min(W - 1.6, 4.6), rack = F + 1.1
  for (let i = 0; i < 6; i++) { const x = -X - .9 + i * .42; b(IRON, x, y, rack, .05, .55, .9); if (i % 5 === 2) continue; const c = [col, 0xa8322a, 0x3f5c7a, 0xe0b13a, 0x22262b][i % 5]
    for (const s of [-.42, .42]) add(cyl(.3, .3, .04, 10), DARK, { x: x + .12, y: y + .32, z: rack + .5 + s, rz: Math.PI / 2 })
    b(c, x + .12, y + .52, rack + .5, .05, .06, .7); b(c, x + .12, y + .34, rack + .38, .05, .06, .5, { rx: -.7 }); b(DARK, x + .12, y + .74, rack + .2, .08, .05, .2); b(DARK, x + .12, y + .8, rack + .86, .42, .04, .05); b(c, x + .12, y + .5, rack + .84, .05, .34, .05) }
  // the climbing frame: a deck under a little roof, a ladder up to it and a slide down
  const cx = Math.max(free + 1.6, W - 3), cz = Math.min(mid + .3, D - 1.5)
  for (const u of [-.6, .6]) for (const v of [-.6, .6]) b(WOOD, cx + u, y, cz + v, .12, 2.5, .12)
  b(WOOD, cx, y + 1.15, cz, 1.3, .1, 1.3); b(col, cx, y + 1.25, cz + .6, 1.3, .5, .06); add(cone(1.05, .8, 4), 0xc8432f, { x: cx, y: y + 2.5, z: cz, ry: Math.PI / 4 })
  for (let i = 0; i < 4; i++) b(0xd9b04a, cx, y + .22 + i * .28, cz - .66, 1.1, .06, .06)
  add(box(1.75, .06, .6), 0xd9b04a, { x: cx + 1.27, y: y + .6, z: cz, rz: -.72 }); for (const s of [-1, 1]) add(box(1.75, .18, .05), 0xd9b04a, { x: cx + 1.27, y: y + .62, z: cz + s * .3, rz: -.72 })
  // the sandpit in its timbers, a bench, and hopscotch
  const sx = -Math.max(free + 1.5, W - 2), sz = Math.min(mid + .7, D - 1.4)
  b(0xe2cf9c, sx, y, sz, 2.1, .16, 1.7); for (const s of [-1, 1]) { b(WOOD, sx, y, sz + s * .9, 2.3, .26, .14); b(WOOD, sx + s * 1.1, y, sz, .14, .26, 1.9) } add(cone(.3, .3, 8), 0xd4bf88, { x: sx + .4, y: y + .14, z: sz - .2 }); b(0xc8432f, sx - .4, y + .16, sz + .2, .2, .18, .2)
  if (w > 14) { const x = cx - 3.2; if (x > free + .6) { b(WOOD, x, y + .42, cz, 1.5, .08, .4); b(WOOD, x, y + .68, cz - .2, 1.5, .3, .06); for (const s of [-.6, .6]) b(IRON, x + s, y, cz, .08, .42, .36) } }
  for (const [u, v] of [[0, 0], [0, 1], [-.5, 2], [.5, 2], [0, 3]]) { const x = free - .9 + u * .5, z = D - .9 - v * .5; for (const s of [-.23, .23]) { b(0xe8e6de, x + s, y + .16, z, .04, .02, .5); b(0xe8e6de, x, y + .16, z + s, .5, .02, .04) } }
}
