import { wav } from '../intro/audio.js'
import { renderIntroFoley } from './foley.js'
import { cuts, duration } from './film.js'
import { DRIVE_TRACE, NIGHTDRIVE_DUR } from './art/openingTiming.js'
import { M5 } from '../../src/world/m5drive.js'
import { CAR } from '../../src/world/walk.js'
import { rng } from '../intro/lib/rand.js'
import bankLayout from '../../src/m5bank.json'

const rate = 48000

// Offline port of the game's BMW M5 sound engine (src/enginesound.js):
// exact intake filter, cosine/sine equal-power RPM crossfades across power & coast slices,
// road rumble, tyre scrub, snow grit, turbo whine, hybrid motor whine, and loaded upshift pops + thump.
async function renderGameM5(m5Bytes, trace, dur, { cabin = true, startAt = 0, fadeInSec = 0.25, fadeOutSec = 1.4, gainScale = 0.58 } = {}) {
  if (!m5Bytes) return null

  const ctx = new OfflineAudioContext(2, Math.round(dur * rate), rate)
  const buffer = await ctx.decodeAudioData(m5Bytes)
  const rnd = rng(cabin ? 771 : 991)

  let popStart = 0
  const region = ([rpm, len]) => {
    const start = popStart
    popStart += len
    return { rpm, start, end: popStart }
  }
  const idle = region(bankLayout.idle)
  const power = [idle, ...bankLayout.power.map(region)]
  const coast = bankLayout.coast.map(region)

  const noiseBuf = ctx.createBuffer(1, rate * 6, rate)
  const ndData = noiseBuf.getChannelData(0)
  for (let i = 0; i < ndData.length; i++) ndData[i] = 2 * rnd() - 1

  const master = ctx.createGain()
  master.gain.setValueAtTime(0, 0)
  master.connect(ctx.destination)

  const gainAt = (to) => {
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, 0)
    g.connect(to)
    return g
  }

  function air(freq, q) {
    const source = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter(),
      level = gainAt(master)
    filter.type = 'bandpass'
    filter.frequency.setValueAtTime(freq, 0)
    filter.Q.setValueAtTime(q, 0)
    source.buffer = noiseBuf
    source.loop = true
    source.connect(filter).connect(level)
    source.start(0)
    return { source, filter, level }
  }

  const road = air(cabin ? 165 : 530, 0.6),
    turbo = air(1800, 2)
  const scrub = air(900, 16),
    grit = air(2300, 0.8)
  const motor = ctx.createOscillator(),
    whine = gainAt(master)
  motor.frequency.setValueAtTime(190, 0)
  motor.connect(whine)
  motor.start(0)

  const intake = ctx.createBiquadFilter()
  intake.type = 'lowpass'
  intake.Q.setValueAtTime(-0.5, 0)
  intake.frequency.setValueAtTime(cabin ? 640 : 950, 0)
  intake.connect(master)

  const voices = Array.from({ length: 4 }, () => ({ clip: null, level: null, source: null }))

  function tune(v, clip, rpm, volume, t) {
    if (v.clip !== clip) {
      if (v.source) {
        v.level.gain.setTargetAtTime(0, t, 0.015)
        v.source.stop(t + 0.09)
      }
      v.clip = clip
      v.source = null
      if (!clip) return
      v.level = gainAt(intake)
      const source = (v.source = ctx.createBufferSource())
      source.buffer = buffer
      source.loop = true
      source.loopStart = clip.start
      source.loopEnd = clip.end
      source.playbackRate.setValueAtTime(Math.max(0.25, rpm / clip.rpm), t)
      source.connect(v.level)
      source.start(t, clip.start)
    }
    if (!clip) return
    v.source.playbackRate.setTargetAtTime(Math.max(0.25, rpm / clip.rpm), t, 0.019)
    v.level.gain.setTargetAtTime(volume, t, 0.02)
  }

  function blend(layers, offset, rpm, volume, t) {
    let i = 0
    while (i + 1 < layers.length && rpm >= layers[i + 1].rpm) i++
    const a = layers[i],
      b = layers[i + 1]
    const start = a === idle ? M5.idle : a.rpm
    const angle = b ? (Math.max(0, (rpm - start) / (b.rpm - start)) * Math.PI) / 2 : 0
    tune(voices[offset + (i % 2)], volume ? a : null, rpm, volume * Math.cos(angle), t)
    tune(voices[offset + 1 - (i % 2)], volume && b ? b : null, rpm, volume * Math.sin(angle), t)
  }

  let previousPop = -1
  function pop(box, t) {
    const source = ctx.createBufferSource(),
      level = gainAt(master)
    let index = Math.floor(rnd() * (bankLayout.pops - (previousPop >= 0 ? 1 : 0)))
    if (previousPop >= 0 && index >= previousPop) index++
    previousPop = index
    source.buffer = buffer
    source.playbackRate.setValueAtTime(0.89 + 0.22 * rnd(), t)
    level.gain.setValueAtTime(box.intensity * (0.56 + 0.28 * box.mode), t)
    source.connect(level)
    source.start(t, popStart + index * bankLayout.popSeconds, bankLayout.popSeconds)
    if (box.thump) {
      const thud = ctx.createBufferSource(),
        low = ctx.createBiquadFilter()
      thud.buffer = buffer
      low.type = 'lowpass'
      low.frequency.setValueAtTime(165, t)
      thud.playbackRate.setValueAtTime(0.68, t)
      thud.connect(low).connect(level)
      thud.start(t, popStart + index * bankLayout.popSeconds, bankLayout.popSeconds)
    }
  }

  let prevBangs = 0
  for (const step of trace) {
    const t = step.tLocal
    const { box, engineOn, speedKmh, snow } = step
    const fadeIn = engineOn ? Math.min(1, Math.max(0, (t - startAt) / fadeInSec)) : 0
    const fadeOut = t > dur - fadeOutSec ? Math.max(0, (dur - t) / fadeOutSec) : 1
    // Punchy V8 cold-start flare right on ignition (startAt -> startAt + 0.9 s)
    const flare = engineOn ? Math.exp(-Math.max(0, t - startAt) * 3.2) : 0
    master.gain.setTargetAtTime(gainScale * (1 + 0.35 * flare) * fadeIn * fadeOut, t, 0.03)
    if (!engineOn) continue

    const vUnits = speedKmh / 4.86
    const speed = Math.min(1, Math.abs(vUnits) / CAR.top)
    const rpm = Math.max(M5.idle, box.rpm + flare * 950)
    const revs = rpm / M5.redline
    const load = Math.min(1, box.load * (1 - box.cut) + flare * 0.45)
    intake.frequency.setTargetAtTime((cabin ? 640 : 950) + load * (cabin ? 2300 : 9600) + revs * 900, t, 0.045)

    const rolling = Math.sqrt(speed)
    const slip = Math.max(0, box.shiftKick * 0.25)
    road.filter.frequency.setTargetAtTime((cabin ? 165 : 530) * (1 - 0.42 * snow), t, 0.12)
    road.level.gain.setTargetAtTime(rolling * (0.1 + 0.26 * speed), t, 0.15)
    scrub.filter.frequency.setTargetAtTime(740 + 380 * slip + 180 * speed + 35 * Math.sin(37 * t), t, 0.025)
    scrub.level.gain.setTargetAtTime(slip * (1 - 0.8 * snow) * (cabin ? 0.78 : 1.65), t, 0.04)
    grit.filter.frequency.setTargetAtTime(2100 * (cabin ? 0.48 : 1) * (1 - 0.62 * snow), t, 0.1)
    grit.level.gain.setTargetAtTime((rolling + slip) * (0.095 * snow), t, 0.065)
    turbo.filter.frequency.setTargetAtTime(1500 + 3000 * revs, t, 0.1)
    turbo.level.gain.setTargetAtTime((box.electric ? 0 : box.boost) * revs ** 2 * (cabin ? 0.025 : 0.085), t, 0.12)
    motor.frequency.setTargetAtTime(190 + speed * 2100, t, 0.04)
    whine.gain.setTargetAtTime((box.motor * 3 + box.regen * 0.35) * Math.max(0, 1 - speed * 3) * (cabin ? 0.019 : 0.009), t, 0.05)

    const lift = Math.min(1, Math.max(0, (rpm - 950) / 500)) * Math.max(0, 1 - load * 1.4)
    const volume = box.electric ? 0 : (0.32 + 0.38 * revs + 0.45 * load) * (0.8 + 0.2 * box.mode) * (1 - 0.45 * box.cut)
    blend(power, 0, rpm, lift > 0.995 ? 0 : volume * (1 - lift), t)
    blend(coast, 2, rpm, volume * lift, t)
    if (box.bangs > prevBangs) pop(box, t)
    prevBangs = box.bangs
  }

  return ctx.startRendering()
}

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

  // Intro-only sound effects (CC0 recordings + game BMW M5 cabin audio).
  // Everything after `nightdrive` stays completely silent so music can carry the rest of the trailer.
  try {
    const [introFoley, cabRes] = await Promise.all([renderIntroFoley(rate), fetch('/audio/m5-cabin.wav')])
    mixAt(chL, chR, 0, introFoley)
    const nd = cuts.find((x) => x.id === 'nightdrive')
    if (nd && cabRes.ok) {
      mixAt(
        chL,
        chR,
        nd.start,
        await renderGameM5(await cabRes.arrayBuffer(), DRIVE_TRACE, NIGHTDRIVE_DUR, {
          cabin: true,
          startAt: 2.45,
          fadeInSec: 0.2,
          fadeOutSec: 1.4,
          gainScale: 0.58,
        }),
      )
    }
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
