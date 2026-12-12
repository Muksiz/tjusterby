import { rng } from '../intro/lib/rand.js'
import { cuts, beat } from './film.js'

const tau = 2 * Math.PI
const cue = Object.fromEntries(cuts.map((c) => [c.id, c.start]))

// Envelope follower at 50 Hz. Look ahead one block so a quiet passage can start
// without bringing a prop sound up over the performance. Retain the original fade.
export function headroom(l, r, rate, scored) {
  const step = Math.round(rate / 50)
  const levels = new Float32Array(Math.ceil(l.length / step) + 1)
  for (let i = 0; i < levels.length - 1; i++) {
    let energy = 0
    for (let k = i * step; k < Math.min(l.length, (i + 1) * step); k++) energy += l[k] * l[k] + r[k] * r[k]
    const level = Math.sqrt(energy / (2 * step))
    levels[i] = scored ? Math.min(0.93, level * 5.2) : 0.7
  }
  const smooth = levels.map((_, i) => {
    let total = 0
    for (let j = -5; j <= 5; j++) total += (levels[i + j] ?? 0) * (6 - Math.abs(j))
    return total / 36
  })
  return (k) => {
    const t = k / step,
      i = Math.floor(t),
      f = t - i
    return (1 - f) * smooth[i] + f * smooth[i + 1]
  }
}

// All cues run from the same clock as the picture. Panning is equal power.
// Each generator gets its own filter state, measured in seconds from attack.
export function mixFoley(l, r, rate, scored) {
  const level = headroom(l, r, rate, scored)
  const random = rng(71)
  const white = () => 2 * random() - 1
  function sound(id, offset, seconds, gain, pan, generate) {
    const start = Math.round((cue[id] + offset) * rate)
    const frames = Math.min(Math.round(seconds * rate), l.length - start)
    const a = Math.cos(((pan + 1) * Math.PI) / 4) * gain
    const b = Math.sin(((pan + 1) * Math.PI) / 4) * gain
    for (let j = 0; j < frames; j++) {
      const t = j / rate,
        u = j / frames
      const frame = start + j
      const v = generate(t, u) * level(frame) * Math.min(1, t * 500, (frames - j) / (rate * 0.012))
      l[frame] += a * v
      r[frame] += b * v
    }
  }
  function tone(id, offset, len, from, to, gain, pan = 0) {
    sound(id, offset, len, gain, pan, (t, u) => {
      const phase = tau * t * (from + 0.5 * u * (to - from))
      return Math.min(1, u * 19, (1 - u) * 7) * Math.sin(phase)
    })
  }
  function impact(id, offset, frequency, gain, pan = 0) {
    let last = 0
    sound(id, offset, 0.266, gain, pan, (t) => {
      const wood = Math.sin(tau * frequency * t * (1 + 0.144 * Math.exp(-32 * t)))
      const knock = 0.42 * Math.sin(tau * t * frequency * 1.613)
      last += 0.362 * (white() - last)
      return Math.exp(-t * 24) * (wood + knock + last)
    })
  }
  function hiss(id, offset, len, gain, pan, low, high) {
    const lp = 1 - Math.exp((-tau * high) / rate)
    const hp = 1 - Math.exp((-tau * low) / rate)
    let mid = 0,
      bass = 0
    sound(id, offset, len, gain, pan, (_t, u) => {
      mid += lp * (white() - mid)
      bass += hp * (mid - bass)
      return (mid - bass) * Math.sin(Math.PI * u) ** 0.64
    })
  }
  function splash(id, offset, pan) {
    impact(id, offset, 76, 0.12, pan)
    hiss(id, offset, 0.78, 0.26, pan, 120, 1760)
    hiss(id, offset + 0.09, 0.392, 0.063, pan + 0.22, 2117, 5943)
    for (let i = 0; i < 8; i++) {
      const pitch = 572 + random() * 1499
      tone(id, offset + 0.239 + random() * 0.46, 0.036, pitch, pitch * 1.47, 0.016, pan)
    }
  }
  function engine(id, offset, length, from, to, pan) {
    let phase = 0,
      rumble = 0
    sound(id, offset, length, 0.063, pan, (t, u) => {
      const f = from + (to - from) * (1 - (1 - u) ** 3)
      phase += (tau * f * (1 + 0.032 * Math.sin(24 * t) + 0.012 * Math.sin(41 * t))) / rate
      rumble += 0.041 * (white() - rumble)
      const exhaust = Math.sin(phase) + 0.489 * Math.sin(2 * phase) + 0.149 * Math.sin(3 * phase)
      return Math.min(1, u * 12, (1 - u) * 5) * (exhaust + rumble)
    })
  }
  // A music-box note: a sine with a bright partial that dies first.
  function chime(id, offset, f, gain, pan = 0) {
    sound(id, offset, 1.9, gain, pan, (t) => {
      const partial = 0.34 * Math.exp(-9 * t) * Math.sin(tau * f * 3.01 * t)
      return Math.exp(-2.6 * t) * (Math.sin(tau * f * t) + partial)
    })
  }
  // Music-box runs on the black keys, which sit inside the song's harmony.
  const scale = [740, 831, 932, 1109, 1245, 1480, 1661, 1865]
  function sparkle(id, offset, n = 5, gain = 0.03, pan = 0) {
    for (let i = 0; i < n; i++) chime(id, offset + (i * beat) / 4, scale[i % 8], gain, pan + 0.3 * Math.sin(i * 2))
  }
  function pop(id, offset, gain = 0.09, pan = 0) {
    tone(id, offset, 0.07, 300, 1150, gain, pan)
    hiss(id, offset + 0.02, 0.3, gain * 0.8, pan, 1500, 8000)
  }
  // A fly. The pitch follows how fast it comes closer.
  function buzz(id, offset, length, gain, from, to, pan) {
    let phase = 0
    sound(id, offset, length, gain, pan, (t, u) => {
      phase += (tau * (from + (to - from) * u + 9 * Math.sin(t * 17) + 5 * Math.sin(t * 41))) / rate
      const wing = Math.sin(phase) + 0.6 * Math.sin(2 * phase) + 0.42 * Math.sin(3 * phase) + 0.2 * Math.sin(5 * phase)
      return Math.min(1, t * 30, (1 - u) * 9) * (0.3 + 0.7 * u) * wing
    })
  }
  buzz('chamber', 4.9, 1.88, 0.075, 178, 214, 0.3)
  buzz('seal', 0.597 * 4.07, 1.07, 0.06, 226, 170, 0.2)
  hiss('letters', 0.02, 1.25, 0.12, 0.1, 900, 4200)
  impact('letters', 1.3, 210, 0.04)
  hiss('embers', 0, 2.658, 0.128, -0.11, 4719, 9841)
  tone('embers', 2.338, 0.652, 117, 32, 0.214)
  // Tractors idle; each switch clicks.
  for (const [pan, f] of [
    [-0.5, 38],
    [0.4, 43],
  ])
    engine('blockade', 0.05, 3.95, f, f, pan)
  for (let i = 0; i < 8; i++) impact('blockade', (0.12 + 0.09 * i) * 4.07, 900 + 60 * (i % 3), 0.04, 0.6 * Math.sin(i * 3))
  hiss('cutting', 0.3, 1.2, 0.18, 0.22, 323, 2366)
  impact('cutting', 2.95, 71, 0.091, 0.31)
  engine('tailback', 0.01, 2.421, 61, 46, 0.57)
  splash('skyfish', 0.4, 0.3)
  hiss('skyfish', 1.2, 4.8, 0.06, -0.2, 90, 700)
  for (const t of [0.4, 1.3, 1.9, 3.1, 3.7])
    tone('poolrooms', t, 0.07, 1400 + 300 * Math.sin(t * 9), 720, 0.04, Math.sin(t * 5) * 0.7)
  hiss('drift', 0.077, 3.519, 0.081, 0.43, 99, 1486)
  hiss('convoy', 1.773, 2.23, 0.109, 0.318, 148, 2296)
  hiss('sauna', 0.193, 1.941, 0.058, -0.525, 4521, 8841)
  for (let i = 0; i < 11; i++) impact('tumble', 1.1 + i * 0.24, 96 + 34 * Math.sin(i * 3), 0.1, 0.5 - i * 0.08)
  for (let i = 0; i < 9; i++) impact('tumble', 5.1 + i * 0.3, 120 + 40 * Math.sin(i * 2), 0.11, -0.3 + i * 0.05)
  tone('tumble', 3.1, 1.2, 420, 1180, 0.04, 0.2)
  impact('tumble', 4.6, 1650, 0.07, 0.4)
  tone('spiral', 0.1, 5.1, 1250, 330, 0.035)
  hiss('garage', 1.157, 1.048, 0.088, -0.347, 2096, 7858)
  for (let i = 0; i < 21; i++) tone('garage', 2.2 + i * 0.19, 0.097, 2647 + 72 * i, 2941, 0.022, 0.7 * Math.cos(i))
  impact('garage', 6.509, 1793, 0.065, 0.037)
  // Under water everything is low and round, with bubbles on top.
  for (const id of ['reef', 'city']) {
    hiss(id, 0, id === 'reef' ? 9.7 : 5.7, 0.09, 0, 60, 420)
    for (let i = 0; i < (id === 'reef' ? 26 : 14); i++) {
      const f = 420 + 260 * Math.sin(i * 2.7)
      tone(id, 0.2 + i * 0.36 + 0.09 * Math.sin(i * 5), 0.09, f, f * 1.9, 0.035, 0.7 * Math.sin(i * 2))
    }
  }
  splash('reef', 0.02, 0.1)
  engine('garage', 9.687, 1.158, 28, 92, 0.373)
  for (const u of [0.13, 0.385, 0.64]) impact('seal', u * 4.07, 96, 0.16, 0.1)
  for (const id of ['carpark', 'station', 'rink', 'city']) hiss(id, 0, 5.3, 0.03, 0, 80, 520)
  for (let i = 0; i < 9; i++) impact('station', 0.3 + i * 0.55, 310, 0.03, 0.3)
  engine('googol', 0.02, 9.4, 58, 46, 0.1)
  hiss('googol', 2.6, 4.6, 0.05, -0.5, 120, 1400)
  hiss('racks', 0, 5.42, 0.054, 0.36, 449, 3841)
  hiss('lastbus', 3.728, 0.922, 0.19, 0.28, 626, 3713)
  impact('kettle', 3.9, 733, 0.103, 0.42)
  hiss('elk', 1.79, 1.032, 0.121, -0.31, 583, 3689)
  for (const f of [523, 659, 784]) tone('tide', 0.389, 1.39, f, f * 0.983, 0.034, 0.137)
  hiss('tide', 0.212, 4.9, 0.1, 0.3, 120, 1900)
  engine('skytrain', 0.3, 7.2, 55, 41, 0.1)
  for (let i = 0; i < 10; i++) impact('skytrain', 3 + i * 0.244, i % 2 ? 78 : 94, 0.06, 0.2)
  hiss('bales', 0.3, 4.6, 0.07, 0.4, 170, 1500)
  for (const [id, at0, n] of [
    ['lobster', 0.3, 5],
    ['sunflowers', 0.4, 8],
    ['skyfish', 1, 6],
    ['poolrooms', 1.2, 6],
    ['drift', 5.4, 8],
    ['sauna', 0.8, 6],
    ['garage', 9.5, 5],
    ['chamber', 0.6, 8],
    ['feast', 0.2, 8],
    ['maquette', 0.8, 6],
    ['cumulus', 0.6, 8],
    ['racks', 0.4, 8],
    ['pulse', 6.8, 8],
    ['reef', 1.2, 8],
    ['spiral', 0.3, 8],
    ['facade', 0.2, 8],
    ['lampposts', 0.3, 8],
    ['broadcast', 0.1, 6],
    ['cake', 0.2, 8],
    ['doors', 0.6, 8],
    ['tide', 3.4, 6],
    ['skytrain', 5.2, 8],
    ['ballroom', 0.2, 8],
    ['midnight', 3.5, 8],
  ])
    sparkle(id, at0, n)
  for (const [id, at0] of [
    ['cake', 0.1],
    ['garage', 9.4],
  ])
    pop(id, at0)
  for (let i = 0; i < 9; i++) {
    const time = 0.05 + i * 0.076 * 11
    impact('midnight', time, 52, 0.11, 0.5 * Math.sin(i * 7))
    hiss('midnight', time, 0.9, 0.07, 0.5 * Math.sin(i * 7), 131, 1900)
  }
  for (let k = 0; k < l.length; k++) {
    const peak = Math.max(Math.abs(l[k]), Math.abs(r[k]))
    if (peak > 0.962) {
      const g = 0.962 / peak
      l[k] *= g
      r[k] *= g
    }
  }
}
