// Procedural Web Audio soundscape for the playable intro sequence:
// - Howling Finnish snowstorm wind (multi-band filtered gusts + cabin muffling)
// - Crunchy snow footsteps synchronized with walking distance
// - Key pickup jingle, unlock double-chirp, solid car door thud, starter crank + V8 cold start
// - 3D spatialized car thief alarm (HRTF PannerNode + distance storm-muffling filter)
// - Real BMW M5 engine sound via src/enginesound.js (reusing ./audio/m5-cabin.wav & m5-exterior.wav)
import { createEngineSound } from '../enginesound.js'
import { alarmPulse } from './state.js'

export function createIntroAudio() {
  let ctx = null, master = null, sfxBus = null, noiseBuf = null, brownBuf = null
  let wind = null, alarm = null, engine = null
  let muted = false
  let lastFootstepDist = 0

  function ensureContext() {
    if (ctx) {
      if (ctx.state === 'suspended') ctx.resume().catch(() => {})
      return true
    }
    const AC = window.AudioContext || window.webkitAudioContext
    if (!AC) return false
    ctx = new AC()
    master = ctx.createGain()
    master.gain.value = muted ? 0 : .78
    const comp = ctx.createDynamicsCompressor()
    comp.threshold.value = -12
    comp.ratio.value = 5
    master.connect(comp).connect(ctx.destination)

    sfxBus = ctx.createGain()
    sfxBus.gain.value = 1
    sfxBus.connect(master)

    // 8 seconds of white & brown noise buffers (long enough never to audibly loop)
    const len = ctx.sampleRate * 8
    noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate)
    brownBuf = ctx.createBuffer(1, len, ctx.sampleRate)
    const wd = noiseBuf.getChannelData(0), bd = brownBuf.getChannelData(0)
    let acc = 0
    for (let i = 0; i < len; i++) {
      wd[i] = Math.random() * 2 - 1
      acc = (acc + .022 * wd[i]) / 1.022
      bd[i] = Math.max(-1, Math.min(1, acc * 3.4))
    }

    buildWindGraph()
    buildAlarmGraph()

    // Reuse the game's real BMW M5 engine audio bank!
    const engineBus = { ctx, out: sfxBus, noise: noiseBuf }
    engine = createEngineSound(() => (ctx && ctx.state === 'running' && !muted ? engineBus : null))
    return true
  }

  function buildWindGraph() {
    // Master cabin muffling lowpass filter (4600 Hz outside in the storm -> 360 Hz cozy muffled inside BMW)
    const cabinLP = ctx.createBiquadFilter()
    cabinLP.type = 'lowpass'
    cabinLP.frequency.value = 4600
    const windGain = ctx.createGain()
    windGain.gain.value = 0
    cabinLP.connect(windGain).connect(master)

    // Layer 1: Deep roaring blizzard sub-wind (brown noise)
    const roarSrc = ctx.createBufferSource()
    roarSrc.buffer = brownBuf; roarSrc.loop = true
    const roarLP = ctx.createBiquadFilter()
    roarLP.type = 'lowpass'; roarLP.frequency.value = 260
    const roarGain = ctx.createGain()
    roarGain.gain.value = .65
    roarSrc.connect(roarLP).connect(roarGain).connect(cabinLP)
    roarSrc.start()

    // Layer 2: Eerie whistling / howling wind through spruce pines (resonant bandpass)
    const howlSrc = ctx.createBufferSource()
    howlSrc.buffer = noiseBuf; howlSrc.loop = true
    const howlBP = ctx.createBiquadFilter()
    howlBP.type = 'bandpass'; howlBP.frequency.value = 540; howlBP.Q.value = 5.5
    const howlGain = ctx.createGain()
    howlGain.gain.value = .22
    howlSrc.connect(howlBP).connect(howlGain).connect(cabinLP)
    howlSrc.start()

    // Layer 3: Stinging blown-snow hiss (highpass white noise)
    const hissSrc = ctx.createBufferSource()
    hissSrc.buffer = noiseBuf; hissSrc.loop = true
    const hissHP = ctx.createBiquadFilter()
    hissHP.type = 'bandpass'; hissHP.frequency.value = 2400; hissHP.Q.value = .9
    const hissGain = ctx.createGain()
    hissGain.gain.value = .12
    hissSrc.connect(hissHP).connect(hissGain).connect(cabinLP)
    hissSrc.start()

    wind = { cabinLP, windGain, roarLP, roarGain, howlBP, howlGain, hissGain }
  }

  function buildAlarmGraph() {
    // 3D spatialized European BMW car anti-theft alarm!
    const panner = ctx.createPanner()
    panner.panningModel = 'HRTF'
    panner.distanceModel = 'inverse'
    panner.refDistance = 5.5
    panner.maxDistance = 120
    panner.rolloffFactor = 1.25

    // Distance storm-muffling filter: sounds faint & muffled far away in the blizzard, crisp & urgent up close!
    const muffle = ctx.createBiquadFilter()
    muffle.type = 'lowpass'
    muffle.frequency.value = 750

    const gate = ctx.createGain()
    gate.gain.value = 0

    // Classic European dual-tone car thief alarm siren/horn (fundamental ~520 Hz + harsh dissonant ~660 Hz + harmonics)
    const osc1 = ctx.createOscillator()
    const osc2 = ctx.createOscillator()
    const osc3 = ctx.createOscillator()
    osc1.type = 'sawtooth'; osc1.frequency.value = 515
    osc2.type = 'square'; osc2.frequency.value = 652
    osc3.type = 'triangle'; osc3.frequency.value = 1030

    const mix1 = ctx.createGain(); mix1.gain.value = .22
    const mix2 = ctx.createGain(); mix2.gain.value = .14
    const mix3 = ctx.createGain(); mix3.gain.value = .09

    osc1.connect(mix1).connect(gate)
    osc2.connect(mix2).connect(gate)
    osc3.connect(mix3).connect(gate)
    gate.connect(muffle).connect(panner).connect(master)

    osc1.start(); osc2.start(); osc3.start()
    alarm = { panner, muffle, gate, osc1, osc2 }
  }

  // ---------- One-shot sound effects ----------
  function env(g, t, a, peak, d) {
    g.gain.setValueAtTime(.0001, t)
    g.gain.exponentialRampToValueAtTime(Math.max(.0002, peak), t + a)
    g.gain.exponentialRampToValueAtTime(.0001, t + a + d)
  }

  function playKeysPickup() {
    if (!ctx || ctx.state !== 'running') return
    const t = ctx.currentTime
    // Crisp metallic jingle of car keys & ring picked up from the snow
    const freqs = [2480, 3190, 4120, 5260, 3680, 4820]
    freqs.forEach((f, i) => {
      const o = ctx.createOscillator(), g = ctx.createGain()
      o.type = 'sine'
      o.frequency.value = f + (Math.random() - .5) * 140
      const dt = i * .038
      env(g, t + dt, .003, .08 / (1 + i * .15), .16 + Math.random() * .08)
      o.connect(g).connect(sfxBus)
      o.start(t + dt); o.stop(t + dt + .3)
    })
  }

  function playFootstep(running = false) {
    if (!ctx || ctx.state !== 'running') return
    const t = ctx.currentTime
    // Deep snow crunch: soft sub-thump + crisp high-band icy snow pack crunch
    const o = ctx.createOscillator(), og = ctx.createGain()
    o.type = 'sine'; o.frequency.setValueAtTime(95, t); o.frequency.exponentialRampToValueAtTime(42, t + .09)
    env(og, t, .008, running ? .16 : .11, .09)
    o.connect(og).connect(sfxBus)
    o.start(t); o.stop(t + .12)

    const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain()
    s.buffer = noiseBuf; s.loop = true
    f.type = 'bandpass'; f.frequency.setValueAtTime(2200 + Math.random() * 900, t); f.Q.value = 1.6
    env(g, t, .012, running ? .22 : .14, .11 + Math.random() * .04)
    s.connect(f).connect(g).connect(sfxBus)
    s.start(t, Math.random() * 4); s.stop(t + .2)
  }

  function playEnterCar() {
    if (!ctx || ctx.state !== 'running') return
    const t = ctx.currentTime
    // Classic BMW double unlock chirp (alarm disarmed!)
    for (const off of [0, .13]) {
      const o = ctx.createOscillator(), g = ctx.createGain()
      o.type = 'triangle'; o.frequency.value = 1920
      env(g, t + off, .004, .14, .065)
      o.connect(g).connect(sfxBus)
      o.start(t + off); o.stop(t + off + .09)
    }
    // Heavy German saloon door closing thud
    const dt = .32
    const thud = ctx.createOscillator(), tg = ctx.createGain()
    thud.type = 'sine'
    thud.frequency.setValueAtTime(118, t + dt)
    thud.frequency.exponentialRampToValueAtTime(34, t + dt + .16)
    env(tg, t + dt, .005, .42, .18)
    thud.connect(tg).connect(sfxBus)
    thud.start(t + dt); thud.stop(t + dt + .22)

    const latch = ctx.createBufferSource(), lf = ctx.createBiquadFilter(), lg = ctx.createGain()
    latch.buffer = noiseBuf; latch.loop = true
    lf.type = 'bandpass'; lf.frequency.value = 1100; lf.Q.value = 2.2
    env(lg, t + dt, .004, .22, .07)
    latch.connect(lf).connect(lg).connect(sfxBus)
    latch.start(t + dt, .5); latch.stop(t + dt + .12)
  }

  function playEngineCrank() {
    if (!ctx || ctx.state !== 'running') return
    const t = ctx.currentTime
    // Starter motor compression pulses (4 cranks over ~0.85 s) -> V8 ignition catch bark!
    for (let i = 0; i < 4; i++) {
      const st = t + i * .19
      const o = ctx.createOscillator(), lp = ctx.createBiquadFilter(), g = ctx.createGain()
      o.type = 'sawtooth'
      o.frequency.setValueAtTime(92 + i * 8, st)
      o.frequency.linearRampToValueAtTime(125 + i * 10, st + .13)
      lp.type = 'lowpass'; lp.frequency.value = 420
      env(g, st, .02, .18, .14)
      o.connect(lp).connect(g).connect(sfxBus)
      o.start(st); o.stop(st + .18)
    }
    // Deep twin-turbo V8 cold-start flare at t + 0.78 s
    const ct = t + .76
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'
    lp.frequency.setValueAtTime(1100, ct); lp.frequency.exponentialRampToValueAtTime(340, ct + .75)
    lp.connect(sfxBus)
    for (const f of [56, 84, 112, 168]) {
      const o = ctx.createOscillator(), g = ctx.createGain()
      o.type = 'sawtooth'
      o.frequency.setValueAtTime(f * 1.45, ct)
      o.frequency.exponentialRampToValueAtTime(f * .88, ct + .65)
      env(g, ct, .03, .14, .75)
      o.connect(g).connect(lp)
      o.start(ct); o.stop(ct + .85)
    }
  }

  function playBump(intensity = .4) {
    if (!ctx || ctx.state !== 'running') return
    const t = ctx.currentTime, s = Math.max(.1, Math.min(1, intensity))
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.type = 'sine'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(36, t + .2)
    env(g, t, .005, .32 * s, .22)
    o.connect(g).connect(sfxBus)
    o.start(t); o.stop(t + .26)
  }

  // ---------- Per-frame continuous audio update ----------
  function update({ dt, t, state, camera, car, carPos, insideCar, walkedDist, running }) {
    if (!ctx || ctx.state !== 'running') return
    const now = ctx.currentTime

    // Fade master gently during titles (silent) and ending fade-out
    const activeVol = state.phase === 'titles' || state.phase === 'done'
      ? 0
      : (state.phase === 'ending' ? Math.max(0, 1 - state.fadeBlack) : (1 - state.fadeBlack * .6))
    master.gain.setTargetAtTime(muted ? 0 : .78 * activeVol, now, .08)

    // 1. Update howling snowstorm wind
    const w = state.atmo.wind
    const gust = .72 + .35 * Math.sin(t * .62) + .24 * Math.sin(t * 1.47 + 2.1) + .12 * Math.sin(t * 2.9)
    const windLevel = (state.phase === 'titles' ? 0 : 1) * (w * .9 + .05) * Math.max(.4, gust)
    wind.windGain.gain.setTargetAtTime(windLevel * (insideCar ? .38 : .95), now, .12)
    wind.cabinLP.frequency.setTargetAtTime(insideCar ? 380 : 4800, now, .15)
    wind.roarLP.frequency.setTargetAtTime(170 + 180 * w * gust, now, .15)
    wind.howlBP.frequency.setTargetAtTime(380 + 360 * (.5 + .5 * Math.sin(t * .48 + .7)) * w, now, .18)
    wind.howlGain.gain.setTargetAtTime(.04 + .28 * w * Math.max(0, gust - .35), now, .15)
    wind.hissGain.gain.setTargetAtTime(.01 + .16 * w * state.atmo.snow, now, .15)

    // 2. Snow footsteps on foot
    if (!state.inCar && (state.phase === 'forest' || state.phase === 'find_car')) {
      const stride = running ? 1.55 : 1.15
      if (walkedDist - lastFootstepDist >= stride) {
        lastFootstepDist = walkedDist
        playFootstep(running)
      }
    } else {
      lastFootstepDist = walkedDist
    }

    // 3. 3D spatialized car thief alarm!
    const L = ctx.listener
    if (L.positionX) {
      L.positionX.setValueAtTime(camera.position.x, now)
      L.positionY.setValueAtTime(camera.position.y, now)
      L.positionZ.setValueAtTime(camera.position.z, now)
      const e = camera.matrixWorld.elements
      // Camera forward is -Z column (-e[8], -e[9], -e[10]), up is +Y column (e[4], e[5], e[6])
      L.forwardX.setValueAtTime(-e[8], now)
      L.forwardY.setValueAtTime(-e[9], now)
      L.forwardZ.setValueAtTime(-e[10], now)
      L.upX.setValueAtTime(e[4], now)
      L.upY.setValueAtTime(e[5], now)
      L.upZ.setValueAtTime(e[6], now)
    }
    if (alarm.panner.positionX) {
      alarm.panner.positionX.setValueAtTime(carPos.x, now)
      alarm.panner.positionY.setValueAtTime(carPos.y + .9, now)
      alarm.panner.positionZ.setValueAtTime(carPos.z, now)
    }

    if (state.alarmOn) {
      const dist = camera.position.distanceTo(carPos)
      const pulse = alarmPulse(state.alarmT)
      // Gently fade in the alarm over the first 2.5 seconds after picking up the keys so it creeps through the wind!
      const introFade = Math.min(1, state.alarmT / 2.2)
      // At 46 units (wake-up clearing), alarm is faint & storm-muffled; as you approach (<15 units), it rings loud & urgent!
      const closeK = Math.max(0, Math.min(1, 1 - (dist - 8) / 48))
      alarm.muffle.frequency.setTargetAtTime(520 + closeK * 2600, now, .08)
      // Slight pitch sweep on each beep for realistic European siren horn character
      const cyc = (state.alarmT * 1.65) % 1
      alarm.osc1.frequency.setTargetAtTime(510 + cyc * 55, now, .015)
      alarm.osc2.frequency.setTargetAtTime(645 + cyc * 65, now, .015)
      // Boost distance gain subtly so it's genuinely audible through the storm wind at ~48 units without being loud!
      const boost = .95 + (1 - closeK) * .85
      alarm.gate.gain.setTargetAtTime(pulse * introFade * boost, now, .012)
    } else {
      alarm.gate.gain.setTargetAtTime(0, now, .02)
    }

    // 4. Real BMW M5 engine sound (once started!)
    if (engine) {
      if (state.engineRunning && car) engine.update(car, insideCar, 0)
      else engine.update(null, insideCar, 0)
    }
    void dt
  }

  return {
    unlock: ensureContext,
    isRunning: () => !!ctx && ctx.state === 'running',
    setMuted(m) { muted = !!m; if (master && ctx) master.gain.setTargetAtTime(muted ? 0 : .78, ctx.currentTime, .05) },
    playKeysPickup,
    playEnterCar,
    playEngineCrank,
    playBump,
    update,
  }
}
