// Offline soundtrack and Foley synthesizer for Arkivet 1975, Film 7 (Bensas dag).
// Mixes Lovely Day (when present) with a soft lowpass dip during Beat 4, plus deterministic Foley. Goes with main.js.
import { wav } from '../arkivet-lib/sound.js'
import { boundsPerShot, cuts, duration, offset } from './plan.js'

function makeNoiseBuffer(ctx, secs = 4, seed0 = 707) {
  const buf = ctx.createBuffer(1, Math.round(ctx.sampleRate * secs), ctx.sampleRate)
  const out = buf.getChannelData(0)
  let s = seed0 >>> 0
  for (let i = 0; i < out.length; i++) {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0
    out[i] = s / 2147483648 - 1
  }
  return buf
}

export async function audio(song) {
  const ctx = new OfflineAudioContext(2, Math.round(duration * 48000), 48000)
  const noiseBuf = makeNoiseBuffer(ctx, 4, 707)

  // ----- Main song (Bill Withers - Lovely Day) with warm Beat 4 forest dip -----
  if (song) {
    const src = ctx.createBufferSource()
    src.buffer = await ctx.decodeAudioData(song)
    const lpf = ctx.createBiquadFilter()
    lpf.type = 'lowpass'
    lpf.frequency.setValueAtTime(18000, 0)
    lpf.frequency.setValueAtTime(18000, 32.6)
    lpf.frequency.exponentialRampToValueAtTime(1150, 34.2)
    lpf.frequency.setValueAtTime(1150, 49.4)
    lpf.frequency.exponentialRampToValueAtTime(18000, 51.2)

    const gain = ctx.createGain()
    gain.gain.setValueAtTime(0, 0).linearRampToValueAtTime(0.72, 0.4)
    gain.gain.setValueAtTime(0.72, 32.8).linearRampToValueAtTime(0.28, 34.2)
    gain.gain.setValueAtTime(0.28, 49.4).linearRampToValueAtTime(0.68, 51.2)
    gain.gain.setValueAtTime(0.68, 57.5).linearRampToValueAtTime(0.78, 62.0)
    gain.gain.setValueAtTime(0.78, 67.2).linearRampToValueAtTime(0.26, 69.2)
    gain.gain.setValueAtTime(0.26, 72.8).linearRampToValueAtTime(0, duration - 0.15)
    src.connect(lpf).connect(gain).connect(ctx.destination)
    src.start(0, offset)
  }

  // ----- Beat 1b: Distant diesel tanker idle + gate barrier clank (5.8–10.5 s) -----
  {
    const diesel = ctx.createOscillator()
    const dGain = ctx.createGain()
    diesel.type = 'sawtooth'
    diesel.frequency.value = 46
    const dlp = ctx.createBiquadFilter()
    dlp.type = 'lowpass'
    dlp.frequency.value = 140
    dGain.gain.setValueAtTime(0, 5.8).linearRampToValueAtTime(0.06, 6.2)
    dGain.gain.setValueAtTime(0.06, 10.0).linearRampToValueAtTime(0, 10.5)
    diesel.connect(dlp).connect(dGain).connect(ctx.destination)
    diesel.start(5.8)
    diesel.stop(10.55)

    // Gate clank at 6.3 s
    const clank = ctx.createOscillator()
    const cGain = ctx.createGain()
    clank.frequency.setValueAtTime(320, 6.3).exponentialRampToValueAtTime(115, 6.45)
    cGain.gain.setValueAtTime(0.08, 6.3).exponentialRampToValueAtTime(0.0001, 6.52)
    clank.connect(cGain).connect(ctx.destination)
    clank.start(6.3)
    clank.stop(6.55)
  }

  // ----- Beat 2a: Steam trap *pff* bursts (11.8, 13.2, 14.6 s) -----
  for (const at of [11.8, 13.2, 14.6]) {
    const src = ctx.createBufferSource()
    src.buffer = noiseBuf
    const hp = ctx.createBiquadFilter()
    hp.type = 'bandpass'
    hp.frequency.value = 2600
    hp.Q.value = 1.2
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, at).linearRampToValueAtTime(0.11, at + 0.04).exponentialRampToValueAtTime(0.0001, at + 0.36)
    src.connect(hp).connect(g).connect(ctx.destination)
    src.start(at)
    src.stop(at + 0.4)
  }

  // ----- Beat 2c: Gentle 2 Hz control room alarm beep (19.6–22.5 s), stops cleanly when lifted -----
  for (let at = 19.6; at < 22.5; at += 0.5) {
    const osc = ctx.createOscillator()
    const g = ctx.createGain()
    osc.frequency.value = 880
    g.gain.setValueAtTime(0.0001, at).linearRampToValueAtTime(0.055, at + 0.02).linearRampToValueAtTime(0.0001, at + 0.22)
    osc.connect(g).connect(ctx.destination)
    osc.start(at)
    osc.stop(at + 0.24)
  }

  // ----- Beat 4: Sunlit forest birdsong (34–49 s) & pond frogs (46–49.5 s) -----
  for (const [t, f0, f1] of [
    [34.2, 2650, 3950],
    [36.4, 3100, 2350],
    [38.8, 2800, 4120],
    [41.0, 2950, 3600],
    [44.2, 2500, 3850],
    [47.5, 3200, 2400],
  ]) {
    const bird = ctx.createOscillator()
    const g = ctx.createGain()
    bird.frequency.setValueAtTime(f0, t).exponentialRampToValueAtTime(f1, t + 0.07).exponentialRampToValueAtTime(f0 * 0.9, t + 0.16)
    g.gain.setValueAtTime(0, t).linearRampToValueAtTime(0.024, t + 0.03).linearRampToValueAtTime(0, t + 0.17)
    bird.connect(g).connect(ctx.destination)
    bird.start(t)
    bird.stop(t + 0.18)
  }
  for (const at of [46.1, 47.2, 48.4, 49.2]) {
    const frog = ctx.createOscillator()
    const g = ctx.createGain()
    frog.type = 'triangle'
    frog.frequency.setValueAtTime(165, at).exponentialRampToValueAtTime(245, at + 0.14)
    g.gain.setValueAtTime(0.0001, at).linearRampToValueAtTime(0.045, at + 0.03).exponentialRampToValueAtTime(0.0001, at + 0.19)
    frog.connect(g).connect(ctx.destination)
    frog.start(at)
    frog.stop(at + 0.21)
  }

  // ----- Beat 5: Ceramic cup shatter on concrete (~56.05 s) -----
  {
    const at = 56.05
    for (const [delay, hz, amp] of [
      [0.0, 2480, 0.14],
      [0.012, 3620, 0.12],
      [0.028, 4890, 0.1],
      [0.045, 1920, 0.09],
      [0.075, 5340, 0.07],
      [0.11, 3150, 0.05],
    ]) {
      const ping = ctx.createOscillator()
      const g = ctx.createGain()
      ping.frequency.setValueAtTime(hz, at + delay).exponentialRampToValueAtTime(hz * 0.78, at + delay + 0.12)
      g.gain.setValueAtTime(amp, at + delay).exponentialRampToValueAtTime(0.0001, at + delay + 0.16)
      ping.connect(g).connect(ctx.destination)
      ping.start(at + delay)
      ping.stop(at + delay + 0.18)
    }
    const burst = ctx.createBufferSource()
    burst.buffer = noiseBuf
    const hp = ctx.createBiquadFilter()
    hp.type = 'highpass'
    hp.frequency.value = 3200
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.16, at).exponentialRampToValueAtTime(0.0001, at + 0.24)
    burst.connect(hp).connect(g).connect(ctx.destination)
    burst.start(at)
    burst.stop(at + 0.26)
  }

  // A soft double tap on each steel tread as the two sides of the gait settle.
  for (const [start, end] of [[cuts.climb, cuts.ascent], [cuts.ascent, cuts.tank]]) {
    const interval = (end - start) / boundsPerShot
    for (let i = 0; i < boundsPerShot; i++) {
      for (const side of [-1, 1]) {
        const at = start + (i + .78 - side * .09) * interval
        const tap = ctx.createBufferSource()
        tap.buffer = noiseBuf
        const ring = ctx.createBiquadFilter()
        ring.type = 'bandpass'
        ring.frequency.value = 1280 + side * 115
        ring.Q.value = 5
        const g = ctx.createGain()
        g.gain.setValueAtTime(.0001, at).linearRampToValueAtTime(.12 + side * .03, at + .004)
          .exponentialRampToValueAtTime(.0001, at + .088)
        tap.connect(ring).connect(g).connect(ctx.destination)
        tap.start(at, i * .15)
        tap.stop(at + .09)
      }
    }
  }

  // ----- Beat 6: Sea breeze, distant tanker horn (~59.5 s), gentle purr (~62.5–67.5 s) -----
  {
    const breeze = ctx.createBufferSource()
    breeze.buffer = noiseBuf
    breeze.loop = true
    const bp = ctx.createBiquadFilter()
    bp.type = 'bandpass'
    bp.frequency.value = 420
    bp.Q.value = 0.7
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, 57.5).linearRampToValueAtTime(0.032, 59.0)
    g.gain.setValueAtTime(0.032, 67.2).linearRampToValueAtTime(0, 68.0)
    breeze.connect(bp).connect(g).connect(ctx.destination)
    breeze.start(57.5)
    breeze.stop(68.05)

    // Distant tanker horn
    const horn = ctx.createOscillator()
    const hg = ctx.createGain()
    horn.type = 'sawtooth'
    horn.frequency.value = 112
    const hlp = ctx.createBiquadFilter()
    hlp.type = 'lowpass'
    hlp.frequency.value = 260
    hg.gain.setValueAtTime(0, 59.4).linearRampToValueAtTime(0.045, 59.7).linearRampToValueAtTime(0.04, 60.8).linearRampToValueAtTime(0, 61.3)
    horn.connect(hlp).connect(hg).connect(ctx.destination)
    horn.start(59.4)
    horn.stop(61.35)
  }

  // ----- Warm cat purr (Beat 6 yawn/nap & Beat 7 close) -----
  for (const [start, end, amp] of [
    [62.5, 67.6, 0.055],
    [71.8, 74.8, 0.068],
  ]) {
    const purr = ctx.createOscillator()
    const lfo = ctx.createOscillator()
    const lfoGain = ctx.createGain()
    const g = ctx.createGain()
    purr.type = 'triangle'
    purr.frequency.value = 26
    lfo.frequency.value = 0.65
    lfoGain.gain.value = amp * 0.45
    g.gain.setValueAtTime(0, start).linearRampToValueAtTime(amp, start + 0.5)
    g.gain.setValueAtTime(amp, end - 0.5).linearRampToValueAtTime(0, end)
    lfo.connect(lfoGain).connect(g.gain)
    purr.connect(g).connect(ctx.destination)
    purr.start(start)
    lfo.start(start)
    purr.stop(end + 0.05)
    lfo.stop(end + 0.05)
  }

  return wav(await ctx.startRendering())
}
