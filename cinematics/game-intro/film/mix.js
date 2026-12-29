// Keep the winter diesel and mix the local recording or the bundled instrumental.
import { wav } from './soundtrack.js'
import { END, MUSIC, FIRST, SPLICE, CHORUS, IMPACT } from './edit.js'

export async function mix(drive, song) {
  const ctx = new OfflineAudioContext(2, END * 48000, 48000)
  const score = song ?? await fetch(new URL('./negative.mp3', import.meta.url)).then(r => r.arrayBuffer())
  const [engine, music] = await Promise.all([drive, score].map(data => ctx.decodeAudioData(data)))
  const out = ctx.destination
  function play(buffer, at, length, volume, offset = 0, release = .12, speed = 1) {
    const source = ctx.createBufferSource(), gain = ctx.createGain()
    source.buffer = buffer
    source.playbackRate.value = speed
    gain.gain.setValueAtTime(0, at).linearRampToValueAtTime(volume, at + Math.min(.035, length / 4))
    gain.gain.setValueAtTime(volume, at + length - Math.min(release, length / 2)).linearRampToValueAtTime(0, at + length)
    source.connect(gain).connect(out)
    source.start(at, offset)
    source.stop(at + length)
  }
  play(engine, 0, engine.duration, 1)
  if (song) {
    play(music, MUSIC, SPLICE - FIRST + .035, .66, FIRST - .035, .035)
    play(music, IMPACT, END - IMPACT, .66, CHORUS - .035, 1.8)
  } else {
    play(music, MUSIC, END - MUSIC, .87, 0, 1.65, music.duration / (END - MUSIC))
  }
  return wav(await ctx.startRendering())
}
