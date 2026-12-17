import { wav } from '../intro/audio.js'
import { renderIntroFoley } from './foley.js'
import { duration } from './film.js'

const rate = 48000

function mixAt(chL, chR, startSec, rendered) {
  if (!rendered) return
  const off = Math.round(startSec * rate)
  const sL = rendered.getChannelData(0),
    sR = rendered.getChannelData(1)
  const n = Math.min(sL.length, chL.length - off)
  for (let i = 0; i < n; i++) {
    chL[off + i] += sL[i]
    chR[off + i] += sR[i]
  }
}

export async function audio(bytes) {
  const ctx = new OfflineAudioContext(2, Math.round(duration * rate), rate)
  const out = ctx.createBuffer(2, ctx.length, rate)
  if (bytes) {
    const song = await ctx.decodeAudioData(bytes)
    for (let channel = 0; channel < 2; channel++) {
      const target = out.getChannelData(channel),
        track = song.getChannelData(channel % song.numberOfChannels)
      for (let i = 0; i < Math.min(target.length, track.length); i++) target[i] = 0.87 * track[i]
    }
  }
  const chL = out.getChannelData(0),
    chR = out.getChannelData(1)

  // Intro-only sound effects (CC0 recordings).
  // Everything after `awaken` stays completely silent so music can carry the rest of the trailer.
  try {
    mixAt(chL, chR, 0, await renderIntroFoley(rate))
  } catch {
    // Headless environments without served static audio return clean silence.
  }

  // Soft ceiling limiter so overlapping intro peaks never clip.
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
