import { wav } from '../intro/audio.js'
import { renderIntroFoley } from './foley.js'
import { duration, musicStart, songIn } from './film.js'

const rate = 48000

function mixAt(out, source, start, gain = 1, from = 0) {
  const offset = Math.round(start * rate)
  const length = Math.min(out.length - offset, source.length - from)
  for (let channel = 0; channel < out.numberOfChannels; channel++) {
    const target = out.getChannelData(channel)
    const track = source.getChannelData(channel % source.numberOfChannels)
    for (let i = 0; i < length; i++) target[offset + i] += gain * track[from + i]
  }
}

export async function audio(bytes) {
  const ctx = new OfflineAudioContext(2, Math.round(duration * rate), rate)
  const out = ctx.createBuffer(2, ctx.length, rate)
  if (bytes) {
    const song = await ctx.decodeAudioData(bytes)
    const start = Math.round(songIn * rate)
    if (song.length < start + out.length - Math.round(musicStart * rate))
      throw Error('Trailer requires the 4:51 recording of The Boys of Summer')
    // A short ramp before the first attack prevents a click at the in-point.
    for (let c = 0; c < song.numberOfChannels; c++) {
      const track = song.getChannelData(c)
      const ramp = Math.round(0.02 * rate)
      for (let i = 0; i < ramp; i++) track[start + i] *= i / ramp
    }
    mixAt(out, song, musicStart, 0.87, start)
  }
  mixAt(out, await renderIntroFoley(rate), 0)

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
