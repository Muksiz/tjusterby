// Dagbok in the pause menu (docs/story-mode.md), which is what drives the story: a section for each mission told of and, inside
// a level, that level's own instead: how far its mission has come and, folded in groups, its side missions and minigames.
// The list of those is activities.js's, which the level's map shows too, with the odd thing more; pause.js draws it. No DOM, no three.js (tests/journal.test.js).
import { ROOMS, UP } from '../world/bath/bathplan.js'
import { KINDS, activitiesOf } from './activities.js'
import { isHome } from './bensa.js'
import { hasKeys, isOpen } from './keys.js'
import { INSIDE, metThem } from './naste.js'
import { MISSIONS } from './state.js'
import { GOALS, STEPS } from './swim.js'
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
  const told = S.mails.naste?.read
  // (the men are gone once night has fallen, or whoever waited for it has been in)
  if (arrived || told) items.push({ text: !arrived || M.nightfall || M.begun || M.done ? HOLE : 'Kom tillbaka till hålet i staketet när det är mörkt', done: M.done })
  if (M.done) items.push({ text: 'Åk hem och sov', done: M.slept })
  return items
}
// and the second, which is told of only once the bag by the door has been taken (state.js MISSIONS; it is what opens the hall:
// drive.js). No word of the drive there either
const wayToHall = ({ missions: { simmaren: M } }) => [{ text: 'Ta badväskan vid dörren', done: true }, { text: 'Simma i Borgå Simhall', done: M.begun }]

// what has been done of a level's mission, in order. What to do now is the list's own (kind 'main')
const DONE = {
  naste: S => {
    const M = S.missions.naste, { begun, photos } = M
    return [...mail(S), ...[[begun, HOLE], [met(M), 'Träffa visselblåsaren och skaffa arbetskläder'], [photos.fat, 'Ta en bild av arseniken i lager 5'], [photos.skepp, 'Ta en bild av Eagle S'], [isHome(M) || M.bensa === 'famnen', 'Ta tillbaka kameran från katten'], [isHome(M), 'Ta med dig Bensa till huvudporten'], [isHome(M) && hasKeys(M), 'Hitta husses nycklar i gamla delen'], [isHome(M) && isOpen(M), 'Få dörren till kontrollhuset öppnad'], [M.cult || metThem(M), INSIDE.null], [metThem(M), 'Knäböj för ledaren']].filter(([on]) => on).map(([, text]) => ({ text, done: true }))]
  },
  simmaren: S => STEPS.slice(0, STEPS.indexOf(S.missions.simmaren.step)).map(k => ({ text: GOALS[k], done: true })),
}

// the simhall has too many games for one list: they are parted by where in the building their rooms lie
const FAR = ['labyrint', 'djungel', 'fot', 'kanal', 'strom', 'skymning'], UNDER = ['grotta', 'blakalla', 'vita', 'neon', 'rosa', 'is']
const PARTS = ['Entréplan', 'Runt stora hallen', 'Under entréplanet', 'Längst bort']
const partOf = Object.fromEntries(Object.entries(ROOMS).map(([id, r]) => [r.name, PARTS[r.y === UP ? 0 : UNDER.includes(id) ? 2 : FAR.includes(id) ? 3 : 1]]))
const groupOf = (level, a) => level === 'simmaren' && a.kind === 'game' && partOf[a.place] || KINDS[a.kind]

// (as many as this all lie open at once)
const FEW = 12

// level: the place's id (places.js); room: the id of the room or part of it the player is in (mapsheet.js where), if known.
// Returns [{ id, title, items: [{ text, done, progress }], at, groups: [{ title, count, open, entries: [{ title, where, text, progress, done, at }] }] }]
// at: the id by which the map finds it, or null
export function journalOf(S, level = null, room = null) {
  const list = level ? activitiesOf(level, S).filter(a => a.kind !== 'other') : [], mission = missionIn(level)
  if (!list.length) return [
    [S.mails.naste, 'naste', wayToNaste], [MISSIONS.simmaren.when(S), 'simmaren', wayToHall],
  ].filter(([told]) => told).map(([, id, way]) => ({ id, title: MISSIONS[id].title, items: way(S), at: null, groups: [] }))
  const now = list.find(a => a.kind === 'main'), names = [...new Set(level === 'simmaren' ? [...PARTS, ...Object.values(KINDS)] : Object.values(KINDS))]
  const rest = list.filter(a => a.kind !== 'main'), groups = names.map(title => ({ title, all: rest.filter(a => groupOf(level, a) === title) })).filter(g => g.all.length)
  const here = groups.find(g => g.all.some(a => a.at?.room === room)) ?? groups[0]
  return [{
    id: level, title: MISSIONS[mission].title,
    items: [...DONE[mission](S), { text: now.text, done: now.done, progress: now.progress }],
    at: !now.done && now.at ? now.id : null,
    groups: groups.map(g => ({
      title: g.title, count: `${g.all.filter(a => a.done).length} av ${g.all.length}`, open: rest.length <= FEW || g === here,
      // (what is left comes first)
      entries: [...g.all].sort((a, b) => a.done - b.done).map(a => ({ title: a.title, where: a.place, text: a.text, progress: a.progress, done: a.done, at: a.at ? a.id : null })),
    })),
  }]
}

// What is next, in words, for the line that always stands over the view in first person (main.js), or null: nothing is left.
// In a level it is what the player has chosen to follow there (S.follow: wayfind.js), or else its mission; at home, out on the
// map and in a level whose mission is done, the first step left of those told of at home
export function nextOf(S, level = null) {
  const list = level ? activitiesOf(level, S).filter(a => !a.done && a.kind !== 'other') : []
  const now = list.find(a => a.id === S.follow[level]) ?? list.find(a => a.kind === 'main')
  return now ? now.text : journalOf(S).flatMap(s => s.items).find(i => !i.done)?.text ?? null
}
