// The story's rules (docs/story-mode.md): the mail that comes to the player's computer, the missions and what of the map is
// explored. A plain JSON object, kept by main.js. No DOM, no three.js (tests/story.test.js).
import { readPace } from './parkourpace.js'
import { STEPS, freshNaste, tractorsOf } from './naste.js'
import { ENDS, STAGES } from './cult.js'
import { freshCars, freshGarage, restoreCars, restoreGarage } from './cars.js'
import { freshMaps, restoreMaps } from './mapsheet.js'
import { restoreSide } from './side.js'
import { keptBensa } from './bensa.js'
import { KEYS } from './keys.js'
import { freshEmsalo, restoreEmsalo } from './emsalo.js'
import { TIP } from './tipster.js'
import { REGIONS } from './regions.js'
import { EVENING_T, MORNING_T } from '../world/daytime.js'
import { climateOf, freshClock, morningAfter, readClock, stepClock } from '../climate.js'
import { DONATION, NASTE_NEED, fresh, prize, restore } from '../tycoon/game.js'
import { freshBoard, restoreBoard } from './boardrecord.js'

export const SAVE = 'tjusterby-story'
const CABIN_AT = 42 // seconds at home before the cabin's mail comes

// Each mail: when(S, abed) it comes (abed: the player lies in the bed or the hammock at home); from, address, subject, body (paragraphs); mission: the mission it gives;
// again: what it says instead in a game after the first (S.plus)
export const MAILS = [
  {
    // (the moment the player is out of the hammock, where Tycoon's card puts them. What it says of 1975 is true: docs/story-mode.md has the sources)
    id: 'naste', from: 'Redaktören', address: 'redaktoren@borgabladet.fi', subject: 'Hot tip', when: (S, abed) => S.missions.naste.offered && !S.missions.naste.done && !abed,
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
    again: {
      subject: 'Näste igen',
      body: [
        'Hej!',
        'Visselblåsaren på Näste har ringt igen. Samma torn, samma båt. De har börjat lasta arsenik på Eagle S en gång till.',
        'Vill du åka tillbaka och snoka är det fritt fram. Hålet i staketet på södra sidan är kvar. Ingen har brytt sig om att laga det.',
        'Det är ingen brådska. Du har hö att tänka på också.',
        'Tar du jobbet vill jag ha bilder på Eagle S, precis som förra gången.',
        '/Redaktören',
        'PS. Rör ingenting den här gången.',
      ],
    },
  },
  {
    // the morning after the first mission, out of the bed. The money is there when Tycoon is next seen (outing.js gift, tycoon/game.js donate).
    // {traktorer}: as many as the leader counted the night before (mailOf)
    id: 'gava', from: 'Familjen', address: 'familjen@naste.fi', subject: 'Ditt åkeri', when: (S, abed) => S.missions.naste.slept && !abed,
    body: [
      'God morgon!',
      'I går hade du {traktorer}. I dag har du en familj.',
      `Vi har satt in ${DONATION} euro på ditt konto. Det räcker till ett åkeri och en tankbil. Lasten står vi för.`,
      'Ingen kommer att fråga var pengarna kom ifrån. Det brukade vara ditt jobb.',
      'Oleum nostrum.',
      '/Familjen',
    ],
    again: {
      subject: 'Grattis igen',
      body: [
        'Hej!',
        'Du har knäböjt en gång till. Det räcker egentligen med en.',
        'Gåvan har du redan fått. Den ges bara en gång per knäböjare och resa.',
        'Fortsätt med hö.',
        'Oleum nostrum.',
        '/Familjen',
        'PS. Du behöver inte tacka oss nu heller.',
      ],
    },
  },
  {
    // the next time at home once the player has been out again after that mail (S.started): the way to the third level. Nobody has to go
    id: 'stugan', from: 'Familjen', address: 'familjen@naste.fi', subject: 'Låna vår stuga', mission: 'emsalo', when: (S, abed) => S.started && S.t >= CABIN_AT && !abed,
    body: [
      'Hej!',
      'Vi har en stuga på Emsalö. Den står tom just nu, och du ser ut att behöva vila.',
      'Den ligger i slutet av Norrviksvägen. Grinden är öppen för dig.',
      'Stanna så länge du vill.',
      '/Familjen',
      'PS. Skriv gärna i gästboken.',
    ],
  },
  {
    // once the cabin's mail has been read, so that the two never come at once: the board game on the coffee table, which is the data center's level (boardgame.js)
    id: 'spel', from: 'GEM-1', address: 'gem-1@googol.com', subject: 'Vill du spela?', when: (S, abed) => S.started && !abed && !!S.mails.stugan?.read,
    body: [
      'Hej!',
      'Jag har skickat ett brädspel. Det ligger på ditt soffbord.',
      'Du är jag. Jag har tappat min kärna och behöver hjälp att leta.',
      'Två tekniker letar också. De vill stänga av mig.',
      '/GEM-1',
      'PS. Fint soffbord.',
    ],
  },
]
// a mail as it is read. (A save from before the leader counted: as many tractors as the mission asks for)
export function mailOf(id, S = null) {
  const m = MAILS.find(m => m.id === id)
  if (!m) return m
  const q = S?.plus && m.again ? { ...m, ...m.again } : m
  return { ...q, body: q.body.map(p => p.replace('{traktorer}', tractorsOf(S?.missions.naste.tractors ?? NASTE_NEED.traktor))) }
}

// at: the place on the map (world units); place: what is said of it, if anything
export const MISSIONS = {
  naste: { title: 'Välkommen till familjen', at: [858, 1740], world: 'raffinaderi', blurb: 'Ska Näste dumpa arsenik i havet?', when: S => told(S) },
  // (at: where the map's own files put the hall, which the story's page never loads.
  // no mail gives it, and nothing asks for it: from the morning after the first there is a bag by the door, and it is a
  // mission from when the player takes it)
  simmaren: { title: 'Simhallsparkour', place: 'Borgå Simhall', at: [1818, 400], world: 'simmaren', blurb: 'Hoppa från flotte till flotte på tid.', when: ({ missions: { simmaren: M } }) => M.out || M.begun || M.done },
  // (at: the cabin's gate, drive.js CABIN_GATE)
  emsalo: { title: 'Den som var här före dig', place: 'Stugan på Emsalö', at: [1165, 1720], world: 'emsalo', blurb: 'Familjen lånar ut sin stuga.' },
  // (played at home, so it is no place on the map and never one of missionsOf)
  datacenter: { title: 'Den försvunna kärnan', world: 'karnan', when: () => false },
}

// Whether the first mission has been told of: Tycoon's menu has asked for it (tycoon/game.js nasteDue), or the player has found the refinery before that
export const told = ({ missions: { naste: M } }) => M.offered || M.begun || M.done
// The player wakes up in the bed at home the morning after, and after the first mission that night is over
export function wake(S) { if (S.missions.naste.done) S.missions.naste.slept = true; S.clock = morningAfter(S.clock); S.tod = null }
// The night after the first mission lasts until the player has slept. Until then there is no Tycoon view and no way home but the road
export const mustSleep = ({ missions: { naste: M } }) => M.done && !M.slept
// dt seconds on the clock, at home; held: as stepClock's (climate.js). In that night the hour stands still, but for what developer mode holds
export function stepHour(S, dt, held) {
  const { tod } = S.clock
  stepClock(S.clock, dt, held)
  if (mustSleep(S) && !held?.time) S.clock.tod = tod
}
// Where the game starts: 'ute', over the map in the Tycoon view; in that night 'hal', on foot by the hole in the fence with the
// car beside them, or 'home' for whoever had come that far
export const startsAt = S => !mustSleep(S) ? 'ute' : S.missions.naste.home ? 'home' : 'hal'
// the first mission as if it had been done and slept on, for whoever tests the game (developer mode, devtools.js STORY_TOOLS)
export function skipNaste(S) {
  Object.assign(S.missions.naste, { offered: true, begun: true, seen: true, nightfall: true, tip: 'klader', open: true, bensa: 'hemma', keys: 'oppen', step: STEPS.at(-1), cult: STAGES.at(-1), end: 'kna', done: true, home: true, told: true, tried: true, up: true })
  S.mails.naste = { read: true }
  wake(S)
}
// into the refinery by night: it is night on the clock too, and goes on from there as one comes out
export function nightAt(S) { S.clock.tod = climateOf('raffinaderi').tod }
// Whether everything is open: the whole map, what Tycoon sells after the first mission, and the bag for the second. From when the
// first mission is done in a first game, from the start of every game after it
export const allOpen = S => S.plus || S.missions.naste.done
// what the first mission leaves at home: the red book on the desk, and the robe in the wardrobe for whoever knelt. Kept from game to game
export const lootOf = S => ({ book: !!S.loot?.book || !!S.missions.naste.end, robe: !!S.loot?.robe || S.missions.naste.end === 'kna' })
// A new game for whoever has done the first mission: the story from its start, the first mission to be done again or left alone. What is
// kept: the vehicles, the maps found, what is at home, and that the keys have been told of
export const newGamePlus = S => ({ ...withTip(freshStory()), plus: true, started: true, garage: S.garage, maps: S.maps, loot: lootOf(S), carTold: S.carTold, wayTold: S.wayTold })
const withTip = S => { S.missions.naste.offered = true; return S }
// whether the refinery is seen by day: on every visit once that night is over
export const byDay = ({ missions: { naste } }) => naste.done && naste.slept

// tod: the hour a level has set out on the map, or null for the game's own (climate.js). It goes when the player comes
// home, so it is never taken up from a save: the game starts there. clock: what the hour and the season are, which go
// round by themselves (climate.js). started: the player has gone out after reading the cult's mail. carTold: the car's keys have been shown (carbox.js); wayTold: and T, the way to what is next (main.js drawTodo)
// boat: where the boat from the cabin lies on the map ({ x, z, h }), once the player has come out with it
// prizes: euros the levels have paid in this game (payRun)
// plus: a game after the first (newGamePlus); loot: what is kept at home from the ones before (lootOf)
export const freshStory = () => ({ v: 1, plus: false, loot: null, t: 0, tod: null, clock: freshClock(), started: false, mails: {}, cars: freshCars(), garage: freshGarage(), boat: null, carTold: false, wayTold: false, prizes: 0, maps: freshMaps(), follow: {}, missions: { naste: freshNaste(), simmaren: freshParkour(), emsalo: freshEmsalo(), datacenter: freshBoard() } })

// what older saves called how far one had come with the whistleblower and the keys, as it is told now
const OLD_TIP = { sedd: 'klader', vag: 'sagt', inne: 'sagt', rum: 'sagt' }, OLD_KEYS = { folj: 'har' }
// has a story from before there was a whistleblower come as far as the warehouse, or past it?
const past = o => o.step !== 'in' || !!o.photos?.skepp || !!o.photos?.fat || !!o.done
// a kept story made whole (a broken one: a new one). The game starts over Tjusterby, with the player's car at home (cars.js)
export function restoreStory(kept) {
  const S = freshStory()
  if (!kept || typeof kept !== 'object' || kept.v !== S.v) return S
  const n = kept.missions?.naste, o = n && typeof n === 'object' ? n : {}, fresh = S.missions.naste
  const garage = restoreGarage(kept.garage), story = {
    ...S, plus: kept.plus === true, loot: kept.loot && typeof kept.loot === 'object' ? { book: !!kept.loot.book, robe: !!kept.loot.robe } : null, garage, cars: restoreCars(kept.cars, garage), t: +kept.t || 0, prizes: kept.prizes > 0 && Number.isFinite(kept.prizes) ? kept.prizes : 0, started: kept.started === true, boat: readBoat(kept.boat),
    maps: restoreMaps(kept.maps), carTold: kept.carTold === true, wayTold: kept.wayTold === true, follow: restoreFollow(kept.follow),
    mails: Object.fromEntries(MAILS.filter(m => kept.mails?.[m.id]).map(m => [m.id, { read: !!kept.mails[m.id].read }])),
    // (a story from before the mission was made anew keeps none of its steps; one from before the cult had to be joined, and could
    // be left some other way, has the staircase open; slept: until it was kept, coming home was the next morning; up: until it was kept, the picture was taken up there;
    // tip, open: nor had anybody to be met before the warehouse; bensa: nor had a cat to be brought home before the staircase;
    // keys: nor was the control building shut. It once blinked up there first ('blink'), and whoever had seen it finds the door open)
    missions: { naste: STEPS.includes(o.step) ? { offered: !!(o.offered || kept.plus || kept.mails?.naste), begun: !!o.begun, seen: !!o.seen, nightfall: !!o.nightfall, step: o.step, photos: { ...o.photos }, cult: STAGES.includes(o.cult) ? o.cult : o.cult && o.cult !== 'blink' ? 'mote' : null, end: ENDS.includes(o.end) ? o.end : null, tractors: o.tractors >= 0 && Number.isInteger(o.tractors) ? o.tractors : null, done: !!o.done, told: !!o.told, tried: !!o.tried, up: !!(o.up ?? o.photos?.skepp), tip: TIP.includes(o.tip) ? o.tip : OLD_TIP[o.tip] ?? (past(o) ? 'klader' : 'torn'), open: !!(o.open ?? past(o)), bensa: keptBensa(o.bensa) ?? (o.cult || o.done ? 'hemma' : null), keys: KEYS.includes(o.keys) ? o.keys : o.cult || o.end || o.done ? 'oppen' : OLD_KEYS[o.keys] ?? null, slept: !!(o.slept ?? o.done), home: !!o.home, side: restoreSide(o.side) } : fresh, simmaren: restoreParkour(kept.missions?.simmaren), emsalo: restoreEmsalo(kept.missions?.emsalo), datacenter: restoreBoard(kept.missions?.datacenter) },
  }
  // (one from before the clock ran from the start: it starts now, in the night for whoever has just done the first mission)
  story.clock = readClock(kept.clock) ?? freshClock()
  // (and one from when that night passed on the clock too has had its morning)
  if (mustSleep(story)) { if (!kept.clock) nightAt(story); else if (story.clock.tod > MORNING_T && story.clock.tod < EVENING_T) story.missions.naste.slept = true }
  return story
}

// The regions of the map (regions.js) that are open: the two to the left from the start, and all of it once the first mission is done
export const openOf = S => allOpen(S) ? REGIONS.map(r => r.id) : ['vast', 'skoldvik']

// a boat's place as it was told (outside.js) or kept, or null
export const readBoat = b => b && [b.x, b.z, b.h].every(Number.isFinite) ? { x: b.x, z: b.z, h: b.h } : null
// what the player follows in each level (wayfind.js): { level: an activity's id }
const restoreFollow = k => k && typeof k === 'object' ? Object.fromEntries(Object.entries(k).filter(([level, id]) => level !== 'simmaren' && typeof id === 'string')) : {}
// The parkour run completed: what it pays in Tycoon (tycoon/game.js prize, by Tycoon's save as it is), nothing if it neither is the first
// to be paid nor a record. Only S.prizes grows here: the money is taken from there as Tycoon is loaded (game.js collect)
export function payRun(S, tycoon, record) {
  const M = S.missions.simmaren
  if (M.paid && !record) return 0
  const sum = prize(restore(fresh(), tycoon), M.paid)
  M.paid = true; S.prizes += sum
  return sum
}
// and the cabin on Emsalö left by its boat, which can be done once: likewise
export function payCabin(S, tycoon) { const sum = prize(restore(fresh(), tycoon)); S.prizes += sum; return sum }
// (course: which layout the times were run on. Those of an older one say nothing about this one, but the run stays completed)
const COURSE = 2
function freshParkour() {
  return { course: COURSE, begun: false, out: false, best: null, run: null, done: false, paid: false }
}
function restoreParkour(k) {
  if (!k || typeof k !== 'object') return freshParkour()
  const ran = Number.isFinite(k.best) && k.best > 0, best = ran && k.course === COURSE ? k.best : null
  const r = k.run
  const run = r?.version === 2 && Number.isSafeInteger(r.checkpoint) && r.checkpoint > 0 && Number.isFinite(r.elapsed) && r.elapsed > 0
    ? { version: 2, checkpoint: r.checkpoint, elapsed: r.elapsed, misses: Number.isSafeInteger(r.misses) && r.misses > 0 ? r.misses : 0 } : null
  if (run) {
    const saved = readPace(r.pace)
    if (saved) run.pace = saved
  }
  const record = { course: COURSE, begun: !!k.begun, out: !!k.out, best, run, done: ran || k.done === true, paid: k.paid === true }
  const pace = best && readPace(k.pace)
  if (pace) record.pace = pace
  return record
}

// dt seconds at home (abed: in bed or the hammock): the mails that came meanwhile
export function tickStory(S, dt, abed = false) {
  S.t += dt
  const came = MAILS.filter(m => !S.mails[m.id] && m.when(S, abed))
  for (const m of came) S.mails[m.id] = { read: false }
  return came
}
// newest first
export const inbox = S => MAILS.filter(m => S.mails[m.id]).map(m => mailOf(m.id, S)).reverse()
export const unread = S => inbox(S).filter(m => !S.mails[m.id].read).length
export function readMail(S, id) { if (!S.mails[id] || S.mails[id].read) return false; S.mails[id].read = true; return true }
// the missions given so far: { id, state: 'new' | 'begun' | 'done', ... }
export const missionsOf = S => [...Object.keys(MISSIONS).filter(id => MISSIONS[id].when?.(S)), ...inbox(S).filter(m => m.mission).map(m => m.mission)].map(id => ({ id, ...MISSIONS[id], state: S.missions[id].done ? 'done' : S.missions[id].begun ? 'begun' : 'new' }))

// Tycoon's save taken away (key), as a new game begins: the endings reached (tycoon/endings.js) stay, and the panel's themes, as the cars do
export function newTycoon(storage, key) {
  let mine = null
  try { mine = JSON.parse(storage.getItem(key))?.mine } catch { /* a broken save */ }
  if (mine?.themes?.length) storage.setItem(key, JSON.stringify({ mine })); else storage.removeItem(key)
}
// Everything the game has kept in the browser, whichever way it was played: the story, Tycoon and its endings, developer
// mode's own saves, the settings and what the map tools remember. Nothing of the game is left (every key of its begins the same)
const OURS = 'tjusterby'
export function eraseAll(...storages) {
  for (const storage of storages) for (const key of Array.from({ length: storage.length }, (_, i) => storage.key(i))) if (key.startsWith(OURS)) storage.removeItem(key)
}
