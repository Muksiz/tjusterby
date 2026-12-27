// The film's sound: the song, and under it the building sites, the storm and the column's fall. The effects are made here from
// noise and struck partials, so the film has its sound without the recording too.
import { random } from '../arkivet-lib/print.js'
import { wav } from '../arkivet-lib/sound.js'
import { cuts, duration, impact, offset } from './plan.js'

export async function sound(song) {
  const ctx = new OfflineAudioContext(2, Math.round(duration * 48000), 48000), rnd = random(1963)
  const music = ctx.createGain(), works = ctx.createGain()
  works.gain.value = song ? 1.1 : 2.4
  music.connect(ctx.destination)
  works.connect(ctx.destination)
  if (song) {
    const source = ctx.createBufferSource()
    source.buffer = await ctx.decodeAudioData(song)
    music.gain.setValueAtTime(0, 0).linearRampToValueAtTime(.62, .1)
    music.gain.setValueAtTime(.62, duration - 2.4).linearRampToValueAtTime(0, duration - .02)
    source.connect(music)
    source.start(0, offset)
  }
  const noise = ctx.createBuffer(1, 48000 * 5, 48000), samples = noise.getChannelData(0)
  for (let i = 0; i < samples.length; i++) samples[i] = rnd() * 2 - 1
  // Noise through a filter, its level given as [time, gain] points
  const breath = (type, hz, points, q = .7) => {
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain()
    source.buffer = noise
    source.loop = true
    filter.type = type
    filter.frequency.value = hz
    filter.Q.value = q
    gain.gain.setValueAtTime(points[0][1], 0)
    for (const [t, v] of points) gain.gain.linearRampToValueAtTime(v, t)
    source.connect(filter).connect(gain).connect(works)
    source.start(0, rnd() * 4)
  }
  // Steel on steel: a few partials that don't belong together
  const clank = (t, hz, level, long) => {
    const pan = ctx.createStereoPanner()
    pan.pan.value = rnd() * 1.4 - .7
    pan.connect(works)
    for (const [k, l] of [[1, 1], [2.76, .6], [5.4, .3], [8.93, .14]]) {
      const tone = ctx.createOscillator(), gain = ctx.createGain()
      tone.frequency.value = hz * k
      gain.gain.setValueAtTime(level * l, t).exponentialRampToValueAtTime(.0001, t + long / Math.sqrt(k))
      tone.connect(gain).connect(pan)
      tone.start(t)
      tone.stop(t + long + .01)
    }
  }
  breath('lowpass', 420, [[0, .05], [duration - 1.5, .06], [duration - .05, 0]])
  // The sites: hammering in bursts, and the machines' rumble under it
  const sites = [[2, cuts.hamn], [cuts.hamn + .3, cuts.torn], [cuts.torn + .2, cuts.cisterner], [cuts.cisterner + .2, cuts.slitage], [cuts.lager + .2, cuts.kontroll], [cuts.kontroll + .2, cuts.forfall - .4]]
  for (const [a, b] of sites) {
    breath('lowpass', 130, [[a, 0], [a + .5, .34], [b - .6, .3], [b, 0]])
    for (let t = a + .1; t < b - .4; t += .16 + rnd() * .5) {
      const n = 1 + Math.floor(rnd() * 3), hz = 240 + rnd() * 900
      for (let i = 0; i < n; i++) if (t + i * .11 < duration - .7) clank(t + i * .11, hz, .02 + rnd() * .035, .14 + rnd() * .4)
    }
  }
  // Trees going down
  for (let i = 0; i < 9; i++) { const t = .4 + i * .16; breath('bandpass', 700 + rnd() * 900, [[t, 0], [t + .05, .1], [t + .4, 0]]) }
  // The old yard: wind, the roof giving way, the storm and the fall
  breath('bandpass', 520, [[cuts.forfall, 0], [cuts.forfall + 1, .07], [impact - 3, .1], [impact - 1, .2], [impact + 1.5, .08], [cuts.idag + 1, .02], [duration - .1, 0]], 1.6)
  breath('highpass', 2600, [[impact - 2.6, 0], [impact - 1.4, .07], [impact + 1.2, .05], [impact + 2.4, 0]])
  const roof = cuts.forfall + 3.7
  for (let i = 0; i < 7; i++) clank(roof + i * .13, 170 + rnd() * 240, .05, .5)
  breath('lowpass', 210, [[impact - 2.2, 0], [impact - .3, .16], [impact, .5], [impact + .5, .25], [impact + 2.4, 0]])
  for (const [dt, hz] of [[0, 61], [.03, 118], [.12, 203], [.33, 94], [.61, 262]]) clank(impact + dt, hz, .075, 1.5)
  return wav(await ctx.startRendering())
}
