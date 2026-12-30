// The three short circuits of Sista simmaren (swimroute.js). Only meeting the builder is compulsory.
// The two entries in the refinery's red book share a job and, in the last lane, a reflection.
import { EVENING_T, NIGHT_T } from '../world/daytime.js'
import { LANE_Z } from './swimgames.js'
import { liesBack } from '../world/bath/bathanim.js'

const pairs = [['kanal', 'gron'], ['strom', 'manet'], ['vinter', 'dom']]
const calls = [
  'Den sista simmaren ombeds lämna bassängen.',
  'Vi upprepar. Nummer sju, lämna bassängen.',
  'Nummer åtta ombeds hämta nummer sju.',
  'Byggmästaren väntar på er mitt i den stora tävlingsbassängen.',
]
const goals = ['Hitta ut ur simhallen', 'Följ dörrarna tillbaka till stora hallen', 'Hitta byggmästaren']
const games = {
  kanal: ['Simma från ena änden av kanalen till den andra utan att gå upp', 'Femtio meter. Samma tid som sjuan. På hundradelen.'],
  gron: ['Dyk efter de tre guldringarna', 'På insidan av varje ring står samma sak. Alla har samma möjligheter.'],
  strom: ['Följ strömmen genom båda bågarna', 'Du hinner ifatt ditt eget kölvatten.'],
  manet: ['Åk vattenrutschkanan', 'Du hör applåder. Sedan ljudet av någon som river sönder ett papper.'],
  vinter: ['Dyk under den vita hjälmen', 'Under hjälmen sitter en namnlapp. Ditt namn är skrivet ovanpå hans.'],
  dom: ['Ligg stilla på rygg i vattnet i fem sekunder', 'I glaset ser du en man i brun kostym. Han ligger på rygg precis som du.'],
}
export const rings = [[59, -54], [65, -57], [70, -52]]
export const gates = [[96, -56.6], [96, -46]]
export const people = { hall: [21, -34.7], kanal: [22, -84.3] }
const near = (me, x, z, r) => Math.hypot(me.x - x, me.z - z) < r
const exits = 'Gå ut genom en dörr vid bassängerna i stora hallen'

export function lastSwimmer(line) {
  let phase = 0, room = null, met = 0, hold = 0, mask = 0, start = 0, still = 0, rode = false
  const seen = new Set(), won = new Set()
  const actor = { x: 21, z: LANE_Z, sink: 0 }
  const guard = { id: 'guard', label: 'Tala med badvakten', use() {
    line(['Badvakten', ['Spring inte. Vi har just bonat golvet.', 'Ja, solen har gått ner. Nej, det blir ingen rabatt.', 'Tyngdlöshet räknas som ett hjälpmedel vid simprov.'][phase]])
  } }
  const cleaner = { id: 'cleaner', label: 'Tala med städaren', use() {
    line(['Städaren', 'Han byggde allt det här. Ändå måste jag släppa ut honom varje morgon.'])
  } }
  const talk = { id: 'builder', label: 'Tala med byggmästaren', use() {
    if (!met) line(['Byggmästaren', '§ 7. Byggmästare. Framtida roll, affärsman. Vad skrev de på din sida?'])
    else line(['Byggmästaren', 'Jag drunknade här i morse. Ändå måste jag stiga upp och ta emot priset igen. Håll mig kvar den här gången.'])
    met++
  } }
  const take = { id: 'take', label: 'Ta tag i byggmästaren', use() { met = 3 } }
  function visit(id) {
    room = id
    start = still = 0; rode = false
    if (id === 'hall') {
      if (!seen.has(id)) line(['Högtalaren', calls[0]])
      else if (pairs[phase]?.every(k => seen.has(k))) line(['Högtalaren', calls[++phase]])
    } else if (games[id] && !won.has(id)) line(['Frivilligt', games[id][0]])
    seen.add(id)
  }
  function tick(dt, me, input, sliding) {
    const pool = me.pool?.id
    if (phase === 3 && room === 'hall') {
      // Mirror the journalist across the middle of the pool, then stay within arm's reach.
      actor.x = 21 + Math.max(-18, Math.min(18, 21 - me.x))
      if (met === 3) {
        if (pool !== 'tavling' || !near(me, actor.x, actor.z, 3)) met = 2
        hold = met === 3 && input.crouch && me.under ? hold + dt : 0
        actor.sink = Math.min(1, hold / 3)
        if (hold >= 3) {
          phase = 4
          line(['Högtalaren', 'Nummer sju är avförd. Nummer åtta, stig upp och ta emot ert pris.'])
        }
      }
      return
    }
    if (!games[room] || won.has(room)) return
    let win = false
    if (room === 'kanal') {
      if (pool !== 'kanal') start = 0
      else {
        const end = me.x < 1 ? -1 : me.x > 43 ? 1 : 0
        if (!start) start = end
        win = !!start && end === -start
      }
    } else if (room === 'dom') {
      still = liesBack(me, input) ? still + dt : 0
      win = still >= 5
    } else if (room === 'manet') {
      if (sliding) rode = true
      win = rode && !sliding && pool === 'manet'
    } else if (room === 'vinter') win = pool === room && me.under && near(me, -30, -78, 2)
    else if (pool === room && (room === 'strom' || me.under)) {
      const points = room === 'strom' ? gates : rings, offset = room === 'strom' ? 3 : 0
      for (let i = 0; i < points.length; i++) {
        const bit = 1 << (offset + i)
        if (!(mask & bit) && near(me, points[i][0], points[i][1], 1.6)) {
          mask |= bit
          const all = (1 << points.length) - 1
          win = ((mask >> offset) & all) === all
          if (!win) line(['', room === 'strom' ? 'En båge kvar.' : 'Du fick upp en ring.'])
        }
      }
    }
    if (win) { won.add(room); line(['', games[room][1]]) }
  }
  return {
    actor, visit, tick,
    get tod() { return phase === 1 ? EVENING_T : phase === 2 || phase === 3 ? NIGHT_T : null },
    get phase() { return phase }, get mask() { return mask },
    get done() { return phase === 4 },
    get goal() {
      if (phase === 4) return exits
      if (phase < 3) return goals[phase]
      if (room !== 'hall') return 'Gå tillbaka till stora hallen'
      if (met === 3) return 'Håll ner C under vattnet för att dränka byggmästaren (' + Math.min(3, Math.floor(hold)) + '/3 s)'
      return met ? 'Simma intill byggmästaren i bana fyra' : 'Simma till byggmästaren mitt i tävlingsbassängen'
    },
    next(pick) {
      if (phase >= 3) return 'hall'
      const choices = pairs[phase].filter(id => !seen.has(id))
      return choices.length ? pick(choices) : 'hall'
    },
    spot(me) {
      if (phase === 3 && room === 'hall' && me.pool?.id === 'tavling' && near(me, actor.x, actor.z, 2.7)) return met < 2 ? talk : met === 2 ? take : null
      const at = people[room]
      if (at && (room !== 'hall' || phase < 3) && near(me, at[0], at[1], 2.5)) return room === 'hall' ? guard : cleaner
    },
    keep: () => ({ phase, met, mask, seen: [...seen], won: [...won] }),
    back(id, k) {
      room = id; hold = start = still = actor.sink = 0; rode = false
      phase = [0, 1, 2, 3, 4].includes(k?.phase) ? k.phase : 0
      met = [1, 2, 3].includes(k?.met) ? k.met : 0; mask = k?.mask & 31
      seen.clear(); won.clear()
      if (Array.isArray(k?.seen)) for (const key of k.seen) if (key === 'hall' || games[key]) seen.add(key)
      if (Array.isArray(k?.won)) for (const key of k.won) if (games[key]) won.add(key)
    },
  }
}
