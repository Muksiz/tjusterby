// Offline Foley for the cuts in plan.js. The eye opens in complete silence.
import { wav } from '../arkivet-lib/sound.js'
import { action, duration, cuts, mix } from './plan.js'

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
  const effects = level([[0, .86], [cuts.eye - .08, .86], [cuts.eye, 0],
    [cuts.surveillance, 0], [cuts.car, .86]])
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

  function impact(t, gain = 1) {
    noiseBurst(t, .11, 1300, .7, .33 * gain)
    tone(t, .31, 170, 45, .32 * gain)
    noiseBurst(t + .11, .26, 390, 1, .14 * gain)
  }
  // Furnace draft. Both recruits hear the same pair of rings, even without the score.
  for (let t = 0; t < cuts.eye; t += 3) noiseBurst(t, Math.min(5, cuts.eye - t), 245, .8, .11, 'lowpass')
  for (const cut of [cuts.builder, cuts.reset]) {
    for (const delay of [0, 1.5]) for (let i = 0; i < 10; i++) {
      const t = cut + action.ring + delay + i * .07
      const hz = i % 2 ? 1520 : 1180
      tone(t, .22, hz, hz - 10, .052)
      tone(t, .15, hz * 2.06, hz * 2.06, .009)
    }
  }
  // The bakelite receiver hits its cradle twice, lighter than the contract stamp.
  const hangUp = cuts.phone + action.hangUp
  for (const t of [hangUp, hangUp + .064]) {
    noiseBurst(t, .047, 2300, 1, .24)
    tone(t, .107, 520, 285, .11)
  }
  tone(hangUp, .23, 144, 74, .09)
  for (const t of [cuts.contract, cuts.credit]) impact(t + action.stamp)

  // Motor under the tearing paper, ending as the last strip clears the blades.
  const shred = cuts.rival + action.shred
  tone(shred - .06, action.feed + .18, 108, 93, .047, 'triangle')
  for (let i = 0; i < 30; i++) noiseBurst(shred + i * action.feed / 30, .14, 1350, 1, .095)
  tone(cuts.builder, cuts.phone - cuts.builder, 61, 57, .055, 'triangle')
  for (const t of [.3, .72, 1.5, 1.9, 2.45]) {
    noiseBurst(cuts.site + t, .06, 2600, 2, .12)
    tone(cuts.site + t, .16, 810, 640, .037)
  }
  // Water and its echo in the simhall.
  for (const from of [cuts.hall, cuts.rooms]) noiseBurst(from, cuts.paper - from, 780, .5, .09)
  for (let t = cuts.hall + .4; t < cuts.paper - .3; t += .57) tone(t, .13, 1240 + 420 * Math.sin(t * 9), 880, .014)

  // The first hands come together as he raises the cup. Leave the downbeat to the hoods.
  const audience = ctx.createBufferSource()
  const applause = await fetch(new URL('./applause.ogg', import.meta.url))
  audience.buffer = await ctx.decodeAudioData(await applause.arrayBuffer())
  audience.connect(level([[cuts.award, 1.32], [cuts.applause - .25, 1.25],
    [cuts.applause + .7, 0]], effects))
  audience.start(cuts.award + .55)

  // Machinery pulses in dotted quarters up to the eye.
  for (let t = cuts.abyss - 1, i = 0; t < cuts.eye; t += .75, i++) {
    const span = Math.min(1.6, cuts.eye - t)
    tone(t, span, 42, 68, .11)
    noiseBurst(t, span, 320 + i * 36, 2, .15)
  }
  // Alternating feet touch down at the extremes of the reporter's stride.
  for (let i = 0; i < 7; i++) {
    const t = cuts.fence + (i + .5) * Math.PI / 7.7
    noiseBurst(t, .15, 1050, .6, .08 + .012 * i)
    tone(t, .13, 118, 62, .046 + .008 * i)
  }
  // Soft paper rasp with a little more pressure in the middle of the stroke.
  for (let i = 0; i < 22; i++) {
    const p = i / 22, speed = Math.sin(p * Math.PI)
    const t = cuts.sign + action.pen + p * action.stroke
    noiseBurst(t, .19 + .04 * Math.cos(i * 3), 2050 + 510 * Math.sin(i * 2), 1.2, .027 + .035 * speed)
  }
  impact(cuts.company, 1.45)
  return wav(await ctx.startRendering())
}
