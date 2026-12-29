// The film's sound: the song, and under it the building sites, the storm and the column's fall in impact.js.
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
  const breath = (type, hz, points, q = .7, output = works) => {
    const source = ctx.createBufferSource(), filter = ctx.createBiquadFilter(), gain = ctx.createGain()
    source.buffer = noise
    source.loop = true
    filter.type = type
    filter.frequency.value = hz
    filter.Q.value = q
    gain.gain.setValueAtTime(points[0][1], 0)
    for (const [t, v] of points) gain.gain.linearRampToValueAtTime(v, t)
    source.connect(filter).connect(gain).connect(output)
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
  breath('highpass', 2600, [[impact - 3.4, 0], [impact - 1.4, .032], [impact + 1.2, .02], [impact + 2.4, 0]])
  const roof = cuts.forfall + 3.7
  for (let i = 0; i < 7; i++) clank(roof + i * .13, 170 + rnd() * 240, .05, .5)
  // The weight of the moving shell displaces air just before the galleries hit.
  breath('lowpass', 310, [[impact - 1.8, 0], [impact - .45, .16], [impact - .04, .43], [impact + .12, 0]])
  // The concrete footing cracks, then loose steel and gravel scatter. Shorter bursts carry the upper frequencies.
  for (const [delay, hz, level, length] of [[-.019, 1650, .34, .18], [.01, 380, .66, .52], [.05, 105, 1.05, 1.42],
    [.106, 730, .43, .23], [.172, 2100, .19, .21], [.32, 490, .25, .48], [.49, 1180, .15, .16]]) {
    const t = impact + delay
    breath('bandpass', hz, [[t, 0], [t + .009, level], [t + length * .35, level * .33], [t + length, 0]], .8, ctx.destination)
  }
  await crash(ctx)
  return wav(await ctx.startRendering())
}

// Keep the fall at the same level with and without music. The first heavy knock in steel.ogg
// is at 4.625 s. Short, muffled reflections come back from the tank farm and pipe racks.
async function crash(ctx) {
  const steel = ctx.createBufferSource(), gain = ctx.createGain()
  const response = await fetch(new URL('./steel.ogg', import.meta.url))
  steel.buffer = await ctx.decodeAudioData(await response.arrayBuffer())
  gain.gain.value = .59
  steel.connect(gain).connect(ctx.destination)
  steel.start(impact - 4.625)
  const low = ctx.createBiquadFilter()
  low.frequency.value = 980
  gain.connect(low)
  for (const [delay, level, side] of [[.18, .24, -.64], [.34, .16, .73], [.57, .08, -.28]]) {
    const echo = ctx.createDelay(), volume = ctx.createGain(), pan = ctx.createStereoPanner()
    echo.delayTime.value = delay
    volume.gain.value = level
    pan.pan.value = side
    low.connect(echo).connect(volume).connect(pan).connect(ctx.destination)
  }
  // Ground shock, then the hollow body resonating as its ribs crush into the soil.
  for (const [delay, hz, end, level, decay] of [[0, 83, 39, .27, .64], [.034, 71, 33, .17, 1.25], [.11, 142, 83, .09, .46]]) {
    const t = impact + delay, osc = ctx.createOscillator(), envelope = ctx.createGain()
    osc.frequency.setValueAtTime(hz, t).exponentialRampToValueAtTime(end, t + .13)
    envelope.gain.setValueAtTime(0, t).linearRampToValueAtTime(level, t + .008).exponentialRampToValueAtTime(.0001, t + decay)
    osc.connect(envelope).connect(ctx.destination)
    osc.start(t)
    osc.stop(t + decay)
  }
}
