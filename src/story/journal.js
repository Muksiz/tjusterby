// Dagbok in the pause menu (docs/story-mode.md), which is what drives the story: a section for each mission told of and, inside
// a level, that level's own instead: how far its mission has come and, folded in groups, its minigames.
// The list of those is activities.js's, which the level's map shows too, with the odd thing more; pause.js draws it. No DOM, no three.js (tests/journal.test.js).
import { KINDS, activitiesOf } from './activities.js'
import { isHome } from './bensa.js'
import { emsaloDone } from './emsalo.js'
import { hasKeys, isOpen } from './keys.js'
import { INSIDE, metThem } from './naste.js'
import { MISSIONS } from './state.js'
import { met } from './tipster.js'

const missionIn = level => Object.keys(MISSIONS).find(id => MISSIONS[id].world === level)
const mail = S => S.mails.naste ? [{ text: 'Läs e-posten', done: S.mails.naste.read }] : []
// (there: the men by the hole have been seen, or one has been in through it)
const there = ({ seen, begun, done }) => seen || begun || done
const HOLE = 'Ta dig in genom hålet i staketet'
// the first mission outside its level: the mail, and the hole once the mail has told of it, or the player has been there. (No word of the drive: the game
// always starts at home, so it would be struck off and have to be done again; the map shows where it is)
function wayToNaste(S) {
  const M = S.missions.naste, arrived = there(M), items = mail(S)
  if (arrived || S.mails.naste?.read) items.push({ text: HOLE, done: M.done })
  if (M.done) items.push({ text: 'Åk hem och sov', done: M.slept })
  return items
}
// and the second, which is told of only once the bag by the door has been taken (state.js MISSIONS; it is what opens the hall:
// drive.js). No word of the drive there either
const wayToHall = ({ missions: { simmaren: M } }) => [{ text: 'Ta badväskan vid dörren', done: true }, { text: 'Gå in i Borgå simhall', done: M.begun }, ...(M.begun ? [{ text: 'Klara parkourbanan', done: M.done }] : [])]
// the data center's, a board game at home (boardgame.js): told of once the player has sat down to it
const wayToCore = S => [{ text: 'Läs e-posten', done: !!S.mails.spel?.read }, { text: 'Hitta kärnan i brädspelet', done: S.missions.datacenter.done }].slice(S.mails.spel ? 0 : 1)

// and the third, which Familjen's mail gives
const wayToCabin = S => { const M = S.missions.emsalo; return [{ text: 'Läs e-posten', done: S.mails.stugan.read || M.begun }, ...(S.mails.stugan.read || M.begun ? [{ text: 'Gå in till stugan på Emsalö', done: M.begun }] : []), ...(M.begun ? [{ text: 'Ta dig ut från stugan', done: M.done }] : [])] }

// what has been done of a level's mission, in order. What to do now is the list's own (kind 'main')
const DONE = {
  naste: S => {
    const M = S.missions.naste, { begun, photos } = M
    return [...mail(S), ...[[begun, HOLE], [met(M), 'Ta på dig arbetskläder'], [photos.fat, 'Ta en bild av arseniken i lager 5'], [photos.skepp, 'Ta en bild av Eagle S'], [isHome(M) || M.bensa === 'famnen', 'Ta tillbaka kameran från katten'], [isHome(M), 'Ta med dig Bensa till huvudporten'], [isHome(M) && hasKeys(M), 'Hämta nycklarna i gamla kontoret'], [isHome(M) && isOpen(M), 'Lås upp kontrollhuset'], [M.cult || metThem(M), INSIDE.null], [metThem(M), 'Knäböj för ledaren']].filter(([on]) => on).map(([, text]) => ({ text, done: true }))]
  },
  emsalo: S => emsaloDone(S.missions.emsalo).map(text => ({ text, done: true })),
}


// (as many as this all lie open at once)
const FEW = 12

// level: the place's id (places.js); room: the id of the room or part of it the player is in (mapsheet.js where), if known.
// Returns [{ id, title, items: [{ text, done, progress }], at, groups: [{ title, count, open, entries: [{ title, where, text, progress, done, at }] }] }]
// at: the id by which the map finds it, or null
export function journalOf(S, level = null, room = null) {
  const list = level ? activitiesOf(level, S).filter(a => a.kind !== 'other') : [], mission = missionIn(level)
  if (!list.length) return [
    [S.mails.naste, 'naste', wayToNaste], [MISSIONS.simmaren.when(S), 'simmaren', wayToHall], [S.mails.stugan, 'emsalo', wayToCabin], [S.missions.datacenter.begun, 'datacenter', wayToCore],
  ].filter(([told]) => told).map(([, id, way]) => ({ id, title: MISSIONS[id].title, items: way(S), at: null, groups: [] }))
  const now = list.find(a => a.kind === 'main'), names = Object.values(KINDS)
  const rest = list.filter(a => a.kind !== 'main'), groups = names.map(title => ({ title, all: rest.filter(a => KINDS[a.kind] === title) })).filter(g => g.all.length)
  const here = groups.find(g => g.all.some(a => a.at?.room === room)) ?? groups[0]
  return [{
    id: level, title: MISSIONS[mission].title,
    items: [...DONE[mission](S), { text: now.text, done: now.done, progress: now.progress }],
    at: !now.done && now.at ? now.id : null,
    groups: groups.map(g => ({
      title: g.title, count: g.title === KINDS.clue ? '' : `${g.all.filter(a => a.done).length} av ${g.all.length}`, open: rest.length <= FEW || g === here,
      // (what is left comes first)
      entries: [...g.all].sort((a, b) => a.done - b.done).map(a => ({ title: a.title, where: a.place, text: a.text, progress: a.progress, done: a.done, at: a.at ? a.id : null })),
    })),
  }]
}

// What is next, in words, for the line that always stands over the view in first person (main.js), or null: nothing is left.
// In a level it is what the player has chosen to follow there (S.follow: wayfind.js), or else its mission; at home, out on the
// map and in a level whose mission is done, the first step left of those told of at home
export function nextOf(S, level = null) {
  const list = level ? activitiesOf(level, S).filter(a => !a.done && a.kind !== 'other' && a.kind !== 'clue') : []
  const now = list.find(a => a.id === S.follow[level]) ?? list.find(a => a.kind === 'main')
  return now ? now.text || now.title : journalOf(S).flatMap(s => s.items).find(i => !i.done)?.text ?? null
}
