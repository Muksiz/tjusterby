import { wav } from '../intro/audio.js'
import { mixFoley } from './foley.js'
import { duration } from './film.js'

const rate = 48000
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
  mixFoley(out.getChannelData(0), out.getChannelData(1), rate, !!bytes)
  return wav(out)
}
