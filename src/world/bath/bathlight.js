// The swimming hall's baked light (issue #427): each room has a grid of probes of its own, so no light leaks through the
// walls, and all of them lie side by side in one set of 3D textures. scripts/bathlight.js traces them,
// assets/bath/surfaces.js reads them: a vertex knows its place in the textures (probeAt), so a pixel costs three look-ups.
// Two kinds of light, each a colour and a direction: the open sky's, through windows and skylights, which the game fades
// with the hour and the weather, and the lamps', which burn brighter at dusk (always on where there is no window).
// No DOM, no three.js.
import { ROOMS, ROOM_IDS, POOLS, SPIRAL, TOP, UP, WAYS, roomAt } from './bathplan.js'
import { inside, nearestOn } from './bathshapes.js'

// metres between the probes, along and up
const CELL = { hall: [1.6, 1.5], manet: [1.3, 1.3], aula: [1.1, 1], dom: [1.1, 1.1], trapp: [1.1, 1.05], vinter: [1.1, 1.1], dBastu: [.5, .5], hBastu: [.5, .5], dAnga: [.5, .5], hAnga: [.5, .5], rosa: [.5, .6] }
const INSET = .12
// each room's grid: box [x0, x1, y0, y1, z0, z1] of its probes, n: how many, at: where they lie in the textures
export const LIGHT_ROOMS = {}
for (const id of ROOM_IDS) {
  const r = ROOMS[id], [cx, cy] = CELL[id] ?? [.85, .85], [x0, x1, z0, z1] = r.box
  const deep = POOLS.filter(p => p.room === id).length ? -1.35 : r.y + INSET, top = r.y + (r.crown ? r.crown : id === 'dom' ? 11.6 : r.h) - INSET
  const box = [x0 + INSET, x1 - INSET, deep, top, z0 + INSET, z1 - INSET]
  LIGHT_ROOMS[id] = { box, n: [0, 1, 2].map(k => Math.max(3, Math.ceil((box[k * 2 + 1] - box[k * 2]) / (k === 1 ? cy : cx)) + 1)), at: null }
}
const W = 128, D = 80
export const LIGHT_SIZE = (() => {
  let left = ROOM_IDS.toSorted((a, b) => LIGHT_ROOMS[b].n[1] - LIGHT_ROOMS[a].n[1] || LIGHT_ROOMS[b].n[2] - LIGHT_ROOMS[a].n[2]), y = 0
  // (layer upon layer, each filled row by row)
  while (left.length) {
    const h = LIGHT_ROOMS[left[0]].n[1]
    let z = 0
    while (z < D) {
      const row = left.find(id => LIGHT_ROOMS[id].n[2] <= D - z)
      if (!row) break
      const deep = Math.max(...left.slice(left.indexOf(row)).filter(id => LIGHT_ROOMS[id].n[2] <= D - z).slice(0, 1).map(id => LIGHT_ROOMS[id].n[2]))
      let x = 0
      for (const id of left) {
        const { n } = LIGHT_ROOMS[id]
        if (n[2] > deep || n[0] > W - x) continue
        LIGHT_ROOMS[id].at = [x, y, z]
        x += n[0]; left = left.filter(i => i !== id)
      }
      z += deep
    }
    y += h
  }
  return [W, y, D]
})()
export const LIGHT_COUNT = LIGHT_SIZE[0] * LIGHT_SIZE[1] * LIGHT_SIZE[2]
// bytes a probe: the sky's colour and the lamps' (square roots), then their directions
export const LIGHT_BYTES = 12
// the brightest each holds
export const LIGHT_TOP = { sky: 1.6, lamps: 1.6 }

const clamp = (v, a, b) => v < a ? a : v > b ? b : v
// where in the textures (0..1 each way) the light at (x, y, z) in a room is, into out
export function probeAt(id, x, y, z, out) {
  const { box, n, at } = LIGHT_ROOMS[id], p = [x, y, z]
  for (let k = 0; k < 3; k++) out[k] = (at[k] + .5 + clamp((p[k] - box[k * 2]) / (box[k * 2 + 1] - box[k * 2]), 0, 1) * (n[k] - 1)) / LIGHT_SIZE[k]
  return out
}
// and the middle of the room's probe (i, j, k)
export function probeSpot(id, i, j, k) {
  const { box, n } = LIGHT_ROOMS[id]
  return [i, j, k].map((v, a) => box[a * 2] + (box[a * 2 + 1] - box[a * 2]) * v / (n[a] - 1))
}
export const probeIndex = (id, i, j, k) => { const { at } = LIGHT_ROOMS[id]; return ((at[2] + k) * LIGHT_SIZE[1] + at[1] + j) * LIGHT_SIZE[0] + at[0] + i }

// Only the probes in use, room by room, each byte as the difference to the one before: it packs far better
export function packLight(raw) {
  const out = []
  for (let c = 0; c < LIGHT_BYTES; c++) for (const id of ROOM_IDS) {
    const { n } = LIGHT_ROOMS[id]
    let last = 0
    for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) { const v = raw[probeIndex(id, i, j, k) * LIGHT_BYTES + c]; out.push(v - last & 255); last = v }
  }
  return Uint8Array.from(out)
}
export const PACKED = ROOM_IDS.reduce((s, id) => s + LIGHT_ROOMS[id].n.reduce((a, b) => a * b), 0) * LIGHT_BYTES
// into three textures' arrays: sky (rgb, the lamps' x), lamps (rgb, y), ways (the sky's x, y, z, the lamps' z)
export function unpackLight(packed) {
  if (packed.length !== PACKED) throw new Error('the swimming hall\'s light does not fit its rooms')
  const sky = new Uint8Array(LIGHT_COUNT * 4), lamps = new Uint8Array(LIGHT_COUNT * 4), ways = new Uint8Array(LIGHT_COUNT * 4)
  const to = [[sky, 0], [sky, 1], [sky, 2], [lamps, 0], [lamps, 1], [lamps, 2], [ways, 0], [ways, 1], [ways, 2], [sky, 3], [lamps, 3], [ways, 3]]
  let o = 0
  for (const [a, c] of to) for (const id of ROOM_IDS) {
    const { n } = LIGHT_ROOMS[id]
    let last = 0
    for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) { let q = probeIndex(id, 0, j, k) * 4 + c; for (let i = 0; i < n[0]; i++, q += 4) a[q] = last = last + packed[o++] & 255 }
  }
  return { sky, lamps, ways, glim: glimmer() }
}
// How much of the light the water throws back reaches each probe, 0..255: most just over a pool, on the walls round it
export function glimmer() {
  const out = new Uint8Array(LIGHT_COUNT), near = {}
  for (const id of ROOM_IDS) {
    const { n } = LIGHT_ROOMS[id], pools = POOLS.filter(p => p.room === id)
    if (pools.length) for (let k = 0; k < n[2]; k++) for (let i = 0; i < n[0]; i++) {
      const [x, , z] = probeSpot(id, i, 0, k), off = pools.map(p => inside(p.outline, x, z) ? 0 : nearestOn(p.outline, x, z, near).d)
      for (let j = 0; j < n[1]; j++) {
        const y = probeSpot(id, i, j, k)[1]
        let g = 0
        pools.forEach((p, q) => { const h = y - p.level; if (h > -.6) g = Math.max(g, Math.exp(-off[q] / 2.6 - Math.max(0, h - .4) / 5.5)) })
        out[probeIndex(id, i, j, k)] = Math.round(g * 255)
      }
    }
  }
  return out
}
// How bright it is somewhere, for the eye to get used to: [the sky's, the lamps'], from the unpacked light
// (between the eight probes round it, as the shader does: the nearest one alone goes in jumps. Every frame: no garbage)
export function brightAt(light, id, x, y, z, out) {
  const { box, n } = LIGHT_ROOMS[id], along = (v, k) => clamp((v - box[k * 2]) / (box[k * 2 + 1] - box[k * 2]), 0, 1) * (n[k] - 1), a = along(x, 0), b = along(y, 1), c = along(z, 2)
  const i = Math.min(Math.floor(a), Math.max(0, n[0] - 2)), j = Math.min(Math.floor(b), Math.max(0, n[1] - 2)), k = Math.min(Math.floor(c), Math.max(0, n[2] - 2))
  out[0] = out[1] = 0
  for (let q = 0; q < 8; q++) {
    const w = (q & 1 ? a - i : 1 - a + i) * (q & 2 ? b - j : 1 - b + j) * (q & 4 ? c - k : 1 - c + k)
    if (w <= 0) continue
    const at = probeIndex(id, i + (q & 1), j + (q >> 1 & 1), k + (q >> 2)) * 4
    out[0] += w * lum(light.sky, at) * LIGHT_TOP.sky * 4.7; out[1] += w * lum(light.lamps, at) * LIGHT_TOP.lamps * 4.7
  }
  return out
}
const lum = (a, i) => ((a[i] * .25) ** 2 + (a[i + 1] * .35) ** 2 + (a[i + 2] * .2) ** 2) / 52000

// What the eye gets used to at (x, y, z), so that nobody is dazzled in a doorway: between what falls on it there and the
// room's own middling light (a dim corner does not burn out the rest of the room), and within some metres of a way through
// more and more of the next room's, until in the doorway it is the same from both sides. day: the open sky's strength,
// lamps: the lamps' (each room burns its own share of them)
// (a brighter room from farther off than a darker one, and it counts for more: it is light that dazzles)
const ADAPT = 5, DAZZLE = 9, GLARE = .7, FLOOR = .02
const between = (a, b) => { const u = Math.exp(a * GLARE), v = Math.exp(b * GLARE); return (a * u + b * v) / (u + v) } // (of two lights, in logarithms)
const middling = new WeakMap()
function roomLight(light, id) {
  let all = middling.get(light)
  if (!all) middling.set(light, all = {})
  if (all[id]) return all[id]
  const [x0, x1, z0, z1] = ROOMS[id].box, v = [0, 0], sum = [0, 0]
  for (let i = 1; i < 6; i++) for (let j = 1; j < 6; j++) { brightAt(light, id, x0 + (x1 - x0) * i / 6, ROOMS[id].y + 1.6, z0 + (z1 - z0) * j / 6, v); sum[0] += v[0] / 25; sum[1] += v[1] / 25 }
  return all[id] = sum
}
const _b = [0, 0], _near = [], EVERY = [...new Set(Object.values(WAYS).flat())]
export function eyeLight(light, x, y, z, day, lamps, last = 'aula') {
  // (a room the eye is not in: by its nearest place)
  const shine = id => {
    const on = Math.max(lamps, ROOMS[id].always) * 2.6, m = roomLight(light, id)
    brightAt(light, id, x, y, z, _b)
    return between(Math.log(FLOOR + _b[0] * day + _b[1] * on), Math.log(FLOOR + m[0] * day + m[1] * on))
  }
  const here = roomAt(x, z, y - 1)?.id
  if (!here) { // (in the thickness of a wall: as in its doorway)
    for (const { see, box, y: low, a, b } of EVERY) if (!see && x > box[0] - .5 && x < box[1] + .5 && z > box[2] - .5 && z < box[3] + .5 && Math.abs(low + 1.6 - y) < 2.5) return Math.exp(between(shine(a), shine(b))) - FLOOR
    return Math.exp(shine(last)) - FLOOR
  }
  const own = shine(here)
  let all = Math.exp(own * GLARE), sum = own * all
  _near.length = 0
  for (const p of WAYS[here]) {
    if (p.see) continue
    const [x0, x1, z0, z1] = p.box, d = Math.hypot(x - clamp(x, x0, x1), z - clamp(z, z0, z1), y - clamp(y, p.y, p.y + p.h))
    if (d >= DAZZLE) continue
    const next = shine(p.a === here ? p.b : p.a), t = 1 - d / (ADAPT + (DAZZLE - ADAPT) * clamp(next - own, 0, 1))
    if (t > 0) _near.push(next, t * t * (3 - 2 * t))
  }
  // (in one doorway the others do not count: it is the same as from the other side)
  for (let i = 0; i < _near.length; i += 2) {
    let w = _near[i + 1]
    for (let k = 1; k < _near.length; k += 2) if (k !== i + 1) w *= 1 - _near[k]
    w *= Math.exp(_near[i] * GLARE); sum += w * _near[i]; all += w
  }
  return Math.exp(sum / all) - FLOOR
}

// The exposure after dt more seconds of `shine` on the eye. In stops, as an eye does it, and never more than two of them a second
export function eyeAdapt(exposure, shine, dt) {
  const wanted = Math.log2(clamp(1.24 / (.1 + shine) ** .72, .58, 3)), used = Math.log2(exposure)
  return 2 ** (dt === Infinity ? wanted : used + clamp((wanted - used) * (1 - Math.exp(-dt * 3)), -2 * dt, 2 * dt))
}

// ---------- what shines ----------
// x, y, z; k: how strongly; r: its half width; c: its colour; kind: how it is made (assets/bath/fittings.js)
export const LAMPS = []
const DAY = [1, .97, .9], WARM = [1, .74, .46], GLOW = [1, .55, .24], COLD = [.8, .93, 1], TEAL = [.5, .95, 1], PINK = [1, .32, .74], VIOLET = [.72, .6, 1]
const lamp = (room, kind, x, y, z, k, r, c, more) => LAMPS.push({ room, kind, x, y, z, k, r, c, ...more })
const over = (room, kind, xs, zs, y, k, r, c, more) => { for (const x of xs) for (const z of zs) lamp(room, kind, x, y, z, k, r, c, more) }
const range = (a, b, n) => Array.from({ length: n }, (_, i) => a + (b - a) * (n < 2 ? .5 : i / (n - 1)))
over('hall', 'pendant', range(-45, 45, 10), [-48, -31, -14], 15.5, 30, .5, DAY)
over('hall', 'pool', range(2, 40, 5), [-56.8, -36.2], -1, 2.4, .2, TEAL); for (const [x, z] of [[-44, -36], [-40, -55], [-22, -56], [-14.4, -40], [-30, -39.6]]) lamp('hall', 'pool', x, -.8, z, 2.6, .2, TEAL)
for (const [x, y, z] of [[-44, 3.9, -15], [-38, 3.9, -15], [-44, 3.9, -23], [-38, 3.9, -23], [-46.4, 8.2, -54.6], [-40.6, 8.2, -54.6], [31.4, .8, -24], [36, .8, -15.4], [41, .8, -16.6], [40.5, 2.5, -27.6]]) lamp('hall', 'pool', x, y, z, 2.2, .2, TEAL)
over('hall', 'down', range(-46, -9, 7), [-3], UP - .45, 1.7, .15, WARM); over('hall', 'down', [-45, -40.5, -36], [-9.4], UP - .45, 1.7, .15, WARM)
  over('trapp', 'pool', [-80, -73], [-88.4], 1.8, 1.6, .2, TEAL)
over('aula', 'globe', [1, 11, 21, 31], [6, 16], UP + 4, 4.6, .32, WARM); over('aula', 'cone', [29, 32, 35, 38], [21], UP + 2.6, 1.6, .16, WARM); over('aula', 'cone', [2.5, 5, 7.5], [17.6], UP + 2.6, 1.6, .16, WARM); lamp('aula', 'cone', 38.6, UP + 2.8, 13.4, 1.6, .16, WARM)
over('gang', 'disc', range(-46, -10, 8), [25.7], UP + 3.1, 1.6, .22, DAY)
for (const [who, X, s] of [['d', -27.6, 1], ['h', -28.9, -1]]) {
  const x = o => X + s * o
  over(who + 'Omk', 'disc', [1.9, 5.4, 9, 12.4, 14.8, 18.4].map(x), [13.4, 21.6], UP + 3.1, 1.5, .2, DAY); lamp(who + 'Omk', 'bar', x(9.2), UP + 2.2, 12.2, 1.1, .3, WARM, { w: 4.4 }); lamp(who + 'Omk', 'bar', x(4.2), UP + 2.2, 12.2, .9, .3, WARM, { w: 3.4 })
  over(who + 'Dusch', 'disc', [7.6, 11.6, 14.9, 18.2].map(x), [1.6, 10.2], UP + 3.1, 1.6, .2, DAY)
  lamp(who + 'Bastu', 'ember', x(4.1), UP + .5, 8.4, 1.1, .2, GLOW); lamp(who + 'Bastu', 'ember', x(2.95), UP + 1.75, 8.4, .7, .3, GLOW)
  for (const z of [6.6, 8.4, 10.2]) lamp(who + 'Bastu', 'under', x(-.3), UP + 1.95, z, .24, .3, WARM); for (const o of [1.2, 2.9, 4.6]) for (const z of [5.62, 11.18]) lamp(who + 'Bastu', 'under', x(o), UP + 1.95, z, .5, .3, WARM)
  for (let i = 0; i < 14; i++) { const a = i / 14 * Math.PI * 2; lamp(who + 'Bastu', 'star', x(2.95) + Math.cos(a) * 1.25, UP + 2.86, 8.4 + Math.sin(a) * 1.25, .16, .04, WARM) }
  over(who + 'Anga', 'star', [1.2, 2.8, 4.4].map(x), [1.4, 2.7, 4], UP + 2.72, .5, .06, [.62, .86, 1]); lamp(who + 'Anga', 'under', x(.8), UP + .3, 2.7, 1, .4, [.45, .8, 1])
}
{ // the dome: soft light behind its arches, and a ring of it along the cornice
  for (let i = 0; i < 16; i++) { const a = i / 16 * Math.PI * 2; lamp('dom', 'under', -69 + Math.cos(a) * 11.2, 5.1, -45 + Math.sin(a) * 11.2, 1.9, .5, [.95, 1, .86]) }
  for (let i = 0; i < 12; i++) { const a = i / 12 * Math.PI * 2; lamp('dom', 'disc', -69 + Math.cos(a) * 15.4, 4.3, -45 + Math.sin(a) * 15.4, 4, .25, DAY) }
  for (let i = 0; i < 6; i++) { const a = (i + .5) / 6 * Math.PI * 2; lamp('dom', 'pool', -69 + Math.cos(a) * 8.6, -.7, -45 + Math.sin(a) * 8.6, 2, .2, [.6, 1, .85]) }
}
over('trapp', 'disc', [-82, -75, -68, -61, -55], [-88, -70], 8.9, 6, .25, [1, .86, .66]); over('trapp', 'pool', [-80, -70], [-83.6, -64.4], -.6, 2, .2, TEAL)
for (const z of [14, 17, 20]) lamp('aula', 'spill', -3.6, UP + 3.4, z, 2.6, .4, DAY) // on the big map
over('vinter', 'lantern', [-44, -34, -23, -12], [-70.6, -86.6], 3.2, 7, .3, WARM); over('vinter', 'pool', [-38, -28.5, -19], [-83.7, -73.3], -.7, 3.2, .25, TEAL)
over('kolonnad', 'disc', [-82, -72, -62, -54.5], [-23.5, -13, -3.5], 4.5, 4.2, .25, WARM); over('kolonnad', 'pool', [-80, -70, -62], [-20], -1, 1.7, .2, TEAL)
over('lutande', 'cove', range(-83, -55, 6), [1.4], 6.6, 6.5, .5, WARM); over('lutande', 'pool', range(-82, -62, 4), [4.4], -.6, 1.7, .2, TEAL); over('lutande', 'under', [-82, -75.5, -69, -62.5], [18.8], 1.6, .8, .3, TEAL)
over('gron', 'disc', [55, 65, 77], [-44.6], 3.4, 1.5, .25, [1, .95, .7]); over('gron', 'disc', [55, 65, 77], [-60, -50], 6.5, 3, .25, [1, .97, .8]); over('gron', 'pool', [60, 69], [-58.7, -49.8], -.6, 1.7, .2, [.6, 1, .7])
{ // the maze: a light a cell; the ways round
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) lamp('labyrint', 'disc', -122 + 5.8 * (i + .5), 4.1, -62 + 5.8 * (j + .5) + .001, 3.6, .25, [DAY, [1, .9, .76], [.86, .97, 1]][(i + j * 2) % 3])
  for (const [x, z, c] of [[-111.9, -53, TEAL], [-104.1, -36, PINK], [-94.5, -53.7, GLOW], [-121, -36, [.6, 1, .8]], [-106.1, -47.9, TEAL]]) lamp('labyrint', 'pool', x, -.5, z, 1.6, .2, c)
  over('fot', 'disc', [-96.6], range(-24, 5, 6), 3.3, 1.5, .2, WARM)
  over('kanal', 'disc', range(-4, 48, 8), [-84.4], 4.7, 2.2, .25, DAY); over('kanal', 'pool', range(3, 41, 6), [-85.5], -.8, 2, .2, TEAL)
  over('strom', 'globe', [87, 97, 107], [-57, -45], 4.6, 3.4, .3, WARM); over('strom', 'pool', [90, 97, 104], [-58.9, -43.5], -.7, 2, .2, TEAL)
  over('skymning', 'globe', [79, 88, 97, 106], [-36, -20], 3.1, 1.5, .24, [1, .62, .46]); over('skymning', 'star', [82, 86, 90, 94, 99, 103.4, 108], [-31, -27, -23], 4.33, .5, .06, [1, .82, .78]); over('skymning', 'under', [76, 111], [-33, -24], .5, 1.2, .4, [1, .5, .5])
  over('skymning', 'pool', [84, 90.6], [-34.6, -21.8], -.7, 2.2, .2, [.86, .62, 1]); for (const x of [99.4, 107.4]) lamp('skymning', 'pool', x, -.6, -27, 2, .2, [1, .66, .46]); for (const [x, z] of [[76.6, -38], [110.6, -37.6], [97.4, -18.6], [76.4, -18.6], [96.6, -30.4]]) lamp('skymning', 'flame', x, .75, z, 1.7, .2, GLOW)
}
over('djungel', 'pool', [-108, -98], [-85.5, -73.4], -1, 2.2, .2, [.6, 1, .75]); over('djungel', 'under', [-117, -104, -91], [-90.6, -66.4], .5, 1, .3, [1, .84, .5])
over('aero', 'disc', [55, 65, 75, 85], [-91, -66.4], 9.4, 3.6, .3, [.86, .97, 1]); over('aero', 'pool', [61, 70, 79], [-87.4, -72.4], -.7, 2, .2, [.45, .95, 1]); lamp('aero', 'pool', 80.6, -.6, -67.2, 2, .2, [.5, 1, .7])
over('spiral', 'disc', [55, 71], [-36.6, -29, -21.4], 4.9, 5.5, .25, WARM); over('spiral', 'pool', [54, 72], [-37, -21], -.25, 2.4, .2, [.6, 1, .9])
over('lykta', 'globe', [57, 70.6], [-35, -23], TOP + 3, 2, .22, WARM)
{ // the jellyfish
  for (const [x, y, z, s] of [[60, 8.4, 0, 1.2], [66, 9.6, 14, 1.5], [73, 8.2, -7, 1], [70, 10.2, 4, 1.7], [78, 9.4, 15, 1.3], [58.6, 9.2, 20, 1.1], [80, 10, -1, 1.2], [64, 10.4, -9, .9], [74, 9, 22, 1]]) lamp('manet', 'jelly', x, y, z, 6 * s, .6 * s, LAMPS.length % 3 ? VIOLET : [.55, .85, 1], { s })
  over('manet', 'pool', [62, 70, 78], [-8, 5, 22], -1, 2.2, .2, [.4, .75, 1])
}
for (const [x, z] of [[-48.4, 2.4], [-31.2, 18.6], [-48.4, 18.8], [-31.4, 6.4], [-40.4, 19.2]]) lamp('grotta', 'flame', x, .75, z, 1.7, .2, GLOW)
over('grotta', 'cove', [-46, -33], [3, 18], 2.7, .9, .4, GLOW); over('grotta', 'pool', [-43, -36.6], [7.2, 15], -.6, 1.6, .2, [1, .66, .3]); lamp('grotta', 'cone', -39.7, 2.5, 11, 2, .3, WARM)
over('blakalla', 'tube', [-25, -18, -11], [3, 20.8], 4, 2.1, .4, COLD, { w: 1.5 }); over('blakalla', 'pooltube', [-24, -18, -12], [8, 17.6], -1.2, 2.4, .4, [.7, 1, 1], { w: 1.5 })
over('vita', 'panel', [-1.2, 6.8], [5.4, 11, 16.6], 4.12, 4.2, .8, [1, .98, .93], { w: 2, d: 1.3 }); over('vita', 'panel', [2.75], [24.6], 4.12, 4.4, .8, [1, .98, .93], { w: 5, d: 1.3 }); lamp('vita', 'panel', 2.75, 4.12, 2.6, 2.6, .6, DAY, { w: 3, d: .7 })
over('neon', 'panel', [20], [4, 8.6, 13.2, 17.8], 4.06, 6, .7, [.5, .88, 1], { w: 4.2, d: 1.5 }); over('neon', 'under', [14, 26], [6, 14, 21], .3, 2.2, .4, [.45, .85, 1])
over('rosa', 'panel', [20], [25.8], 3.66, 5, .6, PINK, { w: 4, d: 2 }); lamp('rosa', 'panel', 20, 1.6, 27.36, 4, .6, PINK, { w: 4.8, d: 3.2, wall: true }); lamp('neon', 'spill', 20, 1.5, 23, 2.2, .5, PINK)
over('is', 'panel', [35, 45], [4, 13, 22], 4.06, 3.4, .7, COLD, { w: 2.6, d: 1.2 }); over('is', 'pool', [37.4, 43.6], [14.6, 20.6], -.8, 2, .2, [.6, .9, 1]); for (const [x, z] of [[34.4, 8.4], [46, 8.6]]) lamp('is', 'pool', x, -.7, z, 1.8, .2, [.6, .9, 1])
for (const [x, z] of [[31.4, 24.4], [48.6, 24.6], [31.4, 13.6], [48.6, 2.6]]) lamp('is', 'flame', x, .8, z, .9, .2, COLD)
lamp('spiral', 'spill', SPIRAL.x, 4.4, SPIRAL.z, .4, .4, DAY)
