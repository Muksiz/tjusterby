// The simhall's simple map in the pause menu (story/mapsheet.js): an honest one, on one sheet. The entrance floor lies over the
// pools' rooms, so it is drawn by itself below them, and Lanternan, up the spiral stairs, beside it. No DOM, no three.js.
import { box, marksOn, moved, movedPoint } from '../../story/mapsheet.js'
import { MAZE, POOLS, PORTALS, ROOMS, ROOM_IDS, SPIRAL, STAIRS, UP } from './bathplan.js'

const PARTS = { bad: {}, upp: { k: 1.55, x: -45, y: 40 }, topp: { k: 1.55, x: -22, y: 100 } }
const TITLES = { upp: ['Entréplan', [-49.5, .6]], topp: ['Överst i Spiralen', [54, -38]] }
const partOf = id => id === 'lykta' ? 'topp' : ROOMS[id].y === UP ? 'upp' : 'bad'
const C = 5.8
function mazeWalls() {
  const [x0, , z0] = ROOMS.labyrint.box, out = [], line = (x, z, up, a, b) => out.push({ s: 'wall', p: up ? [[x, z + a], [x, z + b]] : [[x + a, z], [x + b, z]] })
  const wall = (x, z, up, door) => { if (door) { line(x, z, up, -C / 2, -1.2); line(x, z, up, 1.2, C / 2) } else line(x, z, up, -C / 2, C / 2) }
  MAZE.a.forEach((row, j) => [...row].forEach((v, i) => wall(x0 + C * (i + 1), z0 + C * (j + .5), true, v === '1')))
  MAZE.b.forEach((row, j) => [...row].forEach((v, i) => wall(x0 + C * (i + .5), z0 + C * (j + 1), false, v === '1')))
  return out
}
function shapesOf(id, solved) {
  const out = [{ s: 'floor', p: box(ROOMS[id].box) }]
  // (the maze's pools would tell where in it one is: see sheet)
  if (id !== 'labyrint' || solved) for (const p of POOLS) if (p.room === id) { out.push({ s: 'water', p: p.outline }); for (const h of p.holes ?? []) out.push({ s: 'floor', bare: true, p: h }) }
  if (id === 'labyrint' && solved) out.push(...mazeWalls())
  for (const s of STAIRS) if (s.room === id) { const [x0, x1, z0, z1] = s.box, n = 6; out.push({ s: 'thing', p: box(s.box) }); for (let i = 1; i < n; i++) { const z = z0 + (z1 - z0) * i / n; out.push({ s: 'wall', p: [[x0, z], [x1, z]] }) } }
  if (id === 'spiral' || id === 'lykta') { out.push({ s: 'thing', c: [SPIRAL.x, SPIRAL.z, SPIRAL.r1] }); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2; out.push({ s: 'wall', p: [SPIRAL.r0, SPIRAL.r1].map(r => [SPIRAL.x + Math.cos(a) * r, SPIRAL.z + Math.sin(a) * r]) }) } }
  return out
}
// (the stairs down into the great hall lead off the entrance floor's part: its doors to it are openings like the rest)
const waysOf = id => PORTALS.filter(p => !p.see && (p.a === id || p.b === id) && partOf(p.a === 'hall' ? p.b : p.a) === partOf(id)).map(p => ({ s: 'way', w: p.w, p: p.at === 'x' ? [[p.lo, p.c], [p.hi, p.c]] : [[p.c, p.lo], [p.c, p.hi]] }))

export const where = st => !st.lost && ROOMS[st.room] ? { id: st.room } : null

// cleared: the ids of the swim's games that have been won. Kakellabyrinten's (Fel karta) is about maps that say one is
// somewhere else: until it is won this map says only that one is in the maze, not where, and shows nothing of its inside
export function sheet({ seen, st, cleared = [], marks = [] }) {
  const solved = cleared.includes('karta'), here = where(st)?.id ?? null, known = ROOM_IDS.filter(id => seen.includes(id))
  const areas = known.map(id => ({ id, name: ROOMS[id].name, here: id === here, shapes: moved(shapesOf(id, solved), PARTS[partOf(id)]) }))
  const at = here && (here !== 'labyrint' || solved) ? movedPoint([st.x, st.z], PARTS[partOf(here)]) : null
  // (a floor not been on yet has its name too, when there is something to do there)
  const parts = new Set([...known, ...marks.flatMap(m => m.at?.room ?? [])].map(partOf))
  return { areas, marks: marksOn(marks.map(m => ({ ...m, faint: !!m.at && !known.includes(m.at.room) })), p => movedPoint([p.x, p.z], PARTS[partOf(p.room)])), over: known.flatMap(id => moved(waysOf(id), PARTS[partOf(id)])), dot: at, titles: Object.keys(TITLES).filter(k => parts.has(k)).map(k => ({ name: TITLES[k][0], at: movedPoint(TITLES[k][1], PARTS[k]) })), say: st.lost ? 'Det här rummet finns inte på kartan' : here ? ROOMS[here].name : '' }
}
