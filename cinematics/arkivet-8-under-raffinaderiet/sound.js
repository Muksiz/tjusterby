// Offline soundtrack and solemn Foley synthesis for Arkivet 1975, Film 8: Under raffinaderiet.
// Mixes Enigma's Modern Crusaders when present and stands on its own when song is null.
import { wav } from '../arkivet-lib/sound.js'
import { duration, offset } from './plan.js'

function seededNoise(ctx, secs, seed = 808) {
  const buf = ctx.createBuffer(1, Math.round(ctx.sampleRate * secs), ctx.sampleRate)
  const out = buf.getChannelData(0)
  let s = seed >>> 0
  for (let i = 0; i < out.length; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    out[i] = s / 2147483648 - 1
  }
  return buf
}

export async function audio(song) {
  const ctx = new OfflineAudioContext(2, Math.round(duration * 48000), 48000)
  const noiseBuf = seededNoise(ctx, 4.0, 19758)

  // Music track when provided
  if (song) {
    const src = ctx.createBufferSource()
    const gain = ctx.createGain()
    src.buffer = await ctx.decodeAudioData(song)
    gain.gain.setValueAtTime(0, 0)
    gain.gain.linearRampToValueAtTime(0.76, 1.2)
    // Dip slightly during Beat 7's candle blackout, return for Beat 8, then fade out cleanly
    gain.gain.setValueAtTime(0.76, 76.2)
    gain.gain.linearRampToValueAtTime(0.18, 77.0)
    gain.gain.setValueAtTime(0.18, 78.3)
    gain.gain.linearRampToValueAtTime(0.68, 79.4)
    gain.gain.setValueAtTime(0.68, duration - 1.6)
    gain.gain.linearRampToValueAtTime(0, duration - 0.05)
    src.connect(gain).connect(ctx.destination)
    src.start(0, offset)
  }

  // Helper: filtered noise burst
  function noiseBurst(t, dur, freq, q, peak, type = 'bandpass') {
    const src = ctx.createBufferSource()
    src.buffer = noiseBuf
    src.loop = true
    const filt = ctx.createBiquadFilter()
    filt.type = type
    filt.frequency.value = freq
    filt.Q.value = q
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(peak, t + Math.min(0.15, dur * 0.25))
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    src.connect(filt).connect(g).connect(ctx.destination)
    src.start(t)
    src.stop(t + dur + 0.05)
  }

  // Helper: tone sweep
  function tone(t, dur, f0, f1, peak, type = 'sine') {
    const osc = ctx.createOscillator()
    osc.type = type
    osc.frequency.setValueAtTime(f0, t)
    if (f1 !== f0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, t)
    g.gain.linearRampToValueAtTime(peak, t + Math.min(0.08, dur * 0.2))
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur)
    osc.connect(g).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + dur + 0.05)
  }

  // Beat 1: squeaky coffee trolley wheel (0.5..4.2 s)
  for (let t = 0.6; t < 4.2; t += 0.62) {
    tone(t, 0.14, 1680, 2120, 0.032, 'triangle')
  }
  // Lift button press click + chime (6.8 s)
  tone(6.8, 0.04, 520, 180, 0.09, 'square')
  tone(7.1, 0.75, 880, 880, 0.06, 'sine')
  // Descending lift shaft hum (8.0..12.0 s)
  tone(8.0, 4.0, 62, 48, 0.14, 'sawtooth')
  noiseBurst(8.0, 4.0, 180, 1.5, 0.06, 'lowpass')

  // Beat 2: 3 rope tugs (14.2, 15.3, 16.4 s) + underwater splash/rumble (17.5..20.5 s) + heavy iron door creak (20.6 s)
  for (const t of [14.2, 15.3, 16.4]) {
    noiseBurst(t, 0.22, 420, 3.0, 0.08)
    tone(t, 0.18, 120, 75, 0.07, 'triangle')
  }
  noiseBurst(17.5, 3.0, 220, 1.2, 0.12, 'lowpass')
  for (const t of [18.0, 19.0, 20.0]) tone(t, 0.25, 95, 55, 0.09, 'sine')
  tone(20.6, 1.4, 185, 290, 0.05, 'sawtooth')
  noiseBurst(20.7, 1.3, 340, 4.0, 0.06)

  // Beat 3: candle flame inward draft whoosh (37.0..41.8 s)
  noiseBurst(37.0, 4.6, 520, 2.2, 0.09)
  tone(26.5, 15.0, 55, 55, 0.06, 'sine')

  // Beat 4: chalk scratches (42.8, 44.1, 45.4 s) + harbour water/foghorn (46.8..50.0 s)
  for (const t of [42.8, 44.1, 45.4]) noiseBurst(t, 0.35, 2600, 6.0, 0.05)
  tone(47.2, 2.4, 82, 79, 0.08, 'sawtooth')
  noiseBurst(46.8, 3.2, 300, 1.0, 0.05, 'lowpass')

  // Beat 5: velvet curtain whoosh (50.3..53.2 s) + deep abyssal drone (52.0..68.0 s)
  noiseBurst(50.3, 2.9, 680, 1.6, 0.11)
  tone(52.0, 16.0, 44, 41, 0.12, 'sine')
  tone(52.5, 15.5, 66, 62, 0.06, 'triangle')

  // Beat 6: single slow resonant subterranean breath (68.4..73.8 s)
  noiseBurst(68.4, 5.2, 260, 2.4, 0.14)
  tone(68.6, 5.0, 52, 38, 0.15, 'sine')

  // Beat 7: candle blow-out puffs (75.8..76.6 s), relight whoosh (78.6 s), page flips (83.0, 84.3, 85.4 s)
  for (const t of [75.8, 76.2, 76.55]) noiseBurst(t, 0.25, 950, 2.0, 0.09)
  noiseBurst(78.6, 0.8, 420, 1.8, 0.1)
  for (const t of [83.0, 84.3, 85.4]) noiseBurst(t, 0.22, 1900, 2.5, 0.06)

  // Beat 8: pen scratch (87.5..90.2 s) + heavy book shut thud & slide (91.5..93.0 s)
  for (let t = 87.6; t < 90.0; t += 0.34) noiseBurst(t, 0.18, 3100, 7.0, 0.04)
  tone(91.55, 0.22, 130, 42, 0.22, 'sine')
  noiseBurst(91.55, 0.16, 260, 1.5, 0.14, 'lowpass')
  noiseBurst(92.0, 1.1, 780, 2.2, 0.06)

  return wav(await ctx.startRendering())
}
