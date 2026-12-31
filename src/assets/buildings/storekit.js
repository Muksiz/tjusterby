// What the stores and halls out of town are put together from, for a kit (sights.js kit), all in the building's own frame:
// sides f (+z), b (-z), r (+x), l (-x); a: along the side (x, or z), at: where its wall stands (z, or x)
import { box, cyl } from '../../world/kit.js'

export const STEEL = 0xaab0b2, IRON = 0x5b666c, DARK = 0x2f3336, PALE = 0xcfd3d6, SKIRT = 2.5
const shade = (c, k) => [16, 8, 0].reduce((s, n) => s | Math.max(0, Math.min(255, Math.round((c >> n & 255) * k))) << n, 0)

export function storeKit(K) {
  const { add, b, win } = K
  const RY = { f: 0, b: Math.PI, r: Math.PI / 2, l: -Math.PI / 2 }, S = { f: 1, b: -1, r: 1, l: -1 }
  // a window (kit's win) and a box on a side: w wide along it, h high, d thick, its back on the wall
  const pane = (side, a, y, at, w, h, o) => win(side === 'f' || side === 'l' ? a : -a, y, at * S[side], w, h, RY[side], o)
  const on = (side, color, a, y, at, w, h, d, o = {}) => side === 'f' || side === 'b' ? b(color, a, y, at + S[side] * d / 2, w, h, d, o) : b(color, at + S[side] * d / 2, y, a, d, h, w, o)
  // walls in corrugated plate: x, z the middle, w × d, from y0 up h; step apart its ribs; skip: the sides left smooth
  function clad(color, x, z, w, d, h, { y0 = 0, step = 1, skip = '', plinth = true, rib = shade(color, .9) } = {}) {
    b(color, x, y0, z, w, h, d); if (plinth) b(0x8b8880, x, y0 - SKIRT, z, w + .16, SKIRT + .45, d + .16)
    for (const [side, len, at, mid] of [['f', w, z + d / 2, x], ['b', w, z - d / 2, x], ['r', d, x + w / 2, z], ['l', d, x - w / 2, z]]) {
      if (skip.includes(side)) continue
      const n = Math.max(2, Math.round(len / step)); for (let i = 1; i < n; i++) on(side, rib, mid - len / 2 + len * i / n, y0 + (plinth ? .45 : 0), at, .16, h - (plinth ? .45 : 0), .05)
    }
  }
  // a flat roof behind its parapet: the top at y; trim: the parapet's cap
  function roof(x, z, w, d, y, { trim = DARK, top = 0x6f7678, lights = 0 } = {}) {
    b(top, x, y, z, w - .1, .1, d - .1)
    for (const s of [-1, 1]) { b(trim, x, y - .15, z + s * d / 2, w + .3, .65, .28); b(trim, x + s * w / 2, y - .15, z, .28, .65, d + .3) }
    for (let i = 0; i < lights; i++) { const u = x + (i - (lights - 1) / 2) * w / lights; b(PALE, u, y + .1, z, 1.5, .3, 1.5); K.glass.push(pyramid(u, y + .4, z)) }
  }
  const pyramid = (x, y, z) => K.piece(box(1.25, .14, 1.25), 0xffffff, { x, y, z })
  // the ventilation on a roof: a unit with its louvres and a fan, a pipe with its hood
  const unit = (x, y, z, w = 2.4, d = 1.7, h = 1.1) => { b(STEEL, x, y + .1, z, w, h, d); b(PALE, x, y + h + .1, z, w + .12, .08, d + .12); for (let i = 0; i < 4; i++) for (const s of [-1, 1]) b(IRON, x, y + .28 + i * h * .2, z + s * d / 2, w * .8, h * .09, .06); add(cyl(d * .3, d * .3, .14, 12), IRON, { x: x + w * .2, y: y + h + .18, z }); add(cyl(d * .1, d * .1, .18, 8), DARK, { x: x + w * .2, y: y + h + .18, z }) }
  const pipe = (x, y, z, h = 1.1, r = .2) => { add(cyl(r, r, h, 10), STEEL, { x, y, z }); add(cyl(r * 1.5, r * 1.5, .1, 10), IRON, { x, y: y + h + .12, z }); add(cyl(r * .3, r * .3, .14, 6), IRON, { x, y: y + h, z }) }
  // a roller door in its frame, windows: a row of panes in it
  function roller(side, a, at, w, h, { y = .1, color = 0xe4e2da, frame = DARK, panes = false } = {}) {
    on(side, frame, a, y, at, w + .36, h + .2, .1); on(side, color, a, y, at, w, h, .16)
    for (let k = 1; k < h / .55; k++) on(side, shade(color, .82), a, y + k * .55, at, w, .05, .2)
    if (panes) { const n = Math.round(w / .75); for (let i = 0; i < n; i++) pane(side, a + (i - (n - 1) / 2) * w / n, y + 1.24, at + S[side] * .12, w / n - .24, .34, { frame: color, bars: 0, cross: false }) }
  }
  // a plain door with a lamp and a roof over it, up a step
  function door(side, a, at, { y = .45, color = IRON, step = true } = {}) {
    if (step) on(side, 0xa19d94, a, y - .55, at, 1.7, .55, 1)
    on(side, PALE, a, y, at, 1.2, 2.2, .07); on(side, color, a, y, at, 1, 2.08, .11); on(side, PALE, a + .34, y + 1, at, .06, .12, .17); on(side, DARK, a, y + 2.4, at, 1.7, .1, .8); on(side, 0xf4f1d8, a, y + 2.22, at, .4, .14, .18)
  }
  // a downpipe, and the boxes and grilles a back wall has
  const spout = (side, a, at, y) => on(side, STEEL, a, .1, at, .14, y, .14)
  const meters = (side, a, at) => { on(side, PALE, a, .9, at, .9, 1.2, .3); on(side, IRON, a, 1.9, at, .7, .06, .34); on(side, STEEL, a + 1.1, 1.2, at, .5, .5, .2) }
  // a glass front: from a0 to a1 in bays, y up h, its posts and rails in frame; the doors' bay (doors) from the ground
  function glassFront(side, a0, a1, y, at, h, { frame = DARK, bay = 1.6, rail = .72 } = {}) {
    const n = Math.max(1, Math.round((a1 - a0) / bay)), w = (a1 - a0) / n
    for (let i = 0; i < n; i++) { const a = a0 + w * (i + .5); pane(side, a, y, at, w - .16, h, { frame, bars: 0, cross: false }); on(side, frame, a, y + h * rail, at, w, .09, .14) }
  }
  function doors(side, a, at, { y = .12, w = 2.2, h = 2.4, frame = DARK } = {}) {
    on(side, frame, a, y, at, w + .3, h + .2, .16)
    for (const s of [-1, 1]) { pane(side, a + s * w / 4, y + .12, at + S[side] * .13, w / 2 - .14, h - .16, { frame, bars: 0, cross: false }); on(side, PALE, a + s * .12, y + .9, at, .05, .7, .32) }
    on(side, 0x4a4f52, a, y - .06, at, w, .1, 1)
  }
  const bin = (x, z, color = 0x3f6b45, y = .1) => { b(color, x, y, z, .7, 1, .75); b(shade(color, .75), x, y + 1, z, .78, .12, .85); b(DARK, x, y, z + .3, .74, .16, .16) }
  return { ...K, on, pane, clad, roof, unit, pipe, roller, door, spout, meters, glassFront, doors, bin, shade }
}
