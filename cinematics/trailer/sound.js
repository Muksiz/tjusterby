import { wav } from '../intro/audio.js'
import { renderIntroFoley } from './foley.js'
import { beat, cuts, duration, musicStart } from './film.js'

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

// One quiet lift bell in the break between the last band hit and the piano.
function arrival(out) {
  const lift = cuts.find((cut) => cut.id === 'lift')
  const offset = Math.round((lift.start + 9 * beat) * rate)
  const left = out.getChannelData(0)
  const right = out.getChannelData(1)
  for (let i = 0; i < 1.65 * rate; i++) {
    const t = i / rate
    const phase = 2 * Math.PI * 880 * t
    const bell = Math.sin(phase) + 0.32 * Math.sin(phase * 2.01) + 0.11 * Math.sin(phase * 4.12)
    const level = Math.min(1, t * 240) * Math.exp(-4.3 * t)
    left[offset + i] += 0.066 * level * bell
    right[offset + i] += 0.078 * level * bell
  }
}

export async function audio(bytes) {
  const ctx = new OfflineAudioContext(2, Math.round(duration * rate), rate)
  const out = ctx.createBuffer(2, ctx.length, rate)
  if (bytes) mixAt(out, await ctx.decodeAudioData(bytes), musicStart, 0.87)
  mixAt(out, await renderIntroFoley(rate), 0)
  arrival(out)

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
