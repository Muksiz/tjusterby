// Which way to go in a level: the thing in Dagbok the player follows (pause.js), and where on foot the way to
// its next step ends. T shows it as footsteps on the ground (footsteps.js); the finding is world/footway.js's. What there is
// to do is activities.js's list; a mark on the map may lie out in the sea or in a wall, so what one has to walk up to is
// said here. No DOM, no three.js (tests/wayfind.test.js).
import { GATE_AT, CONTROL } from '../world/oil/oilground.js'
import { BIRDS, FILMS_AT, HIDES, LANE, POSTERS, RACE, SAUNA_THINGS, FAULTS } from '../world/oil/oilside.js'
import { CLOTHES, DOOR, GUARD, SEAT, WAITS } from '../world/oil/oilsafety.js'
import { HOLE, LADDER, STORE } from '../world/oil/oilstory.js'
import { spotGoals } from '../world/oil/oilway.js'
import { FLOAT, PORTALS, ROOMS, SPOTS, poolAt } from '../world/bath/bathplan.js'
import { activitiesOf } from './activities.js'
import { metThem } from './naste.js'
import { filmWaits, nextFilm } from './side.js'
import { DRAINS } from './swim.js'
import { met } from './tipster.js'

// ---------- what is followed ----------
// S.follow: { level: the activity's id }, as chosen in Dagbok. Otherwise the main mission, and once that is done or leads
// nowhere special, whatever is left that is nearest (at: { x, z })
export const follow = (S, level, id) => { S.follow[level] = id }
export function followed(S, level, at = null) {
  const open = activitiesOf(level, S).filter(a => !a.done && a.at && a.kind !== 'other')
  const far = a => at ? Math.hypot(a.at.x - at.x, a.at.z - at.z) : 0
  return open.find(a => a.id === S.follow[level]) ?? open.find(a => a.kind === 'main') ?? open.sort((a, b) => far(a) - far(b))[0] ?? null
}

// ---------- the refinery ----------
// the spot on the warehouse's roof that Eagle S is seen best from
export const EDGE = { x: STORE.x1 - .9, z: STORE.z0 + 12, y: STORE.h, r: 1 }
const EXITS = [{ x: HOLE.x, z: HOLE.z - 1.4, y: null, r: 1 }, { x: GATE_AT.x + 1, z: GATE_AT.z, y: null, r: 2 }]
const near = ({ x, z }, r, y = null) => ({ x, z, y, r })
function mission(M) {
  if (M.done) return []
  if (M.step === 'lager') return [near(LADDER, 2, STORE.h)]
  if (M.photos.skepp) return metThem(M) ? EXITS : [M.cult === 'tomt' || M.cult === 'mote' ? { spot: 'kna' } : { spot: 'seat', by: CONTROL }]
  if (M.step !== 'in') return [EDGE]
  // (to the whistleblower, whom one follows from there; in the changing room to what is next; and to the night guard)
  if (!met(M)) return [M.tip === 'torn' ? near(WAITS, 1.6, WAITS.y) : M.tip === 'rum' ? near({ x: CLOTHES.x, z: CLOTHES.z + .9 }, .5) : M.tip === 'klader' ? near({ x: SEAT.x - .9, z: SEAT.z }, .5) : near({ x: DOOR.x, z: DOOR.z + 1.3 }, .6)]
  return [M.open ? { x: STORE.x0 + 6.5, z: STORE.door.z, y: null, r: .8 } : near({ x: GUARD.x - 1.6, z: GUARD.z }, 1)]
}
const left = (all, have) => all.filter(q => !have.includes(q.id))
const SIDE = {
  // (well inside where the film begins, and up on the tank's rim, not on the stairs to it. The last one waits for the main mission: the way is that one's until then)
  arkivet: (K, a, M) => { const f = FILMS_AT[nextFilm(K)]; return !f ? [] : filmWaits(K, metThem(M)) ? mission(M) : [{ ...near(f, f.r * .75, f.y), up: .5 }] },
  kaffe: K => [K.coffee === 'fraga' ? { spot: 'coffee', by: CONTROL } : { spot: 'goran' }],
  facklan: (K, a) => [K.note || K.dark ? { spot: 'ventil', by: a.at } : { spot: 'lapp' }],
  loppet: () => [near(RACE[0], 2)],
  // (up there by the staff's lift for whoever has the card, or else by the way over the warehouse's roof, once the gate on
  // the rack's stairs is open. Before that it can only be looked up at)
  genvagen: (K, a, M) => [K.card || M.step !== 'in' && M.step !== 'lager' ? { spot: 'rutsch' } : near(a.at, 3)],
  bowling: () => [{ spot: 'bowla', by: LANE }],
  cisternerna: (K, a) => [K.heard || K.tune ? { spot: 'cistern', by: a.at } : { spot: 'hogtalare' }],
  bensa: K => {
    if (!K.cat) return [{ spot: 'affisch', by: POSTERS[0] }]
    if (K.cat === 'hungrig') return [{ spot: 'coldroom' }]
    if (K.cat === 'famnen') return [{ spot: 'korg' }]
    return [near(HIDES[{ efterlyst: 0, spar1: 1 }[K.cat] ?? 2], 1.8)]
  },
  bastun: K => { const t = K.bathed ? [] : left(SAUNA_THINGS, K.sauna); return t.length ? [near(t[0], 1.3, t[0].y)] : [{ spot: 'bastu' }] },
  inspektoren: K => { const f = left(FAULTS, K.faults)[0]; return !K.vest ? [{ spot: 'vast' }] : f && !K.diploma ? [near(f, 4)] : [{ spot: 'rapport' }] },
  // (no nearer than that, or it flies)
  faglar: K => { const b = left(BIRDS, K.birds)[0], [x, z] = b.at[0]; return [{ x, z, y: null, r: 13 }] },
}

// ---------- the simhall ----------
const kinds = (kind, rooms) => SPOTS.filter(s => s.kind === kind && rooms.includes(s.room)).map(s => ({ x: s.x, z: s.z, y: ROOMS[s.room].y, r: s.r * .8 }))
function inHall(S, a) {
  const M = S.missions.simmaren
  if (a.kind === 'main') {
    if (M.step === 'byt') return kinds('locker', ['dOmk', 'hOmk'])
    if (M.step === 'dusch') return kinds('shower', ['dDusch', 'hDusch'])
    if (M.step === 'langder') return [near({ x: -4.4, z: -45.2 }, .6, 0)]
    if (M.step === 'klocka') return [near(a.at, 7, 0)]
    const d = DRAINS[Math.min(M.dives, DRAINS.length - 1)]; return [near(d, 1.2, FLOAT)]
  }
  const { x, z, room } = a.at, r = ROOMS[room]
  // (the maze is the game there: the way ends inside its doors)
  if (a.id === 'karta') return PORTALS.filter(p => p.a === room || p.b === room).map(p => { const [x0, x1, z0, z1] = p.box, mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, cx = Math.min(r.box[1] - 1.2, Math.max(r.box[0] + 1.2, mx)), cz = Math.min(r.box[3] - 1.2, Math.max(r.box[2] + 1.2, mz)); return near({ x: cx, z: cz }, .6, 0) })
  // (up the tower to where the slide begins)
  if (a.id === 'aket') return SPOTS.filter(s => s.kind === 'slide').map(s => ({ x: s.x, z: s.z, y: s.y, r: 1.2 }))
  return [near({ x, z }, 1.6, poolAt(x, z, room, r.y) ? null : r.y)]
}

// where the way to what is followed ends ({ goals }), or null: nowhere to go
export function wayTo(level, S, at, site = null) {
  const a = followed(S, level, at)
  return a && { goals: goalsOf(level, S, a, site) }
}
// goals for world/footway.js. site: the refinery's (its spots)
export function goalsOf(level, S, a, site = null) {
  if (level === 'simmaren') return inHall(S, a)
  if (level !== 'raffinaderi') return []
  const M = S.missions.naste, list = a.kind === 'main' ? mission(M) : SIDE[a.id]?.(M.side, a, M) ?? []
  return list.flatMap(g => g.spot ? spotGoals(site, g) : [g])
}
