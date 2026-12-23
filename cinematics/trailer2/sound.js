// A sketch of the sound, all of it synthesised, on the film's own clock: enough to judge the cut by. No music yet.
import { wav } from '../intro/audio.js'
import { rng } from '../intro/lib/rand.js'
import { CARDS, cuts, duration, flares } from './film.js'
import { CHANGE as FOREST } from './sets/ringen.js'
import { FEET, IN } from './sets/pelarsalen.js'
import { CHANGE as STRAIT } from './sets/stugan.js'
import { LINES, PACE, START } from './sets/gemet.js'

const rate = 48000
const start = (id) => cuts.find((c) => c.id === id).start
const end = (id) => cuts.find((c) => c.id === id).end

export async function audio() {
  const ctx = new OfflineAudioContext(2, Math.ceil(duration * rate), rate), rand = rng(12)
  const out = ctx.createDynamicsCompressor()
  out.threshold.value = -16
  out.ratio.value = 3
  out.connect(ctx.destination)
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
    for (const [k, v] of [[1, 0.2], [2, 0.09], [3.01, 0.05]]) tone(c.start + 0.12, [55, 49, 58.27, 46.25, 43.65, 55][i] * k, 3.2, v, { to: i % 2 ? hall : out, attack: 0.02 })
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
  return wav(await ctx.startRendering())
}
