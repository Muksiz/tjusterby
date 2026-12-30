// The story's rules (docs/story-mode.md): the mail that comes to the player's computer, the missions and what of the map is
// explored. A plain JSON object, kept by main.js. No DOM, no three.js (tests/story.test.js).
import { STEPS, freshNaste } from './naste.js'
import { STEPS as SWIM_STEPS, freshSwim } from './swim.js'
import { ROOMS, ROOM_IDS } from '../world/bath/bathplan.js'
import { gameOf } from './swimgames.js'
import { ENDS, STAGES } from './cult.js'
import { freshCars, freshGarage, restoreCars, restoreGarage } from './cars.js'
import { freshMaps, restoreMaps } from './mapsheet.js'
import { restoreSide } from './side.js'
import { keptBensa } from './bensa.js'
import { KEYS } from './keys.js'
import { TIP } from './tipster.js'
import { REGIONS } from './regions.js'
import { climateOf, freshClock, readClock } from '../climate.js'
import { DONATION } from '../tycoon/game.js'

export const SAVE = 'tjusterby-story'
export const TIP_AT = 14 // seconds at home before the first mission's mail comes

// Each mail: when(S, abed) it comes (abed: the player lies in the bed at home); from, address, subject, body (paragraphs); mission: the mission it gives
export const MAILS = [
  {
    // (what it says of 1975 is true: docs/story-mode.md has the sources)
    id: 'naste', from: 'Redaktören', address: 'redaktoren@borgabladet.fi', subject: 'Hot tip', mission: 'naste', when: S => S.t >= TIP_AT,
    body: [
      'Hej!',
      'Har du hört talas om arsenikskandalen 1975? Näste höll på att lasta 690 tunnor arsenikavfall ombord på sin tanker i Sköldvik. Lasten skulle dumpas i Sydatlanten. En hamnarbetare tipsade pressen, det blev rabalder och regeringen ingrep.',
      'https://fi.wikipedia.org/wiki/Vuoden_1975_arsenikkiskandaali',
      'I morse ringde en visselblåsare på Näste. De tänker göra det igen. Den här gången är det Eagle S som ska lastas.',
      'Åk ut till raffinaderiet för att snoka. Jag vill ha bilder på Eagle S och på allt som tyder på att tipset stämmer.',
      'Huvudporten kan du glömma. Enligt visselblåsaren finns det ett hål i staketet på södra sidan vid raffinaderiets gamla del.',
      'Visselblåsaren väntar på dig högst upp i tornet i raffinaderiets sydvästra hörn.',
      '/Redaktören',
      'PS. Rör ingenting.',
    ],
  },
  {
    // the morning after the first mission, as the player gets out of bed. Once it is read, the computer leads out to Tycoon
    // (main.js standUp), where the money is (tycoon/game.js donate)
    id: 'gava', from: 'Familjen', address: 'familjen@naste.fi', subject: 'Grattis', when: (S, abed) => S.missions.naste.slept && !abed,
    body: [
      'God morgon!',
      'Grattis. Du knäböjde som journalist och reste dig som affärsman.',
      `Alla som blir en av oss får en liten gåva att börja resan med. Vi har satt in ${DONATION} euro på ditt konto.`,
      'Börja med hö.',
      'Oleum nostrum.',
      '/Familjen',
      'PS. Du behöver inte tacka oss.',
    ],
  },
]
export const mailOf = id => MAILS.find(m => m.id === id)

// at: the place on the map (world units); place: what is said of it, if anything
export const MISSIONS = {
  naste: { title: 'Välkommen till familjen', at: [858, 1740], world: 'raffinaderi', blurb: 'Ska Näste dumpa arsenik i havet?' },
  // (at: where the map's own files put the hall, which the story's page never loads.
  // no mail gives it, and nothing asks for it: from the morning after the first there is a bag by the door, and it is a
  // mission from when the player takes it)
  simmaren: { title: 'Simhallsparkour', place: 'Borgå Simhall', at: [1818, 400], world: 'simmaren', blurb: 'Hoppa från flotte till flotte på tid.', when: ({ missions: { simmaren: M } }) => M.out || M.begun || M.done },
}

// the levels whose mission is completed: from then on one gets to them straight from the map (drive.js TRAVEL)
export const levelsDone = S => Object.keys(MISSIONS).filter(id => S.missions[id].done).map(id => MISSIONS[id].world)

// The story's hour, at home and wherever nothing else is said (S.tod, climate.js): midnight for whoever is out of the refinery
// and has not slept yet, else null: the game's own day before that, and the running clock (S.clock) from that morning on
export const hourOf = ({ missions: { naste } }) => naste.done && !naste.slept ? climateOf('raffinaderi').tod : null
// The player wakes up the morning after the first mission: the clock starts, the whole map is open (openOf), the cult's mail
// is on its way and there is Tycoon to play
export function wake(S) { S.missions.naste.slept = true; S.clock = freshClock(); S.tod = hourOf(S) }
export const tycoonOn = S => S.missions.naste.slept
// whether the refinery is seen by day: on every visit once that night is over
export const byDay = ({ missions: { naste } }) => naste.done && naste.slept

// tod: the hour a level has set out on the map, or null for the game's own (climate.js). It goes when the player comes
// home, so it is never taken up from a save: the game starts there. clock: what the hour and the season are once they go
// round by themselves (climate.js), or null before that. started: the player has gone out to Tycoon from the cult's mail. carTold: the car's keys have been shown (carbox.js); wayTold: and T, the way to what is next (main.js drawTodo)
export const freshStory = () => ({ v: 1, t: 0, tod: null, clock: null, started: false, mails: {}, cars: freshCars(), garage: freshGarage(), carTold: false, wayTold: false, maps: freshMaps(), follow: {}, missions: { naste: freshNaste(), simmaren: { ...freshSwim(), times: {}, done: false, out: false } } })

// what older saves called how far one had come with the whistleblower and the keys, as it is told now
const OLD_TIP = { sedd: 'klader', vag: 'sagt', inne: 'sagt', rum: 'sagt' }, OLD_KEYS = { folj: 'har' }
// has a story from before there was a whistleblower come as far as the warehouse, or past it?
const past = o => o.step !== 'in' || !!o.photos?.skepp || !!o.photos?.fat || !!o.done
// a kept story made whole (a broken one: a new one). The game starts at home, and so does the player's car (cars.js)
export function restoreStory(kept) {
  const S = freshStory()
  if (!kept || typeof kept !== 'object' || kept.v !== S.v) return S
  const n = kept.missions?.naste, o = n && typeof n === 'object' ? n : {}, fresh = S.missions.naste
  const garage = restoreGarage(kept.garage), story = {
    ...S, garage, cars: restoreCars(kept.cars, garage), t: +kept.t || 0, started: kept.started === true,
    maps: restoreMaps(kept.maps), carTold: kept.carTold === true, wayTold: kept.wayTold === true, follow: restoreFollow(kept.follow),
    mails: Object.fromEntries(MAILS.filter(m => kept.mails?.[m.id]).map(m => [m.id, { read: !!kept.mails[m.id].read }])),
    // (a story from before the mission was made anew keeps none of its steps; one from before the cult had to be joined, and could
    // be left some other way, has the staircase open; slept: until it was kept, coming home was the next morning; up: until it was kept, the picture was taken up there;
    // tip, open: nor had anybody to be met before the warehouse; bensa: nor had a cat to be brought home before the staircase;
    // keys: nor was the control building shut. It once blinked up there first ('blink'), and whoever had seen it finds the door open)
    missions: { naste: STEPS.includes(o.step) ? { begun: !!o.begun, seen: !!o.seen, nightfall: !!o.nightfall, step: o.step, photos: { ...o.photos }, cult: STAGES.includes(o.cult) ? o.cult : o.cult && o.cult !== 'blink' ? 'mote' : null, end: ENDS.includes(o.end) ? o.end : null, done: !!o.done, told: !!o.told, tried: !!o.tried, up: !!(o.up ?? o.photos?.skepp), tip: TIP.includes(o.tip) ? o.tip : OLD_TIP[o.tip] ?? (past(o) ? 'klader' : 'torn'), open: !!(o.open ?? past(o)), bensa: keptBensa(o.bensa) ?? (o.cult || o.done ? 'hemma' : null), keys: KEYS.includes(o.keys) ? o.keys : o.cult || o.end || o.done ? 'oppen' : OLD_KEYS[o.keys] ?? null, slept: !!(o.slept ?? o.done), side: restoreSide(o.side) } : fresh, simmaren: restoreSwim(kept.missions?.simmaren) },
  }
  // (one from before there was a clock, who has slept: it starts now)
  if (tycoonOn(story)) story.clock = readClock(kept.clock) ?? freshClock()
  return story
}

// The regions of the map (regions.js) that are open: the two to the left from the start, and all of it from the morning
// after the first mission
export const openOf = S => tycoonOn(S) ? REGIONS.map(r => r.id) : ['vast', 'skoldvik']

// what the player follows in each level (wayfind.js): { level: an activity's id }
const restoreFollow = k => k && typeof k === 'object' ? Object.fromEntries(Object.entries(k).filter(([, id]) => typeof id === 'string')) : {}
function restoreSwim(k) {
  const fresh = { ...freshSwim(), times: {}, done: false, out: false }, num = (v, d) => Number.isFinite(v) ? v : d
  if (!k || typeof k !== 'object' || !SWIM_STEPS.includes(k.step)) return fresh
  const times = Object.fromEntries(Object.entries(k.times ?? {}).filter(([id, t]) => Object.hasOwn(ROOMS, id) && Number.isFinite(t) && t > 0))
  return { times, begun: !!k.begun, done: Object.keys(times).length === ROOM_IDS.length, step: k.step, laps: num(k.laps, 0), dives: num(k.dives, 0), cleared: Array.isArray(k.cleared) ? [...new Set(k.cleared)].filter(id => gameOf(id)) : [], games: k.games && typeof k.games === 'object' ? k.games : {}, tint: [0, 1, 2].includes(k.tint) ? k.tint : null, out: !!k.out }
}

// dt seconds at home (abed: in bed): the mails that came meanwhile
export function tickStory(S, dt, abed = false) {
  S.t += dt
  const came = MAILS.filter(m => !S.mails[m.id] && m.when(S, abed))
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
