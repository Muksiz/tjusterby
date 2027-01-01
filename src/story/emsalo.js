// The rules of the third level, Den som var här före dig (docs/story-mode.md, "Den som var här före dig"): the cabin on Emsalö as an
// escape room. The gate is locked, and the way out is the boat, which wants its motor (the guest book, the piano, the loft,
// the boathouse), petrol (the beds, the jars, the cupboard's lock) and a chart (the smoke, the bees, the well, the stove), in
// any order, and then the right lights on the shore. Each of the three gives a page of a diary too.
// M: the mission as it is saved (state.js). What the clues say and where things are: world/cabin/cabinclues.js; the place
// itself: world/cabin/cabinescape.js. No DOM, no three.js (tests/emsalo.test.js).
import { CODE, GUESTS, LAMPS, LIT, TUNE } from '../world/cabin/cabinclues.js'

const YES = ['begun', 'done', 'grind', 'bat', 'bok', 'burkar', 'skylt', 'panel', 'nyckel', 'bathus', 'skap', 'rok', 'tand', 'bin', 'vev', 'brunn', 'karta', 'varm']
// where the motor and the petrol are: 0 not found, 1 carried, 2 in the boat
const IN_BOAT = 2
export const freshEmsalo = () => ({ ...Object.fromEntries(YES.map(k => [k, false])), motor: 0, bensin: 0, sidor: 0, lyktor: LAMPS.map(() => false) })
// a kept one made whole
export function restoreEmsalo(k) {
  const M = freshEmsalo()
  if (!k || typeof k !== 'object') return M
  for (const q of YES) M[q] = k[q] === true
  for (const q of ['motor', 'bensin']) M[q] = [0, 1, IN_BOAT].includes(k[q]) ? k[q] : 0
  M.lyktor = M.lyktor.map((_, i) => k.lyktor?.[i] === true)
  M.sidor = found(M)
  return M
}
// how many of the diary's pages have been found: one with the key, one with the petrol, one with the chart
const found = M => +M.nyckel + +(M.bensin > 0) + +M.karta

// The diary, in the order the pages are found, whichever they are found with
export const PAGES = [
  ['12 augusti', 'Familjen säger att jag får låna stugan så länge jag vill. De följde mig hela vägen till grinden.', 'I dag ville jag åka in till stan. Grinden var låst utifrån.'],
  ['3 september', 'Jag har skrivit av namnen i gästboken. Alla fick pengar av Familjen. Alla fick låna stugan.', 'Ingen av dem har setts till sedan dess.'],
  ['19 september', 'Jag har gömt allt som båten behöver, så att de inte tar det. Den som kommer efter mig får leta.', 'Nu står de vid grinden. Jag hinner inte till båten.', 'Titta i gästboken. Ditt namn står redan där.'],
]
// the names in the guest book: the player's own once the last page has been read
export const guestsOf = M => M.sidor < PAGES.length ? GUESTS : [...GUESTS, ['Journalisten från Borgåbladet', 'i dag', null]]

export const lightsRight = M => M.lyktor.every((on, i) => on === LIT[i])
const fitted = M => M.motor === IN_BOAT && M.bensin === IN_BOAT && M.varm
// whether the motor can be started and the boat leave
export const mayLeave = M => fitted(M) && lightsRight(M)

// ---------- what there is to do ----------
// What E does at each thing (cabinclues.js SPOTS), or null where there is nothing
const AT = {
  gastbok: () => 'Läs',
  piano: M => M.panel ? null : 'Spela',
  panel: M => M.panel && !M.nyckel ? 'Ta nyckeln' : null,
  bathus: M => !M.bathus ? 'Lås upp' : M.motor ? null : 'Ta motorn',
  burkar: M => M.skap ? null : 'Titta',
  skap: M => !M.skap ? 'Lås upp' : M.bensin ? null : 'Ta bensinen',
  rokpust: M => M.rok ? null : 'Ta rökpusten',
  brasa: M => M.rok && !M.tand ? 'Tänd rökpusten' : null,
  skylt: M => M.bin ? null : 'Titta',
  bin: M => !M.bin ? M.tand ? 'Blås rök' : 'Ta veven' : M.vev ? null : 'Ta veven',
  brunn: M => !M.brunn ? 'Veva' : M.karta ? null : 'Öppna lådan',
  // (read there again as often as one likes)
  spis: M => !M.karta ? null : M.varm ? 'Titta på sjökortet' : 'Värm sjökortet',
  grind: M => M.done ? null : 'Öppna',
  bat: M => M.motor === 1 ? 'Sätt fast motorn' : M.bensin === 1 && M.motor === IN_BOAT ? 'Tanka' : mayLeave(M) ? 'Starta motorn' : 'Kliv i båten',
}
LAMPS.forEach((_, i) => { AT[`lykta${i}`] = M => M.lyktor[i] ? 'Släck' : 'Tänd' })
export const promptAt = (M, id) => AT[id]?.(M) ?? null

// what the boat lacks, the first thing first, or null
export const lacks = M => M.motor !== IN_BOAT ? 'Motorn saknas.' : M.bensin !== IN_BOAT ? 'Tanken är tom.' : !M.varm ? M.karta ? 'Sjökortet är blankt.' : 'Sjökortet saknas.' : lightsRight(M) ? null : 'Ljusen på stranden stämmer inte med sjökortet.'

// E at a thing. What came of it: { said (a line), sound, paper (to be read: cabinpapers.js), next (another after it), dialog ('piano' | 'las'), moved (what
// is seen has changed), sit (into the boat), leave (off with it) }, or null: nothing there
export function use(M, id) {
  if (!promptAt(M, id)) return null
  const page = more => { M.sidor = found(M); return { ...more, moved: true, paper: { kind: 'sida', page: M.sidor - 1 } } }
  if (id.startsWith('lykta')) { const i = +id.slice(5); M.lyktor[i] = !M.lyktor[i]; return { sound: 'tick', moved: true } }
  switch (id) {
    case 'gastbok': M.bok = true; return { sound: 'page', paper: { kind: 'gastbok', guests: guestsOf(M) } }
    case 'piano': return { dialog: 'piano' }
    case 'panel': M.nyckel = true; return page({ sound: 'page' })
    case 'bathus':
      if (M.bathus) { M.motor = 1; return { sound: 'bump', moved: true } }
      if (!M.nyckel) return { sound: 'locker', said: 'Låst.' }
      M.bathus = true; return { sound: 'doorOpen', moved: true }
    case 'burkar': M.burkar = true; return { paper: { kind: 'burkar' } }
    case 'skap':
      if (!M.skap) return { dialog: 'las' }
      M.bensin = 1; return page({ sound: 'bump' })
    case 'rokpust': M.rok = true; return { sound: 'locker', moved: true }
    case 'brasa': M.tand = true; return { sound: 'swing' }
    case 'skylt': M.skylt = true; return { paper: { kind: 'skylt' } }
    case 'bin':
      if (M.bin) { M.vev = true; return { sound: 'locker', moved: true } }
      if (!M.tand) return { said: 'Bina är för arga.' }
      M.bin = true; return { sound: 'swing', moved: true, smoke: true }
    case 'brunn':
      if (M.brunn) { M.karta = true; return page({ sound: 'page', next: { kind: 'blankt' } }) }
      if (!M.vev) return { said: 'Veven saknas.' }
      M.brunn = true; return { sound: 'grind', moved: true }
    case 'spis': M.varm = true; return { sound: 'page', paper: { kind: 'sjokort' } }
    case 'grind': M.grind = true; return { sound: 'locker', said: 'Låst utifrån.' }
    case 'bat':
      M.bat = true
      if (M.motor === 1) { M.motor = IN_BOAT; return { sound: 'bump', moved: true } }
      if (M.bensin === 1 && M.motor === IN_BOAT) { M.bensin = IN_BOAT; return { sound: 'wade', moved: true } }
      if (mayLeave(M)) { M.done = true; return { leave: true } }
      // (only the lights are left: the chart is looked at again)
      return { sit: true, said: lacks(M), ...(fitted(M) && { paper: { kind: 'sjokort' } }) }
  }
}

// ---------- the piano and the lock ----------
// The tune as it is played, one white key at a time: the keys right so far, from n of them. All of it: the panel opens
export function strike(M, n, key) {
  const now = key === TUNE[n] ? n + 1 : key === TUNE[0] ? 1 : 0
  if (now < TUNE.length) return now
  M.panel = true
  return now
}
// the lock's four wheels; true: it opens
export function tryCode(M, wheels) { if (!CODE.every((n, i) => wheels[i] === n)) return false; M.skap = true; return true }

// ---------- what Dagbok says ----------
// What to do now, in words. Nothing of how: and first only that one wants out, until the gate or the boat has been tried
export function emsaloGoal(M) {
  if (M.done) return 'Kör ut med båten'
  const any = M.bat || M.sidor || M.motor || M.rok || M.bathus
  if (!M.grind && !any) return 'Se dig omkring i stugan'
  if (!any) return 'Hitta en annan väg härifrån'
  const left = [!M.motor && 'motor', !M.bensin && 'bensin', !M.karta && 'sjökort'].filter(Boolean)
  if (left.length) return `Hitta ${left.length > 1 ? `${left.slice(0, -1).join(', ')} och ${left.at(-1)}` : left[0]} till båten`
  if (!M.varm) return 'Få fram sjökortet'
  if (M.motor < IN_BOAT || M.bensin < IN_BOAT) return 'Gör båten klar'
  return lightsRight(M) ? 'Kör ut med båten' : 'Tänd samma ljus som på sjökortet'
}
export const emsaloDone = M => [[M.motor === IN_BOAT, 'Sätt fast motorn på båten'], [M.bensin === IN_BOAT, 'Tanka båten'], [M.varm, 'Få fram sjökortet'], [M.varm && lightsRight(M), 'Tänd samma ljus som på sjökortet']].filter(([on]) => on).map(([, text]) => text)
// The clues come across so far: { id, title, text: what was seen, never what it means, spot, done: it has been used }
export const cluesOf = M => [
  M.bok && { id: 'bok', title: 'Gästboken', text: 'Någon har ritat tangenter bredvid några av namnen.', spot: 'gastbok', done: M.panel },
  M.burkar && { id: 'burkar', title: 'Glasburkarna', text: 'Fem burkar med frön. På varje burk är det ritat en grönsak.', spot: 'burkar', done: M.skap },
  M.skylt && { id: 'skylt', title: 'Skylten vid bikuporna', text: 'En bild av en rökpust som tänds vid en brasa.', spot: 'skylt', done: M.bin },
  M.karta && { id: 'karta', title: 'Sjökortet', text: M.varm ? 'Bryggan, husen på stranden och tre ljus.' : 'Ett blankt papper med en liten låga i hörnet.', spot: M.varm ? 'bat' : 'spis', done: M.varm && lightsRight(M) },
  ...PAGES.slice(0, M.sidor).map(([day, ...text], i) => ({ id: `sida${i}`, title: `Dagboksblad, ${day}`, text: text.join(' '), spot: null, done: false })),
].filter(Boolean)
