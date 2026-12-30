// Keep the winter diesel, mix the local recording or the bundled instrumental,
// and layer subtle Supra and background vehicle engine sounds under the montage.
import { wav } from './soundtrack.js'
import { END, MUSIC, FIRST } from './edit.js'
import { addVehicleAudio } from './vehiclesound.js'

export async function mix(drive, song) {
  const ctx = new OfflineAudioContext(2, Math.ceil(END * 48000), 48000)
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
    play(music, MUSIC - .035, END - MUSIC + .035, .66, FIRST - .035, 1.8)
  } else {
    // Fit two passes of the bundled score to the extended edit.
    const half = (END - MUSIC) / 2
    for (const at of [MUSIC, MUSIC + half]) play(music, at, half, .87, 0, .35, music.duration / half)
  }
  await addVehicleAudio(ctx, out)
  return wav(await ctx.startRendering())
}
