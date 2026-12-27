// The newsreel's sound, rendered offline: a brass band and a sauna humppa of its own, written here, and every noise, all through
// the small speaker of an old projector. Only Africa is a recording (plan.js REFRAIN): it opens up to its full sound as the
// colour comes, and is torn off with it. Without the recording a drum beat of our own keeps the time for the falling drums.
import { random } from '../arkivet-lib/print.js'
import { wav } from '../arkivet-lib/sound.js'
import { AFRICA, LEAD, REFRAIN, beat, cues, cuts, duration } from './plan.js'

const hz = n => 440 * 2 ** ((n - 69) / 12)
// a bar of 2/4: three of them under the title, and seventeen to the end of the board's dinner
const BAR = (cuts.quay - cuts.title) / 3,
  E = BAR / 4
// [note, eighths]; a chord for each bar: its root in the bass, and its two others for the off-beats
const FANFARE = [[[65, 0.5], [65, 0.5], [70, 1], [74, 1], [70, 1]], [[77, 3], [74, 1]], [[72, 1], [74, 1], [75, 1], [69, 1]]]
const MARCH = [
  [[70, 1], [74, 1], [77, 1.5], [74, 0.5]], [[70, 1], [74, 1], [77, 2]], [[79, 1], [77, 1], [75, 1.5], [72, 0.5]], [[69, 1], [72, 1], [75, 2]],
  [[72, 1], [75, 1], [77, 1.5], [75, 0.5]], [[72, 1], [69, 1], [75, 2]], [[74, 1], [77, 1], [82, 1.5], [77, 0.5]], [[74, 1], [75, 1], [74, 2]],
  [[70, 1], [74, 1], [77, 1.5], [74, 0.5]], [[82, 1], [81, 1], [82, 2]], [[79, 1], [75, 1], [79, 1], [82, 1]], [[84, 1], [82, 1], [79, 2]],
  [[77, 1], [82, 1], [77, 1], [74, 1]], [[75, 1], [72, 1], [69, 1], [72, 1]], [[70, 1], [74, 1], [77, 1], [74, 1]], [[70, 2], [82, 1]],
]
const I = [46, 62, 65], V = [41, 63, 69], IV = [39, 63, 67]
const CHORDS = [I, I, V, V, V, V, I, I, I, I, IV, IV, I, V, I, I]
const HUMPPA = [[[74, 1], [77, 1], [74, 1], [70, 1]], [[67, 1], [70, 1], [74, 2]], [[72, 1], [75, 1], [72, 1], [69, 1]], [[66, 1], [69, 1], [72, 2]],
  [[74, 1], [79, 1], [77, 1], [75, 1]], [[75, 1], [72, 1], [67, 1], [72, 1]], [[69, 1], [72, 1], [66, 1], [69, 1]], [[67, 2], [79, 1]]]
const i = [43, 58, 62], D = [38, 60, 66], iv = [36, 60, 63]
const LOW = [i, i, D, D, i, iv, D, i]

export async function soundtrack(song) {
  const ctx = new OfflineAudioContext(2, Math.round(duration * 48000), 48000),
    rnd = random(1975)
  const noise = ctx.createBuffer(1, ctx.sampleRate * 3, ctx.sampleRate)
  noise.getChannelData(0).forEach((_, k, a) => (a[k] = rnd() * 2 - 1))
  const out = ctx.createDynamicsCompressor()
  out.threshold.value = -9
  out.ratio.value = 5
  out.attack.value = 0.004
  out.release.value = 0.16
  out.connect(ctx.destination)
  const node = (to, make, set = {}) => {
    const n = ctx['create' + make]()
    for (const [k, v] of Object.entries(set)) {
      if (n[k] instanceof AudioParam) n[k].value = v
      else n[k] = v
    }
    n.connect(to)
    return n
  }
  const gain = (to, v = 1) => node(to, 'Gain', { gain: v }),
    filter = (to, type, frequency, Q = 0.7) => node(to, 'BiquadFilter', { type, frequency, Q })
  // the projector's speaker: no bass, no treble, and a little too loud for itself
  const curve = Float32Array.from({ length: 1025 }, (_, k) => Math.tanh((k / 512 - 1) * 1.7) / Math.tanh(1.7))
  const horn = filter(filter(gain(out, 0.92), 'lowpass', 4200), 'peaking', 1500, 0.8)
  horn.gain.value = 4
  const speaker = filter(node(horn, 'WaveShaper', { curve }), 'highpass', 190)
  const band = gain(speaker, 0.62),
    fx = gain(speaker, 1),
    wide = gain(out, 0.75)

  // ---------- instruments ----------
  function tone(to, type, f, t, d, v, { a = 0.012, r = 0.05, cut, glide, detune = 0 } = {}) {
    const g = gain(cut ? filter(to, 'lowpass', cut) : to, 0),
      o = node(g, 'Oscillator', { type, detune })
    o.frequency.setValueAtTime(f, t)
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + d)
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(v, t + a)
    g.gain.setValueAtTime(v, Math.max(t + a, t + d - r))
    g.gain.linearRampToValueAtTime(0, Math.max(t + a, t + d - r) + r)
    o.start(t)
    o.stop(t + d + r + 0.02)
    return o
  }
  // struck: it only dies away
  function ping(to, f, t, d, v, type = 'sine', glide) {
    const g = gain(to, 0),
      o = node(g, 'Oscillator', { type })
    o.frequency.setValueAtTime(f, t)
    if (glide) o.frequency.exponentialRampToValueAtTime(glide, t + d)
    g.gain.setValueAtTime(v, t)
    g.gain.exponentialRampToValueAtTime(0.0002, t + d)
    o.start(t)
    o.stop(t + d + 0.01)
  }
  function hiss(to, t, d, v, type, f, { Q = 0.7, a = 0.002, to: end } = {}) {
    const g = gain(to, 0),
      b = filter(g, type, f, Q),
      n = ctx.createBufferSource()
    n.buffer = noise
    n.loop = true
    n.connect(b)
    if (end) {
      b.frequency.setValueAtTime(f, t)
      b.frequency.exponentialRampToValueAtTime(end, t + d)
    }
    g.gain.setValueAtTime(0, t)
    g.gain.linearRampToValueAtTime(v, t + a)
    g.gain.exponentialRampToValueAtTime(0.0002, t + d)
    n.start(t, rnd() * 2)
    n.stop(t + d + 0.02)
  }
  function horns(n, t, d, v) {
    // a lip that opens: the tone starts dull and brightens
    const g = gain(band, 1),
      f = filter(g, 'lowpass', 700, 1.1)
    f.frequency.setValueAtTime(600, t)
    f.frequency.linearRampToValueAtTime(hz(n) * 5, t + 0.05)
    f.frequency.linearRampToValueAtTime(hz(n) * 3.2, t + d)
    for (const [c, k] of [[-7, 1], [6, 1], [0, 0.6]]) tone(f, 'sawtooth', hz(n), t + rnd() * 0.008, d, v * 0.34 * k, { a: 0.022, detune: c })
  }
  const tuba = (n, t, d, v) => (tone(band, 'triangle', hz(n), t, d, v, { a: 0.018 }), tone(band, 'sawtooth', hz(n), t, d, v * 0.35, { cut: 420 }))
  const bass = (t, v) => ping(band, 105, t, 0.2, v, 'sine', 42),
    snare = (t, v) => (hiss(band, t, 0.11, v, 'highpass', 1500), ping(band, 210, t, 0.07, v * 0.5, 'triangle')),
    cymbal = (t, v) => hiss(band, t, 0.9, v, 'highpass', 4000)
  function reeds(n, t, d, v) {
    for (const c of [-13, 0, 12]) tone(band, 'square', hz(n), t, d, v * 0.2, { a: 0.02, cut: 2600, detune: c })
  }
  function bars(lead, melody, chords, from, voice = horns, till = Infinity) {
    melody.forEach((bar, b) => {
      let t = from + b * BAR
      const [root, x, y] = chords[b % chords.length]
      for (const [k, at] of [[0, 0], [1, 2]]) {
        const s = t + at * E
        if (s >= till) continue
        tuba(k && b % 2 ? root - 5 : root, s, E * 1.3, 0.42)
        bass(s, 0.4)
        if (s + E < till) for (const n of [x, y]) voice(n, s + E, E * 0.55, 0.16)
        snare(s + E, 0.17)
        snare(s + E * 1.5, 0.08)
      }
      for (const [n, l] of bar) {
        if (t < till) {
          voice(n, t, l * E * 0.86, lead)
          if (voice === horns) voice(n - (n % 12 === 10 ? 5 : 4), t, l * E * 0.8, lead * 0.4)
        }
        t += l * E
      }
    })
  }

  // ---------- the leader ----------
  for (let k = 0; k < 3; k++) tone(fx, 'sine', k === 2 ? 1320 : 990, k * 0.6 + 0.02, 0.09, 0.3)
  // ---------- the band ----------
  for (let k = 0; k < 6; k++) snare(cuts.title - 0.36 + k * 0.06, 0.05 + k * 0.022)
  cymbal(cuts.title, 0.3)
  bars(0.42, FANFARE, [I, I, V], cuts.title)
  cymbal(cuts.quay, 0.34)
  bars(0.42, MARCH, CHORDS, cuts.quay)
  const last = cuts.quay + 16 * BAR
  for (const n of [58, 65, 70, 74, 82]) horns(n, last, 0.62, 0.24)
  tuba(34, last, 0.62, 0.5)
  bass(last, 0.6)
  cymbal(last, 0.42)
  // (it plays on in the next room while the telephone rings)
  band.gain.setValueAtTime(0.62, cuts.board - 0.1)
  band.gain.linearRampToValueAtTime(0.2, cuts.board + 0.15)
  band.gain.setValueAtTime(0.2, cues.toast - 0.5)
  band.gain.linearRampToValueAtTime(0.66, cues.toast)

  // ---------- Sköldvik ----------
  for (let t = cuts.quay; t < cuts.label - 0.1; t += 0.11 + rnd() * 0.05) hiss(fx, t, 0.16, 0.07 + rnd() * 0.05, 'bandpass', 190 + rnd() * 120, { Q: 3 })
  hiss(fx, cues.slap, 0.09, 0.9, 'bandpass', 1300)
  ping(fx, 230, cues.slap, 0.3, 0.5, 'triangle', 150)
  for (const d of [0.28, 0.56]) hiss(fx, cues.slap + d, 0.06, 0.34, 'bandpass', 900)
  // ---------- the board ----------
  for (const [a, b] of [[14.45, 15.35], [15.85, 16.75]])
    for (let t = a, k = 0; t < b; t += 0.045, k++) for (const f of k % 2 ? [1390, 3480] : [1130, 2890]) ping(fx, f, t, 0.2, 0.13)
  for (const [k, d] of [0, 0.03, 0.07, 0.1, 0.17].entries()) for (const f of [2350, 3790, 5200]) ping(fx, f * (1 + k * 0.037), cues.toast + 0.4 + d, 0.6, 0.075)

  // ---------- Africa ----------
  const torn = cuts.sauna
  if (song) {
    const g = gain(out, 0),
      low = filter(g, 'lowpass', 1500),
      high = filter(low, 'highpass', 420),
      src = ctx.createBufferSource()
    src.buffer = await ctx.decodeAudioData(song)
    src.connect(high)
    g.gain.setValueAtTime(0, AFRICA)
    g.gain.linearRampToValueAtTime(0.72, AFRICA + 0.03)
    // from the projector's speaker out into the room, as the colour comes
    low.frequency.setValueAtTime(1500, cuts.dawn)
    low.frequency.exponentialRampToValueAtTime(20000, cuts.dawn + 1.6)
    high.frequency.setValueAtTime(420, cuts.dawn)
    high.frequency.exponentialRampToValueAtTime(18, cuts.dawn + 1.6)
    // torn off: the reel stops with a groan
    src.playbackRate.setValueAtTime(1, torn - 0.3)
    src.playbackRate.linearRampToValueAtTime(0.22, torn + 0.02)
    g.gain.setValueAtTime(0.72, torn - 0.02)
    g.gain.linearRampToValueAtTime(0, torn + 0.03)
    src.start(AFRICA, REFRAIN - (beat(LEAD) - AFRICA))
    src.stop(torn + 0.1)
  } else {
    const ours = gain(wide, 1.9),
      skin = (f, t, v, d = 0.24) => ping(ours, f * 1.35, t, d, v, 'sine', f)
    for (let k = 0; k < 32; k++) {
      const t = beat(k),
        h = beat(1) - beat(0),
        v = k < LEAD ? 0.55 : 1
      for (const [at, f, q] of [[0, 98, 0.5], [0.5, 196, 0.2], [0.75, 247, 0.24], [k % 2 ? 0.25 : 0.5, 165, 0.22]]) skin(f, t + at * h, q * v)
      for (let e = 0; e < 4; e++) hiss(ours, t + (e * h) / 4, 0.05, (e % 2 ? 0.05 : 0.09) * v, 'highpass', 6500)
      // wood, in four notes that go round
      const row = [69, 74, 76, 81, 79, 76, 74, 71]
      for (const at of [0, 0.5]) for (const [o, q] of [[0, 0.16], [12, 0.05]]) ping(ours, hz(row[(k * 2 + at * 2) % 8] + o), t + at * h, 0.5, q * v)
      if (k >= LEAD && k % 4 === 0) for (const n of [[50, 57, 62, 66], [45, 57, 61, 64], [47, 54, 62, 66], [43, 55, 59, 62]][(k / 4) % 4]) tone(ours, 'triangle', hz(n), t, 4 * h, 0.06, { a: 0.25, r: 0.4 })
    }
    hiss(fx, torn - 0.28, 0.3, 0.5, 'bandpass', 2400, { to: 160, Q: 2 })
  }
  // on every beat a drum: into the water, and from the other side of it down on the sand
  for (let k = LEAD; beat(k) < torn - 0.1; k++) {
    const t = beat(k)
    if (t < cuts.fish) {
      const v = t < cuts.masks ? 1 : 0.5
      ping(wide, 150, t, 0.26, 0.5 * v, 'sine', 48)
      hiss(wide, t, 0.75, 0.42 * v, 'bandpass', 1700, { to: 480, a: 0.012 })
    } else {
      ping(wide, 92, t, 0.4, 0.75, 'sine', 40)
      hiss(wide, t, 0.4, 0.4, 'lowpass', 340)
      for (let b = 0; b < 5; b++) ping(wide, 340 + rnd() * 260, t + 0.1 + rnd() * 0.45, 0.09, 0.07, 'sine', 900 + rnd() * 300)
    }
  }
  tone(wide, 'square', 300, cues.mask - 0.16, 0.15, 0.09, { glide: 760, cut: 1500 })
  ping(wide, 520, cues.mask, 0.12, 0.35, 'sine', 170)

  // ---------- the sauna ----------
  hiss(fx, cues.steam, 2.6, 0.75, 'highpass', 2100, { a: 0.05 })
  bars(0.5, HUMPPA, LOW, torn + 0.45, reeds, cuts.turn - 0.1)
  hiss(fx, cues.vote + 0.12, 0.3, 0.16, 'bandpass', 700)
  for (let k = 0; k < 7; k++) ping(fx, 175 + k * 9, cues.mine + 0.12 + k * 0.18, 0.09, 0.4, 'triangle', 110)
  // ---------- home again, and the door ----------
  band.gain.setValueAtTime(0.66, cuts.turn - 0.05)
  bars(0.42, MARCH.slice(8, 14), CHORDS.slice(8, 14), cuts.turn, horns, cues.slam - 0.1)
  band.gain.setValueAtTime(0.66, cuts.store - 0.1)
  band.gain.linearRampToValueAtTime(0.3, cues.slam - 0.15)
  band.gain.linearRampToValueAtTime(0, cues.slam)
  hiss(fx, cuts.store + 0.5, 1.7, 0.2, 'bandpass', 260, { a: 1.2, Q: 2 })
  ping(out, 88, cues.slam, 1.3, 0.8, 'sine', 31)
  hiss(out, cues.slam, 0.7, 0.6, 'lowpass', 900)
  for (const f of [143, 212, 331, 507, 771]) ping(out, f, cues.slam + 0.005, 1.5, 0.07, 'triangle')
  for (const d of [0.31, 0.6]) hiss(out, cues.slam + d, 0.5, 0.12 / (1 + d * 2), 'lowpass', 500)

  // ---------- the projector itself: its claw, the print's crackle, and the end of the film flapping round on the reel ----------
  const STOP = 58.75
  // (some twenty clicks a second are written as one sound, not as a thousand small ones)
  const claw = ctx.createBuffer(1, ctx.length, ctx.sampleRate),
    print = claw.getChannelData(0),
    tick = (t, d, v) => {
      for (let k = 0, n = Math.round(d * 48000), at = Math.round(t * 48000); k < n; k++) print[at + k] += (rnd() * 2 - 1) * v * (1 - k / n) ** 2
    }
  for (let t = 0.02; t < cues.slam + 1.9; t += 0.05) {
    const quiet = t > cuts.dawn && t < torn ? 0.3 : 1
    tick(t, 0.018, (0.075 + 0.02 * rnd()) * quiet)
    if (rnd() < 0.14) tick(t + rnd() * 0.05, 0.004, 0.28 * rnd() * quiet)
  }
  const reel = ctx.createBufferSource()
  reel.buffer = claw
  reel.connect(filter(fx, 'highpass', 1100))
  reel.start()
  for (let t = cues.slam + 1.9, gap = 0.11; t < STOP; t += gap, gap *= 1.09) {
    hiss(fx, t, 0.035, 0.4, 'bandpass', 1500)
    ping(fx, 260, t, 0.05, 0.14, 'triangle')
  }
  hiss(fx, STOP, 0.05, 0.4, 'bandpass', 900)
  // (the cut to Africa and the tear out of it are splices one can hear)
  for (const t of [cuts.title, cuts.card, torn]) hiss(fx, t, 0.012, 0.6, 'highpass', 900)
  return wav(await ctx.startRendering())
}
