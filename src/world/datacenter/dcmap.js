// The data center's map in the pause menu (story/mapsheet.js). It has a floor at a time, and it isn't honest (docs/story-mode.md):
// the first look at it is true; after that rooms have changed places since last time, the dot that shows the player is now and then a room
// off, there is a room that isn't there, and the mazes are never the mazes one walks in. On floor −3 one's own house has always
// been. The last floor is a white page with a dot. No DOM, no three.js.
import { box, marksOn } from '../../story/mapsheet.js'
import { rng } from '../geo.js'
import { LEVELS, LIFTS, ROOMS, WAYS, carId, carve } from './dcrooms.js'

export const lies = true
export const FLOORS = ['0', '−1', '−2', '−3', '−4', '−∞']
// the shaft goes through them all: a room on every floor
const SHAFT = 'schakt', floorOf = id => id.startsWith(SHAFT) ? +id.slice(SHAFT.length) : ROOMS[id].plan, roomOf = id => ROOMS[id.startsWith(SHAFT) ? SHAFT : id]
const CARS = Object.fromEntries(LIFTS.flatMap(l => l.stops.map((s, n) => [carId(l, n), s])))
const nearest = y => LEVELS.reduce((b, v, i) => Math.abs(v - y) < Math.abs(LEVELS[b] - y) ? i : b, 0)
export const IDS = [...Object.keys(ROOMS).filter(id => id !== SHAFT), ...LEVELS.map((_, i) => SHAFT + i)]

// (in a lift one is in the room it stands by)
export function where(st) {
  const car = CARS[st.id], id = car ? car.room : st.id
  return id === SHAFT ? { id: SHAFT + nearest(st.y) } : ROOMS[id] ? { id } : null
}

// rooms that aren't there, by floor: where there is nothing else
export const FAKES = { 0: { name: 'Lekrummet', box: [19, 47, -18, 6] }, 1: { name: 'Ditt kontor', box: [19, 45, -52, -26] }, 2: { name: 'Strandbaren', box: [-46, -10, 36, 58] }, 4: { name: 'Utgången', box: [-44, -14, -74, -46] } }
export const HOME = { name: 'Hemma', box: [-62, -30, -74, -44] }
const HOUSE = (([x0, x1, z0, z1]) => [{ s: 'floor', p: [[x0, z0 + 8], [(x0 + x1) / 2, z0], [x1, z0 + 8], [x1, z1], [x0, z1]] }, { s: 'way', w: 4, p: [[x0 + 20, z1 - .5], [x0 + 20, z1 + .5]] }])(HOME.box)

const big = id => { const [x0, x1, z0, z1] = roomOf(id).box; return Math.min(x1 - x0, z1 - z0) > 12 }
function mazeIn([x0, x1, z0, z1], rnd) {
  const n = 7, m = Math.max(3, Math.round(n * (z1 - z0) / (x1 - x0))), M = carve(n, m, rnd, .15), a = (x1 - x0) / n, b = (z1 - z0) / m
  return [...M.x.map(([i, j]) => ({ s: 'wall', p: [[x0 + a * i, z0 + b * (j + 1)], [x0 + a * (i + 1), z0 + b * (j + 1)]] })), ...M.z.map(([i, j]) => ({ s: 'wall', p: [[x0 + a * (i + 1), z0 + b * j], [x0 + a * (i + 1), z0 + b * (j + 1)]] }))]
}

// look: how many times the map has been opened before. The same look is the same lie, so it holds still while one reads it
export function sheet({ seen, st, look = 0, floor = null, marks = [] }) {
  const here = where(st)?.id ?? null, known = IDS.filter(id => seen.includes(id)), mine = here ? floorOf(here) : 0
  const levels = [...new Set([...known.map(floorOf), mine])].sort((a, b) => a - b), at = levels.includes(floor) ? floor : mine
  const floors = levels.map(n => ({ at: n, label: FLOORS[n], here: n === mine })), base = { floors, floor: at }
  if (at === 5) return { ...base, blank: true, areas: [], dot: [0, 0], say: '' }
  const rnd = rng((look + 1) * 7919 + at * 104729 + 13); for (let i = 0; i < 4; i++) rnd()
  const on = known.filter(id => floorOf(id) === at), called = Object.fromEntries(on.map(id => [id, id]))
  // two rooms (four, where there are many) that have changed places
  if (look) { const pool = on.filter(big); for (let n = pool.length > 4 ? 2 : 1; n && pool.length > 1; n--) { const [a] = pool.splice(Math.floor(rnd() * pool.length), 1), [b] = pool.splice(Math.floor(rnd() * pool.length), 1); called[a] = b; called[b] = a } }
  const fake = look && rnd() < .5 ? FAKES[at] : null
  // the dot: where one is, or in a room beside it
  let spot = at === mine && here ? here : null, dot = spot && [st.x, st.z]
  if (spot && look && rnd() < .35) {
    const beside = [...on.filter(id => id !== here && !id.startsWith(SHAFT)).map(id => [id, roomOf(id).box]), ...(at === 3 ? [[null, HOME.box]] : []), ...(fake ? [[null, fake.box]] : [])]
    if (beside.length) { const [id, [x0, x1, z0, z1]] = beside[Math.floor(rnd() * beside.length)]; spot = id; dot = [x0 + (x1 - x0) * (.3 + rnd() * .4), z0 + (z1 - z0) * (.35 + rnd() * .4)] }
  }
  const areas = on.map(id => { const r = roomOf(id), as = roomOf(called[id]); return { id, name: as.name, here: id === spot, shapes: [{ s: 'floor', p: box(r.box) }, ...(as.maze ? mazeIn(r.box, rnd) : [])] } })
  if (at === 3) areas.push({ id: 'hemma', name: HOME.name, here: false, shapes: HOUSE })
  if (fake) areas.push({ id: 'finns inte', name: fake.name, here: false, shapes: [{ s: 'floor', p: box(fake.box) }] })
  // the ways out of the rooms one knows, and the lifts
  const over = WAYS.filter(q => LEVELS[at] === q.y && [q.a, q.b].some(id => on.includes(id === SHAFT ? SHAFT + at : id))).map(({ box: [x0, x1, z0, z1], axis }) => axis === 'x' ? { s: 'way', w: z1 - z0, p: [[x0, (z0 + z1) / 2], [x1, (z0 + z1) / 2]] } : { s: 'way', w: x1 - x0, p: [[(x0 + x1) / 2, z0], [(x0 + x1) / 2, z1]] })
  for (const s of Object.values(CARS)) if (s.y === LEVELS[at] && on.includes(s.room === SHAFT ? SHAFT + at : s.room)) over.push({ s: 'thing', p: box([s.x - 1.6, s.x + 1.6, s.z - 1.6, s.z + 1.6]) })
  // (a mark is in the room that is called so on it, wherever that is this time)
  const spots = marksOn(marks, p => { const id = p.floor === at && on.find(q => called[q] === p.room); if (!id) return null; const [x0, x1, z0, z1] = roomOf(id).box; return [(x0 + x1) / 2, (z0 + z1) / 2] })
  return { ...base, areas, over, dot, marks: spots, beside: true, say: areas.find(a => a.here)?.name ?? (at === mine ? dot && at === 3 ? HOME.name : fake?.name ?? '' : `Våning ${FLOORS[at]}`) }
}
