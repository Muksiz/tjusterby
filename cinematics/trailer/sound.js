import { wav } from '../intro/audio.js'
import { createDiesel } from '../game-intro/film/diesel.js'
import { CARDS, DRIVE, NIGHT, driveFrame, loadAt } from './art/night745.js'
import { loadEngine, recordedEngine } from './engine745.js'
import { duration, musicStart } from './film.js'

const rate = 48000

function mixAt(out, source, start, gain = 1) {
  const offset = Math.round(start * rate)
  const length = Math.min(out.length - offset, source.length)
  for (let channel = 0; channel < out.numberOfChannels; channel++) {
    const target = out.getChannelData(channel)
    const track = source.getChannelData(channel % source.numberOfChannels)
    for (let i = 0; i < length; i++) target[offset + i] += gain * track[i]
  }
}

// The 745's drive as the game's intro sounds it (cinematics/game-intro/film/scene.js), as loud as the camera is near, pulling as the drive
// speeds up, until it seizes: here a real Volvo D24 (engine745.js, recordings played as the game plays its M5) over the
// game's synthesised diesel (cinematics/game-intro/film/diesel.js), which keeps its injectors' clatter under it and, as the recording
// fades, comes up to seize as in the game; and the winter night's wind, very low, under it all. Rendered offline on the
// film's own clock, from the first shot.
// (how loud the synthesised engine is as it seizes, where the recording was at 2 over it at 0.09)
const SEIZE_LEVEL = 3
async function drive() {
  const ctx = new OfflineAudioContext(2, Math.ceil((DRIVE + 0.5) * rate), rate)
  const out = ctx.createGain()
  // (about as loud as the song that follows it, a little under)
  out.gain.value = 0.23
  out.connect(ctx.destination)
  // (the recording leading, the synthesis well under it)
  const synth = ctx.createGain()
  synth.gain.value = 0.09
  synth.connect(out)
  const real = ctx.createGain()
  real.gain.value = 2
  real.connect(out)
  const engine = recordedEngine(ctx, real, await loadEngine(ctx))
  let seed = 9
  const noise = ctx.createBuffer(1, 2 * rate, rate),
    d = noise.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1
  let clock = 0
  const diesel = createDiesel({ ctx, out: synth, noise }, () => clock)
  const wind = ctx.createBufferSource()
  wind.buffer = noise
  wind.loop = true
  const low = ctx.createBiquadFilter()
  low.type = 'lowpass'
  low.frequency.value = 380
  const bed = ctx.createGain()
  bed.gain.value = 0
  wind.connect(low).connect(bed).connect(out)
  wind.start()
  bed.gain.setTargetAtTime(0.05, 0, 1.5)
  let broke = false
  for (let f = 0; f < DRIVE; f += 1 / 30) {
    clock = f
    const F = driveFrame(f)
    if (!F.broke) {
      // The throttle opens as the rear wheels break loose, before road speed rises.
      const load = Math.max(loadAt(F.td), F.power), level = Math.min(1, 13 / Math.max(6, F.dist))
      const rpm = F.rpm + 1000 * F.power
      diesel.set(rpm, load, level)
      engine.set(rpm, load, level, f)
    } else if (!broke) {
      broke = true
      diesel.seize()
      engine.seize(f)
      // the seizure is the game's own (cinematics/game-intro/film/diesel.js seize): as the recording fades out, the synthesised engine
      // comes up to carry it, sagging, labouring and locking
      synth.gain.setValueAtTime(0.09, f)
      synth.gain.setTargetAtTime(SEIZE_LEVEL * Math.min(1, 13 / Math.max(6, F.dist)), f, 0.06)
    }
  }
  bed.gain.setTargetAtTime(0.02, DRIVE - NIGHT.hold * 0.6, 0.8)
  return ctx.startRendering()
}

export async function audio(bytes) {
  const ctx = new OfflineAudioContext(2, Math.round(duration * rate), rate)
  const out = ctx.createBuffer(2, ctx.length, rate)
  if (bytes) {
    const song = await ctx.decodeAudioData(bytes)
    if (song.duration < duration - musicStart) throw Error('Song ends before the trailer')
    // One unbroken take from the first note, faded out under the title.
    mixAt(out, song, musicStart, 0.87)
    const fade = Math.round(2.5 * rate)
    for (let c = 0; c < out.numberOfChannels; c++) {
      const track = out.getChannelData(c)
      for (let i = 0; i < fade; i++) track[out.length - 1 - i] *= Math.sin((i / fade) * (Math.PI / 2))
    }
  }
  // The intro's sound, from the first shot after the cards; it stops on the cut to the song.
  const night = await drive()
  const cut = Math.round((musicStart - CARDS) * rate)
  for (let c = 0; c < night.numberOfChannels; c++) night.getChannelData(c).fill(0, Math.min(cut, night.length))
  mixAt(out, night, CARDS)

  const chL = out.getChannelData(0)
  const chR = out.getChannelData(1)
  // Limit both channels together when effects overlap.
  for (let k = 0; k < chL.length; k++) {
    const peak = Math.max(Math.abs(chL[k]), Math.abs(chR[k]))
    if (peak > 0.962) {
      const g = 0.962 / peak
      chL[k] *= g
      chR[k] *= g
    }
  }
  return wav(out)
}
