// The 745's recorded engine for the trailer's intro (not the game's: cinematics/game-intro/film/ keeps its synthesis), played as the game
// plays its M5 and Supra (src/audio/enginesound.js): a bank of loops cut from recordings of a Volvo D24 at known revs
// (audio/745.wav, laid out in audio/745bank.json; bake/dieselaudio.py makes both), each played faster or slower with the
// revs, the two nearest crossfaded, the bands under power while it pulls and the coasting ones when it lets off.
// Scheduled on a clock of its own (seconds), so it renders offline with the film's sound.
import layout from './audio/745bank.json'
import { SEIZE } from './art/night745.js'

const IDLE = 750, TOP = 3900

// (each loop's place in the WAV, in seconds: the idle, then the power bands, then the coasting ones)
function regions() {
  let at = 0
  const region = ([rpm, length]) => ({ rpm, start: at, end: (at += length) })
  const idle = region(layout.idle)
  return { idle, power: [idle, ...layout.power.map(region)], coast: layout.coast.map(region) }
}

export async function loadEngine(ctx) {
  const response = await fetch(new URL('./audio/745.wav', import.meta.url).href)
  if (!response.ok) throw new Error('745 audio: ' + response.status)
  return ctx.decodeAudioData(await response.arrayBuffer())
}

export function recordedEngine(ctx, out, buffer) {
  const { idle, power, coast } = regions()
  const master = ctx.createGain()
  master.gain.value = 0
  master.connect(out)
  const voice = () => ({ clip: null, level: null, source: null })
  const voices = [voice(), voice(), voice(), voice()]
  // (as the game's: a voice keeps its loop while the revs stay in its range, and fades out on leaving it)
  function tune(v, clip, rpm, volume, t) {
    if (v.clip !== clip) {
      if (v.source) {
        v.level.gain.setTargetAtTime(0, t, 0.015)
        v.source.stop(t + 0.09)
      }
      v.clip = clip
      v.source = null
      if (!clip) return
      v.level = ctx.createGain()
      v.level.gain.value = 0
      v.level.connect(master)
      const source = (v.source = ctx.createBufferSource())
      source.buffer = buffer
      source.loop = true
      source.loopStart = clip.start
      source.loopEnd = clip.end
      source.playbackRate.value = rpm / clip.rpm
      source.connect(v.level)
      source.start(t, clip.start)
    }
    if (!clip) return
    v.rate = rpm / clip.rpm
    v.source.playbackRate.setTargetAtTime(v.rate, t, 0.019)
    v.level.gain.setTargetAtTime(volume, t, 0.02)
  }
  function blend(layers, offset, rpm, volume, t) {
    let i = 0
    while (i + 1 < layers.length && rpm >= layers[i + 1].rpm) i++
    const a = layers[i], b = layers[i + 1]
    const start = a === idle ? IDLE : a.rpm
    const angle = b ? (Math.max(0, (rpm - start) / (b.rpm - start)) * Math.PI) / 2 : 0
    tune(voices[offset + (i % 2)], volume ? a : null, rpm, volume * Math.cos(angle), t)
    tune(voices[offset + 1 - (i % 2)], volume && b ? b : null, rpm, volume * Math.sin(angle), t)
  }
  let dead = false
  return {
    // rpm, load (0..1), level (0..1: by the camera's distance), at time t
    set(rpm, load, level, t) {
      if (dead) return
      const revs = rpm / TOP
      // (off the throttle it coasts, as the game's cars do; the coasting loops start at 2600, so under that it stays on
      // the power bands, quieter)
      const lift = Math.min(1, Math.max(0, (rpm - 950) / 500)) * Math.max(0, 1 - load * 1.4) * Math.min(1, Math.max(0, (rpm - coast[0].rpm + 150) / 300))
      const volume = 0.32 + 0.38 * revs + 0.45 * load
      master.gain.setTargetAtTime(level, t, 0.12)
      blend(power, 0, rpm, lift > 0.995 ? 0 : volume * (1 - lift), t)
      blend(coast, 2, rpm, volume * lift, t)
    },
    // the seizure: the revs sag with the synthesised engine's (cinematics/game-intro/film/diesel.js seize), and the recording goes quiet as
    // it labours, gone before it locks
    seize(t) {
      if (dead) return
      dead = true
      const lock = t + SEIZE.sag + SEIZE.labour
      for (const v of voices) {
        if (!v.source) continue
        // (from the rate it was last given: rendering offline, the parameter's value isn't the scheduled one yet)
        const rate = v.source.playbackRate
        rate.setTargetAtTime(v.rate * 0.8, t, SEIZE.sag / 2.5)
        v.source.stop(lock + 0.05)
      }
      master.gain.setTargetAtTime(0, t + SEIZE.sag * 0.5, 0.3)
      master.gain.setTargetAtTime(0, lock, 0.005)
    },
  }
}
