import { rng } from '../intro/lib/rand.js'
import { cuts, beat, drop } from './film.js'
import { alarmPulse, walkProgress, driveTelemetry, BREATH_EVENTS } from './art/openingTiming.js'

const tau = 2 * Math.PI
const cue = Object.fromEntries(cuts.map((c) => [c.id, c]))

// Envelope follower at 50 Hz. Look ahead one block so a quiet passage can start
// without bringing a prop sound up over the performance. Retain the original fade.
export function headroom(l, r, rate, scored) {
  const step = Math.round(rate / 50)
  const levels = new Float32Array(Math.ceil(l.length / step) + 1)
  for (let i = 0; i < levels.length - 1; i++) {
    let energy = 0
    for (let k = i * step; k < Math.min(l.length, (i + 1) * step); k++) energy += l[k] * l[k] + r[k] * r[k]
    const level = Math.sqrt(energy / (2 * step))
    levels[i] = scored ? Math.min(0.93, level * 5.2) : 0.7
  }
  const smooth = levels.map((_, i) => {
    let total = 0
    for (let j = -5; j <= 5; j++) total += (levels[i + j] ?? 0) * (6 - Math.abs(j))
    return total / 36
  })
  return (k) => {
    const t = k / step,
      i = Math.floor(t),
      f = t - i
    return (1 - f) * smooth[i] + f * smooth[i + 1]
  }
}

// All cues run from the same clock as the picture. Panning is equal power.
// Each generator gets its own filter state, measured in seconds from attack.
export function mixFoley(l, r, rate, scored) {
  const level = headroom(l, r, rate, scored)
  const random = rng(71)
  const white = () => 2 * random() - 1
  const span = (id) => cue[id].end - cue[id].start
  // Where the drums play, the song carries the picture alone.
  const covered = (start) => scored && start >= drop && start < cue.lift.start
  function sound(id, offset, seconds, gain, pan, generate) {
    if (covered(cue[id].start)) return
    const start = Math.round((cue[id].start + offset) * rate)
    const frames = Math.min(Math.round(seconds * rate), Math.min(l.length, Math.round(cue[id].end * rate)) - start)
    const a = Math.cos(((pan + 1) * Math.PI) / 4) * gain
    const b = Math.sin(((pan + 1) * Math.PI) / 4) * gain
    for (let j = 0; j < frames; j++) {
      const t = j / rate,
        u = j / frames
      const frame = start + j
      const v = generate(t, u) * level(frame) * Math.min(1, t * 500, (frames - j) / (rate * 0.012))
      l[frame] += a * v
      r[frame] += b * v
    }
  }
  function tone(id, offset, len, from, to, gain, pan = 0) {
    sound(id, offset, len, gain, pan, (t, u) => {
      const phase = tau * t * (from + 0.5 * u * (to - from))
      return Math.min(1, u * 19, (1 - u) * 7) * Math.sin(phase)
    })
  }
  function impact(id, offset, frequency, gain, pan = 0) {
    let last = 0
    sound(id, offset, 0.266, gain, pan, (t) => {
      const wood = Math.sin(tau * frequency * t * (1 + 0.144 * Math.exp(-32 * t)))
      const knock = 0.42 * Math.sin(tau * t * frequency * 1.613)
      last += 0.362 * (white() - last)
      return Math.exp(-t * 24) * (wood + knock + last)
    })
  }
  function hiss(id, offset, len, gain, pan, low, high) {
    const lp = 1 - Math.exp((-tau * high) / rate)
    const hp = 1 - Math.exp((-tau * low) / rate)
    let mid = 0,
      bass = 0
    sound(id, offset, len, gain, pan, (_t, u) => {
      mid += lp * (white() - mid)
      bass += hp * (mid - bass)
      return (mid - bass) * Math.sin(Math.PI * u) ** 0.64
    })
  }
  function splash(id, offset, pan) {
    impact(id, offset, 76, 0.12, pan)
    hiss(id, offset, 0.78, 0.26, pan, 120, 1760)
    hiss(id, offset + 0.09, 0.392, 0.063, pan + 0.22, 2117, 5943)
    for (let i = 0; i < 8; i++) {
      const pitch = 572 + random() * 1499
      tone(id, offset + 0.239 + random() * 0.46, 0.036, pitch, pitch * 1.47, 0.016, pan)
    }
  }
  function engine(id, offset, length, from, to, pan) {
    let phase = 0,
      rumble = 0
    sound(id, offset, length, 0.063, pan, (t, u) => {
      const f = from + (to - from) * (1 - (1 - u) ** 3)
      phase += (tau * f * (1 + 0.032 * Math.sin(24 * t) + 0.012 * Math.sin(41 * t))) / rate
      rumble += 0.041 * (white() - rumble)
      const exhaust = Math.sin(phase) + 0.489 * Math.sin(2 * phase) + 0.149 * Math.sin(3 * phase)
      return Math.min(1, u * 12, (1 - u) * 5) * (exhaust + rumble)
    })
  }
  // A music-box note: a sine with a bright partial that dies first.
  function chime(id, offset, f, gain, pan = 0) {
    sound(id, offset, 1.9, gain, pan, (t) => {
      const partial = 0.34 * Math.exp(-9 * t) * Math.sin(tau * f * 3.01 * t)
      return Math.exp(-2.6 * t) * (Math.sin(tau * f * t) + partial)
    })
  }
  // Music-box runs on the black keys, which sit inside the song's harmony.
  const scale = [740, 831, 932, 1109, 1245, 1480, 1661, 1865]
  function sparkle(id, offset, n = 5, gain = 0.03, pan = 0) {
    for (let i = 0; i < n; i++) chime(id, offset + (i * beat) / 4, scale[i % 8], gain, pan + 0.3 * Math.sin(i * 2))
  }
  // ---------- Opening sequence (`awaken` & `nightdrive`): horror blizzard -> wolf howl -> keys -> M5 ----------
  if (cue.awaken && cue.nightdrive) {
    // Stable state-variable filter helper for resonant wind, wolf formants, and human breathing.
    const svf = () => ({ lp: 0, bp: 0 })
    function svfStep(s, x, freq, q) {
      const f = Math.min(0.45, 2 * Math.sin((Math.PI * Math.max(25, Math.min(freq, rate * 0.22))) / rate))
      const hp = x - s.lp - q * s.bp
      s.bp += f * hp
      s.lp += f * s.bp
      return s
    }

    // 1. Continuous multi-band howling Finnish snowstorm wind (creeps in during end of `title`,
    // rages across `awaken`, instantly muffles behind German cabin glass when door closes at 26.82 s,
    // and fades away as the morning sunrise clears the E18 highway!).
    {
      const t0 = Math.max(0, cue.awaken.start - 1.8)
      const t1 = cue.nightdrive.end
      const i0 = Math.round(t0 * rate)
      const i1 = Math.min(l.length, Math.round(t1 * rate))
      let brown = 0,
        muffleL = 0,
        muffleR = 0
      const howl1 = svf(),
        howl2 = svf(),
        hissF = svf()
      const doorCloseAbs = cue.awaken.start + 53.1

      for (let frame = i0; frame < i1; frame++) {
        const tAbs = frame / rate
        const awT = tAbs - cue.awaken.start
        const ndT = tAbs - cue.nightdrive.start

        // Storm intensity envelope: J-cut ramp during title -> full blizzard -> clears on highway -> fade out
        let stormEnv = 1
        if (awT < 0) stormEnv = Math.max(0, (awT + 1.8) / 1.8) ** 2 * 0.72
        else if (ndT >= 0) {
          const tel = driveTelemetry(ndT)
          const endFade = ndT > 34.4 ? Math.max(0, (36 - ndT) / 1.6) : 1
          stormEnv = (0.1 + 0.9 * tel.wind) * endFade
        }

        const inCabin = tAbs >= doorCloseAbs ? Math.min(1, (tAbs - doorCloseAbs) / 0.14) : 0
        const gust = 0.72 + 0.34 * Math.sin(tAbs * 0.58) + 0.22 * Math.sin(tAbs * 1.43 + 1.9) + 0.11 * Math.sin(tAbs * 2.7)
        const w = white()
        brown = (brown + 0.024 * w) / 1.024

        // Layer A: Deep roaring sub-wind
        const roar = brown * 1.9
        // Layer B: Eerie dual-frequency whistling wind through snow-heavy spruce needles
        const hf1 = 360 + 260 * (0.5 + 0.5 * Math.sin(tAbs * 0.44 + 0.6))
        const hf2 = 590 + 280 * (0.5 + 0.5 * Math.sin(tAbs * 0.31 + 2.4))
        svfStep(howl1, w, hf1, 0.16)
        svfStep(howl2, w, hf2, 0.19)
        const howl = howl1.bp * 0.36 + howl2.bp * 0.24
        // Layer C: Stinging blown-snow crystal hiss
        svfStep(hissF, w, 2400, 0.85)
        const hissLayer = hissF.bp * 0.24 * (ndT >= 0 ? driveTelemetry(ndT).snow : 1)

        const panWave = 0.28 * Math.sin(tAbs * 0.73)
        let wl = (roar * 0.48 + howl * (0.5 + 0.5 * panWave) + hissLayer) * stormEnv * gust
        let wr = (roar * 0.48 + howl * (0.5 - 0.5 * panWave) + hissLayer) * stormEnv * gust

        // Cabin acoustic glass muffling lowpass (4800 Hz outside -> 340 Hz inside BMW M5)
        const cut = 4800 * (1 - inCabin) + 340 * inCabin
        const aLP = 1 - Math.exp((-tau * cut) / rate)
        muffleL += aLP * (wl - muffleL)
        muffleR += aLP * (wr - muffleR)
        const gain = (1 - inCabin * 0.64) * 0.38 * level(frame)
        l[frame] += muffleL * gain
        r[frame] += muffleR * gain
      }
    }

    // 2. Realistic close-mic human breathing (inhales, startled gasp on wolf howl, panicked exhales, snow trudging!).
    function breath(id, offset, len, gain, kind = 'exhale') {
      const f1 = svf(),
        f2 = svf()
      const chestF = kind === 'gasp' ? 980 : kind === 'inhale' ? 760 : 480
      const airF = kind === 'gasp' ? 2100 : kind === 'inhale' ? 1650 : 1180
      sound(id, offset, len, gain, 0, (t, u) => {
        const w = white()
        svfStep(f1, w, chestF + 120 * Math.sin(u * Math.PI), kind === 'gasp' ? 0.32 : 0.42)
        svfStep(f2, w, airF, 0.55)
        const shape =
          kind === 'gasp'
            ? Math.sin(Math.PI * Math.min(1, u * 1.4)) ** 0.45 * (1 - u) ** 0.6
            : Math.sin(Math.PI * u) ** (kind === 'inhale' ? 0.85 : 0.62)
        const shiver = kind === 'groggy' || kind === 'shaky' ? 1 + 0.22 * Math.sin(t * 24) : 1
        return (f1.bp * 0.62 + f2.bp * 0.38) * shape * shiver
      })
    }

    // Sharp startled gasps right when the wolf howls hit (6.45 s and mid-forest 35.95 s)!
    breath('awaken', 6.45, 0.36, 0.25, 'gasp')
    breath('awaken', 35.95, 0.34, 0.23, 'gasp')
    // Synced inhales & exhales for every cold breath burst across the 54 s forest sequence
    for (const [start, dur, amp, kind] of BREATH_EVENTS) {
      const inhDur = kind === 'panic' ? 0.28 : kind === 'trudge' ? 0.44 : 0.55
      if (start - inhDur > 0.2 && Math.abs(start - 6.9) > 0.1 && Math.abs(start - 36.5) > 0.1) {
        breath('awaken', start - inhDur - 0.04, inhDur, 0.13 * amp, 'inhale')
      }
      breath('awaken', start, dur * 0.88, (kind === 'panic' ? 0.21 : 0.18) * amp, kind === 'groggy' ? 'groggy' : 'exhale')
    }
    // Deep relieved exhale right after slamming the BMW door shut!
    breath('nightdrive', 0.28, 1.5, 0.17, 'exhale')

    // 3. Eerie distant wolf howls echoing through the snowy dark spruce forest (NO monster — real wilderness!).
    function wolfHowl(id, offset, dur, fStart, fPeak, fEnd, gain, pan) {
      const addPass = (delay, gScale, passPan, lpfHz) => {
        const formF = svf(),
          airF = svf()
        let phase = 0,
          lp = 0
        const aLP = 1 - Math.exp((-tau * lpfHz) / rate)
        sound(id, offset + delay, dur, gain * gScale, passPan, (t, u) => {
          const up = Math.min(1, u / 0.24)
          const down = Math.max(0, (u - 0.62) / 0.38)
          const smoothUp = up * up * (3 - 2 * up)
          const smoothDown = down * down * (3 - 2 * down)
          const baseF = fStart + (fPeak - fStart) * smoothUp - (fPeak - fEnd) * smoothDown
          const vib = 1 + 0.013 * Math.sin(t * 33) + 0.005 * Math.sin(t * 17)
          phase += (tau * baseF * vib) / rate

          const glottal =
            Math.sin(phase) + 0.58 * Math.sin(2 * phase) + 0.26 * Math.sin(3 * phase) + 0.11 * Math.sin(4 * phase)
          svfStep(formF, glottal, 680 + 180 * smoothUp, 0.38)
          svfStep(airF, white(), 1050 + 250 * smoothUp, 0.5)
          const raw = formF.bp * 0.82 + glottal * 0.24 + airF.bp * 0.14
          lp += aLP * (raw - lp)
          const env = Math.sin(Math.PI * Math.min(1, u / 0.18) * 0.5) * (1 - smoothDown * 0.92) * Math.min(1, (1 - u) * 8)
          return lp * env
        })
      }
      addPass(0, 1.0, pan, 1650)
      addPass(0.38, 0.36, -pan * 0.6, 1050)
      addPass(0.76, 0.16, pan * 0.3, 720)
    }
    // Primary eerie wolf howl (6.2 s left-back), answering howl (9.2 s far right), and closer mid-forest howl (35.6 s right)!
    wolfHowl('awaken', 6.2, 2.65, 272, 515, 290, 0.26, -0.52)
    wolfHowl('awaken', 9.2, 2.15, 315, 585, 335, 0.12, 0.58)
    wolfHowl('awaken', 35.6, 2.35, 285, 540, 305, 0.29, 0.62)

    // 4. Deep-snow footsteps, snow shift on wake-up, metallic BMW key jingle, and spruce brushes.
    function snowStep(id, offset, gain, pan) {
      let ph = 0
      const bp = svf()
      sound(id, offset, 0.24, gain, pan, (t, u) => {
        const f = 94 * Math.exp(-t * 12) + 34
        ph += (tau * f) / rate
        const thump = Math.sin(ph) * Math.exp(-t * 22) * 0.52
        svfStep(bp, white(), 2100 + 850 * Math.sin(t * 42), 0.58)
        const crunch = bp.bp * Math.sin(Math.PI * u) ** 0.7 * (0.65 + 0.35 * Math.sin(t * 78))
        return thump + crunch
      })
    }
    snowStep('awaken', 2.0, 0.16, -0.15)
    snowStep('awaken', 3.7, 0.18, 0.18)
    snowStep('awaken', 15.1, 0.15, -0.1)
    snowStep('awaken', 19.4, 0.16, 0.14)

    // Crisp metallic BMW car keys & keyring jingle at exact pickup (17.55 s)!
    for (const [dt, f, g] of [
      [0.0, 2520, 0.08],
      [0.032, 3280, 0.07],
      [0.068, 4190, 0.065],
      [0.105, 5240, 0.055],
      [0.145, 3690, 0.055],
      [0.19, 4780, 0.045],
      [0.26, 2940, 0.04],
    ]) {
      sound('awaken', 17.55 + dt, 0.24, g, 0.15, (t) => Math.exp(-t * 16) * Math.sin(tau * f * t))
    }

    // 34 heavy trudging footsteps ploughing 62 m through deep snow toward the BMW M5 (24.6 -> 49.9 s)!
    for (let i = 0; i < 35; i++) {
      const stepT = 24.6 + i * 0.735
      if (stepT > 35.9 && stepT < 37.3) continue // tense mid-forest pause during 3rd wolf howl!
      snowStep('awaken', stepT, 0.26 + 0.04 * (i % 2), i % 2 ? 0.22 : -0.22)
      hiss('awaken', stepT + 0.14, 0.34, 0.065, i % 2 ? 0.18 : -0.18, 1200, 4200)
    }
    // Brushing past low snow-heavy spruce branches along the dark forest corridor
    hiss('awaken', 29.8, 0.55, 0.12, -0.45, 900, 3800)
    hiss('awaken', 42.6, 0.52, 0.11, 0.42, 900, 3800)

    // 5. Spatialized European BMW car anti-theft alarm (20.8 -> 50.6 s) — faint & muffled at 62 m, loud up close!
    {
      const aStart = 20.8,
        aEnd = 50.6
      let p1 = 0,
        p2 = 0,
        p3 = 0,
        lp = 0,
        gateSmooth = 0
      sound('awaken', aStart, aEnd - aStart, 1, 0, (t) => {
        const w = walkProgress(aStart + t)
        const introFade = Math.min(1, t / 2.6)
        const cut = 460 + w * w * 3050
        const aLP = 1 - Math.exp((-tau * cut) / rate)
        const cyc = (t * 1.65) % 1
        const pulse = alarmPulse(t)
        gateSmooth += (pulse - gateSmooth) * Math.min(1, 75 / rate)

        const f1 = 510 + cyc * 55,
          f2 = 645 + cyc * 65,
          f3 = f1 * 2
        p1 += (tau * f1) / rate
        p2 += (tau * f2) / rate
        p3 += (tau * f3) / rate
        const saw = 2 * ((p1 / tau) % 1) - 1
        const sq = Math.sin(p2) >= 0 ? 1 : -1
        const tri = Math.sin(p3)
        const raw = (0.24 * saw + 0.15 * sq + 0.09 * tri) * gateSmooth
        lp += aLP * (raw - lp)
        const distGain = (0.075 + 0.34 * w ** 1.45) * introFade
        return lp * distGain
      })
    }

    // 6. BMW double unlock chirp (50.6 s) + door handle pull (51.5 s) + heavy German door thud (53.1 s)!
    for (const off of [50.6, 50.73]) {
      sound('awaken', off, 0.085, 0.22, 0.08, (t, u) => Math.sin(tau * 1920 * t) * Math.min(1, u * 16, (1 - u) * 7))
    }
    impact('awaken', 51.5, 340, 0.12, -0.25)
    hiss('awaken', 51.55, 0.38, 0.09, -0.2, 600, 2600)
    {
      let ph = 0
      sound('awaken', 53.1, 0.28, 0.56, -0.15, (t) => {
        const f = 34 + 86 * Math.exp(-t * 18)
        ph += (tau * f) / rate
        return Math.sin(ph) * Math.exp(-t * 15)
      })
      impact('awaken', 53.1, 195, 0.22, -0.18)
    }

    // 7. Inside the BMW M5 (`nightdrive`, 36 s): Start button click -> starter crank -> V8 cold-start flare -> wipers!
    impact('nightdrive', 1.48, 1450, 0.09, 0.15)
    tone('nightdrive', 1.54, 0.35, 880, 880, 0.045, 0)
    tone('nightdrive', 1.74, 0.45, 1175, 1175, 0.045, 0)

    // 4 heavy starter motor compression pulses (1.65 -> 2.38 s)
    for (let i = 0; i < 4; i++) {
      let ph = 0,
        lp = 0
      const aLP = 1 - Math.exp((-tau * 420) / rate)
      sound('nightdrive', 1.65 + i * 0.18, 0.16, 0.24, 0, (t, u) => {
        const f = 92 + i * 9 + 34 * u
        ph += (tau * f) / rate
        const saw = 2 * ((ph / tau) % 1) - 1
        lp += aLP * (saw - lp)
        return lp * Math.sin(Math.PI * u) ** 0.5
      })
    }

    // Twin-turbo V8 cold-start flare bark at 2.45 s!
    {
      const phases = [0, 0, 0, 0]
      const freqs = [54, 81, 108, 162]
      let lp = 0
      sound('nightdrive', 2.45, 1.15, 0.34, 0, (t, u) => {
        const cut = 320 + 880 * Math.exp(-t * 3.0)
        const aLP = 1 - Math.exp((-tau * cut) / rate)
        const pitchMult = 0.88 + 0.62 * Math.exp(-t * 2.6)
        let s = 0
        for (let k = 0; k < freqs.length; k++) {
          phases[k] += (tau * freqs[k] * pitchMult) / rate
          s += (2 * ((phases[k] / tau) % 1) - 1) * (1 / (1 + k * 0.45))
        }
        lp += aLP * (s - lp)
        return lp * Math.min(1, t * 28) * (1 - u) ** 0.55
      })
    }

    // Rhythmic soft windshield wiper rubber sweeps while snow is falling (2.9 -> 28.4 s)
    for (let wt = 2.95; wt < 28.3; wt += 1.21) {
      const snowAmt = driveTelemetry(wt).snow
      hiss('nightdrive', wt, 0.38, 0.055 * (0.4 + 0.6 * snowAmt), -0.1, 220, 1250)
      hiss('nightdrive', wt + 0.58, 0.36, 0.045 * (0.4 + 0.6 * snowAmt), 0.1, 220, 1200)
    }
  }

  hiss('letters', 0.02, 1.25, 0.12, 0.1, 900, 4200)
  impact('letters', 1.3, 210, 0.04)
  hiss('embers', 0, 1.5, 0.128, -0.11, 4719, 9841)
  // Tractors idle; each switch clicks.
  for (const [pan, f] of [
    [-0.5, 38],
    [0.4, 43],
  ])
    engine('blockade', 0.05, 3.2, f, f, pan)
  for (let i = 0; i < 8; i++)
    impact('blockade', (0.12 + 0.09 * i) * span('blockade'), 900 + 60 * (i % 3), 0.04, 0.6 * Math.sin(i * 3))
  splash('skyfish', 0.4, 0.3)
  hiss('skyfish', 1.2, 4.8, 0.06, -0.2, 90, 700)
  for (const t of [0.4, 1.3, 1.9, 3.1, 3.7])
    tone('poolrooms', t, 0.07, 1400 + 300 * Math.sin(t * 9), 720, 0.04, Math.sin(t * 5) * 0.7)
  hiss('drift', 0.077, 3.519, 0.081, 0.43, 99, 1486)
  hiss('convoy', 1.773, 2.23, 0.109, 0.318, 148, 2296)
  hiss('sauna', 0.193, 1.941, 0.058, -0.525, 4521, 8841)
  tone('spiral', 0.1, 4.8, 1250, 330, 0.035)
  // Under water everything is low and round, with bubbles on top.
  for (const id of ['reef', 'city']) {
    hiss(id, 0, id === 'reef' ? 9.7 : 4.9, 0.09, 0, 60, 420)
    for (let i = 0; i < (id === 'reef' ? 26 : 14); i++) {
      const f = 420 + 260 * Math.sin(i * 2.7)
      tone(id, 0.2 + i * 0.36 + 0.09 * Math.sin(i * 5), 0.09, f, f * 1.9, 0.035, 0.7 * Math.sin(i * 2))
    }
  }
  splash('reef', 0.02, 0.1)
  for (const id of ['carpark', 'station', 'city']) hiss(id, 0, 4.9, 0.03, 0, 80, 520)
  for (let i = 0; i < 9; i++) impact('station', 0.3 + i * 0.5, 310, 0.03, 0.3)
  engine('googol', 0.02, 9.4, 58, 46, 0.1)
  hiss('googol', 2.6, 4.6, 0.05, -0.5, 120, 1400)
  // High-speed summer night highway run (`nightrun`): high-speed airflow rush + periodic overhead lamppost whooshes.
  if (cue.nightrun) {
    hiss('nightrun', 0, 6.4, 0.075, 0, 180, 1650)
    for (let i = 0; i < 10; i++) hiss('nightrun', 0.35 + i * 0.58, 0.24, 0.06, -0.35, 110, 680)
  }
  // Radio Gupi on Teleberget: flooded water lap + warm RF transmitter hum + faint FM static & beacon ticks.
  if (cue.radiogupi) {
    hiss('radiogupi', 0, 6.4, 0.06, 0, 85, 620)
    hiss('radiogupi', 0.4, 5.6, 0.028, 0.18, 1900, 5600)
    tone('radiogupi', 0.1, 6.2, 100, 100, 0.022, -0.1)
    for (let i = 0; i < 4; i++) impact('radiogupi', 0.65 + i * 1.43, 1280, 0.025, 0.05)
  }
  // Strömsberg Fish Ladder: lush rushing weir waterfall wash + leaping silver salmon splashes.
  if (cue.fishladder) {
    hiss('fishladder', 0, 6.4, 0.14, -0.15, 120, 920)
    hiss('fishladder', 0, 6.4, 0.075, 0.2, 1500, 4800)
    for (const [off, pan] of [
      [0.65, -0.25],
      [2.1, 0.1],
      [3.55, -0.1],
      [4.95, 0.25],
    ])
      splash('fishladder', off, pan)
  }
  // Northern lights over Tjusterby bay: quiet frosty lake air + soft distant idling M5 purr.
  if (cue.aurora) {
    hiss('aurora', 0, 7.4, 0.045, 0, 110, 760)
    engine('aurora', 0.1, 7.2, 34, 34, -0.18)
  }
  for (const [id, at0, n] of [
    ['lobster', 0.3, 5],
    ['skyfish', 1, 6],
    ['poolrooms', 1.2, 6],
    ['drift', 5.4, 8],
    ['sauna', 0.8, 6],
    ['feast', 0.2, 8],
    ['pulse', 6.2, 8],
    ['reef', 1.2, 8],
    ['spiral', 0.3, 8],
    ['lampposts', 0.3, 8],
    ['fishladder', 1.1, 6],
    ['aurora', 1.4, 8],
  ])
    sparkle(id, at0, n)
  hiss('shower', 0.27 * span('shower'), 2.4, 0.09, 0.3, 300, 3200)
  for (let k = 0; k < l.length; k++) {
    const peak = Math.max(Math.abs(l[k]), Math.abs(r[k]))
    if (peak > 0.962) {
      const g = 0.962 / peak
      l[k] *= g
      r[k] *= g
    }
  }
}
