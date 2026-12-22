// Välkommen till familjen (docs/story-mode.md): the first mission, at Näste's refinery in Sköldvik. Its steps, what there is to
// find and where, and where the night shift stands meanwhile. No DOM, no three.js (tests/story.test.js); nasteworld.js draws it.
import { CONTROL, GATE_AT, HOUSES, hill, lift } from '../world/oilground.js'
import { at0 } from '../world/oilrooms.js'
import { HOUSE } from '../world/oilcontrol.js'

// gate: read the visitor's badge; clues: three things to find, in any order; pump: the pump house in the old corner; out: get
// out again; hall: there is no way out but the lecture hall; caught
export const STEPS = ['gate', 'clues', 'pump', 'out', 'hall', 'caught']
export const freshNaste = () => ({ begun: false, step: 'gate', clues: [], photos: {}, done: false })

const { office, canteen, hall } = HOUSES
const { cos, sin, PI, hypot, atan2 } = Math
// (y: over the lie of the land there, as the kit counts)
const spot = (id, step, x, y, z, r, label, title, text, where) => ({ id, step, x, y, z, r, label, title, text, where })
export const PUMP = { x: -81.2, z: 419.5 }
export const CLUES = [
  spot('bricka', 'gate', GATE_AT.x + 18, 0, GATE_AT.z + 19.6, 2.6, 'Läs besöksbrickan', 'Besöksbrickan',
    'BESÖKARE: Gupibladet. IN: 21.47. UT: ett streck, tryckt. Klockan är 21.47. Du har inte berättat för någon att du skulle komma.'),
  spot('bordet', 'clues', canteen.x + 13.6, at0(0), canteen.z - 4.6, 2.5, 'Titta på det dukade bordet', 'Det dukade bordet',
    'Dukat för nattskiftet, med namnkort: Bitte, Rauno och Gupibladet. Ärtsoppan är fortfarande varm.', 'Matsalen'),
  spot('parmen', 'clues', office.x + 2.9, at0(0), office.z - 3.6, 2.2, 'Bläddra i personalpärmen', 'Personalpärmen',
    'Uppsägningar 1965 till i dag: noll. Längst bak finns ett anställningsavtal, daterat i morgon. Det är redan underskrivet. Det är din namnteckning.', 'Receptionen i huvudkontoret'),
  spot('loggen', 'clues', CONTROL.x + 10.9, 2 * HOUSE.floor + .15, CONTROL.z + 2.2, 2, 'Läs skiftloggen', 'Skiftloggen',
    '”01.00 In. 01.03 Ut. 01.06 In.” Så fortsätter det, sida efter sida, sedan 1965. Facklorna turas om. Längst ner, med röd penna: ”Aldrig båda. Då håller hon andan.”', 'Kontrollrummet, högst upp'),
  spot('ringen', 'pump', PUMP.x, null, PUMP.z, 3.2, 'Undersök hjälmarna', 'Ringen av hjälmar',
    'Pumpen stängdes av 1987. Den går. Framför den ligger skyddshjälmar i en ring, en för varje anställd. Den nyaste har inget namn än. Den är i din storlek.', 'Pumphus 3 i gamla delen'),
].map(c => ({ ...c, y: c.y ?? hill(c.x, c.z) }))
// (the refinery's own seats and jokes that would be in the way)
export const SPOTS_OFF = new Set(['seat', 'seat2', 'lecture', 'laavu', 'chairman', 'director', 'pumphouse', 'flare'])
export const clueOf = id => CLUES.find(c => c.id === id)
export const cluesFor = step => CLUES.filter(c => c.step === step)

export const GOALS = {
  gate: 'Läs besöksbrickan innanför porten', clues: 'Ta reda på varför ingen slutar', pump: 'Följ rören till Pumphus 3 i gamla delen',
  out: 'Ta dig tillbaka till porten', hall: 'Gå in i aulan', caught: '',
}
// what is said when a step begins: [who, text]
export const LINES = {
  clues: ['Du', 'Ingen i vakten. Det lyser i huvudkontoret, matsalen och kontrollrummet.'],
  pump: ['Sms från Redaktören', 'Var är du? Jag har inte skickat något mejl om Näste.'],
  out: ['Högtalarna', 'Kvällsmötet börjar om fem minuter. Alla medarbetare till aulan.'],
  hall: ['Högtalarna', 'Porten öppnar klockan 06.00. Vi har sparat en plats åt dig.'],
}

// ---------- the lecture hall ----------
// its rows as oilhouses.js lecture() has them, down to the stage; the player's seat is in the front one, by the aisle
const ROWS = 10, SEATS = 14, RISE = (at0(1) - at0(0)) / (ROWS + 1), RUN = 1.2
const seat = (i, e, k) => ({ x: hall.x + e * (1.25 + k * .66), y: at0(1) - RISE * (i + 1), z: hall.z - 7 + RUN * (i + .5) })
export const MY_SEAT = seat(ROWS - 1, -1, 0)
export function hallSeats() {
  const out = []
  for (let i = 0; i < ROWS; i++) for (const e of [-1, 1]) for (let k = 0; k < SEATS; k++) if (!(i === ROWS - 1 && e === -1 && k === 0)) out.push(seat(i, e, k))
  return out
}
export const HALL_DOOR = { x: hall.x + hall.w / 2, z: hall.z - 10 }
// so near the hall, on the way out, the night shift is waiting
export const HALL_NEAR = 46

// ---------- the night shift ----------
// who stands where at each step: { x, z, y (over the lie of the land), a (rotation.y; they face the player when nobody
// looks) }. light: a small flame in the hand
const row = (n, f) => Array.from({ length: n }, (_, i) => f(i))
export const CROWD = {
  gate: [{ x: -206, z: 1, a: 1.6 }],
  clues: [
    { x: office.x + 21, z: office.z + 6, a: 1.6 }, { x: canteen.x + 20.5, z: canteen.z - 5, a: 1.6 }, { x: canteen.x + 20.5, z: canteen.z - 7, a: 1.6 },
    { x: office.x + .2, z: office.z - 3.6, y: at0(0), a: 1.6 }, { x: canteen.x + 6.5, z: canteen.z + 4.6, y: at0(0), a: 0 }, { x: CONTROL.x + 10.9, z: CONTROL.z + 7.2, y: 2 * HOUSE.floor + .15, a: 1.6 },
  ],
  pump: row(9, i => { const a = i * 2.4, d = 17 + i * 2.2; return { x: PUMP.x + cos(a) * d, z: PUMP.z - 14 + sin(a) * d * .55, a: 0, light: true } }),
  // round behind whoever kneels by the helmets, with room to go between them
  out: [
    ...row(9, i => { const a = -PI * (.12 + i * .095); return { x: PUMP.x + cos(a) * 11.5, z: PUMP.z + sin(a) * 11.5, a: 0, light: true } }),
    ...row(9, i => ({ x: GATE_AT.x + 7, z: GATE_AT.z + 11 + i * 1.5, a: 1.6, light: true })),
  ],
  hall: [
    ...row(18, i => ({ x: HALL_DOOR.x + 2.6 + (i >> 1) * 2.3, z: HALL_DOOR.z + (i % 2 ? 2.5 : -2.5), a: i % 2 ? PI : 0, light: true })),
    ...row(9, i => ({ x: GATE_AT.x + 7, z: GATE_AT.z + 11 + i * 1.5, a: 1.6, light: true })),
  ],
  caught: [],
}
for (const list of Object.values(CROWD)) for (const p of list) { p.indoors = p.y !== undefined; p.y ??= hill(p.x, p.z) }
export const heightOf = p => p.y + lift(p.x, p.z)

// ---------- how it goes ----------
export function createNaste(kept, { onStep = () => {}, onClue = () => {} } = {}) {
  const M = kept
  const go = step => { M.step = step; onStep(step) }
  return {
    get step() { return M.step },
    // what can be found now
    open: () => cluesFor(M.step).filter(c => !M.clues.includes(c.id)),
    get goal() { const n = cluesFor('clues').length, k = M.clues.filter(id => clueOf(id)?.step === 'clues').length; return M.step === 'clues' ? `${GOALS.clues} (${k} av ${n})` : GOALS[M.step] },
    begin() { M.begun = true; M.done = false; if (M.step === 'caught') Object.assign(M, freshNaste(), { begun: true }) },
    // something found: whether it was there to find
    find(id) {
      const c = clueOf(id)
      if (!c || c.step !== M.step || M.clues.includes(id)) return false
      M.clues.push(id)
      onClue(c)
      if (cluesFor(M.step).every(q => M.clues.includes(q.id))) go(STEPS[STEPS.indexOf(M.step) + 1])
      return true
    },
    // where the player is: near the hall, or at the gate, on the way out there is nowhere else to go
    at(x, z) { if (M.step === 'out' && (hypot(x - HALL_DOOR.x, z - HALL_DOOR.z) < HALL_NEAR || x < GATE_AT.x + 26)) { go('hall'); return true } return false },
    // is the gate shut?
    get shut() { return M.step === 'out' || M.step === 'hall' || M.step === 'caught' },
    sit() { if (M.step !== 'hall') return false; go('caught'); return true },
    finish() { if (M.step !== 'caught') return false; M.done = true; return true },
  }
}
// rotation.y of somebody at (x, z) who looks at (tx, tz)
export const facing = (x, z, tx, tz) => atan2(tx - x, tz - z)
// the last scene, t seconds after sitting down: how far the head has turned round (0..1), whether they have stood up, how
// dark it is, and what is said
export const SCENE = [[1.2, 'Högtalarna', 'Punkt tre på dagordningen: ny medarbetare.'], [5, 'Alla', 'Vi har väntat på dig.'], [9, 'Alla', 'Välkommen till familjen.']]
export const SCENE_END = 13.5
export function sceneAt(t) {
  const ease = v => { v = Math.min(1, Math.max(0, v)); return v * v * (3 - 2 * v) }
  return { turn: ease((t - 4.4) / 3), up: t > 4, dark: ease((t - 10.6) / 2.2), said: SCENE.filter(l => t >= l[0]).length, over: t >= SCENE_END }
}
