// The safety film's sound, all of it made here: a cheerful tune for a company that means well, and the jokes' own noises.
import { wav } from '../arkivet-lib/sound.js'
import { duration, scenes } from './plan.js'

const hz = n => 440 * 2 ** ((n - 69) / 12), BEAT = 60 / 126
// eight bars, chord by chord: the bass, the three notes over it, and the tune as [beat, note, how long]
const BARS = [
  [48, [64, 67, 72], [[0, 79, 0.5], [0.5, 76, 0.5], [1, 79, 0.5], [1.5, 84, 1], [3, 83, 0.5], [3.5, 81, 0.5]]],
  [45, [64, 69, 72], [[0, 79, 1], [1.5, 76, 0.5], [2, 72, 1.5]]],
  [50, [65, 69, 72], [[0, 77, 0.5], [0.5, 74, 0.5], [1, 77, 0.5], [1.5, 81, 1], [3, 79, 0.5], [3.5, 77, 0.5]]],
  [43, [65, 67, 71], [[0, 76, 0.5], [0.5, 74, 1], [2, 71, 1], [3.5, 74, 0.5]]],
  [48, [64, 67, 72], [[0, 79, 0.5], [0.5, 76, 0.5], [1, 79, 0.5], [1.5, 84, 1], [3, 86, 0.5], [3.5, 84, 0.5]]],
  [53, [65, 69, 72], [[0, 81, 1], [1.5, 84, 0.5], [2, 81, 1.5]]],
  [43, [65, 67, 71], [[0, 79, 0.5], [0.5, 81, 0.5], [1, 79, 0.5], [1.5, 77, 0.5], [2, 74, 0.5], [2.5, 71, 0.5], [3, 74, 1]]],
  [48, [64, 67, 72], [[0, 72, 0.5], [1, 76, 0.5], [1.5, 79, 0.5], [2, 84, 1.5]]],
]

const rate = 48000
// secs of sound, played by play(tone, noise). The tune and each noise are made once and then laid in the film: a
// clock with every note of three minutes on it would take minutes
async function make(secs, play) {
  const until = secs - 0.02, ctx = new OfflineAudioContext(1, Math.ceil(secs * rate), rate), out = ctx.destination
  // a seeded second of hiss
  const hiss = ctx.createBuffer(1, rate, rate), data = hiss.getChannelData(0); let seed = 1963
  for (let i = 0; i < rate; i++) { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; data[i] = seed / 2147483648 - 1 }
  function tone(t, f, len, loud, { type = 'sine', end = f, attack = 0.005 } = {}) {
    if (t + len > until) len = until - t
    if (len < 0.02) return
    const o = ctx.createOscillator(), g = ctx.createGain(); o.type = type
    o.frequency.setValueAtTime(f, t); if (end !== f) o.frequency.exponentialRampToValueAtTime(end, t + len)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + Math.min(attack, len / 2)); g.gain.exponentialRampToValueAtTime(0.0004, t + len)
    o.connect(g).connect(out); o.start(t); o.stop(t + len)
  }
  function noise(t, len, loud, { type = 'bandpass', f = 1000, end = f, q = 0.8, hold = false } = {}) {
    len = Math.min(len, until - t); if (len < 0.02) return
    const s = ctx.createBufferSource(), b = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = hiss; s.loop = true; b.type = type; b.Q.value = q
    b.frequency.setValueAtTime(f, t); if (end !== f) b.frequency.exponentialRampToValueAtTime(end, t + len)
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(loud, t + 0.01); if (hold) g.gain.setValueAtTime(loud, t + len - 0.02); g.gain.exponentialRampToValueAtTime(0.0004, t + len)
    s.connect(b).connect(g).connect(out); s.start(t, (t * 7.3) % 0.9); s.stop(t + len)
  }
  play(tone, noise)
  return ctx.startRendering()
}

// ---------- the tune, twice through ----------
const tune = (tone, noise) => {
  for (let bar = 0; bar < 16; bar++) {
    const [bass, chord, tune] = BARS[bar % 8], t0 = bar * 4 * BEAT, round = Math.floor(bar / 8)
    for (const [b, n] of [[0, bass], [2, bass - 5]]) tone(t0 + b * BEAT, hz(n), 0.5, 0.34, { type: 'triangle' })
    for (const b of [1, 3]) { for (const n of chord) tone(t0 + b * BEAT, hz(n), 0.17, 0.055, { type: 'square' }); noise(t0 + b * BEAT, 0.1, 0.16, { f: 2600 }) }
    for (let b = 0; b < 4; b += 0.5) noise(t0 + b * BEAT, 0.04, b % 1 ? 0.05 : 0.08, { type: 'highpass', f: 7000 })
    // (a vibraphone; every other time round a whistle)
    for (const [b, n, len] of tune) {
      const t = t0 + b * BEAT
      if (round % 2) { tone(t, hz(n), len * BEAT * 1.05, 0.16, { attack: 0.04 }); noise(t, len * BEAT, 0.03, { f: hz(n), q: 9 }) } else { tone(t, hz(n), 0.9, 0.17); tone(t, hz(n) * 4, 0.22, 0.05) }
    }
  }
}

// ---------- the noises, each from its own beginning ----------
function noises(tone, noise) {
  const thud = (t, k = 1) => { tone(t, 130, 0.3, 0.8 * k, { end: 42 }); noise(t, 0.16, 0.4 * k, { type: 'lowpass', f: 500 }) }
  const voice = (t, f, k = 0.1) => { tone(t, f * 1.25, 0.13, k, { type: 'sawtooth', end: f * 0.8, attack: 0.02 }); noise(t, 0.1, k * 0.7, { f: f * 5, q: 3 }) }
  return {
    pling: t => { tone(t, 1319, 0.8, 0.3); tone(t + 0.09, 1976, 0.9, 0.25) },
    fall: t => tone(t, 1500, 0.95, 0.2, { end: 260, attack: 0.05 }), duns: t => thud(t),
    svets: t => { noise(t, 1.6, 0.25, { type: 'highpass', f: 3000, hold: true }); for (let i = 0; i < 14; i++) noise(t + i * 0.11 + (i % 3) * 0.02, 0.05, 0.4, { f: 5200 }) },
    svisch: t => noise(t, 0.7, 0.55, { f: 300, end: 2600 }), small: t => { thud(t, 1.2); noise(t, 1.2, 1, { type: 'lowpass', f: 2600, end: 90 }) },
    eld: t => { noise(t, 2.6, 0.2, { type: 'lowpass', f: 420, hold: true }); for (let i = 0; i < 12; i++) noise(t + ((i * 0.37) % 2.5), 0.03, 0.3, { f: 2200 + (i % 4) * 600 }) },
    tick: t => { tone(t, 2100, 0.03, 0.3); tone(t + 0.5, 1700, 0.03, 0.25) },
    tavla: t => { noise(t, 0.16, 0.4, { f: 900, end: 2000 }); thud(t + 0.12, 0.4) },
    skratt: t => { for (let i = 0; i < 40; i++) voice(t + i * 0.054 + (i % 3) * 0.013, [150, 210, 270, 185, 330][i % 5] * (1 - 0.15 * ((i * 0.054) % 0.5)), 0.13) },
    viska: t => { for (let i = 0; i < 5; i++) noise(t + i * 0.12, 0.1, 0.22, { f: 2400 + (i % 2) * 1500, q: 2 }) },
    knack: t => { for (const d of [0, 0.16]) { tone(t + d, 420, 0.07, 0.4, { end: 190 }); noise(t + d, 0.03, 0.3, { f: 1500 }) } },
    klong: t => { for (const [f, k] of [[392, 0.4], [1043, 0.25], [1711, 0.18], [2630, 0.1]]) tone(t, f, 1.1, k); thud(t, 0.7) },
    fel: t => { for (const d of [0, 0.36]) tone(t + d, 116, 0.3, 0.42, { type: 'sawtooth', attack: 0.01 }) },
    tuta: t => { for (let i = 0; i < 9; i++) voice(t + i * 0.2, 240 + (i % 3) * 50, 0.35); noise(t, 1.8, 0.1, { f: 1300, q: 3, hold: true }) },
    snyft: t => { for (let i = 0; i < 3; i++) tone(t + i * 0.2, 520 - i * 60, 0.17, 0.2, { end: 380 - i * 50, attack: 0.03 }); noise(t + 0.66, 0.2, 0.2, { f: 1800 }) },
    stampel: t => thud(t, 0.8), pip: t => { for (const d of [0, 0.12]) tone(t + d, 2350, 0.08, 0.2, { type: 'square' }) }, klick: t => { noise(t, 0.03, 0.6, { f: 2500 }); tone(t + 0.05, 300, 0.05, 0.4) },
    fyll: t => { noise(t, 2.9, 0.24, { type: 'lowpass', f: 300, end: 1100, hold: true }); for (let i = 0; i < 14; i++) tone(t + i * 0.2, 180 + i * 16 + (i % 3) * 60, 0.13, 0.13, { end: 330 + i * 20 }) },
    bank: t => { tone(t, 210, 0.2, 0.5, { end: 150 }); tone(t, 640, 0.35, 0.13) },
    buller: t => { const len = 3.7; noise(t, len, 0.5, { type: 'lowpass', f: 900, hold: true }); for (let i = 0; i < len / 0.085; i++) tone(t + i * 0.085, 95, 0.08, 0.6, { type: 'sawtooth', end: 60 }) },
  }
}

export async function soundtrack() {
  const ctx = new OfflineAudioContext(2, Math.round(duration * rate), rate), out = ctx.createDynamicsCompressor(); out.connect(ctx.destination)
  const music = ctx.createGain(), fx = ctx.createGain(), LOUD = 0.5; music.connect(out); fx.connect(out); fx.gain.value = 0.8
  const lay = (buffer, to, t, loop = false) => { const s = ctx.createBufferSource(); s.buffer = buffer; s.loop = loop; s.connect(to); s.start(t) }
  // the tune is as loud as each joke lets it be
  lay(await make(64 * BEAT, tune), music, 0, true); music.gain.setValueAtTime(0, 0)
  for (const { start, secs, music: loud, change } of scenes) {
    music.gain.setTargetAtTime(loud * LOUD, start, 0.05)
    if (change && change[0] < secs) music.gain.setTargetAtTime(change[1] * LOUD, start + change[0], change[1] ? 0.35 : 0.02)
  }
  const made = {}
  for (const s of scenes) for (const [t, what] of s.sounds) lay(made[what] ??= await make(4, (tone, noise) => noises(tone, noise)[what](0)), fx, s.start + t)
  return wav(await ctx.startRendering())
}
