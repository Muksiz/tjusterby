// A sketch of the sound, all of it synthesised, on the film's own clock: enough to judge the cut by. No music yet.
import { wav } from '../intro/audio.js'
import { rng } from '../intro/lib/rand.js'
import { CARDS, cuts, duration, flares } from './film.js'
import { BEATS } from './sets/glaset.js'
import { CHANGE as FOREST } from './sets/ringen.js'
import { FEET, IN } from './sets/pelarsalen.js'
import { CHANGE as STRAIT } from './sets/stugan.js'
import { FIRST, SECOND, burning } from './sets/kontrollrummet.js'
import { UP } from './sets/spegelytan.js'
import { OUT } from './sets/bryggan.js'
import { BLINKS } from './sets/vantrummet.js'
import { LINES, PACE, START } from './sets/gemet.js'
import { DOORS, STOP, floorAt } from './sets/hissen.js'

const rate = 48000
const start = (id) => cuts.find((c) => c.id === id).start
const end = (id) => cuts.find((c) => c.id === id).end

export async function audio() {
  const ctx = new OfflineAudioContext(2, Math.ceil(duration * rate), rate), rand = rng(12)
  const out = ctx.createDynamicsCompressor()
  out.threshold.value = -16
  out.ratio.value = 3
  // (room over the loudest beats)
  const master = ctx.createGain()
  master.gain.value = 0.75
  out.connect(master).connect(ctx.destination)
  const hiss = ctx.createBuffer(1, 5 * rate, rate), raw = hiss.getChannelData(0)
  for (let i = 0; i < raw.length; i++) raw[i] = rand() * 2 - 1
  // a big tiled room, and a small wooden one
  const room = (seconds, bright) => {
    const b = ctx.createBuffer(2, seconds * rate, rate)
    for (let c = 0; c < 2; c++) {
      const d = b.getChannelData(c)
      let low = 0
      for (let i = 0; i < d.length; i++) d[i] = low += ((rand() * 2 - 1) * (1 - i / d.length) ** 3.5 - low) * bright
    }
    const v = ctx.createConvolver()
    v.buffer = b
    v.connect(out)
    return v
  }
  const hall = room(3.6, 0.45), cabin = room(0.5, 0.25)
  const level = (to, v = 0) => {
    const g = ctx.createGain()
    g.gain.value = v
    g.connect(to)
    return g
  }
  // a bed of filtered noise whose level follows `f(seconds into the shot)`
  const bed = (id, type, freq, q, f, to = out) => {
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), g = level(to)
    src.buffer = hiss
    src.loop = true
    Object.assign(filter, { type })
    filter.frequency.value = freq
    filter.Q.value = q
    src.connect(filter).connect(g)
    const a = start(id), b = end(id)
    src.start(a, rand() * 4)
    src.stop(b)
    for (let t = a; t < b; t += 0.04) g.gain.linearRampToValueAtTime(f(t - a) * Math.min(1, (t - a) * 3, (b - t) * 2), t)
  }
  const tap = (t, freq, q, len, gain, to = out, type = 'bandpass') => {
    const src = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), g = level(to)
    src.buffer = hiss
    filter.type = type
    filter.frequency.value = freq
    filter.Q.value = q
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(gain, t + 0.003)
    g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    src.connect(filter).connect(g)
    src.start(t, rand() * 4)
    src.stop(t + len)
  }
  const tone = (t, freq, len, gain, { to = out, type = 'sine', fall = 1, attack = 0.005 } = {}) => {
    const o = ctx.createOscillator(), g = level(to)
    o.type = type
    o.frequency.setValueAtTime(freq, t)
    o.frequency.exponentialRampToValueAtTime(freq * fall, t + len)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(gain, t + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, t + len)
    o.connect(g)
    o.start(t)
    o.stop(t + len)
  }

  // each card: one low note, struck
  cuts.filter((c) => CARDS[c.id]).forEach((c, i) => {
    for (const [k, v] of [[1, 0.2], [2, 0.09], [3.01, 0.05]]) tone(c.start + 0.12, [55, 49, 58.27, 46.25, 43.65, 55][i % 6] * k, 3.2, v, { to: i % 2 ? hall : out, attack: 0.02 })
  })

  // the refinery: the flares' roar, which goes out and comes back, and the pump under it
  const wood = start('ringen')
  const roar = (s, change) => flares(s, change).reduce((a, b) => a + b, 0)
  bed('ringen', 'lowpass', 150, 0.4, (s) => 0.75 * roar(s, FOREST))
  bed('ringen', 'bandpass', 420, 0.5, (s) => 0.13 * roar(s, FOREST))
  bed('ringen', 'highpass', 5200, 0.3, (s) => 0.006 + 0.003 * Math.sin(s * 0.8))
  for (let s = 0.3; s < 11.4; s += 0.91) {
    tone(wood + s, 58, 0.32, 0.34, { fall: 0.6 })
    tone(wood + s + 0.2, 46, 0.25, 0.17, { fall: 0.6 })
  }
  tone(wood + FOREST + 0.9, 62, 1.5, 0.75, { fall: 0.4, attack: 0.03 })
  tap(wood + FOREST + 0.9, 260, 0.4, 1.3, 0.8)

  // the simhall: air, lapping water, wet feet, somebody going in
  const bath = start('pelarsalen')
  bed('pelarsalen', 'bandpass', 240, 0.5, () => 0.05)
  bed('pelarsalen', 'bandpass', 900, 1.2, (s) => 0.02 + 0.018 * Math.sin(s * 2.3) * Math.sin(s * 0.9), hall)
  for (const { t } of FEET) {
    tap(bath + t, 1300, 0.9, 0.09, 0.4)
    tap(bath + t, 700, 0.8, 0.14, 0.24, hall)
  }
  for (let i = 0; i < 34; i++) {
    const s = IN - 0.5 + i * 0.14 + 0.05 * rand()
    tone(bath + s, 260 + 420 * rand(), 0.1, 0.05 / (1 + i * 0.09), { to: hall, fall: 1.7 })
  }
  for (const [s, f] of [[0.8, 392], [2.9, 493.9], [5.3, 587.3], [7.6, 440]]) tone(bath + s, f, 3.4, 0.035, { to: hall, attack: 0.5 })

  // the cabin: the clock, the fire, the chair, the tape playing to itself
  const home = start('stugan')
  for (let i = 0; i < 11; i++) {
    tap(home + 0.4 + i, i % 2 ? 2300 : 1900, 6, 0.05, 0.5, cabin)
    tap(home + 0.4 + i, i % 2 ? 2300 : 1900, 6, 0.04, 0.12)
  }
  for (let i = 0; i < 70; i++) tap(home + rand() * 10.6, 1200 + rand() * 3200, 1.5, 0.012 + 0.03 * rand(), 0.05 + 0.2 * rand() ** 3)
  bed('stugan', 'lowpass', 210, 0.4, () => 0.1)
  bed('stugan', 'lowpass', 90, 0.4, (s) => 0.16 * roar(s, STRAIT))
  bed('stugan', 'highpass', 4200, 0.4, () => 0.007)
  for (let s = 0.5; s < 10.5; s += Math.PI / 2.9) tone(home + s, 175 + 30 * rand(), 0.26, 0.028 * Math.exp(-s * 0.1), { type: 'sawtooth', to: cabin, fall: 0.82, attack: 0.09 })
  const radio = ctx.createBiquadFilter()
  radio.type = 'bandpass'
  radio.frequency.value = 1100
  radio.Q.value = 0.9
  radio.connect(level(out, 0.6))
  const tune = [330, 392, 440, 392, 330, 294, 330, 262, 294, 330, 392, 330, 294, 262]
  tune.forEach((f, i) => tone(home + 0.9 + i * 0.7, f, 1.3, 0.11, { to: radio, type: 'triangle', attack: 0.03 }))

  // the data center: hum, clips ringing as they land, the letters, and the screen going off
  const deep = start('gemet')
  bed('gemet', 'bandpass', 170, 0.6, () => 0.1)
  for (const [f, g] of [[50, 0.055], [100, 0.04], [150.4, 0.014]]) tone(deep, f, 12.4, g, { attack: 1.2 })
  for (let i = 0; i < 330; i++) tone(deep + rand() * 12, 3400 + 5200 * rand(), 0.05 + 0.13 * rand(), 0.0035 + 0.007 * rand() ** 2, { to: hall })
  let n = 0
  LINES.slice(2).forEach((line) => {
    for (const _ of line) {
      tap(deep + START + n++ / PACE, 2900, 4, 0.025, 0.3)
      tone(deep + START + n / PACE, 880, 0.035, 0.028, { type: 'square' })
    }
    n += 5
  })
  const off = end('gemet') - 0.95
  tap(off, 1800, 1, 0.05, 0.7)
  tone(off, 9800, 0.5, 0.05, { fall: 0.12 })
  tone(off, 90, 0.5, 0.35, { fall: 0.5 })

  // the glass: the pump far down, and the glass that answers
  const glass = start('glaset')
  BEATS.forEach((s, i) => {
    tone(glass + s, 52, 0.7, 0.8, { fall: 0.55 })
    tone(glass + s + 0.16, 41, 0.6, 0.4, { fall: 0.6 })
    for (const [k, v] of [[1, 0.03], [2.76, 0.014], [5.4, 0.007]]) tone(glass + s + 0.02, 1180 * k * (1 + 0.012 * i), 1.6, v, { to: hall })
  })
  bed('glaset', 'lowpass', 120, 0.4, (s) => 0.12 + 0.03 * s)

  // the control room: its hum, the pen, the flares, and then the bells
  const watch = start('kontrollrummet'), dead = SECOND + 0.1
  bed('kontrollrummet', 'lowpass', 160, 0.4, (s) => 0.35 * burning(s).reduce((a, b) => a + b, 0))
  for (const [f, v] of [[50, 0.08], [100, 0.05], [200, 0.012]]) tone(watch, f, dead, v, { attack: 0.3 })
  for (let s = 0.15; s < 3.2; s += 0.075) if (rand() < 0.75) tap(watch + s, 3800 + 1600 * rand(), 1.6, 0.06, 0.05 + 0.05 * rand())
  for (const s of [FIRST, SECOND]) tone(watch + s - 0.2, 70, 1, 0.5, { fall: 0.4 })
  tap(watch + dead, 900, 2, 0.12, 0.9)
  for (let i = 0; i < 60; i++) tap(watch + dead + 0.35 + 0.9 * rand(), 2600 + 900 * rand(), 5, 0.03, 0.18)
  for (let s = dead + 0.55; s < 6.3; s += 0.29) for (const f of [620, 933]) tone(watch + s, f, 0.22, 0.05, { type: 'square', to: s % 0.58 < 0.29 ? hall : cabin })

  // the lecture hall: a room that holds its breath, and cloth, row after row
  const aula = start('aulan')
  bed('aulan', 'bandpass', 210, 0.5, () => 0.08)
  tone(aula, 60, 6.6, 0.05, { attack: 1 })
  for (let j = 0; j < 9; j++) {
    tap(aula + 0.85 + j * 0.36, 1500 - j * 60, 0.6, 0.34, 0.26, hall)
    tap(aula + 0.95 + j * 0.36, 420, 1.2, 0.16, 0.3)
  }
  for (const [k, v] of [[1, 0.09], [1.189, 0.06], [1.498, 0.05]]) tone(aula + 4.6, 110 * k, 2.1, v, { to: hall, attack: 0.9, type: 'triangle' })

  // under the water, dull and near; then out in the other room
  const deepWater = start('spegelytan')
  bed('spegelytan', 'lowpass', 190, 0.5, (s) => (s < UP ? 0.5 : 0.02))
  bed('spegelytan', 'bandpass', 1000, 0.9, (s) => (s < UP ? 0 : 0.03 + 0.02 * Math.sin(s * 2.7)), hall)
  for (let i = 0; i < 46; i++) tone(deepWater + 0.2 + rand() * 4, 180 + 420 * rand(), 0.09 + 0.08 * rand(), 0.05 + 0.05 * rand(), { fall: 1.9 })
  tap(deepWater + UP - 0.05, 1500, 0.4, 0.7, 0.9)
  tap(deepWater + UP, 700, 0.4, 1.6, 0.5, hall)
  for (const [s, f] of [[4.9, 293.7], [5.6, 349.2], [6.3, 440]]) tone(deepWater + s, f, 3, 0.05, { to: hall, attack: 0.3 })

  // the river: water going round, and three notes that go with the light
  const river = start('strommen')
  bed('strommen', 'bandpass', 520, 0.6, (s) => 0.07 + 0.02 * Math.sin(s * 1.7), hall)
  bed('strommen', 'bandpass', 1500, 1, (s) => 0.022 + 0.014 * Math.sin(s * 3.1) * Math.sin(s * 1.3))
  for (const [s, f] of [[0.3, 523.3], [1.4, 659.3], [2.6, 587.3], [3.7, 440], [4.8, 392], [5.7, 293.7]]) tone(river + s, f, 2.8, 0.045, { to: hall, attack: 0.12 })

  // the attic: boards, the cradle's runners, somebody else's steps
  const attic = start('vinden')
  bed('vinden', 'bandpass', 330, 0.7, (s) => 0.05 + 0.03 * Math.sin(s * 0.9))
  for (let s = 0.4; s < 6.6; s += Math.PI / 2.5) tone(attic + s, 130 + 20 * rand(), 0.34, 0.05, { type: 'sawtooth', to: cabin, fall: 0.8, attack: 0.12 })
  for (const s of [3.6, 4.25, 4.85, 5.4]) {
    tone(attic + s, 85, 0.22, 0.34, { fall: 0.6 })
    tap(attic + s + 0.05, 600, 3, 0.18, 0.14, cabin)
  }
  tone(attic + 5.3, 1900, 1.6, 0.03, { attack: 0.8, to: hall })
  tone(attic + 5.3, 55, 1.6, 0.4, { attack: 0.9 })

  // the jetty: water under boards, a bird, the boat's side against the pile, the lamp
  const dawn = start('bryggan')
  bed('bryggan', 'bandpass', 640, 0.8, (s) => 0.035 + 0.03 * Math.max(0, Math.sin(s * 2.2)) ** 2)
  for (let i = 0; i < 16; i++) tone(dawn + 0.2 + rand() * 6, 300 + 260 * rand(), 0.12, 0.03, { to: cabin, fall: 1.5 })
  for (const s of [1.2, 1.55, 3.9]) for (let k = 0; k < 3; k++) tone(dawn + s + k * 0.09, 1900 - k * 170, 0.08, 0.022, { to: hall })
  tone(dawn + 5.6, 120, 0.3, 0.35, { fall: 0.7 })
  tap(dawn + 5.6, 480, 2, 0.16, 0.25, cabin)
  tap(dawn + OUT, 2400, 3, 0.03, 0.3, hall)

  // the waiting room: the tubes' hum, which stops, and many small feet of steel
  const wait = start('vantrummet')
  const off1 = (s) => BLINKS.some(([t, d]) => s >= t && s < t + d)
  bed('vantrummet', 'bandpass', 120, 6, (s) => (off1(s) ? 0 : 0.5))
  bed('vantrummet', 'bandpass', 2400, 9, (s) => (off1(s) ? 0 : 0.035))
  for (const [t, d] of BLINKS) {
    tap(wait + t, 3200, 3, 0.04, 0.5)
    tap(wait + t + d, 4200, 4, 0.05, 0.4)
  }
  for (const t of [2.56, 4.66]) for (let i = 0; i < 26; i++) tap(wait + t + 0.24 * rand(), 900 + 1500 * rand(), 5, 0.06, 0.35, i % 2 ? hall : cabin)
  for (const t of [2.95, 5.1]) for (const [k, f] of [[0, 659.3], [0.26, 523.3]]) tone(wait + t + k, f, 0.9, 0.09, { to: hall })

  // the village indoors: birdsong off a loop, a cow, the moon's transformer
  const copy = start('minnet')
  bed('minnet', 'bandpass', 170, 0.6, (s) => 0.03 + 0.012 * s, hall)
  for (let r = 0; r < 4; r++) for (const [k, f] of [[0.2, 2600], [0.32, 3100], [0.44, 2600], [0.9, 2300], [1, 2900]]) tone(copy + r * 1.7 + k, f, 0.1, 0.03, { fall: 1.15 })
  for (const s of [1.6, 3.3, 5]) tone(copy + s, 150, 0.95, 0.09, { type: 'sawtooth', to: cabin, fall: 0.72, attack: 0.16 })
  for (const [f, v] of [[100, 0.035], [200, 0.02], [300, 0.012]]) tone(copy + 2, f, 5, v, { attack: 2.6, type: 'triangle' })

  // the lift: a tick for each floor, a fall, a bell, and what is behind the doors
  const lift = start('hissen')
  let floor = floorAt(0), at = -1
  for (let s = 0; s < STOP; s += 1 / 120) {
    const f = floorAt(s)
    if (f !== floor && s - at > 0.035) {
      tone(lift + s, 1250, 0.05, 0.07, { type: 'square' })
      at = s
    }
    floor = f
  }
  bed('hissen', 'lowpass', 260, 0.6, (s) => (s < STOP ? 0.1 + 0.5 * (Math.max(0, s - 1) / 2) ** 2 : 0.03))
  bed('hissen', 'bandpass', 1500, 1, (s) => (s < STOP ? 0.12 * (Math.max(0, s - 1.3) / 1.7) ** 2 : 0))
  tone(lift + 1.2, 110, 1.85, 0.12, { type: 'sawtooth', fall: 3.2, attack: 1.2 })
  tone(lift + STOP, 48, 0.9, 0.95, { fall: 0.5 })
  tap(lift + STOP, 300, 0.5, 0.4, 0.8)
  DOORS.forEach(([a, b], i) => {
    tone(lift + a - 0.06, 1318, 1.3, 0.12, { to: hall })
    tap(lift + a, 520, 0.8, 0.26, 0.4)
    if (i < 4) tap(lift + b - 0.18, 420, 0.8, 0.2, 0.5)
  })
  const [fire, water, room4, clips] = DOORS.map(([a]) => lift + a)
  tap(fire, 150, 0.4, 0.85, 1.4)
  tap(water, 900, 0.7, 0.8, 0.45, hall)
  for (const s of [0.1, 0.6]) tap(room4 + s, 2100, 6, 0.05, 0.7, cabin)
  for (let i = 0; i < 40; i++) tone(clips + 0.7 * rand(), 3400 + 5200 * rand(), 0.1, 0.012, { to: hall })
  for (const [k, v] of [[1, 0.09], [1.5, 0.07], [2, 0.06], [3, 0.03]]) tone(lift + DOORS[4][0], 146.8 * k, 3.4, v, { attack: 1.4, to: hall })
  return wav(await ctx.startRendering())
}
