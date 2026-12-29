// Cut the engine recording made by soundtrack.js against the original instrumental
// and sync the sounds of the press camera, the ship and the film transport to edit.js.
import { rng } from '../../../src/world/geo.js'
import { wav } from './soundtrack.js'
import { cuts, END, MUSIC, IMPACT } from './edit.js'

export async function mix(drive, song) {
  const ctx = new OfflineAudioContext(2, END * 48000, 48000)
  const score = song ?? await fetch(new URL('./negative.mp3', import.meta.url)).then(r => r.arrayBuffer())
  const [engine, music] = await Promise.all([drive, score].map(data => ctx.decodeAudioData(data)))
  const out = ctx.destination
  function play(buffer, at, length, volume, offset = 0, release = .12) {
    const source = ctx.createBufferSource(), gain = ctx.createGain()
    source.buffer = buffer
    gain.gain.setValueAtTime(0, at).linearRampToValueAtTime(volume, at + Math.min(.035, length / 4))
    gain.gain.setValueAtTime(volume, at + length - Math.min(release, length / 2)).linearRampToValueAtTime(0, at + length)
    source.connect(gain).connect(out)
    source.start(at, offset, length)
  }
  play(engine, 0, engine.duration, 1)
  play(music, MUSIC, Math.min(53.95, music.duration), .87, 0, 1.65)
  play(engine, 46.7, 4.5, .47, 1.55, .4)
  play(engine, 53.8, 6.8, .52, 1.8, .9)

  const random = rng(745), noise = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), data = noise.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = random() * 2 - 1
  // A damped resonator, excited by a continuous tone or filtered noise.
  function hit(at, length, hz, to, peak, q = 0, rise = .005) {
    const gain = ctx.createGain(), src = q ? ctx.createBufferSource() : ctx.createOscillator()
    const node = q ? ctx.createBiquadFilter() : src
    if (q) {
      src.buffer = noise
      src.loop = true
      node.type = 'bandpass'
      node.Q.value = q
      src.connect(node)
    }
    node.frequency.setValueAtTime(hz, at).exponentialRampToValueAtTime(to, at + length)
    gain.gain.setValueAtTime(0, at).linearRampToValueAtTime(peak, at + rise).exponentialRampToValueAtTime(.00001, at + length)
    node.connect(gain).connect(out)
    src.start(at)
    src.stop(at + length)
  }
  function shutter(t) {
    for (const k of [0, .068]) {
      hit(t + k, .078, 2450 - 9500 * k, 820, .41, 1.2)
      hit(t + k, .085, 240, 85, .11)
    }
    hit(t + .13, .32, 860, 1780, .115, 3, .06)
  }
  for (const { cue, start: t } of cuts) {
    switch (cue) {
      case 'shutter': shutter(t); break
      case 'rush':
        hit(t - .34, 1.3, 240, 2800, .17, .85, .36)
        hit(t, .45, 114, 36, .14)
        break
      case 'skid': hit(t - .08, 1.5, 1470, 390, .23, .6, .18); break
      case 'stamp':
        hit(IMPACT, .27, 1050, 230, .46, .6)
        hit(IMPACT, .31, 145, 44, .23)
        break
      case 'clang':
        hit(t, .27, 1050, 230, .32, .6)
        for (const f of [172, 282, 498, 817]) hit(t, 1.6, f, f * .98, .048)
        break
      case 'horn':
        for (const f of t < 30 ? [93, 94.2, 188, 284] : [349, 440]) hit(t, 1.68, f, f * .98, .057, 0, .13)
        break
      case 'tune': hit(t, .46, 4400, 580, .17, .65); break
      case 'paper':
        for (let i = 0; i < 7; i++) hit(t + i * .048, .21, 850 + random() * 2500, 1300, .19, 1)
        break
      case 'coins':
        for (let i = 0; i < 4; i++) {
          hit(t + i * .5 + .23, .15, 146, 41, .15)
          hit(t + i * .5 + .26, .24, 2900, 3050, .26, 14)
        }
        break
      case 'splash':
        hit(t, 1.6, 330, 4300, .22, .45, .08)
        for (let i = 0; i < 36; i++) hit(t + random() * .72, .089, 190 + random() * 690, 1570, .026)
        break
      case 'wind':
        for (let i = 0; i < 24; i++) hit(t + i / 12, .09, 1900, 770, .12, 1.6)
        break
    }
  }
  return wav(await ctx.startRendering())
}
