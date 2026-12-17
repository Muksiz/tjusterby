import { musicStart, forestStart, unlockAt, keysIn, approachAt, forestTime } from './film.js'
import { gust, walkProgress } from './art/openingTiming.js'

const SFX_BASE = '/cinematics/trailer/sfx/'

const CLIPS = [
  'wind-storm',
  'wind-whistle',
  'breath-heavy',
  'wolf-1',
  'snow-steps',
  'snow-shifts',
  'keys-jingle',
  'car-alarm',
  'car-unlock',
]

// Renders the intro-only CC0 soundscape (`presents` tail and `awaken`) into a stereo
// AudioBuffer at `rate` Hz. The music plays alone after the unlock.
export async function renderIntroFoley(rate = 48000) {
  const introEnd = musicStart
  const ctx = new OfflineAudioContext(2, Math.ceil(introEnd * rate), rate)

  const decoded = await Promise.all(
    CLIPS.map(async (name) => {
      const res = await fetch(`${SFX_BASE}${name}.ogg`)
      if (!res.ok) return [name, null]
      return [name, await ctx.decodeAudioData(await res.arrayBuffer())]
    }),
  )
  const bank = Object.fromEntries(decoded)

  const aw0 = forestStart

  const master = ctx.createGain()
  master.gain.setValueAtTime(1, 0)
  master.connect(ctx.destination)

  function makeChain({ gain = 1, pan = 0, lpf = null, hpf = null } = {}) {
    let head = null
    let tail = null
    const push = (node) => {
      if (!head) head = node
      else tail.connect(node)
      tail = node
    }
    if (hpf) {
      const f = ctx.createBiquadFilter()
      f.type = 'highpass'
      f.frequency.setValueAtTime(hpf, 0)
      push(f)
    }
    if (lpf) {
      const f = ctx.createBiquadFilter()
      f.type = 'lowpass'
      f.frequency.setValueAtTime(lpf, 0)
      push(f)
    }
    const g = ctx.createGain()
    g.gain.setValueAtTime(gain, 0)
    push(g)
    if (pan !== 0) {
      const p = ctx.createStereoPanner()
      p.pan.setValueAtTime(Math.max(-1, Math.min(1, pan)), 0)
      push(p)
    }
    tail.connect(master)
    return { input: head, gainNode: g }
  }

  // Schedule a trimmed one-shot CC0 clip with click-free fade-in / fade-out.
  function oneshot(name, when, { offset = 0, dur = null, gain = 1, pan = 0, rate: pb = 1, lpf = null, hpf = null, fadeIn = 0.02, fadeOut = 0.06 } = {}) {
    const buf = bank[name]
    if (!buf) return
    const src = ctx.createBufferSource()
    src.buffer = buf
    src.playbackRate.setValueAtTime(pb, 0)
    const maxPlay = Math.max(0.02, (buf.duration - offset) / pb)
    const playDur = Math.min(dur ?? maxPlay, maxPlay, Math.max(0.02, introEnd - when))
    if (when < 0 || playDur <= 0.02) return

    const { input, gainNode } = makeChain({ gain: 0, pan, lpf, hpf })
    const fi = Math.min(fadeIn, playDur * 0.35)
    const fo = Math.min(fadeOut, playDur * 0.45)
    gainNode.gain.setValueAtTime(0.0001, when)
    gainNode.gain.linearRampToValueAtTime(gain, when + fi)
    gainNode.gain.setValueAtTime(gain, Math.max(when + fi, when + playDur - fo))
    gainNode.gain.linearRampToValueAtTime(0.0001, when + playDur)

    src.connect(input)
    src.start(when, offset, playDur * pb)
    src.stop(when + playDur + 0.02)
  }

  // Schedule a looping CC0 bed with optional custom envelope automation.
  function looped(name, startAbs, endAbs, { offset = 0, gain = 1, pan = 0, rate: pb = 1, lpf = null, hpf = null, fadeIn = 0.08, fadeOut = 0.12 } = {}) {
    const buf = bank[name]
    if (!buf) return null
    const dur = Math.min(endAbs, introEnd) - startAbs
    if (dur <= 0.02) return null

    const src = ctx.createBufferSource()
    src.buffer = buf
    src.loop = true
    src.loopStart = 0.25
    src.loopEnd = Math.max(0.5, buf.duration - 0.35)
    src.playbackRate.setValueAtTime(pb, 0)

    const { input, gainNode } = makeChain({ gain: 0, pan, lpf, hpf })
    if (fadeIn > 0 || fadeOut > 0) {
      const fi = Math.min(fadeIn, dur * 0.35)
      const fo = Math.min(fadeOut, dur * 0.4)
      gainNode.gain.setValueAtTime(0.0001, startAbs)
      gainNode.gain.linearRampToValueAtTime(gain, startAbs + fi)
      gainNode.gain.setValueAtTime(gain, Math.max(startAbs + fi, startAbs + dur - fo))
      gainNode.gain.linearRampToValueAtTime(0.0001, startAbs + dur)
    }

    src.connect(input)
    src.start(startAbs, offset)
    src.stop(startAbs + dur + 0.03)
    return { src, gainNode }
  }

  // Bring the wind in under the credit and match the gusts to the blowing snow.
  if (bank['wind-storm'] || bank['wind-whistle']) {
    const t0 = Math.max(0, aw0 - 1.8)
    const t1 = introEnd
    const stormLP = ctx.createBiquadFilter()
    stormLP.type = 'lowpass'
    stormLP.frequency.setValueAtTime(6200, t0)
    const stormGain = ctx.createGain()
    stormGain.gain.setValueAtTime(0.0001, t0)
    stormLP.connect(stormGain).connect(master)

    const addWindLayer = (name, layerGain, pb = 1) => {
      const buf = bank[name]
      if (!buf) return
      const s = ctx.createBufferSource()
      s.buffer = buf
      s.loop = true
      s.loopStart = 0.6
      s.loopEnd = Math.max(1.2, buf.duration - 0.8)
      s.playbackRate.setValueAtTime(pb, 0)
      const g = ctx.createGain()
      g.gain.setValueAtTime(layerGain, 0)
      s.connect(g).connect(stormLP)
      s.start(t0, 0.6)
      s.stop(t1)
    }
    addWindLayer('wind-storm', 0.35, 1.0)
    addWindLayer('wind-whistle', 0.21, 0.94)

    const step = 0.05
    for (let tAbs = t0; tAbs < t1 - 0.085; tAbs += step) {
      const wind = gust(tAbs)
      const intro = Math.min(1, (tAbs - t0) / (aw0 - t0)) ** 2
      stormLP.frequency.linearRampToValueAtTime(2400 + 3600 * wind, tAbs)
      stormGain.gain.linearRampToValueAtTime(intro * (0.44 + 0.61 * wind), tAbs)
    }
    stormGain.gain.linearRampToValueAtTime(0.0001, t1)
  }

  // The latch transient starts 0.22 seconds into the recording.
  oneshot('car-unlock', unlockAt - 0.22, { gain: 1.15, pan: 0.12 })
  const approach = aw0 + approachAt
  const keys = aw0 + (17.52 - keysIn)
  looped('breath-heavy', aw0, introEnd, { gain: 0.22, fadeIn: 0.25, fadeOut: 0.35 })
  oneshot('wolf-1', aw0 - 1.1, { dur: 4.5, gain: 0.52, pan: -0.56, lpf: 2200, fadeOut: 0.9 })
  oneshot('snow-shifts', aw0 + 0.55, { offset: 4.7, dur: 0.65, gain: 0.32, pan: -0.12 })
  oneshot('keys-jingle', keys, { gain: 1.35, pan: 0.16, fadeOut: 0.2 })
  oneshot('snow-shifts', aw0 + 4.85, { offset: 6.4, dur: 0.75, gain: 0.34, pan: 0.14 })
  looped('snow-steps', approach, introEnd, { offset: 12.4, gain: 0.74, rate: 1.12, fadeOut: 0.18 })

  // The same alarm bridges the jump from the clearing to the car.
  if (bank['car-alarm']) {
    const aStart = aw0 + (20.8 - keysIn)
    const aEnd = unlockAt - 0.08
    const src = ctx.createBufferSource()
    src.buffer = bank['car-alarm']
    src.loop = true
    src.loopStart = 0.05
    src.loopEnd = Math.max(1, bank['car-alarm'].duration - 0.05)

    const lp = ctx.createBiquadFilter()
    lp.type = 'lowpass'
    lp.frequency.setValueAtTime(460, aStart)
    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, aStart)
    src.connect(lp).connect(g).connect(master)

    const step = 0.05
    for (let tAbs = aStart; tAbs < aEnd - 0.08; tAbs += step) {
      const tRel = tAbs - aStart
      const w = walkProgress(forestTime(tAbs - aw0))
      const introFade = Math.min(1, tRel / 0.4)
      const cut = 420 + w * w * 3200
      const distGain = Math.max(0.0001, (0.018 + 0.075 * w ** 2.0) * introFade)
      lp.frequency.setValueAtTime(cut, tAbs)
      g.gain.setValueAtTime(distGain, tAbs)
    }
    g.gain.linearRampToValueAtTime(0.0001, aEnd)
    src.start(aStart, 0.05)
    src.stop(aEnd + 0.03)
  }

  return ctx.startRendering()
}
