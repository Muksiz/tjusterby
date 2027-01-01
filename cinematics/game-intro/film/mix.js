// Keep the winter diesel, mix the local recording or the bundled instrumental,
// and layer subtle Supra and background vehicle engine sounds under the montage.
import { wav } from './soundtrack.js'
import { DRIVE_IN, END, LANDING, MUSIC, REPRISE, SKIP } from './edit.js'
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
  // Leave two silent frames before the first note.
  play(engine, 0, MUSIC - 2 / 30, 1, DRIVE_IN, .32, 1, .28)
  if (song) {
    // Align the two kick transients (75 samples apart at 48 kHz). Blend over
    // their matching first cycle, where both recordings have the same level.
    const first = .51 + 1 / 150, overlap = .016
    const resume = REPRISE + .0065
    play(music, MUSIC, resume + overlap - MUSIC, .66, first, overlap, 1, .054)
    play(music, resume, END - resume, .66, first + resume - MUSIC + SKIP - 75 / 48000, END - LANDING - 1, 1, overlap)
  } else {
    // Fit two passes of the bundled score to the montage, and begin a third that fades as the camera comes down to the game.
    const half = (LANDING - MUSIC) / 2
    for (const at of [MUSIC, MUSIC + half]) play(music, at, half, .87, 0, .35, music.duration / half)
    play(music, LANDING, END - LANDING, .87, 0, END - LANDING - 1, music.duration / half)
  }
  await addVehicleAudio(ctx, out)
  return wav(await ctx.startRendering())
}
