// Borgå simhall from the inside: what stands in the way, and how high it is. Walls with their doorways, columns, railings,
// stairs' sides, the big slide's tube and the furniture (bathplan.js has where they all stand), each a box or a circle from
// its `base` to its `top`, so one jumps up on it, over it or walks under it. parkour.js checks them along each jump.
// No DOM, no three.js (tests/bathjump.test.js holds the tops against the models of assets/bath/).
import { solidGrid } from '../walk.js'
import { archCorners } from './bathshapes.js'
import { COLUMNS, DECKS, ITEMS, POOL, PORTALS, ROOMS, ROOM_IDS, ROTUNDA, SLIDE, SLIDE_LINE, SPIRAL, STAIRS, TOP, UP, climbAt, faceOf, floorAt, portalsOf, potOf, roomAt, sideOf } from './bathplan.js'

// rail: how high the railings are; reach: how far under a top the feet may be and still get on it; kerb: what is walked up on
// without a jump; ledge: how far outside its edge one still stands; thin: half as wide as this is too narrow to stand on;
// head: how high a body is
export const JUMP = { rail: 1.02, reach: .2, kerb: .3, ledge: .15, thin: .14, head: 1.74 }
const SHUT = Infinity

// ---------- the furniture's tops ----------
// Each kind as parts in its own space, its front towards +z: [x, z, w, d, top, base] or { x, z, r, top }, heights over what it
// stands on. As high as it is drawn: whoever changes a model changes its top here. SHUT: nobody gets on or over it (tall
// things, the stove, the cliff, the thickets, the glazed corals). A kind that isn't here is walked through (rugs, handrails)
const whole = top => it => it.r ? [{ x: 0, z: 0, r: it.r, top }] : [[0, 0, it.w, it.d, top]]
const lying = [[0, -.35, .72, 1.25, .44], [0, .42, .72, .3, .6], [0, .74, .72, .36, .8]]
const slices = (n, z0, z1, x, w, top) => Array.from({ length: n }, (_, i) => { const a = z0 + (z1 - z0) * i / n, b = z0 + (z1 - z0) * (i + 1) / n; return [x, (a + b) / 2, w, b - a, top((i + .5) / n)] })
const steam = it => [[0, 0, it.w, it.d, .46], [0, -it.d / 2 + .1, it.w, .2, .8]]
export const PARTS = {
  // the aula: a desk with a stone top and a lower stretch, two chairs behind it; the café's counter with its machine and till
  desk: ({ w, d }) => [[-w * .15, -d / 2 + .22, w * .7, .5, 1.11], [w * .355, -d / 2 + .3, w * .28, .62, .81], [0, d / 2 - .32, w, .62, .76], [-1.9, .95, .4, .4, .57], [1.1, .95, .4, .4, .57]],
  counter: ({ w, d }) => [[0, 0, w, d, 1.01], [3.6, .1, .97, .54, 1.49], [1.9, 0, .34, .3, 1.33]],
  counterback: ({ w, d }) => [[0, 0, w, d, .94], [-4.4, 0, .6, .5, 1.4], [1.4, d / 2 - .16, w - 3, .3, SHUT, 1.5]],
  gates: () => [1.4, 2.7, 4].map(z => [0, z, 1.1, .16, 1]),
  sofa: ({ w, d }) => [[0, 0, w, d, .56], [0, -d / 2 + .15, w, .3, .84]],
  lowtable: whole(.4), glasscase: whole(1.48), viewbench: whole(.5), table: () => [{ x: 0, z: 0, r: .42, top: .775 }],
  chair: () => [{ x: 0, z: 0, r: .22, top: .46 }, [0, -.2, .34, .08, .88]], bin: () => [{ x: 0, z: 0, r: .2, top: .64 }],
  deskback: whole(SHUT), totem: whole(SHUT), shop: whole(SHUT), trophies: whole(SHUT),
  // (the rim of a pot is stood on; a tree in it has a trunk)
  pot: it => { const { R, H, kind } = potOf(it); return [{ x: 0, z: 0, r: R * 1.05, top: H }, ...kind === 'palm' || kind === 'fig' ? [{ x: 0, z: 0, r: .1, top: SHUT }] : []] },
  bed: whole(.5),
  // the locker rooms, the showers and the saunas
  bench: whole(.46), vanity: ({ w, d }) => [[0, 0, w, d, .87], [-.5, .62, .36, .34, .52], [.5, .62, .36, .34, .52]], sinks: whole(.87), swimdryer: () => [[0, -.05, .42, .38, 1.27]],
  hooks: whole(SHUT), lockers: whole(SHUT), screen: whole(SHUT), mirrorwall: whole(SHUT), showerwall: whole(SHUT), stalls: whole(SHUT), towels: whole(SHUT),
  saunabench: ({ w, d, low }) => [[0, -d / 4 + .01, w, d / 2 + .02, .96], [0, d / 4 + .02, low, d / 2 - .04, .48]],
  pail: () => [{ x: 0, z: 0, r: .2, top: .58, stand: false }], kiuas: whole(SHUT), steambench: steam, steambench2: steam, steamwell: whole(.76),
  // by the pools
  start: () => [[0, -.02, .56, .72, .52]],
  stand: ({ w, d }) => [0, 1, 2].map(i => [0, d * i / 6, w, d - d * i / 3, .45 * (i + 1) + .035]),
  guard: () => [[0, 0, 1.1, 1.3, SHUT]], lounger: () => lying, aerolounger: () => lying,
  mushroom: whole(SHUT), minislide: () => [[0, -1.2, .8, .45, 1.59], ...slices(9, -1, 1.25, 0, .7, u => { const t = u * .98 + .02; return .345 + 1.25 * (1 - t) ** 1.1 * (1 - .12 * Math.sin(t * Math.PI)) - .336 * t })],
  duckboat: () => [[0, .1, .9, 1.4, .5], [0, -.48, .55, .6, 1.04]], toybox: whole(.55), boards: whole(1.08),
  fallrock: () => [[-.1, 0, 2, 1.4, 1.25], [0, 0, 3.6, 1, .75]], curvebench: whole(.46), cube: whole(.45),
  parapet: ({ w, d }) => slices(12, -d / 2, d / 2, 0, w, t => .95 + (1 - t) * 2.6), edgewall: whole(3.55),
  aquarium: whole(SHUT), gelseat: () => [{ x: 0, z: 0, r: .5, top: .5 }],
  hill: () => [{ x: -1.3, z: .1, r: .2, top: SHUT }, { x: 1.5, z: -.1, r: .1, top: SHUT }], islet: () => [{ x: -.2, z: -.2, r: .13, top: SHUT }, { x: .5, z: .3, r: .12, top: SHUT }],
  mazewall: whole(SHUT), mazehead: ({ up }) => [up ? [0, 0, .36, 2.4, SHUT, 2.65] : [0, 0, 2.4, .36, SHUT, 2.65]], cliff: whole(SHUT), bank: whole(SHUT),
  boulder: ({ r }) => [{ x: 0, z: 0, r, top: r * .75 }, { x: 0, z: 0, r: r * .6, top: r }],
  lanterns: ({ r }) => [{ x: 0, z: 0, r, top: 1.13, stand: false }], icelantern: ({ r }) => [{ x: 0, z: 0, r, top: .84, stand: false }],
  // (the white slope the upper pool runs down: walked up, and slid down into the water)
  wedge: ({ w, d }) => slices(16, -d / 2, d / 2, 0, w - .1, t => { const u = 1 - t; return 1.95 - 2.1 * u * u * (3 - 2 * u) }),
  coral: whole(SHUT), pilaster: whole(SHUT),
}
export const heightOf = it => it.y ?? ROOMS[it.room].y
// an item's parts where they stand: [{ x, z, r } or { x, z, w, d, a }, with base and top]
export function partsOf(it) {
  const y = heightOf(it), c = Math.cos(it.ry), s = Math.sin(it.ry), room = ROOMS[it.room]
  return (PARTS[it.kind]?.(it) ?? []).map(p => {
    const [x, z, w, d, top, base] = Array.isArray(p) ? p : [p.x, p.z, 0, 0, p.top], o = { x: it.x + c * x + s * z, z: it.z - s * x + c * z }
    if (p.r) o.r = p.r; else Object.assign(o, { w, d, a: it.ry })
    // (on the upper floors only in the way of who is up there; on the ground down into the pools)
    o.base = base ? y + base : under(y)
    // (no room to stand between its top and the ceiling: nobody gets over it either)
    o.top = y + top + JUMP.head > (room.y + (room.crown ?? room.h)) ? SHUT : y + top
    o.stand = p.stand !== false && (p.r ? p.r >= JUMP.thin : Math.min(w, d) / 2 >= JUMP.thin - 1e-6)
    return o
  })
}
const under = y => y >= UP ? y - .05 : -Infinity

// ---------- the rest ----------
export function buildSolids() {
  const out = []
  const box = (x0, x1, z0, z1, base = -Infinity, top = SHUT, stand = true) => { if (x1 - x0 > .01 && z1 - z0 > .01 && top > base) out.push({ x: (x0 + x1) / 2, z: (z0 + z1) / 2, w: x1 - x0, d: z1 - z0, a: 0, base, top, stand }) }
  // the walls, open where a way goes through; a tall room's in two storeys, for a door upstairs may be over one below
  const MID = UP - .1
  for (const id of ROOM_IDS) {
    const r = ROOMS[id], up = r.y > 2.4
    for (const [lo, hi, storey] of up ? [[under(r.y), SHUT, 1]] : r.tall ? [[-Infinity, MID, 0], [MID, SHUT, 1]] : [[-Infinity, r.y + r.h + .1, 0]]) for (const side of 'nsew') {
      const f = faceOf(r, side), t0 = Math.min(f.c, f.c + f.out * .34), t1 = Math.max(f.c, f.c + f.out * .34)
      const doors = portalsOf(id).filter(p => !p.see && sideOf(p, id) === side && (p.y > 2.4 ? 1 : 0) === storey).sort((a, b) => a.c - b.c)
      const wall = (from, to, base, top) => f.at === 'x' ? box(t0, t1, from, to, base, top) : box(from, to, t0, t1, base, top)
      let from = f.a - .3
      for (const p of doors) { wall(from, p.c - p.w / 2, lo, hi); from = p.c + p.w / 2; wall(p.c - p.w / 2, from, p.y + p.h, hi) }
      wall(from, f.b + .3, lo, hi)
    }
  }
  // the sides of each way through
  for (const p of PORTALS) if (!p.see) for (const s of [-1, 1]) {
    const e = p.c + s * p.w / 2, a = Math.min(e, e + s * .3), b = Math.max(e, e + s * .3), y = [under(p.y), p.y + p.h]
    if (p.at === 'x') box(p.lo, p.hi, a, b, ...y); else box(a, b, p.lo, p.hi, ...y)
  }
  // The wedges fill the corners of the arch up to its lintel. An infinite
  // column here reaches through the floor of the steam room above Blå källan.
  for (const p of PORTALS) if (!p.see) {
    const top = p.y + p.h
    for (const [a, b, y] of archCorners({ u0: p.c - p.w / 2, u1: p.c + p.w / 2, y0: p.floor, y1: top, arch: p.arch })) {
      if (p.at === 'x') box(p.lo, p.hi, a, b, y, top)
      else box(a, b, p.lo, p.hi, y, top)
    }
  }
  for (const c of COLUMNS) { const y = { base: c.core ? -Infinity : under(ROOMS[c.room].y), top: c.core ? SHUT : c.top ?? (ROOMS[c.room].tall ? SHUT : ROOMS[c.room].y + ROOMS[c.room].h) }; out.push(c.r ? { x: c.x, z: c.z, r: c.r, ...y } : { x: c.x, z: c.z, w: c.w, d: c.w, a: 0, ...y }) }
  { // the arcade under the dome
    const R = ROTUNDA, step = Math.PI * 2 / R.n, half = (step * (R.r + R.thick / 2) - R.w) / 2
    for (let i = 0; i < R.n; i++) {
      const a = (i + .5) * step
      for (const o of [-half * .62, 0, half * .62]) { const b = a + o / R.r; out.push({ x: R.x + Math.cos(b) * (R.r + R.thick / 2), z: R.z + Math.sin(b) * (R.r + R.thick / 2), w: R.thick, d: half * .76, a: -b }) }
      // (over the opening beside it: the arch's corners, and the wall on it)
      const mid = i * step, rr = R.r + R.thick / 2
      for (const [u, v, y] of [[-R.w / 2, R.w / 2, R.h], ...archCorners({ u0: -R.w / 2, u1: R.w / 2, y0: 0, y1: R.h, arch: true })]) { const b = mid + (u + v) / 2 / rr; out.push({ x: R.x + Math.cos(b) * rr, z: R.z + Math.sin(b) * rr, w: R.thick, d: v - u, a: -b, base: y }) }
    }
  }
  // the railings: over them with a crouch-jump, and not to be stood on
  for (const [x0, z0, x1, z1, y] of RAILS) box(Math.min(x0, x1) - .04, Math.max(x0, x1) + .04, Math.min(z0, z1) - .04, Math.max(z0, z1) + .04, y >= UP ? y - .05 : -Infinity, y + JUMP.rail, false)
  // the stairs': a piece for every other step or so, as high over its highest as a railing is
  for (const s of STAIRS) for (const x of s.rails ?? []) {
    const [, , z0, z1] = s.box, n = Math.ceil((s.y1 - Math.max(0, s.y0)) / .3), from = s.y0 < 0 ? -s.y0 / (s.y1 - s.y0) : 0, at = t => { const k = from + (1 - from) * t; return s.up === 's' ? z0 + (z1 - z0) * k : z1 + (z0 - z1) * k }
    for (let i = 0; i < n; i++) { const a = at(i / n), b = at((i + 1) / n), y = Math.max(0, s.y0); box(x - .04, x + .04, Math.min(a, b), Math.max(a, b), s.open ? y + (s.y1 - y) * i / n - .3 : -Infinity, y + (s.y1 - y) * (i + 1) / n + JUMP.rail, false) }
  }
  // round the hole in the lantern's floor, open where the stair comes up, and winding up the stair itself
  const S = SPIRAL, end = S.a0 + S.turn, post = (a, r, y, low) => out.push({ x: S.x + Math.cos(a) * r, z: S.z + Math.sin(a) * r, r: .1, base: y - low, top: y + JUMP.rail, stand: false })
  for (let i = 0; i <= 40; i++) post(end + .46 + (Math.PI * 2 - .92) * i / 40, 3.46, TOP, .05)
  for (let i = 4 * 4; i <= (S.n - 2) * 4; i++) post(S.a0 + S.turn * i / S.n / 4, S.r1 - .06, S.y0 + (S.y1 - S.y0) * i / S.n / 4, .3)
  // the slanting wall between its openings (assets/bath/shell.js leaning): the higher up, the farther out it leans, so that
  // nobody's head goes through it
  { let x = -86; for (const c of [-82, -75.5, -69, -62.5, null]) { const e = c === null ? -52 : c - 1.6; box(x, e, 15, 20); for (let k = 0; k < 7; k++) box(x, e, 15 - .8 * .3 * (k + 1), 15, .3 * k, SHUT, false); if (c !== null) x = c + 1.6 } }
  // the big slide's tube: walked along on top, and under where it is high. Its two ends are open
  for (let i = 0; i < SLIDE_LINE.length - 6; i += 2) { const [x, y, z] = SLIDE_LINE[i]; if (x < 83) out.push({ x, z, r: SLIDE.r, base: y + .32 - SLIDE.r, top: y + .32 + SLIDE.r }) }
  for (const it of ITEMS) out.push(...partsOf(it))
  return out
}
// [x0, z0, x1, z1, y]: the railings drawn in assets/bath/shell.js, but for the stairs'
const DECK = Object.fromEntries(DECKS.map(d => [d.id, d.y])), BRINK = POOL.moln.bounds
export const RAILS = [
  [-33.95, -26.4, -33.95, -6.05, UP], [-34, -6.05, -32.05, -6.05, UP], [-23.95, -6.05, -6.05, -6.05, UP], [-6.05, -6.05, -6.05, -.05, UP], [-49.95, -26.45, -49.7, -26.45, UP], [-47.55, -26.45, BRINK.x0 - .2, -26.45, UP], [BRINK.x1 + .2, -26.45, -34, -26.45, UP],
  [-47.5, -48.65, -38.45, -48.65, DECK.topp], [-38.45, -48.65, -38.45, -61.95, DECK.topp],
  ...[[28.05, -29.45, 28.05, -13.05], [28.05, -13.05, 34.95, -13.05], [40.05, -13.05, 45.95, -13.05], [45.95, -13.05, 45.95, -20.6], [28.05, -29.45, 34, -29.45]].map(q => [...q, DECK.kaskad1]),
  ...[[34.05, -29.45, 45.95, -29.45], [45.95, -29.45, 45.95, -20.65], [34.05, -29.45, 34.05, -20.65], [34.05, -20.65, 38.6, -20.65], [42.4, -20.65, 43.95, -20.65]].map(q => [...q, DECK.kaskad2]),
  ...[[83.65, 4.45, 83.65, 5.9], [83.65, 7.5, 83.65, 8.95], [83.65, 4.45, 88.55, 4.45], [83.65, 8.95, 86.3, 8.95], [88.55, 4.45, 88.55, 9]].map(q => [...q, DECK.torn]),
]

// ---------- among them ----------
export function createBathEnv() {
  const list = buildSolids(), grid = solidGrid(list, 4)
  const env = {
    list, grid,
    // what standAt found: true if it is a thing's top, which one steps off as one likes
    loose: false,
    // the floor or the thing underfoot for somebody whose feet are at y, `air` up in a jump from there, crouched by `low`
    standAt(x, z, y, low = 0, air = 0) {
      const h = floorAt(x, z, y, low, air)
      env.loose = false
      if (h === -Infinity) return h
      const t = grid.over(x, z, JUMP.ledge, y + Math.max(JUMP.kerb, air + JUMP.reach))
      env.loose = t > h
      return env.loose ? t : h
    },
    // a body with its feet at y moved out of what is in its way: into o. up: in the air; less: how much shorter it is, crouched
    push: (x, z, r, o, y, up = false, less = 0) => grid.push(x, z, r, o, y + (up ? JUMP.reach : JUMP.kerb), y + JUMP.head - less),
    // the lowest thing over the head of somebody whose feet are at y
    ceilingAt(x, z, y) {
      const from = y + 1, r = roomAt(x, z, y + .6)
      let h = r ? r.y + (r.crown ?? r.h) : Infinity
      const at = v => { if (v >= from && v < h) h = v }
      if (!r) for (const p of PORTALS) if (!p.see && y > p.floor - .6 && x >= p.box[0] && x <= p.box[1] && z >= p.box[2] && z <= p.box[3]) at(p.y + p.h)
      for (const d of DECKS) if (d.open && x >= d.box[0] && x <= d.box[1] && z >= d.box[2] && z <= d.box[3]) at(d.y - d.thick)
      climbAt(x, z, (v, thick) => at(v - thick))
      at(grid.under(x, z, from))
      return h
    },
  }
  return env
}
