// Local score excerpt and short forest calls on an offline clock. As in Nightfall, effects survive a missing song.
export async function sound(
  song,
  offset,
  duration,
  { calls = [], stamp, stop = duration, rain = false, hits = [], distant, fadeSeconds, level = rain ? 0.47 : 0.8 } = {},
) {
  const ctx = new OfflineAudioContext(2, Math.round(duration * 48000), 48000)
  if (song) {
    const src = ctx.createBufferSource(),
      gain = ctx.createGain()
    src.buffer = await ctx.decodeAudioData(song)
    gain.gain.setValueAtTime(0, 0).linearRampToValueAtTime(level, 0.08)
    gain.gain.setValueAtTime(level, stop - (fadeSeconds ?? (rain ? 0.035 : 0.52))).linearRampToValueAtTime(0, stop - 0.01)
    if (distant) {
      const wall = ctx.createBiquadFilter()
      wall.frequency.setValueAtTime(19000, distant).exponentialRampToValueAtTime(530, distant + 10)
      const far = ctx.createGain()
      far.gain.setValueAtTime(1, distant).linearRampToValueAtTime(0.32, distant + 10)
      src.connect(wall).connect(far).connect(gain)
    } else src.connect(gain)
    gain.connect(ctx.destination)
    src.start(0, offset)
  }
  if (rain) {
    // Loop a seeded stretch of roof hiss. Leave just rain in the silence at the party.
    const noise = ctx.createBuffer(1, ctx.sampleRate * 4, ctx.sampleRate)
    const samples = noise.getChannelData(0)
    let seed = 68
    for (let i = 0; i < samples.length; i++) {
      seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
      samples[i] = seed / 2147483648 - 1
    }
    const source = ctx.createBufferSource(),
      gain = ctx.createGain(),
      filter = ctx.createBiquadFilter()
    source.buffer = noise
    source.loop = true
    filter.type = 'lowpass'
    filter.frequency.value = 3100
    gain.gain.setValueAtTime(0, 0).setValueAtTime(0, 10).linearRampToValueAtTime(0.073, 14)
    gain.gain.setValueAtTime(0.073, stop).linearRampToValueAtTime(0.043, stop + 0.4)
    gain.gain.linearRampToValueAtTime(0.017, duration - 1).linearRampToValueAtTime(0, duration - 0.06)
    source.connect(filter).connect(gain).connect(ctx.destination)
    source.start()
  }
  for (const stamp of hits) {
    for (let j = 0; j < 5; j++) {
      const clank = ctx.createOscillator(),
        envelope = ctx.createGain(),
        at = stamp + j * 0.118
      clank.frequency.value = [132, 346, 1074, 819, 1543][j]
      envelope.gain.setValueAtTime(0.12, at).exponentialRampToValueAtTime(0.0001, at + 0.39)
      clank.connect(envelope).connect(ctx.destination)
      clank.start(at)
      clank.stop(at + 0.4)
    }
  }
  if (stamp != null) {
    const knock = ctx.createOscillator(),
      gain = ctx.createGain()
    knock.frequency.setValueAtTime(190, stamp).exponentialRampToValueAtTime(58, stamp + 0.09)
    gain.gain.setValueAtTime(0.32, stamp).exponentialRampToValueAtTime(0.001, stamp + 0.14)
    knock.connect(gain).connect(ctx.destination)
    knock.start(stamp)
    knock.stop(stamp + 0.15)
  }
  for (const [t, hz] of calls) {
    const bird = ctx.createOscillator(),
      gain = ctx.createGain()
    bird.frequency
      .setValueAtTime(hz, t)
      .exponentialRampToValueAtTime(4080, t + 0.05)
      .exponentialRampToValueAtTime(2410, t + 0.13)
    gain.gain
      .setValueAtTime(0, t)
      .linearRampToValueAtTime(0.024, t + 0.03)
      .linearRampToValueAtTime(0, t + 0.13)
    bird.connect(gain).connect(ctx.destination)
    bird.start(t)
    bird.stop(t + 0.14)
  }
  return wav(await ctx.startRendering())
}

// PCM writer copied from cinematics/game-intro/film/soundtrack.js to avoid pulling in the driving scene.
export function wav(buf) {
  const ch = buf.numberOfChannels,
    n = buf.length,
    data = new DataView(new ArrayBuffer(44 + n * ch * 2))
  const str = (o, t) => {
    for (let i = 0; i < t.length; i++) data.setUint8(o + i, t.charCodeAt(i))
  }
  str(0, 'RIFF')
  data.setUint32(4, 36 + n * ch * 2, true)
  str(8, 'WAVE')
  str(12, 'fmt ')
  data.setUint32(16, 16, true)
  data.setUint16(20, 1, true)
  data.setUint16(22, ch, true)
  data.setUint32(24, buf.sampleRate, true)
  data.setUint32(28, buf.sampleRate * ch * 2, true)
  data.setUint16(32, ch * 2, true)
  data.setUint16(34, 16, true)
  str(36, 'data')
  data.setUint32(40, n * ch * 2, true)
  const chans = Array.from({ length: ch }, (_, c) => buf.getChannelData(c))
  for (let i = 0, o = 44; i < n; i++)
    for (let c = 0; c < ch; c++, o += 2) data.setInt16(o, Math.max(-1, Math.min(1, chans[c][i])) * 32767, true)
  return data.buffer
}
