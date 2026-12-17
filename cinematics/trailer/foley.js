import { cuts } from './film.js'
import { walkProgress, driveTelemetry } from './art/openingTiming.js'

const cue = Object.fromEntries(cuts.map((c) => [c.id, c]))
const SFX_BASE = '/cinematics/trailer/sfx/'

const CLIPS = [
  'wind-storm',
  'wind-whistle',
  'breath-slow',
  'breath-heavy',
  'breath-sigh',
  'gasp-1',
  'gasp-2',
  'wolf-1',
  'wolf-2',
  'wolf-3',
  'snow-steps',
  'snow-shifts',
  'twigs',
  'keys-jingle',
  'car-alarm',
  'car-unlock',
  'car-door-open',
  'car-door-slam',
  'start-button',
  'car-crank',
  'wipers',
]

// Renders the intro-only CC0 soundscape (`title` tail, `awaken`, `nightdrive`) into a stereo
// AudioBuffer at `rate` Hz. Everything after `nightdrive.end` is left completely silent for music.
export async function renderIntroFoley(rate = 48000) {
  if (!cue.awaken || !cue.nightdrive) return null
  const introEnd = cue.nightdrive.end
  const ctx = new OfflineAudioContext(2, Math.ceil(introEnd * rate), rate)

  const decoded = await Promise.all(
    CLIPS.map(async (name) => {
      const res = await fetch(`${SFX_BASE}${name}.ogg`)
      if (!res.ok) return [name, null]
      return [name, await ctx.decodeAudioData(await res.arrayBuffer())]
    }),
  )
  const bank = Object.fromEntries(decoded)

  const aw0 = cue.awaken.start
  const nd0 = cue.nightdrive.start
  const doorCloseAbs = aw0 + 53.1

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

  // 1. Continuous Finnish blizzard wind (`wind-storm` + `wind-whistle`), J-cutting across `title` tail,
  // raging across `awaken`, instantly muffling behind BMW cabin glass at `doorCloseAbs`, and subsiding at dawn.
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
    for (let tAbs = t0; tAbs <= t1; tAbs += step) {
      const awT = tAbs - aw0
      const ndT = tAbs - nd0
      let stormEnv = 1
      if (awT < 0) stormEnv = Math.max(0, (awT + 1.8) / 1.8) ** 2 * 0.72
      else if (ndT >= 0) {
        const tel = driveTelemetry(ndT)
        const endFade = ndT > 34.4 ? Math.max(0, (36 - ndT) / 1.6) : 1
        stormEnv = (0.08 + 0.92 * tel.wind) * endFade
      }
      const inCabin = tAbs >= doorCloseAbs ? Math.min(1, (tAbs - doorCloseAbs) / 0.14) : 0
      const gust = 0.84 + 0.16 * Math.sin(tAbs * 0.62) + 0.09 * Math.sin(tAbs * 1.48 + 1.2)
      const cut = 6200 * (1 - inCabin) + 320 * inCabin
      const g = Math.max(0.0001, stormEnv * gust * (1 - inCabin * 0.66))
      stormLP.frequency.setValueAtTime(cut, tAbs)
      stormGain.gain.setValueAtTime(g, tAbs)
    }
    stormGain.gain.linearRampToValueAtTime(0.0001, t1)
  }

  // 2. Human breathing, startled gasps on wolf howls, heavy snow-trudging panting, and relieved cabin sigh.
  // Groggy wake-up breathing (0.4 -> 6.2 s)
  oneshot('breath-slow', aw0 + 0.4, { offset: 0.2, dur: 5.8, gain: 0.34, fadeIn: 0.5, fadeOut: 0.25 })
  // Sharp startled male gasp right after the 1st wolf howl (6.45 s)
  oneshot('gasp-1', aw0 + 6.42, { gain: 0.44, fadeIn: 0.015, fadeOut: 0.1 })
  // Panicked breathing while looking around scared & finding the BMW keys (7.2 -> 24.4 s)
  looped('breath-heavy', aw0 + 7.2, aw0 + 24.4, { offset: 0.0, gain: 0.36, rate: 0.96, fadeIn: 0.2, fadeOut: 0.2 })
  // Heavy out-of-breath trudging through deep snow (24.6 -> 35.8 s, pauses during 3rd wolf gasp, resumes 36.5 -> 50.6 s)
  looped('breath-heavy', aw0 + 24.6, aw0 + 35.85, { offset: 4.5, gain: 0.46, rate: 1.04, fadeIn: 0.15, fadeOut: 0.12 })
  // Second sharp startled male gasp on the closer mid-forest wolf howl (35.95 s)
  oneshot('gasp-2', aw0 + 35.92, { gain: 0.52, fadeIn: 0.015, fadeOut: 0.08 })
  looped('breath-heavy', aw0 + 36.55, aw0 + 50.6, { offset: 11.2, gain: 0.48, rate: 1.08, fadeIn: 0.18, fadeOut: 0.35 })
  // Deep relieved male exhale right after slamming the BMW door shut (nightdrive + 0.28 s)
  oneshot('breath-sigh', nd0 + 0.28, { gain: 0.44, fadeIn: 0.04, fadeOut: 0.22 })

  // 3. Three distinct wild solitary wolf howls with stereo forest echo passes (`awaken`).
  function wolfWithEcho(clip, offsetSec, dur, gain, pan, lpf) {
    oneshot(clip, aw0 + offsetSec, { dur, gain, pan, lpf, fadeIn: 0.14, fadeOut: 0.55 })
    oneshot(clip, aw0 + offsetSec + 0.42, { dur: dur * 0.9, gain: gain * 0.34, pan: -pan * 0.55, lpf: lpf * 0.58, fadeIn: 0.18, fadeOut: 0.6 })
  }
  wolfWithEcho('wolf-1', 6.15, 5.2, 0.88, -0.56, 2500) // primary eerie wolf howl (left-back)
  wolfWithEcho('wolf-2', 9.2, 4.6, 0.52, 0.62, 1850) // distant answering howl (far right)
  wolfWithEcho('wolf-3', 35.55, 5.0, 0.96, 0.64, 2900) // closer mid-forest howl (right)

  // 4. Deep snow wake-up shifts, 62 m deep-snow trudging footsteps, and brushing snow-laden spruce twigs.
  // Wake-up & kneeling shifts in snow
  oneshot('snow-shifts', aw0 + 1.95, { offset: 0.05, dur: 0.65, gain: 0.34, pan: -0.15 })
  oneshot('snow-shifts', aw0 + 3.65, { offset: 1.8, dur: 0.72, gain: 0.36, pan: 0.18 })
  oneshot('snow-shifts', aw0 + 15.05, { offset: 4.7, dur: 0.65, gain: 0.32, pan: -0.12 })
  oneshot('snow-shifts', aw0 + 19.35, { offset: 6.4, dur: 0.75, gain: 0.34, pan: 0.14 })

  // Deep snow trudge toward the BMW M5 (24.6 -> 49.9 s, pausing cleanly during 3rd wolf freeze at 35.85 -> 37.25 s)
  looped('snow-steps', aw0 + 24.6, aw0 + 35.88, { offset: 0.15, gain: 0.68, rate: 1.08, fadeIn: 0.08, fadeOut: 0.12 })
  looped('snow-steps', aw0 + 37.25, aw0 + 50.0, { offset: 12.4, gain: 0.74, rate: 1.12, fadeIn: 0.08, fadeOut: 0.18 })

  // Brushing past snow-heavy spruce branches along the forest corridor
  oneshot('twigs', aw0 + 29.8, { offset: 0.0, dur: 1.35, gain: 0.34, pan: -0.46, lpf: 4200 })
  oneshot('twigs', aw0 + 42.6, { offset: 2.55, dur: 1.45, gain: 0.32, pan: 0.44, lpf: 4200 })

  // 5. Crisp metallic BMW keys & keyring jingle at pickup beside the empty whiskey bottle (17.55 s).
  oneshot('keys-jingle', aw0 + 17.52, { gain: 1.35, pan: 0.16, fadeIn: 0.02, fadeOut: 0.2 })

  // 6. Spatialized pulsing car anti-theft alarm (20.8 -> 50.6 s): faint & muffled at 62 m, loud & clear up close!
  if (bank['car-alarm']) {
    const aStart = aw0 + 20.8
    const aEnd = aw0 + 50.6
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
    for (let tAbs = aStart; tAbs <= aEnd; tAbs += step) {
      const tRel = tAbs - aStart
      const w = walkProgress(20.8 + tRel)
      const introFade = Math.min(1, tRel / 2.6)
      const cut = 420 + w * w * 3200
      const distGain = Math.max(0.0001, (0.036 + 0.165 * w ** 2.0) * introFade)
      lp.frequency.setValueAtTime(cut, tAbs)
      g.gain.setValueAtTime(distGain, tAbs)
    }
    g.gain.linearRampToValueAtTime(0.0001, aEnd)
    src.start(aStart, 0.05)
    src.stop(aEnd + 0.03)
  }

  // 7. Key-fob unlock chirp (50.6 s) -> exterior door handle pull & open (51.45 s) -> heavy interior door slam (53.05 s).
  oneshot('car-unlock', aw0 + 50.55, { gain: 0.72, pan: 0.08, fadeIn: 0.015, fadeOut: 0.12 })
  oneshot('car-door-open', aw0 + 51.42, { gain: 0.62, pan: -0.24, fadeIn: 0.015, fadeOut: 0.12 })
  oneshot('car-door-slam', aw0 + 53.02, { gain: 0.78, pan: -0.15, fadeIn: 0.01, fadeOut: 0.12 })

  // 8. Inside the BMW M5 (`nightdrive`): Start button click -> starter crank -> stereo wipers.
  oneshot('start-button', nd0 + 1.46, { gain: 0.72, pan: 0.16, fadeIn: 0.01, fadeOut: 0.08 })
  oneshot('car-crank', nd0 + 1.62, { dur: 0.92, gain: 0.68, lpf: 2600, fadeIn: 0.02, fadeOut: 0.12 })

  // Stereo interior windshield wipers synced to visual wiper stroke cadence (2.85 -> 28.6 s), fading as snow clears.
  if (bank.wipers) {
    const wStart = nd0 + 2.85
    const wEnd = nd0 + 28.7
    const src = ctx.createBufferSource()
    src.buffer = bank.wipers
    src.loop = true
    src.loopStart = 0.15
    src.loopEnd = Math.max(1, bank.wipers.duration - 0.2)
    src.playbackRate.setValueAtTime(1.4, 0)

    const g = ctx.createGain()
    g.gain.setValueAtTime(0.0001, wStart)
    src.connect(g).connect(master)

    const step = 0.08
    for (let tAbs = wStart; tAbs <= wEnd; tAbs += step) {
      const ndT = tAbs - nd0
      const snowAmt = driveTelemetry(ndT).snow
      const fadeIn = Math.min(1, (tAbs - wStart) / 0.35)
      const fadeOut = Math.min(1, (wEnd - tAbs) / 0.8)
      const wg = Math.max(0.0001, 0.22 * (0.35 + 0.65 * snowAmt) * fadeIn * fadeOut)
      g.gain.setValueAtTime(wg, tAbs)
    }
    g.gain.linearRampToValueAtTime(0.0001, wEnd)
    src.start(wStart, 0.15)
    src.stop(wEnd + 0.03)
  }

  return ctx.startRendering()
}
