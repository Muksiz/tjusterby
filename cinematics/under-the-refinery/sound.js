// Offline Foley for the cuts in plan.js. The eye opens in complete silence.
import { wav } from '../arkivet-lib/sound.js'
import { duration, cuts, mix } from './plan.js'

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
  function level(points, output = ctx.destination) {
    const node = ctx.createGain()
    node.gain.setValueAtTime(points[0][1], 0)
    for (const [t, gain] of points) node.gain.linearRampToValueAtTime(gain, t)
    node.connect(output)
    return node
  }
  const effects = level(mix.effects)
  if (song) {
    const buffer = await ctx.decodeAudioData(song)
    const music = level(mix.music, level(mix.fades))
    function play(at, offset, end) {
      const source = ctx.createBufferSource()
      source.buffer = buffer
      source.connect(music)
      source.start(at, offset, end - at)
    }
    play(mix.start, 0, cuts.eye)
    play(cuts.surveillance, mix.resume, duration)
  }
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
    src.connect(filt).connect(g).connect(effects)
    src.start(t, (t * 7.31) % noiseBuf.duration)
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
    osc.connect(g).connect(effects)
    osc.start(t)
    osc.stop(t + dur + 0.05)
  }

  function impact(t) {
    noiseBurst(t, .11, 1300, .7, .33)
    tone(t, .31, 170, 45, .32)
    noiseBurst(t + .11, .26, 390, 1, .14)
  }
  // Furnace draft, then the telephone's two mechanical bells.
  for (let t = 0; t < cuts.eye; t += 3) noiseBurst(t, Math.min(5, cuts.eye - t), 245, .8, .11, 'lowpass')
  for (const t of [cuts.builder + 1, cuts.builder + 2.6]) for (let i = 0; i < 10; i++)
    tone(t + i * .07, .19, i % 2 ? 1520 : 1180, i % 2 ? 1510 : 1170, .045)
  // The bakelite receiver hits its cradle twice, lighter than the contract stamp.
  const hangUp = cuts.phone + 2.5
  for (const t of [hangUp, hangUp + .064]) {
    noiseBurst(t, .047, 2300, 1, .32)
    tone(t, .107, 520, 285, .14)
  }
  tone(hangUp, .23, 144, 74, .11)
  for (const t of [cuts.contract, cuts.credit]) impact(t + 1.2)
  // The site: a digger's engine on the empty plot, hammers in the frame.
  tone(cuts.builder, 3.9, 61, 57, .07, 'triangle')
  noiseBurst(cuts.builder + 1.3, 1.5, 420, .8, .1)
  for (const t of [.3, .72, 1.5, 1.9, 2.45]) {
    noiseBurst(cuts.site + t, .06, 2600, 2, .16)
    tone(cuts.site + t, .16, 810, 640, .05)
  }
  // Water and its echo in the simhall.
  for (const [from, to, peak] of [[cuts.hall, cuts.rival, .1], [cuts.rooms, cuts.paper, .12]]) {
    noiseBurst(from, to - from, 780, .5, peak)
    for (let t = from + .4; t < to - .3; t += .57) tone(t, .13, 1240 + 420 * Math.sin(t * 9), 880, .018)
  }
  // Motor under the tearing paper, ending as the last strip clears the blades.
  tone(cuts.rival + .35, 2.2, 108, 93, .047, 'triangle')
  for (let i = 0; i < 36; i++) noiseBurst(cuts.rival + .4 + i * .055, .15, 1600, 1, .13)
  for (let i = 0; i < 220; i++) noiseBurst(cuts.award + 1 + i * .035 + .03 * Math.sin(i * 43), .095, 900 + (i * 331) % 1700, .8, .115)
  // The pulsing machinery winds up, then stops dead at the cut to the eye.
  for (let i = 0; i < 18; i++) {
    const t = cuts.abyss - 1 + i * .74
    const span = Math.min(1.6, cuts.eye - t)
    tone(t, span, 42, 68, .11)
    noiseBurst(t, span, 320 + i * 36, 2, .15)
  }
  // Alternating feet touch down at the extremes of the reporter's stride.
  const through = cuts.surveillance + 5.2
  for (let i = 0; i < 7; i++) {
    const t = through + (i + .5) * Math.PI / 7.7
    noiseBurst(t, .15, 1050, .6, .08 + .012 * i)
    tone(t, .13, 118, 62, .046 + .008 * i)
  }
  // The pen lifts between strokes.
  for (let i = 0; i < 15; i++) {
    const t = cuts.sign + 1 + .15 * i
    noiseBurst(t, .12 + .03 * Math.cos(i * 3), 2800 + 620 * Math.sin(i * 2), 1.5, .11)
  }
  impact(cuts.company)
  return wav(await ctx.startRendering())
}
