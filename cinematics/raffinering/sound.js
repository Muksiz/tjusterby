// The film's own music and noises, all made here: no recording, so nobody to ask. A cheerful tune as in the school films of
// the 1970s (electric piano, bass, a whistle and brushes), 120 beats a minute, that rises a step for every floor of the tower and
// runs out of petrol with the car.
import { wav } from '../arkivet-lib/sound.js'
import { duration, finis, floors } from './plan.js'
import { random } from './studio.js'

const RATE = 48000, hz = midi => 440 * 2 ** ((midi - 69) / 12)
export async function soundtrack() {
  const x = new OfflineAudioContext(2, duration * RATE, RATE), rnd = random(1975)
  const out = x.createDynamicsCompressor(), master = x.createGain()
  Object.assign(out.threshold, { value: -14 }); out.ratio.value = 3
  master.gain.value = 0.82
  master.gain.setValueAtTime(0.82, duration - 0.35)
  master.gain.linearRampToValueAtTime(0, duration - 0.01)
  out.connect(master).connect(x.destination)
  // a room to be in
  const hall = x.createConvolver(), echo = x.createBuffer(2, RATE * 1.4, RATE)
  for (let c = 0; c < 2; c++) { const d = echo.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = (rnd() * 2 - 1) * Math.exp(-i / RATE / 0.28) }
  hall.buffer = echo
  const wet = x.createGain(); wet.gain.value = 0.32
  hall.connect(wet).connect(out)
  const music = x.createGain(); music.gain.value = 2.1
  music.connect(out); music.connect(hall)
  const noises = x.createGain(); noises.gain.value = 1.9
  noises.connect(out); noises.connect(hall)
  const hiss = x.createBuffer(1, RATE * 3, RATE), h = hiss.getChannelData(0)
  for (let i = 0; i < h.length; i++) h[i] = rnd() * 2 - 1

  const shape = (at, long, peak, attack = 0.005, to = noises, pan = 0) => {
    const g = x.createGain(), p = x.createStereoPanner()
    g.gain.setValueAtTime(0.0001, at)
    g.gain.exponentialRampToValueAtTime(peak, at + attack)
    g.gain.exponentialRampToValueAtTime(0.0001, at + long)
    p.pan.value = pan
    g.connect(p).connect(to)
    return g
  }
  const osc = (at, long, f, to, type = 'sine', f1 = f) => {
    const o = x.createOscillator()
    o.type = type
    o.frequency.setValueAtTime(f, at)
    if (f1 !== f) o.frequency.exponentialRampToValueAtTime(f1, at + long)
    o.connect(to); o.start(at); o.stop(at + long + 0.02)
    return o
  }
  const air = (at, long, peak, f0, f1 = f0, { q = 0.8, kind = 'bandpass', attack = long * 0.4, to = noises, pan = 0 } = {}) => {
    const s = x.createBufferSource(), f = x.createBiquadFilter()
    s.buffer = hiss; s.loop = true
    f.type = kind; f.Q.value = q
    f.frequency.setValueAtTime(f0, at); f.frequency.exponentialRampToValueAtTime(f1, at + long)
    s.connect(f).connect(shape(at, long, peak, attack, to, pan)); s.start(at, rnd() * 2); s.stop(at + long)
  }

  // ----- the band -----
  const piano = (at, m, long = 0.9, loud = 0.12, pan = -0.15) => {
    const v = loud * 1.8
    const f = hz(m), body = shape(at, long, v, 0.006, music, pan), carrier = osc(at, long, f, body), bend = shape(at, long * 0.6, f * 1.3, 0.002, carrier.frequency)
    // (what shape() sends on goes to a panner first, which an audio parameter takes as well)
    osc(at, long * 0.6, f * 2, bend)
    osc(at, long * 0.2, f * 7, shape(at, long * 0.2, v * 0.12, 0.002, music, pan))
  }
  const bass = (at, m, long = 0.42, loud = 0.34) => { const v = loud * 0.6; const g = shape(at, long, v, 0.012, music); osc(at, long, hz(m), g, 'triangle'); osc(at, long, hz(m - 12), shape(at, long, v * 0.5, 0.012, music)) }
  const whistle = (at, m, long = 0.4, loud = 0.1) => {
    const v = loud * 1.6
    const g = shape(at, long + 0.12, v, 0.035, music, 0.2), o = osc(at, long + 0.12, hz(m), g), wob = x.createOscillator(), deep = x.createGain()
    wob.frequency.value = 5.6; deep.gain.setValueAtTime(0, at); deep.gain.linearRampToValueAtTime(hz(m) * 0.012, at + long)
    wob.connect(deep).connect(o.frequency); wob.start(at); wob.stop(at + long + 0.14)
    air(at, long, v * 0.12, hz(m) * 1.5, hz(m) * 1.5, { q: 6, attack: 0.03, to: music, pan: 0.2 })
  }
  const bell = (at, m, long = 1.6, v = 0.15, pan = 0.1) => { osc(at, long, hz(m), shape(at, long, v, 0.003, music, pan)); osc(at, long * 0.3, hz(m) * 4, shape(at, long * 0.3, v * 0.28, 0.002, music, pan)) }
  const brush = (at, v = 0.05, long = 0.09) => air(at, long, v, 6800, 5200, { kind: 'highpass', attack: 0.004, to: music, pan: 0.25 })
  const kick = (at, v = 0.42) => osc(at, 0.16, 118, shape(at, 0.17, v, 0.003, music), 'sine', 44)

  const chords = { C: [48, 64, 67, 71, 74], A: [45, 61, 64, 67, 71], D: [50, 60, 65, 69, 72], G: [43, 59, 65, 69, 74], F: [41, 60, 64, 69, 72], E: [40, 59, 62, 68, 74] }
  const bar = (at, name, { drums = 1, keys = 1, beats = 4 } = {}) => {
    const [root, ...top] = chords[name], step = beats * 2
    ;[0, 3, 4, 7].filter(e => e < step).forEach((e, i) => bass(at + e * 0.25, root + (i === 1 ? 7 : i === 3 ? 10 : 0), 0.4, 0.32 * keys))
    for (const [e, v] of [[1, 0.7], [3, 1], [6, 0.8]]) if (e < step) top.forEach((m, i) => piano(at + e * 0.25 + i * 0.006, m, 0.5, 0.055 * v * keys, -0.3 + i * 0.12))
    if (drums) for (let e = 0; e < step; e++) { brush(at + e * 0.25, (e % 4 === 2 ? 0.11 : 0.035) * drums, e % 4 === 2 ? 0.16 : 0.07); if (e % 4 === 0) kick(at + e * 0.25, 0.34 * drums) }
  }
  const tune = (at, line) => line.forEach(([e, m, l = 1]) => whistle(at + e * 0.25, m, l * 0.25 * 0.92))
  const A1 = [[0, 79], [1, 76], [2, 79], [3, 84, 2], [5, 83], [6, 81], [7, 79]], A2 = [[0, 81, 2], [2, 79], [3, 76, 3], [6, 73], [7, 76]]
  const A3 = [[0, 77], [1, 81], [2, 84], [3, 81, 2], [5, 77], [6, 74], [7, 77]], A4 = [[0, 76, 2], [2, 74], [3, 71, 2], [6, 67], [7, 74]]
  // the title, the ship, the pipe
  bar(0, 'C'); tune(0, A1); bar(2, 'A'); tune(2, A2)
  bar(4, 'D', { drums: 0.5 }); bar(6, 'G', { drums: 0.5 }); tune(6, A4); bar(8, 'C', { drums: 0.5 }); tune(8, A1.slice(0, 4)); bar(10, 'A'); tune(10, A2)
  // the bath
  bar(12, 'D'); tune(12, A3); bar(14, 'G'); tune(14, A4); bar(16, 'C'); tune(16, A1)
  // the furnace: it tightens, and stops
  bar(18, 'E', { drums: 0.6 }); bar(20, 'A', { drums: 0.8 }); bar(22, 'E', { drums: 1 })
  for (let i = 0; i < 24; i++) piano(21 + i * 0.125, 64 + Math.floor(i / 3), 0.2, 0.02 + i * 0.0022, 0.3)
  // the kitchen: next to nothing
  for (const [at, m] of [[24, 48], [24.5, 55], [25, 48], [25.5, 55], [26, 48], [26.5, 43]]) bass(at, m, 0.3, 0.24)
  // the tower: a harp that climbs, and a bell for every floor
  const climb = ['C', 'D', 'E', 'F', 'G', 'C']
  bar(27, 'G', { drums: 0, beats: 2 })
  climb.forEach((c, k) => {
    const at = 28 + k * 1.5
    bass(at, chords[c][0], 1.2, 0.3)
    for (let i = 0; i < 12; i++) piano(at + i * 0.125, chords[c][1 + (i % 4)] + 12 * Math.floor(i / 4), 0.6, 0.045, -0.4 + i * 0.07)
    if (k) for (let i = 0; i < 6; i++) brush(at + i * 0.25, i % 2 ? 0.05 : 0.025)
  })
  floors.forEach((f, i) => { bell(f.at, [60, 67, 72, 76, 84][i], 1.8, 0.17); bell(f.at + 0.08, [64, 71, 76, 79, 88][i], 1.5, 0.09) })
  bar(37, 'C'); tune(37, A1); bar(39, 'G'); tune(39, A4)
  // the cracker: nervous, a held breath, and bang
  for (let i = 0; i < 9; i++) { bass(41 + i * 0.25, 40 + (i % 2), 0.2, 0.26); brush(41 + i * 0.25, 0.05) }
  for (let i = 0; i < 24; i++) piano(43.6 + i * (1.35 / 24), i % 2 ? 76 : 77, 0.1, 0.02 + i * 0.0017, 0.2)
  bar(45, 'F'); tune(45, A3)
  bar(47, 'C'); tune(47, A1); bar(49, 'A'); tune(49, A2); bar(51, 'D'); tune(51, A3); bar(53, 'G', { beats: 3 }); tune(53, A4.slice(0, 4))
  bar(54.5, 'C'); tune(54.5, A1)
  // (out of petrol: the tune sinks and gives up)
  ;[[56.5, 81], [56.75, 79], [57, 76.5], [57.35, 74], [57.75, 70], [58.2, 63]].forEach(([at, m], i) => { whistle(at, m, 0.26 + i * 0.05, 0.1 - i * 0.008); bass(at, 45 - i * 2, 0.3, 0.26 - i * 0.03) })
  ;[48, 60, 64, 67, 72, 76].forEach((m, i) => { piano(finis[0] + i * 0.025, m, 1, 0.1, -0.3 + i * 0.1); bell(finis[0] + i * 0.025, m + 12, 1, 0.03) })
  kick(finis[0], 0.5)

  // ----- the noises -----
  const plop = (at, f = 300, v = 0.3, pan = 0) => osc(at, 0.13, f, shape(at, 0.14, v, 0.006, noises, pan), 'sine', f * 2.7)
  const boing = (at, f = 190, v = 0.18) => osc(at, 0.28, f, shape(at, 0.3, v, 0.008), 'triangle', f * 1.9)
  const thump = (at, v = 0.5, f = 95) => { osc(at, 0.24, f, shape(at, 0.26, v, 0.004), 'sine', 36); air(at, 0.09, v * 0.3, 700, 300, { attack: 0.004 }) }
  const whoosh = (at, long, v = 0.2, up = true) => air(at, long, v, up ? 380 : 2100, up ? 2100 : 420, { q: 1.1 })
  const squeak = (at, long, f, v = 0.03) => osc(at, long, f, shape(at, long, v, long * 0.4), 'sawtooth', f * 1.35)
  const engine = (at, long, f, v, f1 = f) => { const low = x.createBiquadFilter(), g = shape(at, long, v, 0.12); low.frequency.value = 420; low.connect(g); osc(at, long, f, low, 'sawtooth', f1); osc(at, long, f * 1.51, low, 'square', f1 * 1.51) }
  air(3, 6.6, 0.05, 420, 700, { q: 0.5, attack: 2 }) // the sea
  plop(4.25, 170, 0.45); boing(7.02); thump(7.6, 0.25, 160); boing(9.5, 230); whoosh(9.9, 2.3, 0.3); plop(10, 420, 0.2)
  air(12.3, 0.7, 0.36, 2600, 700, { attack: 0.02 }); plop(12.4, 140, 0.5)
  air(12, 6, 0.045, 5200, 4700, { kind: 'highpass', attack: 0.3 })
  for (let i = 0; i < 26; i++) plop(12.9 + i * 0.165 + rnd() * 0.08, 380 + rnd() * 700, 0.05 + rnd() * 0.06, rnd() - 0.5)
  for (let i = 0; i < 18; i++) osc(13.6 + i * 0.2 + rnd() * 0.1, 0.1, 2600 + rnd() * 1500, shape(13.6 + i * 0.2, 0.22, 0.018, 0.12)) // salt in the bowl
  whoosh(17, 1.5, 0.16); squeak(17.6, 0.9, 210); thump(18.9, 0.3)
  air(18, 6.1, 0.24, 210, 330, { q: 0.5, attack: 1 }); for (let i = 0; i < 40; i++) air(18.6 + rnd() * 5.2, 0.03, 0.09, 1500 + rnd() * 2200, 900, { attack: 0.002, pan: rnd() - 0.5 })
  osc(20, 3.9, 700, shape(20, 3.95, 0.035, 3.6), 'sine', 2100); whoosh(23.4, 0.7, 0.3)
  for (let i = 0; i < 9; i++) { const at = 24.05 + i * 0.062; osc(at, 0.07, 1900 + (i % 2) * 320, shape(at, 0.09, 0.06, 0.002)); osc(at, 0.07, 3170, shape(at, 0.08, 0.035, 0.002)) } // the lid
  osc(24.62, 0.9, 1240, shape(24.62, 0.95, 0.07, 0.003)); air(24.6, 2.5, 0.2, 1500, 3800, { attack: 0.8 })
  for (let i = 0; i < 20; i++) plop(24.1 + i * 0.14, 150 + rnd() * 170, 0.1, rnd() - 0.5)
  squeak(27.8, 1.5, 150, 0.035); squeak(28, 1.4, 196, 0.02); thump(29.5, 0.34); air(28, 9, 0.05, 900, 3000, { attack: 5 })
  thump(floors[0].at, 0.6, 80); floors.slice(1).forEach((f, i) => plop(f.at, 260 + i * 90, 0.26))
  whoosh(37, 1.4, 0.12, false)
  boing(40.9, 120, 0.22); plop(41.3, 130, 0.3); whoosh(41.4, 2, 0.2); thump(43.8, 0.85, 85)
  air(41, 6, 0.07, 3300, 2700, { attack: 0.7 })
  thump(45, 0.95, 130); air(45, 0.4, 0.5, 3200, 500, { attack: 0.003 }); [0, 1, 2, 3, 4].forEach(i => { bell(45.04 + i * 0.05, 76 + i * 4, 0.7, 0.07, i / 3 - 0.6); plop(45.6 + i * 0.05, 420 + i * 70, 0.12); plop(46.02 + i * 0.22, 520 - i * 20, 0.17) })
  for (let i = 0; i < 34; i++) osc(47.6 + i * 0.09, 0.07, 1500 + rnd() * 1300, shape(47.6 + i * 0.09, 0.09, 0.028, 0.004, noises, rnd() - 0.5), 'triangle', 2800)
  for (let i = 0; i < 5; i++) { plop(50.9 + i * 0.2, 240 + i * 40, 0.24); osc(50.95 + i * 0.2, 0.2, 620, shape(50.95 + i * 0.2, 0.24, 0.03, 0.003)) } // into the lorry
  engine(51.6, 1.7, 46, 0.24, 62); air(53, 0.3, 0.1, 3000, 1600); air(53.2, 1.2, 0.09, 1100, 1500, { q: 2 }); for (let i = 0; i < 6; i++) osc(53.3 + i * 0.18, 0.06, 1050, shape(53.3 + i * 0.18, 0.08, 0.04, 0.003))
  engine(54.45, 2.7, 60, 0.27, 118); plop(54.35, 420, 0.25)
  ;[57.05, 57.37, 57.69].forEach((at, i) => { thump(at, 0.4 - i * 0.07, 150 - i * 20); engine(at, 0.2, 72 - i * 13, 0.3, 48); air(at, 0.22, 0.24 - i * 0.05, 900, 380, { attack: 0.006 }) })
  air(58.05, 0.8, 0.09, 2300, 700, { attack: 0.04 }); squeak(57.95, 0.18, 900, 0.02)
  const sum = await x.startRendering()
  // (as loud as other films, the few hard knocks rounded off)
  let power = 0
  for (let c = 0; c < 2; c++) for (const v of sum.getChannelData(c)) power += v * v
  const gain = 0.105 / Math.sqrt(power / sum.length / 2)
  for (let c = 0; c < 2; c++) { const d = sum.getChannelData(c); for (let i = 0; i < d.length; i++) d[i] = 0.92 * Math.tanh(d[i] * gain) }
  return wav(sum)
}
