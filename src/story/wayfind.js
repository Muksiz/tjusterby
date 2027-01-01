// Which way to go in a level: the thing in Dagbok the player follows (pause.js), and where on foot the way to
// its next step ends. T shows it as footsteps on the ground (footsteps.js); the finding is world/footway.js's. What there is
// to do is activities.js's list; a mark on the map may lie out in the sea or in a wall, so what one has to walk up to is
// said here. No DOM, no three.js (tests/wayfind.test.js).
import { GATE_AT } from '../world/oil/oilground.js'
import { LANE, RACE } from '../world/oil/oilside.js'
import { BACK_BOARD, FORK_AT, POOL_AT, poolFloorY } from '../world/oil/oilside2.js'
import { CLOTHES, GUARD, WAITS } from '../world/oil/oilsafety.js'
import { HOLE, LADDER, STORE } from '../world/oil/oilstory.js'
import { spotGoals } from '../world/oil/oilway.js'
import { activitiesOf } from './activities.js'
import { bensaAt, hasPhotos, isHome } from './bensa.js'
import { isOpen, keysAt } from './keys.js'
import { metThem } from './naste.js'
import { met } from './tipster.js'

// ---------- what is followed ----------
// S.follow: { level: the activity's id }, as chosen in Dagbok. Otherwise the main mission, and once that is done or leads
// nowhere special, whatever is left that is nearest (at: { x, z })
export const follow = (S, level, id) => { S.follow[level] = id }
export function followed(S, level, at = null) {
  const open = activitiesOf(level, S).filter(a => !a.done && a.at && a.kind !== 'other' && a.kind !== 'clue')
  const far = a => at ? Math.hypot(a.at.x - at.x, a.at.z - at.z) : 0
  return open.find(a => a.id === S.follow[level]) ?? open.find(a => a.kind === 'main') ?? open.sort((a, b) => far(a) - far(b))[0] ?? null
}

// ---------- the refinery ----------
// the spot on the warehouse's roof that Eagle S is seen best from
export const EDGE = { x: STORE.x1 - .9, z: STORE.z0 + 12, y: STORE.h, r: 1 }
// and one among the arsenic, for the other picture
const DRUMS_AT = { x: STORE.x0 + 9, z: STORE.door.z, y: .05, r: 1.5 }
const EXITS = [{ x: HOLE.x, z: HOLE.z - 1.4, y: null, r: 1 }, { x: GATE_AT.x + 1, z: GATE_AT.z, y: null, r: 2 }]
const near = ({ x, z }, r, y = null) => ({ x, z, y, r })
function mission(M) {
  if (M.done) return []
  if (metThem(M)) return EXITS
  if (M.cult) return [{ spot: 'kna' }]
  if (M.step === 'lager') return [hasPhotos(M) || M.photos.fat ? near(LADDER, 2, STORE.h) : DRUMS_AT]
  if (hasPhotos(M)) return !isHome(M) ? [bensaAt(M).goal] : !isOpen(M) ? [keysAt(M).goal] : [{ spot: 'loggbok' }]
  if (M.step !== 'in') return [M.photos.skepp ? DRUMS_AT : EDGE]
  // (to the whistleblower, to the clothes on their hook, and to the night guard)
  if (!met(M)) return [M.tip === 'torn' ? near(WAITS, 1.6, WAITS.y) : near({ x: CLOTHES.x, z: CLOTHES.z + .9 }, .5)]
  return [M.open ? { x: STORE.x0 + 6.5, z: STORE.door.z, y: null, r: .8 } : near({ x: GUARD.x - 1.6, z: GUARD.z }, 1)]
}
const SIDE = {
  loppet: () => [near(RACE[0], 2)],
  // (up there by the staff's lift for whoever has been up before, or else by the way over the warehouse's roof, once the gate
  // on the rack's stairs is open. Before that it can only be looked up at)
  genvagen: (K, a, M) => [M.up || M.step !== 'in' && M.step !== 'lager' ? { spot: 'rutsch' } : near(a.at, 3)],
  bowling: () => [{ spot: 'bowla', by: LANE }],
  cisternerna: (K, a) => [K.heard || K.tune ? { spot: 'cistern', by: a.at } : { spot: 'hogtalare' }],
  backprov: () => [near({ x: BACK_BOARD.x, z: BACK_BOARD.z - 1.3 }, 2)],
  biljard: () => [near(POOL_AT, 1.6, poolFloorY())],
  truckprov: () => [near(FORK_AT, 1.8, .15)],
}

// where the way to what is followed ends ({ goals }), or null: nowhere to go
export function wayTo(level, S, at, site = null) {
  const a = followed(S, level, at)
  return a && { goals: goalsOf(level, S, a, site) }
}
// goals for world/footway.js. site: the refinery's (its spots)
export function goalsOf(level, S, a, site = null) {
  if (level !== 'raffinaderi') return []
  const M = S.missions.naste, list = a.kind === 'main' ? mission(M) : SIDE[a.id]?.(M.side, a, M) ?? []
  return list.flatMap(g => g.spot ? spotGoals(site, g) : [g])
}
