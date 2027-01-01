// What there is to do in each of the four levels: the main mission, the minigames, the clues and the rest. The one
// list of it, for the level's own map in the pause menu (levelmap.js puts a mark at each) and for the journal. Everything is
// worked out from the save, each text where the level already says it (naste.js, side.js). No DOM, no
// three.js (tests/activities.test.js).
//
// An activity: { id, kind, title, place: the room or part it is in, text: what to do now or '', progress: '3 av 8' or '', done,
// at: where to go next, { x, z (the level's metres), room (its id, where the level has rooms), floor (the data center's) },
// or null: nowhere to point at }.
//
// All is told of from the start, but for this: the data center tells only of rooms one has been in. A mark stands where one goes next, one for each activity, never at all its parts.
import { CLOTHES, WAITS } from '../world/oil/oilsafety.js'
import { HOLE, LADDER, STORE } from '../world/oil/oilstory.js'
import { CONTROL } from '../world/oil/oilground.js'
import { HALL } from '../world/oil/oilcult.js'
import { DRUMS_AT, LANE, LIFT, RACE, SPEAKER } from '../world/oil/oilside.js'
import { BACK_BOARD, FORK_AT, POOL_AT } from '../world/oil/oilside2.js'
import { ROOMS as DC } from '../world/datacenter/dcrooms.js'
import { SPOTS } from '../world/cabin/cabinclues.js'
import { cluesOf, emsaloGoal } from './emsalo.js'
import { bensaAt, hasPhotos, isHome } from './bensa.js'
import { isOpen, keysAt } from './keys.js'
import { metThem, nasteGoal, overText } from './naste.js'
import { sideOf } from './side.js'
import { MISSIONS } from './state.js'
import { met } from './tipster.js'

// the kinds, in the order they are listed, and what the map's key calls them ('other' is on the maps only, not in the journal; 'clue': what has been come across, nothing to be done or to go to)
export const KINDS = { main: 'Uppdrag', game: 'Minispel', other: 'Mer att upptäcka', clue: 'Ledtrådar' }
const spot = ({ x, z }, place) => ({ at: { x, z }, place }), middle = ([x0, x1, z0, z1]) => ({ x: (x0 + x1) / 2, z: (z0 + z1) / 2 })

// ---------- the refinery ----------
// (the control room, and the meeting under it, once one has seen it)
const insideAt = M => M.cult === 'mote' || M.end ? spot(HALL, 'Under kontrollbyggnaden') : spot(CONTROL, 'Kontrollbyggnaden')
function nasteAt(M) {
  if (M.done) return spot(HOLE, 'Hålet i staketet')
  if (metThem(M)) return spot(HOLE, 'Hålet i staketet')
  if (M.cult) return insideAt(M)
  if (M.step === 'lager' && (hasPhotos(M) || M.photos.fat)) return spot(LADDER, 'Lager 5')
  if (hasPhotos(M)) return !isHome(M) ? spot(bensaAt(M).goal, bensaAt(M).place) : !isOpen(M) ? spot(keysAt(M).goal, keysAt(M).place) : insideAt(M)
  if (M.step === 'in' && !met(M)) return M.tip === 'torn' ? spot(WAITS, 'Sydvästra tornet') : spot(CLOTHES, 'Omklädningen')
  return spot(middle([STORE.x0, STORE.x1, STORE.z0, STORE.z1]), 'Lager 5')
}
// what to do about one the player has not come across yet
const NEW = {
  loppet: 'Ta en cykel och följ kritpilarna',
  genvagen: 'Åk fatet under röret från facklans topp', bowling: 'Rulla fat mot koner', cisternerna: 'Tryck på högtalaren och lyssna',
  backprov: 'Backa in en tankbil i rutan',
  biljard: 'Sänk alla kulor på så få slag som möjligt', truckprov: 'Flytta pallarna till rätt rutor med trucken',
}
const SIDE_AT = {
  loppet: () => spot(RACE[0], 'Kritstrecket vid gamla delen'), genvagen: () => spot(LIFT, 'Facklan'), bowling: () => spot(LANE, 'Bowlingbanan'),
  cisternerna: K => K.heard || K.tune ? spot(DRUMS_AT[0], 'Cisternparken') : spot(SPEAKER, 'Högtalare 4'),
  backprov: () => spot(BACK_BOARD, 'Lastbilsparkeringen'),
  biljard: () => spot(POOL_AT, 'Lunchgalleriet'), truckprov: () => spot(FORK_AT, 'Utrustningsförrådet'),
}
function refinery(S) {
  const M = S.missions.naste, K = M.side, out = [{ id: 'naste', kind: 'main', title: MISSIONS.naste.title, text: M.done ? overText(M) : nasteGoal(M), progress: '', done: M.done, ...nasteAt(M) }]
  for (const { id, met, title, text, done } of sideOf(K)) {
    out.push({ id, kind: 'game', title, text: met ? text : NEW[id] ?? text, progress: '', done, ...SIDE_AT[id](K) })
  }
  return out
}

// ---------- the data center ----------
// no mission yet: its mazes, once one has been in them. at is where they are; its map says what it likes (dcmap.js)
const FLOOR = ['0', '−1', '−2', '−3', '−4']
const datacenter = S => (S.maps.seen.datacenter ?? []).filter(id => DC[id]?.maze).sort((a, b) => DC[a].plan - DC[b].plan).map(id => ({ id, kind: 'other', title: DC[id].name, text: 'Hitta igenom', progress: '', done: false, place: `Våning ${FLOOR[DC[id].plan]}`, at: { ...middle(DC[id].box), room: id, floor: DC[id].plan } }))

// ---------- the cabin on Emsalö ----------
// (the mission is all over the place, so it has no mark; the clues stand where they were found, and say what was seen there)
const CLUE_IN = { gastbok: 'Hallen', burkar: 'Växthuset', skylt: 'Bikuporna', spis: 'Köket', bat: 'Bryggan' }
const emsalo = ({ missions: { emsalo: M } }) => [
  { id: 'emsalo', kind: 'main', title: MISSIONS.emsalo.title, text: emsaloGoal(M), progress: '', done: M.done, place: 'Stugan', at: null },
  ...cluesOf(M).map(({ id, title, text, spot, done }) => ({ id, kind: 'clue', title, text, progress: '', done, place: CLUE_IN[spot] ?? 'Stugan', at: spot && SPOTS[spot] ? { x: SPOTS[spot].x, z: SPOTS[spot].z, y: SPOTS[spot].y } : null })),
]

const LEVELS = { raffinaderi: refinery, datacenter, emsalo }
// level: a place's id (places.js); S: the story (state.js)
export const activitiesOf = (level, S) => LEVELS[level]?.(S) ?? []
