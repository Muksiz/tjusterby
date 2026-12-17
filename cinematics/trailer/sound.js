import { wav } from '../intro/audio.js'
import { renderIntroFoley } from './foley.js'
import { duration, passages } from './film.js'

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

// Splice passages from the original stereo master without altering pitch or tempo.
function spliceSong(out, source, gain = 0.87) {
  for (let p = 0; p < passages.length; p++) {
    const [filmStart, songStart, fadeSec] = passages[p]
    const dst = Math.round(filmStart * rate)
    const src = Math.round(songStart * rate)
    const nextFilm = passages[p + 1]?.[0] ?? duration
    const overlap = Math.round(fadeSec * rate)
    const nextFade = Math.round((passages[p + 1]?.[2] ?? 0) * rate)
    const length = Math.min(out.length - dst, Math.round((nextFilm - filmStart) * rate) + nextFade)
    if (src + length > source.length) throw Error('Song ends before the trailer')
    for (let c = 0; c < out.numberOfChannels; c++) {
      const target = out.getChannelData(c)
      const track = source.getChannelData(c % source.numberOfChannels)
      for (let i = 0; i < length; i++) {
        const sample = gain * track[src + i]
        if (overlap > 1 && i < overlap) {
          const angle = (Math.PI * 0.5 * i) / (overlap - 1)
          target[dst + i] = target[dst + i] * Math.cos(angle) + sample * Math.sin(angle)
        } else {
          target[dst + i] = sample
        }
      }
    }
  }
}

export async function audio(bytes) {
  const ctx = new OfflineAudioContext(2, Math.round(duration * rate), rate)
  const out = ctx.createBuffer(2, ctx.length, rate)
  if (bytes) {
    const song = await ctx.decodeAudioData(bytes)
    spliceSong(out, song, 0.87)
    // Resolve the second chorus before the instrumental break.
    const fade = Math.round(2.5 * rate)
    for (let c = 0; c < out.numberOfChannels; c++) {
      const track = out.getChannelData(c)
      for (let i = 0; i < fade; i++) track[out.length - 1 - i] *= Math.sin((i / fade) * (Math.PI / 2))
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
