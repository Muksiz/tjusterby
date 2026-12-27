// Offline Foley for the cuts in plan.js. The eye opens in complete silence.
import { wav } from '../arkivet-lib/sound.js'
import { duration, cuts } from './plan.js'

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

export async function audio() {
  const ctx = new OfflineAudioContext(2, Math.round(duration * 48000), 48000)
  const noiseBuf = seededNoise(ctx, 4.0, 19758)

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

  function impact(t) {
    noiseBurst(t, .11, 1300, .7, .33)
    tone(t, .31, 170, 45, .32)
    noiseBurst(t + .11, .26, 390, 1, .14)
  }
  // Furnace draft, then the telephone's two mechanical bells.
  for (let t = 0; t < cuts.eye; t += 3) noiseBurst(t, 5, 245, .8, .14, 'lowpass')
  for (const t of [0, 5, 12, 18, 30, 36, 45, cuts.network, cuts.abyss, cuts.upsidedown, cuts.home, cuts.future]) {
    tone(t, 4, 85, 37, .16)
    noiseBurst(t, 3, 600, .6, .18)
  }
  for (const t of [19, 20.6]) for (let i = 0; i < 10; i++)
    tone(t + i * .07, .19, i % 2 ? 1520 : 1180, i % 2 ? 1510 : 1170, .045)
  impact(24.5)
  for (const t of [cuts.contract, cuts.credit, cuts.zoning]) impact(t + 1.2)
  for (let i = 0; i < 36; i++) noiseBurst(42.4 + i * .055, .15, 1600, 1, .13)
  for (let i = 0; i < 220; i++) noiseBurst(55 + i * .035 + .03 * Math.sin(i * 43), .095, 900 + (i * 331) % 1700, .8, .115)
  for (const t of [49, 54, cuts.surveillance, cuts.surveillance + 2.6, cuts.surveillance + 5.2, cuts.file]) {
    noiseBurst(t, .45, 2700, .6, .18)
    noiseBurst(t + .1, .09, 800, .7, .32)
  }
  for (let i = 0; i < 18; i++) {
    const t = cuts.abyss - 1 + i * .74
    tone(t, 1.6, 42, 68, .16)
    noiseBurst(t, 1.6, 320 + i * 36, 2, .19)
  }
  for (let i = 0; i < 15; i++) noiseBurst(cuts.sign + 1 + .15 * i, .16, 3450, 1.5, .08)
  for (let i = 0; i < 6; i++) tone(cuts.future + i * .55, 1.6, 60, 170, .08, 'triangle')
  noiseBurst(cuts.reset, 5, 1440, .5, .06)
  impact(cuts.company + 3)
  return wav(await ctx.startRendering())
}
