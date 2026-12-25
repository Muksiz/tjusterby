// What there is to do in each of the four levels: the main mission, the side missions, the minigames and the rest. The one
// list of it, for the level's own map in the pause menu (levelmap.js puts a mark at each) and for the journal. Everything is
// worked out from the save, each text where the level already says it (naste.js, side.js, swim.js, swimgames.js). No DOM, no
// three.js (tests/activities.test.js).
//
// An activity: { id, kind, title, place: the room or part it is in, text: what to do now, progress: '3 av 8' or '', done,
// at: where to go next, { x, z (the level's metres), room (its id, where the level has rooms), floor (the data center's) },
// or null: nowhere to point at }.
//
// All is told of from the start, but for this: Cistern 35 and what blinks in the control building are secrets, and come once
// the player has found them; the simhall's games come when its rooms open, as they can't be played before; and the data
// center tells only of rooms one has been in. A mark stands where one goes next, one for each activity, never at all its parts.
import { HOLE, FLARE_TOWER, LADDER, STORE } from '../world/oil/oilstory.js'
import { CONTROL, HOUSES } from '../world/oil/oilground.js'
import { HALL } from '../world/oil/oilcult.js'
import { SHIP_AT, fromHarbour } from '../world/oil/oilplan.js'
import { BIRDS, CAT_BED, DOCS_AT, DRUMS_AT, FAULTS, GORAN, HIDES, LANE, LIFT, NOTE_AT, POSTERS, RACE, REPORT, SAUNA, SAUNA_THINGS, SPEAKER, VALVES, VEST } from '../world/oil/oilside.js'
import { ROOMS as HALLS, SPIRAL } from '../world/bath/bathplan.js'
import { ROOMS as DC } from '../world/datacenter/dcrooms.js'
import { nasteGoal } from './naste.js'
import { sideOf } from './side.js'
import { MISSIONS } from './state.js'
import { CLOCK, DRAINS, LEDGE, LENGTHS, swimGoal } from './swim.js'
import { CHOIR, GAMES, HATCH, HOOPS, LANE_Z, PRINTS, WRONG } from './swimgames.js'

// the kinds, in the order they are listed, and what the map's key calls them
export const KINDS = { main: 'Uppdrag', side: 'Sidouppdrag', game: 'Minispel', other: 'Mer att upptäcka' }
const of = (n, all) => `${n} av ${all}`, spot = ({ x, z }, place) => ({ at: { x, z }, place }), middle = ([x0, x1, z0, z1]) => ({ x: (x0 + x1) / 2, z: (z0 + z1) / 2 })

// ---------- the refinery ----------
const [SX, SZ] = fromHarbour(SHIP_AT.x, SHIP_AT.z), SHIP = { x: SX, z: SZ }
function nasteAt(M) {
  if (M.done || M.photos.skepp && (M.photos.fat || M.step !== 'in') && M.step !== 'lager') return spot(HOLE, 'Hålet i staketet')
  if (M.step === 'lager') return spot(LADDER, 'Lager 5')
  if (M.step === 'bron' || M.step === 'torn' || M.step === 'tak' && M.tried) return spot(FLARE_TOWER, 'Facklan')
  if (M.step === 'tak' || M.photos.skepp || M.tried) return spot(middle([STORE.x0, STORE.x1, STORE.z0, STORE.z1]), 'Lager 5')
  return spot(SHIP, 'Kajen')
}
const GAMES_THERE = ['loppet', 'genvagen', 'bowling', 'cisternerna'], SECRET = ['bastun']
// what to do about one the player has not come across yet
const NEW = {
  arkivet: 'Leta upp lådorna märkta 1975 och läs papperen', kaffe: 'Någon sitter ensam på nattskiftet. Säg hej', facklan: 'Läs lappen vid vindskyddet i skogen', loppet: 'Ta en cykel och följ kritpilarna',
  genvagen: 'Åk fatet under röret från facklans topp', bowling: 'Rulla fat mot koner', cisternerna: 'Tryck på högtalaren och lyssna', bensa: 'Läs affischen om en bortsprungen katt',
  inspektoren: 'Ta på dig västen och hjälmen', faglar: 'Fotografera en fågel. Zooma, och smyg',
}
const FOUND = { arkivet: K => [K.docs.length, DOCS_AT.length], inspektoren: K => [K.faults.length, FAULTS.length], faglar: K => [K.birds.length, BIRDS.length] }
const BOX_IN = { vagn: 'Facklan i skogen', pump: 'Gamla delen', kyl: 'Matsalen', aula: 'Aulan', labb: 'Laboratoriet', direktor: 'Huvudkontoret', norr: 'Norra kontrollen', smedja: 'Smedjan' }
const BIRD_IN = { berguv: 'Vid aulan', slaguggla: 'Gamla delen', lappuggla: 'Gamla delen', hornuggla: 'Öster om lastbilarna', parluggla: 'Vid kloten', havsorn: 'Facklorna' }
const THING_IN = { handduk: 'Brandstationen', skopa: 'Matsalen', vihta: 'Gamla delen' }
const VALVE_IN = { sjunger: 'Söder om kloten', grater: 'Bakom aulan', fryser: 'Öster om lastbilarna' }
const missing = (all, have) => all.find(q => !have.includes(q.id))
const SIDE_AT = {
  arkivet: K => { const d = missing(DOCS_AT, K.docs) ?? DOCS_AT[0]; return spot(d, BOX_IN[d.id]) },
  kaffe: K => K.coffee === 'fraga' ? spot(CONTROL, 'Kontrollbyggnaden') : spot(GORAN, 'Södra kontrollen'),
  facklan: K => { if (!K.note && !K.dark) return spot(NOTE_AT, 'Gamla delen'); const v = VALVES[K.dark ? 0 : K.turned]; return spot(v, VALVE_IN[v.id]) },
  loppet: () => spot(RACE[0], 'Kritstrecket vid gamla delen'), genvagen: () => spot(LIFT, 'Facklan'), bowling: () => spot(LANE, 'Bowlingbanan'),
  cisternerna: K => K.heard || K.tune ? spot(DRUMS_AT[0], 'Cisternparken') : spot(SPEAKER, 'Högtalare 4'),
  bensa: K => {
    if (!K.cat) return spot(POSTERS[0], 'Utanför matsalen')
    if (K.cat === 'hungrig') return spot(HOUSES.canteen, 'Matsalens kylrum')
    if (K.cat === 'famnen' || K.cat === 'hemma') return spot(CAT_BED, 'Utanför matsalen')
    return spot(HIDES[{ efterlyst: 0, spar1: 1 }[K.cat] ?? 2], 'Där tassavtrycken slutar')
  },
  bastun: K => { const t = K.bathed ? null : missing(SAUNA_THINGS, K.sauna); return t ? spot(t, THING_IN[t.id]) : spot(SAUNA, 'Cistern 35') },
  inspektoren: K => { if (!K.vest) return spot(VEST, 'Vid aulan'); const f = missing(FAULTS, K.faults); return f && !K.diploma ? spot(f, 'Ute på området') : spot(REPORT, 'Huvudkontoret') },
  faglar: K => { const b = missing(BIRDS, K.birds) ?? BIRDS[0], [x, z] = b.at[0]; return spot({ x, z }, BIRD_IN[b.id]) },
}
// (the staircase that opens, and the meeting it leads to)
const BLINK = { blink: 'Se efter vad som blinkar högst upp i kontrollhuset', tomt: 'Ingen där uppe. Ta trappan ner igen', mote: 'Åtta personer i kåpa under kontrollhuset. De har sett dig', borta: 'Trappan är borta. Den fanns aldrig' }
function refinery(S) {
  const M = S.missions.naste, K = M.side, out = [{ id: 'naste', kind: 'main', title: MISSIONS.naste.title, text: M.done ? 'Redaktören får sina bilder' : nasteGoal(M), progress: '', done: M.done, ...nasteAt(M) }]
  for (const { id, met, title, text, done } of sideOf(K)) {
    if (SECRET.includes(id) && !met) continue
    const [n, all] = FOUND[id]?.(K) ?? []
    out.push({ id, kind: GAMES_THERE.includes(id) ? 'game' : 'side', title, text: met ? text : NEW[id], progress: n ? of(n, all) : '', done, ...SIDE_AT[id](K) })
  }
  if (M.cult) out.push({ id: 'blinket', kind: 'other', title: 'Det som blinkar', text: M.end ? 'Du har sett dem. De har sett dig' : BLINK[M.cult], progress: '', done: !!M.end || M.cult === 'borta', ...(M.cult === 'mote' || M.end ? spot(HALL, 'Under kontrollbyggnaden') : spot(CONTROL, 'Kontrollbyggnaden')) })
  return out
}

// ---------- the simhall ----------
// where one begins: in the middle of the room where nothing is said (Fel karta too, or the map would give it away)
const GAME_AT = {
  kapp: [-5.3, LANE_Z], hittegods: [5, 16.4], kafe: [33.6, 19.9], orgel: [-18.6, 1.6], lagom: [-37.9, 1.6], solen: [-63.4, -82], lutning: [-69, 15], trappan: [SPIRAL.x, SPIRAL.z], fyren: [71.4, -29],
  koren: [CHOIR[0][0], CHOIR[0][2]], aket: [84, 6.7], valen: [-18, 12.6], sjon: [HATCH.x, HATCH.z], fotspar: [PRINTS[0].x, PRINTS[0].z], kanalen: [HOOPS[0].x, HOOPS[0].z], strommen: [96.6, -51.2],
}
const inHall = (room, [x, z] = Object.values(middle(HALLS[room].box))) => ({ at: { x, z, room }, place: HALLS[room].name })
// (there is a locker of one's own and a shower on either side: the side one has gone in on)
function swimAt(S, M) {
  const seen = S.maps.seen.simmaren ?? [], e = seen.includes('hOmk') && !seen.includes('dOmk') ? 'h' : 'd'
  if (M.step === 'byt') return { ...inHall('gang', [-28.2, 25.75]), place: 'Omklädningsrummen' }
  if (M.step === 'dusch') return inHall(`${e}Dusch`)
  if (M.step === 'langder') return inHall('hall', [21, -45.2])
  if (M.step === 'klocka') return inHall('hall', [CLOCK.x - .5, CLOCK.z])
  if (M.step === 'dyk') { const d = DRAINS[Math.min(M.dives, DRAINS.length - 1)], room = Object.keys(HALLS).find(id => { const { box: [x0, x1, z0, z1], y } = HALLS[id]; return !y && d.x > x0 && d.x < x1 && d.z > z0 && d.z < z1 }); return inHall(room, [d.x, d.z]) }
  return { at: null, place: 'Hela simhallen' }
}
function simhall(S) {
  const M = S.missions.simmaren, n = M.cleared.length, free = M.step === 'fritt'
  const out = [{ id: 'simmaren', kind: 'main', title: MISSIONS.simmaren.title, text: swimGoal(M), progress: M.step === 'langder' ? of(M.laps, LENGTHS) : free ? of(n, GAMES.length) : '', done: n === GAMES.length, ...swimAt(S, M) }]
  if (!free) return out
  for (const g of GAMES) { const done = M.cleared.includes(g.id); out.push({ id: g.id, kind: 'game', title: g.name, text: g.how, progress: '', done, ...inHall(g.room, g.id === 'karta' && done ? [WRONG.x, WRONG.z] : GAME_AT[g.id]) }) }
  out.push({ id: 'luften', kind: 'other', title: 'Simma i luften', text: 'Simma ut från kanten av den högsta bassängen', progress: '', done: false, ...inHall('hall', [LEDGE.x, LEDGE.z]) })
  return out
}

// ---------- the data center ----------
// no mission yet: its mazes, once one has been in them. at is where they are; its map says what it likes (dcmap.js)
const FLOOR = ['0', '−1', '−2', '−3', '−4']
const datacenter = S => (S.maps.seen.datacenter ?? []).filter(id => DC[id]?.maze).sort((a, b) => DC[a].plan - DC[b].plan).map(id => ({ id, kind: 'other', title: DC[id].name, text: 'Hitta igenom', progress: '', done: false, place: `Våning ${FLOOR[DC[id].plan]}`, at: { ...middle(DC[id].box), room: id, floor: DC[id].plan } }))

// (nothing in the cabin on Emsalö yet)
const LEVELS = { raffinaderi: refinery, simmaren: simhall, datacenter }
// level: a place's id (places.js); S: the story (state.js)
export const activitiesOf = (level, S) => LEVELS[level]?.(S) ?? []
