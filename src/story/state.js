// The story's rules (docs/story-mode.md): the mail that comes to the player's computer, the missions and what of the map is
// explored. A plain JSON object, kept by main.js. No DOM, no three.js (tests/story.test.js).
import { STEPS, freshNaste } from './naste.js'
import { STEPS as SWIM_STEPS, freshSwim } from './swim.js'
import { GAMES, gameOf } from './swimgames.js'
import { ENDS, STAGES } from './cult.js'
import { freshCars } from './cars.js'
import { freshMaps, restoreMaps } from './mapsheet.js'
import { restoreSide } from './side.js'
import { BIRDS } from '../world/oil/oilside.js'

export const SAVE = 'tjusterby-story'
export const TIP_AT = 14 // seconds at home before the first mission's mail comes

// Each mail: when(S) it comes; from, address, subject, body (paragraphs); mission: the mission it gives
export const MAILS = [
  {
    id: 'jobbet', from: 'Redaktören', address: 'redaktoren@gupibladet.fi', subject: 'Välkommen till Gupibladet', when: () => true,
    body: [
      'Hej!',
      'Grattis till jobbet. Du är nu Gupibladets hela nyhetsredaktion. Borgåbladet har fjorton journalister och en kaffeautomat. Vi har dig.',
      'Uppdragen kommer hit till datorn. På kartan ser du vart du ska. Det mörka har du inte varit i än, så där vet vi ingenting. Det brukar inte hindra Borgåbladet, men vi har principer.',
      'Jag är på spa i Haiko till torsdag. Posten läser jag i bubbelpoolen.',
      '/Redaktören',
    ],
  },
  {
    // (what it says of 1975 is true: docs/story-mode.md has the sources)
    id: 'naste', from: 'Redaktören', address: 'redaktoren@gupibladet.fi', subject: 'Vuoden 1975 arsenikkiskandaali', mission: 'naste', when: S => S.t >= TIP_AT,
    body: [
      'Hej!',
      'Har du hört talas om ”vuoden 1975 arsenikkiskandaali”? I mars 1975 lastade Näste nästan 700 fat med arsenikavfall på sin tanker Enskeri i Sköldvik. De skulle dumpas i Sydatlanten. En hamnarbetare tipsade pressen, det blev ett ramaskri och regeringen satte stopp. Då kröp det fram att Näste redan hade tippat omkring 400 fat i havet utanför Afrika.',
      'I morse ringde en visselblåsare som jobbar på Näste. De tänker göra om det. Den här gången är det Eagle S som ska lasta.',
      'Åk till raffinaderiet i Sköldvik och snoka. Jag vill ha bilder på Eagle S, och på allt som tyder på att det stämmer.',
      'Porten kan du glömma. Men visselblåsaren säger att det finns ett hål i staketet vid raffinaderiets gamla del, på södra sidan, där grusvägen tar slut.',
      'Bilen är din. Skynda dig, innan Borgåbladet får nys om det.',
      '/Redaktören',
      'PS. Rör ingenting. Slicka inte på något heller.',
    ],
  },
  {
    id: 'faglar', from: 'Redaktören', address: 'redaktoren@gupibladet.fi', subject: 'Naturspalten!', when: S => S.missions.naste.side.birds.length === BIRDS.length,
    body: [
      'Hej!',
      'Berguv, slaguggla, lappuggla, hornuggla, pärluggla och ett bebott havsörnsbo. I ett oljeraffinaderi. Jag tappade glasögonen i bubbelpoolen.',
      'Det blir ett helt uppslag. Rubriken blir ”De ser dig också”. Borgåbladets naturspalt handlade i förra veckan om en gråsparv.',
      'Arsenikhistorien får sidan tre.',
      '/Redaktören',
      'PS. Det är ett skämt. Den får sidan två.',
    ],
  },
]
export const mailOf = id => MAILS.find(m => m.id === id)

// at: the place on the map (world units) and its region
export const MISSIONS = {
  naste: { title: 'Välkommen till familjen', place: 'Nästes raffinaderi, Sköldvik', at: [858, 1740], world: 'raffinaderi', blurb: 'Ska Eagle S dumpa arsenik i havet, som Enskeri 1975? Hitta hålet i staketet och ta bilder.' },
  // (at: where the map's own files put the hall, which the story's page never loads.
  // no mail gives it: it is the morning after the first, and there is a bag by the door)
  simmaren: { title: 'Sista simmaren', place: 'Borgå simhall', at: [1818, 400], world: 'simmaren', blurb: 'Du är stel efter natten. Simhallen öppnar klockan sex.', when: S => S.missions.naste.done },
}

// tod: the hour a level has set out on the map, or null for the game's own (climate.js). It goes when the player comes
// home, so it is never taken up from a save: the game starts there
export const freshStory = () => ({ v: 1, t: 0, tod: null, mails: {}, open: ['vast'], cars: freshCars(), maps: freshMaps(), missions: { naste: freshNaste(), simmaren: { ...freshSwim(), out: false } } })

// a kept story made whole (a broken one: a new one). The game starts at home, and so do the cars
export function restoreStory(kept) {
  const S = freshStory()
  if (!kept || typeof kept !== 'object' || kept.v !== S.v) return S
  const n = kept.missions?.naste, o = n && typeof n === 'object' ? n : {}, fresh = S.missions.naste
  return openRegions({
    ...S, t: +kept.t || 0, open: [...new Set(['vast', ...(Array.isArray(kept.open) ? kept.open : [])])],
    maps: restoreMaps(kept.maps),
    mails: Object.fromEntries(MAILS.filter(m => kept.mails?.[m.id]).map(m => [m.id, { read: !!kept.mails[m.id].read }])),
    // (a story from before the mission was made anew keeps none of its steps)
    missions: { naste: STEPS.includes(o.step) ? { begun: !!o.begun, seen: !!o.seen, step: o.step, photos: { ...o.photos }, cult: STAGES.includes(o.cult) ? o.cult : null, end: ENDS.includes(o.end) ? o.end : null, done: !!o.done, told: !!o.told, side: restoreSide(o.side) } : fresh, simmaren: restoreSwim(kept.missions?.simmaren) },
  })
}

// what the missions open of the map: with the first one done Sköldvik, and Borgå, where the way to the simhall is known
export function openRegions(S) {
  if (S.missions.naste.done) for (const id of ['skoldvik', 'borga']) if (!S.open.includes(id)) S.open.push(id)
  return S
}

function restoreSwim(k) {
  const fresh = { ...freshSwim(), out: false }, num = (v, d) => Number.isFinite(v) ? v : d
  if (!k || typeof k !== 'object' || !SWIM_STEPS.includes(k.step)) return fresh
  return { begun: !!k.begun, step: k.step, laps: num(k.laps, 0), dives: num(k.dives, 0), cleared: Array.isArray(k.cleared) ? [...new Set(k.cleared)].filter(id => gameOf(id)) : [], games: k.games && typeof k.games === 'object' ? k.games : {}, tint: [0, 1, 2].includes(k.tint) ? k.tint : null, who: num(k.who, 0), out: !!k.out }
}

// dt seconds at home: the mails that came meanwhile
export function tickStory(S, dt) {
  S.t += dt
  openRegions(S)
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

// the journal in the pause menu, which is what drives the story: a section for each mission told of, with what there is to do in it.
// (only the first one so far)
export function journalOf(S) {
  return S.mails.naste ? [{ id: 'naste', title: MISSIONS.naste.title, items: [{ text: 'Öppna e-posten', done: S.mails.naste.read }] }] : []
}

// Everything the game has kept in the browser, whichever way it was played: the story, Tycoon and its endings, developer
// mode's own saves, the settings and what the map tools remember. Nothing of the game is left (every key of its begins the same)
const OURS = 'tjusterby'
export function eraseAll(...storages) {
  for (const storage of storages) for (const key of Array.from({ length: storage.length }, (_, i) => storage.key(i))) if (key.startsWith(OURS)) storage.removeItem(key)
}

// Tycoon lights up completed levels. The pause map tracks access instead (S.open).
// Until the swim has an ending, a full swim pass is its last objective.
export function completedRegions({ missions }) {
  const clear = []
  if (missions.naste.done) clear.push('vast', 'skoldvik')
  if (GAMES.every(g => missions.simmaren.cleared.includes(g.id))) clear.push('borga')
  return clear
}
