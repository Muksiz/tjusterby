// Keep the winter diesel, mix the local recording or the bundled instrumental,
// and layer subtle Supra and background vehicle engine sounds under the montage.
import { wav } from './soundtrack.js'
import { DRIVE_IN, END, MUSIC, REPRISE, SKIP } from './edit.js'
import { addVehicleAudio } from './vehiclesound.js'

export async function mix(drive, song) {
  const ctx = new OfflineAudioContext(2, Math.ceil(END * 48000), 48000)
  const score = song ?? await fetch(new URL('./negative.mp3', import.meta.url)).then(r => r.arrayBuffer())
  const [engine, music] = await Promise.all([drive, score].map(data => ctx.decodeAudioData(data)))
  const out = ctx.destination
  function play(buffer, at, length, volume, offset = 0, release = .12, speed = 1, attack = .035) {
    const source = ctx.createBufferSource(), gain = ctx.createGain()
    source.buffer = buffer
    source.playbackRate.value = speed
    gain.gain.setValueAtTime(0, at).linearRampToValueAtTime(volume, at + Math.min(attack, length / 4))
    gain.gain.setValueAtTime(volume, at + length - Math.min(release, length / 2)).linearRampToValueAtTime(0, at + length)
    source.connect(gain).connect(out)
    source.start(at, offset)
    source.stop(at + length)
  }
  play(engine, 0, MUSIC, 1, DRIVE_IN, .385, 1, .28)
  if (song) {
    // Skip 16 beats at normal speed. Finish the crossfade just before the drum attack.
    const first = .51 + 1 / 150, overlap = 2600 / ctx.sampleRate
    const join = REPRISE - .005 - 700 / ctx.sampleRate
    play(music, MUSIC, join - MUSIC, .66, first, overlap, 1, overlap)
    const resume = join - overlap
    play(music, resume, END - resume, .66, first + resume - MUSIC + SKIP, 1.8, 1, overlap)
  } else {
    // Fit two passes of the bundled score to the montage.
    const half = (END - MUSIC) / 2
    for (const at of [MUSIC, MUSIC + half]) play(music, at, half, .87, 0, .35, music.duration / half)
  }
  await addVehicleAudio(ctx, out)
  return wav(await ctx.startRendering())
}
