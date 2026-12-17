import { wav } from '../intro/audio.js'
import { renderIntroFoley } from './foley.js'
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

export async function audio(bytes) {
  const ctx = new OfflineAudioContext(2, Math.round(duration * rate), rate)
  const out = ctx.createBuffer(2, ctx.length, rate)
  if (bytes) {
    const song = await ctx.decodeAudioData(bytes)
    if (song.length < out.length - Math.round(musicStart * rate))
      throw Error('Song ends before the trailer')
    mixAt(out, song, musicStart, 0.87)
    // Resolve the second chorus before the instrumental break.
    const fade = Math.round(2.5 * rate)
    for (let c = 0; c < out.numberOfChannels; c++) {
      const track = out.getChannelData(c)
      for (let i = 0; i < fade; i++) track[out.length - 1 - i] *= Math.sin(i / fade * Math.PI / 2)
    }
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
