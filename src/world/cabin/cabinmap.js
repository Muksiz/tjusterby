// The Emsalö cabin's simple map in the pause menu (story/mapsheet.js): an honest one, on one sheet. The yard with the house on
// it to the left; to the right the house's two floors, bigger. No DOM, no three.js.
import { box, marksOn, moved, movedPoint } from '../../story/mapsheet.js'
import { BOUNDS, DECK, HEARTH, HOUSE, JETTY, OPENINGS, PATHS, PORCH, ROOMS, SAUNA, STAIR, YARD, onStair, roomAt, shoreAt } from './cabinplan.js'

const PARTS = { tomt: {}, nere: { k: 3.3, x: 55, y: -17 }, uppe: { k: 3.3, x: 55, y: 23 } }
const TITLES = { tomt: ['Tomten', [BOUNDS.x0, BOUNDS.z0]], nere: ['Nedervåningen', [-7, -7.9]], uppe: ['Övervåningen', [-7, -4.8]] }
const partOf = id => id === 'ute' || id === 'bastu' ? 'tomt' : ROOMS[id].y > 1 ? 'uppe' : 'nere'
const rect = o => box([o.x0, o.x1, o.z0, o.z1]), at = ({ x, z, w, d }) => box([x - w / 2, x + w / 2, z - d / 2, z + d / 2])

function yard() {
  const { x0, x1, z0, z1 } = BOUNDS, shore = Array.from({ length: 25 }, (_, i) => { const x = x0 + (x1 - x0) * i / 24; return [x, Math.max(z0, shoreAt(x))] }), Y = YARD
  const inside = ([x, z]) => z < z1 && x > x0 && x < x1
  return [
    { s: 'yard', p: box([x0, x1, z0, z1]) }, { s: 'water', p: [[x0, z0], [x1, z0], ...[...shore].reverse()] },
    ...PATHS.map(({ w, pts }) => ({ s: 'way', path: true, w, p: pts.filter((p, i) => inside(p) || pts[i + 1] && inside(pts[i + 1])).map(([x, z]) => [x, Math.min(z, z1 - 1.5)]) })),
    { s: 'thing', p: rect(JETTY) }, { s: 'thing', p: box([JETTY.head.x0, JETTY.head.x1, z0, JETTY.z0]) },
    ...[Y.vedbod, Y.dass, Y.bathus, Y.vaxthus].map(b => ({ s: 'thing', p: at(b) })), { s: 'thing', p: rect(SAUNA) },
    { s: 'thing', p: rect(PORCH) }, { s: 'thing', p: rect(DECK) }, { s: 'thing', p: box(ROOMS.veranda.box) }, { s: 'thing', house: true, p: rect(HOUSE) },
    ...[Y.brunn, Y.eldstad].map(({ x, z }) => ({ s: 'thing', c: [x, z, .8] })), ...Y.land.map(([x, z]) => ({ s: 'green', p: box([x - 1.1, x + 1.1, z - .6, z + .6]) })),
  ]
}
// what stands in the yard, named once one has been out there
const NAMED = [['Vedboden', YARD.vedbod], ['Utedasset', YARD.dass], ['Båthuset', YARD.bathus], ['Växthuset', YARD.vaxthus], ['Bryggan', { x: 2, z: -33, w: 3, d: 18 }], ['Stugan', { x: 0, z: 0, w: 14.4, d: 10 }]]
function shapesOf(id) {
  if (id === 'ute') return yard()
  const out = [{ s: 'floor', p: box(ROOMS[id].box) }]
  if (id === 'stuga' || id === 'kok') { const h = [HEARTH.x0, HEARTH.x1, ...(id === 'stuga' ? [HEARTH.z0, 1.04] : [1.16, HEARTH.z1])]; out.push({ s: 'thing', p: box(h) }) }
  if (id === 'hall' || id === 'loft') { const n = 8; out.push({ s: 'thing', p: box([STAIR.x0, STAIR.x1, STAIR.head, STAIR.foot]) }); for (let i = 1; i < n; i++) { const z = STAIR.head + (STAIR.foot - STAIR.head) * i / n; out.push({ s: 'wall', p: [[STAIR.x0, z], [STAIR.x1, z]] }) } }
  return out
}
// the doors in a room's walls
function waysOf(id) {
  if (id === 'ute' || id === 'bastu') return []
  const r = ROOMS[id], [x0, x1, z0, z1] = r.box, near = .3, out = []
  for (const o of OPENINGS) {
    if (o.kind === 'window' || o.id === 'balkong' || Math.abs(o.y0 - r.y) > .1) continue
    const m = (o.a + o.b) / 2, [x, z] = o.at === 'z' ? [m, o.c] : [o.c, m]
    if (x < x0 - near || x > x1 + near || z < z0 - near || z > z1 + near) continue
    out.push({ s: 'way', w: o.b - o.a, p: o.at === 'z' ? [[m, o.c - .12], [m, o.c + .12]] : [[o.c - .12, m], [o.c + .12, m]] })
  }
  if (id === 'hall' || id === 'gang') out.push({ s: 'way', w: 2.2, p: [[1.23, 1.1], [1.23, 1.22]] })
  return out
}

export const where = st => { const id = onStair(st.x, st.z) && Math.abs(st.z) < 5 ? st.y > 1.4 ? 'loft' : 'hall' : roomAt(st.x, st.z, st.y); return { id } }

export function sheet({ seen, st, marks = [] }) {
  const { id: here } = where(st), ids = ['ute', ...Object.keys(ROOMS)].filter(id => seen.includes(id))
  const areas = ids.map(id => ({ id, name: id === 'ute' ? '' : ROOMS[id].name, here: id === here, shapes: moved(shapesOf(id), PARTS[partOf(id)]) }))
  if (seen.includes('ute')) for (const [name, b] of NAMED) areas.push({ id: name, name, here: false, shapes: [{ s: 'none', p: at(b) }] })
  return { areas, marks: marksOn(marks, p => { const { id } = where(p); return seen.includes(id) ? movedPoint([p.x, p.z], PARTS[partOf(id)]) : null }), over: ids.flatMap(id => moved(waysOf(id), PARTS[partOf(id)])), titles: Object.keys(TITLES).filter(k => ids.some(id => partOf(id) === k)).map(k => ({ name: TITLES[k][0], at: movedPoint(TITLES[k][1], PARTS[k]) })), dot: movedPoint([st.x, st.z], PARTS[partOf(here)]), say: here === 'ute' ? 'Ute' : ROOMS[here].name, beside: true }
}
