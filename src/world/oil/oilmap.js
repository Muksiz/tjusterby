// The refinery's simple map in the pause menu (story/mapsheet.js): an honest one, on one sheet. The fence, the roads and the
// sea are there from the start; the units, the houses and the rest come as they are visited, and what is up in the air (the
// pipe racks' walkways, the bridge from warehouse 5) is drawn over what is under it. Nothing is ever said of the hall under the
// control building, or of the tank that is a sauna, before they are found. No DOM, no three.js.
import { box, marksOn, moved } from '../../story/mapsheet.js'
import { BAYS, BUNDS, CANOPY, FENCE, PUMPS, TANKS, TERMINAL, UNITS, VAPOUR } from '../refineryplan.js'
import { FLARE_AT, HOUSE_FLOORS, SHIP, SHIP_AT, fromHarbour } from './oilplan.js'
import { CONTROL, HOUSES, OLD_AT, OLD_RECTS, PARK, RACK_PATHS, R, ROAD_RECTS, S, TWINS, X, Z, houseRect, plotOf } from './oilground.js'
import { HOUSE } from './oilcontrol.js'
import { HALL, PASSAGE } from './oilcult.js'
import { HX } from './oilhalls.js'
import { OFFICE } from './oilkeys.js'
import { ROOM } from './oilsafety.js'
import { SHEDS } from './oilsheds.js'
import { SAUNA } from './oilside.js'
import { COLUMN, CRUDE, CRUDE_PLOT } from './oilcrude.js'
import { BRIDGE, STORE } from './oilstory.js'

const quad = ([x0, z0, x1, z1]) => box([x0, x1, z0, z1]), about = ({ x, z, w, d }) => box([x - w / 2, x + w / 2, z - d / 2, z + d / 2])
const UNIT = { cdu: 'Råoljedestillationen', frame: 'Destillationen', fcc: 'Krackern', reformer: 'Reformeringen', hydro: 'Avsvavlingen', sulfur: 'Svavelverket' }
const tanksOf = b => TANKS.filter(t => t.bund === b).map(t => ({ s: 'thing', c: [X(t.x), Z(t.z), t.r * S] }))
const unitShapes = u => [{ s: 'floor', p: quad(R([u.x - u.w / 2, u.z - u.d / 2, u.x + u.w / 2, u.z + u.d / 2])) }]
const pier = (x0, z0, x1, z1) => [fromHarbour(x0, z0), fromHarbour(x1, z0), fromHarbour(x1, z1), fromHarbour(x0, z1)]
const { L, B } = SHIP, SX = SHIP_AT.x, SZ = SHIP_AT.z
const HULL = [[-L / 2, 0], [-L / 2 + 22, -B / 2], [L / 2 - 6, -B / 2], [L / 2, -B / 3], [L / 2, B / 3], [L / 2 - 6, B / 2], [-L / 2 + 22, B / 2]].map(([x, z]) => fromHarbour(SX + x, SZ + z))
const glass = [[houseRect(HOUSES.office)[3], houseRect(HOUSES.canteen)[1]], [houseRect(HOUSES.canteen)[3], houseRect(HOUSES.hall)[1]]]

// { id, name, shapes, says: the names whereAt gives it, high: drawn over the rest }
export const AREAS = [
  { id: 'old', name: 'Gamla delen', shapes: [...OLD_RECTS.map(r => ({ s: 'green', p: quad(r) })), ...UNITS.filter(u => u.old).flatMap(unitShapes), ...BUNDS.flatMap((b, i) => b.old ? tanksOf(i) : [])] },
  { id: 'park', name: 'Lastbilsparkeringen', shapes: [{ s: 'floor', p: quad(PARK) }] },
  { id: 'terminal', name: 'Lastningen', shapes: [{ s: 'floor', p: quad(R(TERMINAL.rect)) }, { s: 'thing', p: quad(R(CANOPY)) }, ...BAYS.map(b => ({ s: 'wall', p: [[X(CANOPY[0]), Z(b)], [X(CANOPY[2]), Z(b)]] }))] },
  ...UNITS.flatMap((u, i) => u.old ? [] : [{ id: `unit${i}`, name: UNIT[u.kind], shapes: unitShapes(u) }]),
  { id: 'twins', name: 'Tvillingreaktorerna', shapes: [{ s: 'floor', p: about(TWINS) }, ...[-1, 1].map(e => ({ s: 'thing', c: [TWINS.x + e * 13, TWINS.z, 8] }))] },
  ...BUNDS.flatMap((b, i) => b.old ? [] : [{ id: `bund${i}`, name: 'Cisternparken', shapes: [{ s: 'floor', p: quad(R(b.rect)) }, ...tanksOf(i)] }]),
  { id: 'vapour', name: 'Gasåtervinningen', shapes: [{ s: 'floor', p: quad(plotOf(VAPOUR)) }] }, { id: 'pumps', name: 'Lastpumparna', shapes: [{ s: 'floor', p: quad(plotOf(PUMPS)) }] },
  { id: 'control', name: 'Kontrollbyggnaden', says: ['Kontrollrummet'], shapes: [{ s: 'floor', p: about({ ...CONTROL, w: HOUSE.w, d: HOUSE.w }) }] },
  ...Object.entries(HOUSES).map(([k, h]) => ({ id: k, name: HOUSE_FLOORS[k][0], says: HOUSE_FLOORS[k], shapes: [{ s: 'floor', p: about(h) }] })),
  ...SHEDS.map(s => ({ id: `shed${s.i}`, name: s.name, shapes: [{ s: 'floor', p: about(s) }] })),
  ...FLARE_AT.map((f, i) => ({ id: `flare${i}`, name: 'Facklan', shapes: [{ s: 'floor', c: [f.x, f.z, 9] }, { s: 'thing', c: [f.x, f.z, 3.5] }] })),
  { id: 'store', name: 'Lager 5', says: ['Taket på lager 5'], shapes: [{ s: 'floor', p: box([STORE.x0, STORE.x1, STORE.z0, STORE.z1]) }] },
  { id: 'omkladning', name: 'Omklädningen', shapes: [{ s: 'floor', p: about(ROOM) }] },
  { id: 'gamlakontoret', name: 'Gamla kontoret', shapes: [{ s: 'floor', p: about(OFFICE) }] },
  { id: 'crude', name: 'Destillationen vid bron', says: ['Destillationstornet'], shapes: [{ s: 'floor', p: box([CRUDE_PLOT[0], CRUDE_PLOT[2], CRUDE_PLOT[1], CRUDE_PLOT[3]]) }, { s: 'thing', c: [CRUDE.x, CRUDE.z, COLUMN.ring] }] },
  { id: 'quay', name: 'Kajen', shapes: [{ s: 'floor', p: [[X(973), Z(1545.5) - 3.7], fromHarbour(-48, -4), fromHarbour(-48, 4), [X(973), Z(1545.5) + 3.7]] }, { s: 'floor', p: pier(-50, -4, 34, 4) }, { s: 'floor', p: pier(34, -13, 82, 5) }, { s: 'thing', ship: true, p: HULL }] },
  { id: 'glass', name: 'Glasgången', high: true, shapes: glass.map(([a, b]) => ({ s: 'floor', p: box([HX - 1.6, HX + 1.6, a, b]) })) },
  ...RACK_PATHS.map(({ path }, i) => ({ id: `rack${i}`, name: 'Rörbron', high: true, line: true, shapes: [{ s: 'way', path: true, w: 6, p: path }] })),
  { id: 'bridge', name: 'Gångbron', high: true, shapes: [{ s: 'floor', p: box([BRIDGE.x - 1.6, BRIDGE.x + 1.6, BRIDGE.to, BRIDGE.from]) }] },
  { id: 'sauna', name: 'Cistern 35', shapes: [{ s: 'floor', c: [SAUNA.x, SAUNA.z, SAUNA.r] }] },
  { id: 'under', name: 'Finns inte på ritningen', high: true, shapes: [{ s: 'hidden', p: box([PASSAGE.x - 1.6, PASSAGE.x + 1.6, PASSAGE.z0, HALL.z - HALL.r + .5]) }, { s: 'hidden', c: [HALL.x, HALL.z, HALL.r] }] },
]
export const areaOf = id => AREAS.find(a => a.id === id)
const middle = q => q.c ?? [q.p.reduce((n, p) => n + p[0], 0) / q.p.length, q.p.reduce((n, p) => n + p[1], 0) / q.p.length]
const seg = (x, z, [ax, az], [bx, bz]) => { const dx = bx - ax, dz = bz - az, t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - ax - dx * t, z - az - dz * t) }
const far = (a, x, z) => a.line ? Math.min(...a.shapes[0].p.slice(1).map((p, i) => seg(x, z, a.shapes[0].p[i], p))) : Math.hypot(x - middle(a.shapes[0])[0], z - middle(a.shapes[0])[1])

// (what it is called is oilplan.js whereAt's, st.room; several units and tank yards share a name, and then it is the nearest)
export function where(st) {
  if (Math.abs(st.x - BRIDGE.x) < 1.6 && st.z > BRIDGE.to && st.z < BRIDGE.from && st.y > STORE.h - 1) return { id: 'bridge' }
  if (st.room === 'Cistern 35') return { id: 'sauna' }
  if (st.room === 'Finns inte på ritningen') return { id: 'under' }
  let best = null, d = Infinity
  for (const a of AREAS) if (a.name === st.room || a.says?.includes(st.room)) { const f = far(a, st.x, st.z); if (f < d) { d = f; best = a } }
  return best && { id: best.id }
}

// (the sea, on past the edge of the sheet)
const FAR = 3000, SHORE = [[X(FENCE[4][0]), -FAR], ...FENCE.slice(4, -6).map(([x, z]) => [X(x) + 10, Z(z)]), [X(898) + 10, FAR], [FAR, FAR], [FAR, -FAR]]
export const GROUND = [
  { s: 'water', far: true, p: SHORE }, { s: 'yard', p: FENCE.map(([x, z]) => [X(x), Z(z)]) },
  // (the way through the old corner is overgrown: no road there)
  ...ROAD_RECTS.filter(r => r[1] < OLD_AT[1]).map(r => ({ s: 'road', p: quad(r) })),
]
// (in the old part nothing is said under the map of where one is)
export function sheet({ seen, st, marks = [] }) {
  const here = where(st)?.id ?? null, known = AREAS.filter(a => seen.includes(a.id)).sort((a, b) => !!a.high - !!b.high)
  return { under: GROUND, areas: known.map(a => ({ id: a.id, name: a.name, here: a.id === here, line: a.line, shapes: moved(a.shapes, {}) })), dot: [st.x, st.z], marks: marksOn(marks, p => [p.x, p.z]), say: st.room === 'Gamla delen' ? '' : st.room, beside: true }
}
