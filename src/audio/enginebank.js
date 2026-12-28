// A recorded engine as loops at known revs, one after the other in one WAV: what the player's cars (enginesound.js) and
// Näste's van (vansound.js) play theirs with. The nearest two are played faster or slower with the revs and crossfaded.

// The bake scripts consume the same durations. Offsets are in seconds
// because decodeAudioData resamples the WAV to the device rate.
export function parseBank(layout) {
  let popStart = 0
  function region([rpm, length]) {
    const start = popStart
    popStart += length
    return { rpm, start, end: popStart }
  }
  const idle = region(layout.idle)
  const power = [idle, ...layout.power.map(region)]
  const coast = layout.coast.map(region)
  return { layout, idle, power, coast, popStart }
}

export function gain(ctx, to) {
  const g = ctx.createGain()
  g.gain.value = 0
  g.connect(to)
  return g
}

const HOLD = .4 // s
// How far ahead of the clock (s) everything about an engine is scheduled. The clock a frame reads is behind what the audio
// thread has already played, most of all in Firefox: a glide that begins at "now" has begun in the past and arrives as a
// step, sixty times a second, which crackles.
export const LEAD = .05

// idle: the bank's idle loop, idleRpm: the revs this engine idles at. blend(layers, offset, ...) takes offset 0 for the
// loops under power and 2 for the coasting ones
// (pitch: all of it played so much slower, as a bigger engine at fewer revs)
export function loopVoices(ctx, out, buffer, idle, idleRpm) {
  // Only the two neighbours on each side of the load crossfade are heard. A loop no longer wanted fades out but runs on for
  // a moment (HOLD): at the rev limiter the revs and the load go back and forth over the same boundaries many times a second,
  // and a loop begun again from its start each time crackles.
  const voices = []
  function tune(clip, offset, rpm, volume, t, pitch) {
    const rate = rpm / clip.rpm * pitch
    let v = null
    for (let i = 0; i < voices.length; i++) if (voices[i].clip === clip) v = voices[i]
    if (!v) {
      const source = ctx.createBufferSource(), level = gain(ctx, out)
      v = { clip, offset, source, level, used: t }
      voices.push(v)
      source.buffer = buffer
      source.loop = true
      source.loopStart = clip.start
      source.loopEnd = clip.end
      source.playbackRate.value = rate
      source.connect(level)
      source.start(t, clip.start)
    }
    v.used = t
    v.source.playbackRate.setTargetAtTime(rate, t, .019)
    v.level.gain.setTargetAtTime(volume, t, .02)
  }
  function blend(layers, offset, rpm, volume, t, pitch = 1) {
    let i = 0
    while (i + 1 < layers.length && rpm >= layers[i + 1].rpm) i++
    const a = volume ? layers[i] : null, b = volume ? layers[i + 1] : null
    if (a) {
      const start = a === idle ? idleRpm : a.rpm
      const angle = b ? Math.max(0, (rpm - start) / (b.rpm - start)) * Math.PI / 2 : 0
      tune(a, offset, rpm, volume * Math.cos(angle), t, pitch)
      if (b) tune(b, offset, rpm, volume * Math.sin(angle), t, pitch)
    }
    for (let k = voices.length - 1; k >= 0; k--) {
      const v = voices[k]
      if (v.offset !== offset || v.clip === a || v.clip === b) continue
      v.level.gain.setTargetAtTime(0, t, .015)
      if (t - v.used > HOLD) { v.source.stop(t + .09); voices.splice(k, 1) }
    }
  }
  return { blend, stop(t) { for (const v of voices) v.source.stop(t) } }
}
