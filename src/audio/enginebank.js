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

// idle: the bank's idle loop, idleRpm: the revs this engine idles at. blend(layers, offset, ...) takes offset 0 for the
// loops under power and 2 for the coasting ones
// (pitch: all of it played so much slower, as a bigger engine at fewer revs)
export function loopVoices(ctx, out, buffer, idle, idleRpm) {
  // Only the two neighbours on each side of the load crossfade play.
  // Reuse a voice while it stays in range, fading it out on departure.
  function voice() { return { clip: null, level: null, source: null } }
  const voices = [voice(), voice(), voice(), voice()]
  function tune(v, clip, rpm, volume, t, pitch) {
    if (v.clip !== clip) {
      if (v.source) {
        v.level.gain.setTargetAtTime(0, t, .015)
        v.source.stop(t + .09)
      }
      v.clip = clip
      v.source = null
      if (!clip) return
      v.level = gain(ctx, out)
      const source = v.source = ctx.createBufferSource()
      source.buffer = buffer
      source.loop = true
      source.loopStart = clip.start
      source.loopEnd = clip.end
      source.playbackRate.value = rpm / clip.rpm * pitch
      source.connect(v.level)
      source.start(t, clip.start)
    }
    if (!clip) return
    v.source.playbackRate.setTargetAtTime(rpm / clip.rpm * pitch, t, .019)
    v.level.gain.setTargetAtTime(volume, t, .02)
  }
  function blend(layers, offset, rpm, volume, t, pitch = 1) {
    let i = 0
    while (i + 1 < layers.length && rpm >= layers[i + 1].rpm) i++
    const a = layers[i], b = layers[i + 1]
    const start = a === idle ? idleRpm : a.rpm
    const angle = b ? Math.max(0, (rpm - start) / (b.rpm - start)) * Math.PI / 2 : 0
    // Index parity keeps a shared loop running across the boundary.
    tune(voices[offset + i % 2], volume ? a : null, rpm, volume * Math.cos(angle), t, pitch)
    tune(voices[offset + 1 - i % 2], volume && b ? b : null, rpm, volume * Math.sin(angle), t, pitch)
  }
  return { blend, stop(t) { for (const v of voices) v.source?.stop(t) } }
}
