// The story's rules (docs/story-mode.md): the mail that comes to the player's computer, the missions and what of the map is
// explored. A plain JSON object, kept by main.js. No DOM, no three.js (tests/story.test.js).
import { STEPS, freshNaste } from './naste.js'
import { STEPS as SWIM_STEPS, freshSwim } from './swim.js'
import { GAMES, gameOf } from './swimgames.js'
import { ENDS, STAGES } from './cult.js'
import { freshCars } from './cars.js'
import { freshMaps, restoreMaps } from './mapsheet.js'
import { restoreSide } from './side.js'
import { BENSA } from './bensa.js'
import { KEYS } from './keys.js'
import { TIP } from './tipster.js'
import { climateOf } from '../climate.js'
import { BIRDS } from '../world/oil/oilside.js'

export const SAVE = 'tjusterby-story'
export const TIP_AT = 14 // seconds at home before the first mission's mail comes

// Each mail: when(S) it comes; from, address, subject, body (paragraphs); mission: the mission it gives
export const MAILS = [
  {
    // (what it says of 1975 is true: docs/story-mode.md has the sources)
    id: 'naste', from: 'Redaktören', address: 'redaktoren@borgabladet.fi', subject: 'Hot tip', mission: 'naste', when: S => S.t >= TIP_AT,
    body: [
      'Hej!',
      'Har du hört talas om arsenikskandalen 1975? Näste höll på att lasta 690 tunnor arsenikavfall ombord på sin tanker i Sköldvik. Lasten skulle dumpas i Sydatlanten. En hamnarbetare tipsade pressen, det blev rabalder och regeringen ingrep. Då kom det fram att Näste redan dumpat 400 tunnor i havet utanför Afrika.',
      'https://fi.wikipedia.org/wiki/Vuoden_1975_arsenikkiskandaali',
      'I morse ringde en visselblåsare på Näste. De tänker göra det igen. Den här gången är det Eagle S som ska lastas.',
      'Åk ut till raffinaderiet för att snoka. Jag vill ha bilder på Eagle S och på allt som tyder på att tipset stämmer.',
      'Huvudporten kan du glömma. Enligt visselblåsaren finns det ett hål i staketet på södra sidan vid raffinaderiets gamla del.',
      'Visselblåsaren väntar på dig högst upp i tornet i raffinaderiets sydvästra hörn. Gå dit först.',
      '/Redaktören',
      'PS. Rör ingenting. Slicka inte på något heller.',
    ],
  },
  {
    id: 'faglar', from: 'Redaktören', address: 'redaktoren@borgabladet.fi', subject: 'Naturspalten!', when: S => S.missions.naste.side.birds.length === BIRDS.length,
    body: [
      'Hej!',
      'Berguv, slaguggla, lappuggla, hornuggla, pärluggla och ett bebott havsörnsbo. I ett oljeraffinaderi. Jag tappade glasögonen i bubbelpoolen.',
      'Det blir ett helt uppslag. Rubriken blir ”De ser dig också”. Naturspalten handlade i förra veckan om en gråsparv.',
      'Arsenikhistorien får sidan tre.',
      '/Redaktören',
      'PS. Det är ett skämt. Den får sidan två.',
    ],
  },
]
export const mailOf = id => MAILS.find(m => m.id === id)

// at: the place on the map (world units); place: what is said of it, if anything
export const MISSIONS = {
  naste: { title: 'Välkommen till familjen', at: [858, 1740], world: 'raffinaderi', blurb: 'Ska Näste dumpa arsenik i havet?' },
  // (at: where the map's own files put the hall, which the story's page never loads.
  // no mail gives it: it is the morning after the first, and there is a bag by the door)
  simmaren: { title: 'Sista simmaren', place: 'Borgå Simhall', at: [1818, 400], world: 'simmaren', blurb: 'Du är stel efter natten. Simhallen öppnar klockan sex.', when: S => S.missions.naste.slept },
}

// the levels whose mission is completed: from then on one gets to them straight from the map (drive.js TRAVEL)
export const levelsDone = S => Object.keys(MISSIONS).filter(id => S.missions[id].done).map(id => MISSIONS[id].world)

// The story's hour, at home and wherever nothing else is said (S.tod, climate.js): midnight for whoever is out of the refinery
// and has not slept yet, then the morning of the swim until that has begun, and after it null, the game's own day
export function hourOf({ missions: { naste, simmaren } }) {
  if (!naste.done) return null
  return !naste.slept ? climateOf('raffinaderi').tod : simmaren.begun ? null : climateOf('simmaren').tod
}
// whether the refinery is seen by day: on every visit once that night is over
export const byDay = ({ missions: { naste } }) => naste.done && naste.slept

// tod: the hour a level has set out on the map, or null for the game's own (climate.js). It goes when the player comes
// home, so it is never taken up from a save: the game starts there. carTold: the car's keys have been shown (carbox.js)
export const freshStory = () => ({ v: 1, t: 0, tod: null, mails: {}, cars: freshCars(), carTold: false, maps: freshMaps(), follow: {}, missions: { naste: freshNaste(), simmaren: { ...freshSwim(), out: false } } })

// has a story from before there was a whistleblower come as far as the warehouse, or past it?
const past = o => o.step !== 'in' || !!o.photos?.skepp || !!o.photos?.fat || !!o.done
// a kept story made whole (a broken one: a new one). The game starts at home, and so do the cars
export function restoreStory(kept) {
  const S = freshStory()
  if (!kept || typeof kept !== 'object' || kept.v !== S.v) return S
  const n = kept.missions?.naste, o = n && typeof n === 'object' ? n : {}, fresh = S.missions.naste
  return {
    ...S, t: +kept.t || 0,
    maps: restoreMaps(kept.maps), carTold: kept.carTold === true, follow: restoreFollow(kept.follow),
    mails: Object.fromEntries(MAILS.filter(m => kept.mails?.[m.id]).map(m => [m.id, { read: !!kept.mails[m.id].read }])),
    // (a story from before the mission was made anew keeps none of its steps; one from before the cult had to be joined, and could
    // be left some other way, has the staircase open; slept: until it was kept, coming home was the next morning; up: until it was kept, the picture was taken up there;
    // tip, open: nor had anybody to be met before the warehouse; bensa: nor had a cat to be brought home before the staircase;
    // keys: nor was the control building shut. It once blinked up there first ('blink'), and whoever had seen it finds the door open)
    missions: { naste: STEPS.includes(o.step) ? { begun: !!o.begun, seen: !!o.seen, nightfall: !!o.nightfall, step: o.step, photos: { ...o.photos }, cult: STAGES.includes(o.cult) ? o.cult : o.cult && o.cult !== 'blink' ? 'mote' : null, end: ENDS.includes(o.end) ? o.end : null, done: !!o.done, told: !!o.told, tried: !!o.tried, up: !!(o.up ?? o.photos?.skepp), tip: TIP.includes(o.tip) ? o.tip : past(o) ? 'sedd' : 'torn', open: !!(o.open ?? past(o)), bensa: BENSA.includes(o.bensa) ? o.bensa : o.cult || o.done ? 'hemma' : null, keys: KEYS.includes(o.keys) ? o.keys : o.cult || o.end || o.done ? 'oppen' : null, slept: !!(o.slept ?? o.done), side: restoreSide(o.side) } : fresh, simmaren: restoreSwim(kept.missions?.simmaren) },
  }
}

// The regions of the map (regions.js) that are open: each mission done lights up its corner, and with the third all of it is.
// Until the swim has an ending, a full swim pass is its last objective; the third mission isn't made yet
export function openOf({ missions: { naste, simmaren, emsalo } }) {
  const open = ['vast']
  if (naste.done) open.push('skoldvik')
  if (GAMES.every(g => simmaren.cleared.includes(g.id))) open.push('borga')
  if (emsalo?.done) open.push('emsalo')
  return open
}

// what the player follows in each level (wayfind.js): { level: an activity's id }
const restoreFollow = k => k && typeof k === 'object' ? Object.fromEntries(Object.entries(k).filter(([, id]) => typeof id === 'string')) : {}
function restoreSwim(k) {
  const fresh = { ...freshSwim(), out: false }, num = (v, d) => Number.isFinite(v) ? v : d
  if (!k || typeof k !== 'object' || !SWIM_STEPS.includes(k.step)) return fresh
  return { begun: !!k.begun, step: k.step, laps: num(k.laps, 0), dives: num(k.dives, 0), cleared: Array.isArray(k.cleared) ? [...new Set(k.cleared)].filter(id => gameOf(id)) : [], games: k.games && typeof k.games === 'object' ? k.games : {}, tint: [0, 1, 2].includes(k.tint) ? k.tint : null, who: num(k.who, 0), out: !!k.out }
}

// dt seconds at home: the mails that came meanwhile
export function tickStory(S, dt) {
  S.t += dt
  const came = MAILS.filter(m => !S.mails[m.id] && m.when(S))
  for (const m of came) S.mails[m.id] = { read: false }
  return came
}
// newest first
export const inbox = S => MAILS.filter(m => S.mails[m.id]).reverse()
export const unread = S => inbox(S).filter(m => !S.mails[m.id].read).length
export function readMail(S, id) { if (!S.mails[id] || S.mails[id].read) return false; S.mails[id].read = true; return true }
// the missions given so far: { id, state: 'new' | 'begun' | 'done', ... }
export const missionsOf = S => [...Object.keys(MISSIONS).filter(id => MISSIONS[id].when?.(S)), ...inbox(S).filter(m => m.mission).map(m => m.mission)].map(id => ({ id, ...MISSIONS[id], state: S.missions[id].done ? 'done' : S.missions[id].begun ? 'begun' : 'new' }))

// Everything the game has kept in the browser, whichever way it was played: the story, Tycoon and its endings, developer
// mode's own saves, the settings and what the map tools remember. Nothing of the game is left (every key of its begins the same)
const OURS = 'tjusterby'
export function eraseAll(...storages) {
  for (const storage of storages) for (const key of Array.from({ length: storage.length }, (_, i) => storage.key(i))) if (key.startsWith(OURS)) storage.removeItem(key)
}
