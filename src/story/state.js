// The story's rules (docs/story-mode.md): the mail that comes to the player's computer, the missions and what of the map is
// explored. A plain JSON object, kept by main.js. No DOM, no three.js (tests/story.test.js).
import { readPace } from './parkourpace.js'
import { STEPS, freshNaste } from './naste.js'
import { ENDS, STAGES } from './cult.js'
import { freshCars, freshGarage, restoreCars, restoreGarage } from './cars.js'
import { freshMaps, restoreMaps } from './mapsheet.js'
import { restoreSide } from './side.js'
import { keptBensa } from './bensa.js'
import { KEYS } from './keys.js'
import { freshEmsalo, restoreEmsalo } from './emsalo.js'
import { TIP } from './tipster.js'
import { REGIONS } from './regions.js'
import { climateOf, freshClock, morningAfter, readClock } from '../climate.js'
import { DONATION, fresh, prize, restore } from '../tycoon/game.js'
import { freshBoard, restoreBoard } from './boardrecord.js'

export const SAVE = 'tjusterby-story'
export const TIP_AT = 14 // seconds at home before the first mission's mail comes

// Each mail: when(S, abed) it comes (abed: the player lies in the bed at home); from, address, subject, body (paragraphs); mission: the mission it gives;
// again: what it says instead in a game after the first (S.plus)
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
    again: {
      subject: 'Grattis igen',
      body: [
        'God morgon!',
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
    // the next time at home once the player has been out to Tycoon: the way to the third level. Nobody has to go
    id: 'stugan', from: 'Familjen', address: 'familjen@naste.fi', subject: 'Låna vår stuga', mission: 'emsalo', when: (S, abed) => S.started && S.t >= 3 * TIP_AT && !abed,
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
export const mailOf = (id, S = null) => { const m = MAILS.find(m => m.id === id); return S?.plus && m?.again ? { ...m, ...m.again } : m }

// at: the place on the map (world units); place: what is said of it, if anything
export const MISSIONS = {
  naste: { title: 'Välkommen till familjen', at: [858, 1740], world: 'raffinaderi', blurb: 'Ska Näste dumpa arsenik i havet?' },
  // (at: where the map's own files put the hall, which the story's page never loads.
  // no mail gives it, and nothing asks for it: from the morning after the first there is a bag by the door, and it is a
  // mission from when the player takes it)
  simmaren: { title: 'Simhallsparkour', place: 'Borgå Simhall', at: [1818, 400], world: 'simmaren', blurb: 'Hoppa från flotte till flotte på tid.', when: ({ missions: { simmaren: M } }) => M.out || M.begun || M.done },
  // (at: the cabin's gate, drive.js CABIN_GATE)
  emsalo: { title: 'Den som var här före dig', place: 'Stugan på Emsalö', at: [1165, 1720], world: 'emsalo', blurb: 'Familjen lånar ut sin stuga.' },
  // (played at home, so it is no place on the map and never one of missionsOf)
  datacenter: { title: 'Den försvunna kärnan', world: 'karnan', when: () => false },
}

// the levels whose mission is completed: from then on one gets to them straight from the map (drive.js TRAVEL)
export const levelsDone = S => Object.keys(MISSIONS).filter(id => S.missions[id].done).map(id => MISSIONS[id].world)

// The story's hour, at home and wherever nothing else is said (S.tod, climate.js): midnight for whoever is out of the refinery
// and has not slept yet, else null: the game's own day before that, and the running clock (S.clock) from that morning on
// (in a game after the first the clock runs already, and is at midnight then: nightAt)
export const hourOf = ({ clock, missions: { naste } }) => naste.done && !naste.slept && !clock ? climateOf('raffinaderi').tod : null
// The player wakes up the morning after the first mission: the clock starts, the whole map is open (openOf), the cult's mail
// is on its way and there is Tycoon to play
export function wake(S) { S.missions.naste.slept = true; S.clock = morningAfter(S.clock); S.tod = hourOf(S) }
// the first mission as if it had been done and slept on, for whoever tests the game (developer mode, devtools.js STORY_TOOLS)
export function skipNaste(S) {
  Object.assign(S.missions.naste, { begun: true, seen: true, nightfall: true, tip: 'klader', open: true, bensa: 'hemma', keys: 'oppen', step: STEPS.at(-1), cult: STAGES.at(-1), end: 'kna', done: true, told: true, tried: true, up: true })
  S.mails.naste = { read: true }
  wake(S)
}
// into the refinery by night: where the clock runs it is night on it too, and goes on from there as one comes out
export function nightAt(S) { if (S.clock) S.clock.tod = climateOf('raffinaderi').tod }
// Whether Tycoon is open, and with it the whole map, the clock and the bag for the second mission: from the morning after the first
// mission in a first game, from the start of every game after it
export const tycoonOn = S => S.plus || S.missions.naste.slept
// what the first mission leaves at home: the red book on the desk, and the robe in the wardrobe for whoever knelt. Kept from game to game
export const lootOf = S => ({ book: !!S.loot?.book || !!S.missions.naste.end, robe: !!S.loot?.robe || S.missions.naste.end === 'kna' })
// A new game for whoever has had Tycoon open: the story from its start, the first mission to be done again or left alone. What is
// kept: the vehicles, the maps found, what is at home, and that the keys have been told of
export const newGamePlus = S => ({ ...freshStory(), plus: true, started: true, clock: freshClock(), garage: S.garage, maps: S.maps, loot: lootOf(S), carTold: S.carTold, wayTold: S.wayTold })
// whether the refinery is seen by day: on every visit once that night is over
export const byDay = ({ missions: { naste } }) => naste.done && naste.slept

// tod: the hour a level has set out on the map, or null for the game's own (climate.js). It goes when the player comes
// home, so it is never taken up from a save: the game starts there. clock: what the hour and the season are once they go
// round by themselves (climate.js), or null before that. started: the player has gone out to Tycoon from the cult's mail. carTold: the car's keys have been shown (carbox.js); wayTold: and T, the way to what is next (main.js drawTodo)
// boat: where the boat from the cabin lies on the map ({ x, z, h }), once the player has come out with it
// prizes: euros the levels have paid in this game (payRun)
// plus: a game after the first (newGamePlus); loot: what is kept at home from the ones before (lootOf)
export const freshStory = () => ({ v: 1, plus: false, loot: null, t: 0, tod: null, clock: null, started: false, mails: {}, cars: freshCars(), garage: freshGarage(), boat: null, carTold: false, wayTold: false, prizes: 0, maps: freshMaps(), follow: {}, missions: { naste: freshNaste(), simmaren: freshParkour(), emsalo: freshEmsalo(), datacenter: freshBoard() } })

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
    ...S, plus: kept.plus === true, loot: kept.loot && typeof kept.loot === 'object' ? { book: !!kept.loot.book, robe: !!kept.loot.robe } : null, garage, cars: restoreCars(kept.cars, garage), t: +kept.t || 0, prizes: kept.prizes > 0 && Number.isFinite(kept.prizes) ? kept.prizes : 0, started: kept.started === true, boat: readBoat(kept.boat),
    maps: restoreMaps(kept.maps), carTold: kept.carTold === true, wayTold: kept.wayTold === true, follow: restoreFollow(kept.follow),
    mails: Object.fromEntries(MAILS.filter(m => kept.mails?.[m.id]).map(m => [m.id, { read: !!kept.mails[m.id].read }])),
    // (a story from before the mission was made anew keeps none of its steps; one from before the cult had to be joined, and could
    // be left some other way, has the staircase open; slept: until it was kept, coming home was the next morning; up: until it was kept, the picture was taken up there;
    // tip, open: nor had anybody to be met before the warehouse; bensa: nor had a cat to be brought home before the staircase;
    // keys: nor was the control building shut. It once blinked up there first ('blink'), and whoever had seen it finds the door open)
    missions: { naste: STEPS.includes(o.step) ? { begun: !!o.begun, seen: !!o.seen, nightfall: !!o.nightfall, step: o.step, photos: { ...o.photos }, cult: STAGES.includes(o.cult) ? o.cult : o.cult && o.cult !== 'blink' ? 'mote' : null, end: ENDS.includes(o.end) ? o.end : null, done: !!o.done, told: !!o.told, tried: !!o.tried, up: !!(o.up ?? o.photos?.skepp), tip: TIP.includes(o.tip) ? o.tip : OLD_TIP[o.tip] ?? (past(o) ? 'klader' : 'torn'), open: !!(o.open ?? past(o)), bensa: keptBensa(o.bensa) ?? (o.cult || o.done ? 'hemma' : null), keys: KEYS.includes(o.keys) ? o.keys : o.cult || o.end || o.done ? 'oppen' : OLD_KEYS[o.keys] ?? null, slept: !!(o.slept ?? o.done), side: restoreSide(o.side) } : fresh, simmaren: restoreParkour(kept.missions?.simmaren), emsalo: restoreEmsalo(kept.missions?.emsalo), datacenter: restoreBoard(kept.missions?.datacenter) },
  }
  // (one from before there was a clock, who has slept: it starts now)
  if (tycoonOn(story)) story.clock = readClock(kept.clock) ?? freshClock()
  return story
}

// The regions of the map (regions.js) that are open: the two to the left from the start, and all of it once Tycoon is
export const openOf = S => tycoonOn(S) ? REGIONS.map(r => r.id) : ['vast', 'skoldvik']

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
function freshParkour() {
  return { begun: false, out: false, best: null, run: null, done: false, paid: false }
}
function restoreParkour(k) {
  if (!k || typeof k !== 'object') return freshParkour()
  const best = Number.isFinite(k.best) && k.best > 0 ? k.best : null
  const r = k.run
  const run = r?.version === 1 && Number.isSafeInteger(r.checkpoint) && r.checkpoint > 0 && Number.isFinite(r.elapsed) && r.elapsed > 0
    ? { version: 1, checkpoint: r.checkpoint, elapsed: r.elapsed, misses: Number.isSafeInteger(r.misses) && r.misses > 0 ? r.misses : 0, cleared: false } : null
  if (run) {
    const saved = readPace(r.pace)
    if (saved) run.pace = saved
    if (Number.isSafeInteger(r.longest) && r.longest > 0) run.longest = r.longest
  }
  const record = { begun: !!k.begun, out: !!k.out, best, run, done: !!best, paid: k.paid === true }
  const pace = best && readPace(k.pace)
  if (pace) record.pace = pace
  return record
}

// dt seconds at home (abed: in bed): the mails that came meanwhile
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
