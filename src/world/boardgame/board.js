// The board of Den försvunna kärnan (docs/story-mode.md): the data center under the gravel pits cut through, a floor in each
// band, with the rooms of datacenter/dcrooms.js as the places tiles lie on and cables between them, in steps. How one
// plays on it is rules.js, how it is painted assets/boardgame/art.js. No DOM, no three.js (tests/boardgame.test.js).
import { ROOMS } from '../datacenter/dcrooms.js'

// the board's own units: x to the right, y down
export const BOARD = { w: 36, h: 25.2 }
// the floors: how far down each begins, and what it is called ('': the ground above)
export const FLOORS = [{ y: 0, name: '' }, { y: 4.5, name: '0' }, { y: 8.6, name: '−1' }, { y: 12.7, name: '−2' }, { y: 16.8, name: '−3' }, { y: 20.9, name: '−4' }]

// The two ways out, where everybody begins or ends
export const EXITS = ['entre', 'grus']
// where the rooms lie: [x, y]. Those not in dcrooms.js have their names in NAMES
const NAMES = { grus: 'Grusgropen', hemma: 'Ditt hus' }
const AT = {
  entre: [9, 3.1], grus: [29.6, 3.1],
  drift: [3.2, 6.5], gang: [8.6, 6.7], hall: [14, 6.3],
  papper: [3.4, 10.7], kontor: [8.9, 10.4], arkiv: [14.2, 10.8], trapp1: [24, 10.9], vant: [31.4, 10.3],
  kulvert: [3, 14.8], skog: [8.4, 14.5], sjo: [14, 15], krymp: [23.2, 14.6], ror: [27.9, 15.2], falt: [33, 14.4],
  olad: [5.3, 18.8], kated: [12.4, 18.9], kontor2: [23, 19], hack: [27.8, 18.6], by: [32.3, 19.2],
  gem: [3, 22.9], rod: [8.4, 23], glas: [13.6, 22.8], schakt: [18.6, 23], trapp4: [23.6, 22.9], kret: [28.4, 23], hemma: [33, 23],
  vit: [18.6, 14.7],
}
// the shaft's landings, where cables meet but no tile lies
const JOINTS = { s0: [18.6, 6.5], s1: [18.6, 10.6], s3: [20.4, 18.9] }

// The ways: [from, to, steps between them, how far its middle bows (to the right of the way there, in board units)]
const CABLES = [
  ['entre', 'gang', 2, 0], ['entre', 'hall', 4, -.5], ['gang', 'drift', 4, .5], ['gang', 'hall', 4, .5], ['hall', 's0', 3, 0],
  ['grus', 's0', 7, .9], ['grus', 'vant', 5, -.7],
  ['drift', 'papper', 3, .4], ['papper', 'kontor', 4, .4], ['kontor', 'arkiv', 4, -.4], ['arkiv', 's1', 3, 0], ['s0', 's1', 3, 0], ['s1', 'trapp1', 4, -.4], ['trapp1', 'vant', 5, .4],
  ['papper', 'kulvert', 3, 0], ['kulvert', 'skog', 4, -.4], ['skog', 'sjo', 4, .4], ['krymp', 'trapp1', 2, .2], ['krymp', 'ror', 3, 0], ['ror', 'falt', 4, .4], ['vant', 'falt', 3, -.3],
  ['skog', 'olad', 4, .3], ['olad', 'kated', 5, .4], ['kated', 's3', 6, -.5], ['s3', 'kontor2', 1, 0], ['kontor2', 'krymp', 3, 0], ['kontor2', 'hack', 3, -.3], ['hack', 'by', 3, 0], ['by', 'hemma', 2, 0],
  ['olad', 'gem', 3, 0], ['gem', 'rod', 4, .4], ['rod', 'glas', 4, -.4], ['glas', 'schakt', 3, 0], ['schakt', 's3', 3, 0], ['schakt', 'trapp4', 3, .3], ['trapp4', 'kret', 3, 0], ['kret', 'hemma', 3, 0], ['vit', 's1', 3, 0],
]
// (the cooling pipes: cost a little to go into, and are short)
const PIPES = [
  ['drift', 'kulvert', 1, 2.2], ['entre', 's0', 1, -.9], ['grus', 'falt', 2, -3.1], ['sjo', 'arkiv', 1, 0], ['sjo', 'kated', 1, 0], ['ror', 'hack', 1, 0], ['glas', 'kated', 1, 0], ['vit', 's3', 1, 0],
]
// (the lifts go straight there, for more. C turns over on the way, E goes down for longer than there is a shaft)
export const LIFTS = [['hall', 'kontor'], ['vant', 'kontor2'], ['arkiv', 'rod'], ['vit', 'schakt'], ['grus', 'by']]

// node: { id, x, y, room (a place with a name), exit, name, links: [{ to, pipe }], lifts: [id] }
export const NODES = {}
const node = (id, [x, y], more) => NODES[id] = { id, x, y, room: false, exit: false, name: '', links: [], lifts: [], ...more }
for (const id in AT) node(id, AT[id], { room: true, exit: EXITS.includes(id), name: NAMES[id] ?? ROOMS[id].name })
for (const id in JOINTS) node(id, JOINTS[id])
// what is drawn: { pipe, a, b, points: [[x, y]...] from a to b with every step }
export const LINES = []
function lay([a, b, n, bow], pipe) {
  const A = NODES[a], B = NODES[b], dx = B.x - A.x, dy = B.y - A.y, l = Math.hypot(dx, dy), cx = (A.x + B.x) / 2 - dy / l * bow * 2, cy = (A.y + B.y) / 2 + dx / l * bow * 2
  const at = t => [A.x * (1 - t) ** 2 + cx * 2 * t * (1 - t) + B.x * t * t, A.y * (1 - t) ** 2 + cy * 2 * t * (1 - t) + B.y * t * t]
  // (evenly between the two places' edges, which are wider than a step)
  const edge = e => e.room ? 1.05 / l : .25 / l, t0 = edge(A), t1 = 1 - edge(B), points = [[A.x, A.y]]
  let was = a
  for (let i = 1; i <= n; i++) {
    const p = at(t0 + (t1 - t0) * i / (n + 1)), id = `${a}-${b}-${i}`
    node(id, p); link(was, id, pipe); was = id; points.push(p)
  }
  link(was, b, pipe); points.push([B.x, B.y])
  LINES.push({ pipe, a, b, points, bend: [cx, cy] })
}
function link(a, b, pipe) { NODES[a].links.push({ to: b, pipe }); NODES[b].links.push({ to: a, pipe }) }
for (const c of CABLES) lay(c, false)
for (const c of PIPES) lay(c, true)
for (const [a, b] of LIFTS) { NODES[a].lifts.push(b); NODES[b].lifts.push(a) }
// the places with a tile on them
export const PLACES = Object.keys(AT).filter(id => !EXITS.includes(id))

// How many steps it is from every node to the nearest of those asked for, along the cables and, with pipes, through those
export function stepsTo(goals, pipes = true) {
  const far = Object.fromEntries(goals.map(id => [id, 0])), queue = [...goals]
  for (let i = 0; i < queue.length; i++) for (const { to, pipe } of NODES[queue[i]].links) if (far[to] === undefined && (pipes || !pipe)) { far[to] = far[queue[i]] + 1; queue.push(to) }
  return far
}
