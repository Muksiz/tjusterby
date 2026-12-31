// Real car-crash and collision audio bank (public/audio/crashes.wav, laid out by crashbank.json).
// Lazily fetched and decoded once the player drives a car (preload) or on first collision, never at page startup.
// Used by sound.js (carCrash, carBump, crash), falling back cleanly when the buffer is not yet decoded.
import crashLayout from './crashbank.json'

export function parseCrashBank(layout = crashLayout) {
  let at = 0
  const slice = durations => durations.map(duration => {
    const start = at
    at += duration
    return { start, duration }
  })
  return { fatal: slice(layout.fatal), bump: slice(layout.bump), total: at }
}

async function loadCrashes(ctx) {
  const response = await fetch('./audio/crashes.wav')
  if (!response.ok) throw new Error('crash audio: ' + response.status)
  return ctx.decodeAudioData(await response.arrayBuffer())
}

// audio(): () => { ctx, out } | null; load: (ctx) => Promise<AudioBuffer>; rnd: () => number
export function createCrashSound(audio, load = loadCrashes, rnd = Math.random, layout = crashLayout) {
  const bank = parseCrashBank(layout)
  const prev = { fatal: -1, bump: -1 }
  let state = null

  function ensure(ctx) {
    if (state && (state.buffer || ctx.currentTime < state.retry)) return state.buffer
    const entry = { buffer: null, retry: Infinity }
    state = entry
    load(ctx).then(buffer => { entry.buffer = buffer }).catch(err => {
      console.warn(err)
      entry.retry = ctx.currentTime + 10
    })
    return null
  }

  function pick(kind) {
    const list = bank[kind]
    let i = Math.floor(rnd() * (list.length - (prev[kind] >= 0 && list.length > 1 ? 1 : 0)))
    if (prev[kind] >= 0 && list.length > 1 && i >= prev[kind]) i++
    prev[kind] = i
    return list[i]
  }

  return {
    preload() {
      const bus = audio()
      if (bus) ensure(bus.ctx)
    },
    // Returns true if played from the real crash bank, false so caller can fall back to synth
    play(kind, severity = 1) {
      const bus = audio()
      if (!bus) return false
      const { ctx, out } = bus
      const buffer = ensure(ctx)
      if (!buffer) return false
      const s = Math.max(.1, Math.min(1, severity))
      const clip = pick(kind === 'fatal' ? 'fatal' : 'bump')
      const t = ctx.currentTime
      const source = ctx.createBufferSource(), level = ctx.createGain()
      source.buffer = buffer
      if (kind === 'fatal') {
        // Slightly pitched down for cinematic heavy-wreck weight + punchy low-end chassis thump
        source.playbackRate.value = .88 + .14 * rnd()
        level.gain.setValueAtTime(.92 + .26 * s, t)
        source.connect(level).connect(out)
        source.start(t, clip.start, clip.duration)
        const sub = ctx.createOscillator(), subG = ctx.createGain()
        sub.type = 'sine'
        sub.frequency.setValueAtTime(72, t)
        sub.frequency.exponentialRampToValueAtTime(24, t + .55)
        subG.gain.setValueAtTime(.0001, t)
        subG.gain.exponentialRampToValueAtTime(.55 + .2 * s, t + .006)
        subG.gain.exponentialRampToValueAtTime(.0001, t + .6)
        sub.connect(subG).connect(out)
        sub.start(t); sub.stop(t + .65)
      } else {
        // Light scrapes stay darker and tighter; heavy slams hit deep with full metallic bite
        const tone = ctx.createBiquadFilter()
        tone.type = 'lowpass'
        tone.frequency.value = 1100 + 11000 * s * s
        source.playbackRate.value = 1.12 - .24 * s + (rnd() - .5) * .1
        level.gain.setValueAtTime(.22 + .78 * s, t)
        source.connect(tone).connect(level).connect(out)
        source.start(t, clip.start, clip.duration)
      }
      return true
    },
  }
}
