// Complete audio engine for Sköldvik's refinery (first level, Välkommen till familjen).
// Lazily built when the player enters the refinery and completely disposed on exit (zero leaked
// oscillators or buffers). Runs a synthetic 3-space convolver reverb bank (outdoor yard slapback,
// cavernous metal warehouse, subterranean stone vault), exterior occlusion filtering, 14 spatialized
// continuous soundscape beds (machinery, flares/furnace, steam, cooling towers, harbour & Eagle S,
// forest, altitude wind, rain & metal roof, live moving tankers, per-room interior tones, the
// formant-synthesised Oleum nostrum cult choir & abyssal drone, bicycle, oil-drum shortcut, and
// tower hoist lift), micro ambient events, and the full redesigned foley/SFX suite (oilfx.js).
import { createOilFx } from './oilfx.js'

const { abs, exp, max, min, pow, random } = Math
const clamp = (v, a, b) => v < a ? a : v > b ? b : v
const rand = (a, b) => a + random() * (b - a)

// Deterministic PRNG for procedural impulse responses (fast, reproducible, zero external assets).
function lcg(seed) {
  let s = seed >>> 0
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return (s / 4294967296) * 2 - 1 }
}

// Build a stereo impulse response buffer for one of the three acoustic spaces:
// 'yard' (sparse metallic outdoor slapback), 'metal' (cavernous Warehouse 5), 'stone' (subterranean dome).
export function buildImpulse(ctx, kind) {
  const sr = ctx.sampleRate || 44100
  const spec = kind === 'stone'
    ? { dur: 2.8, decay: 2.6, damp: .32, early: [[.024, .55], [.051, .42], [.089, .36], [.142, .28], [.21, .22]], seed: 1965 }
    : kind === 'metal'
      ? { dur: 1.65, decay: 3.4, damp: .14, early: [[.018, .65], [.039, .54], [.067, .46], [.103, .38], [.151, .28]], seed: 1975 }
      : { dur: .68, decay: 5.5, damp: .26, early: [[.045, .36], [.115, .28], [.195, .2], [.31, .13]], seed: 1987 }
  const len = max(1, Math.floor(sr * spec.dur))
  const buf = ctx.createBuffer(2, len, sr)
  const rnd = lcg(spec.seed)
  for (let ch = 0; ch < 2; ch++) {
    const out = buf.getChannelData(ch)
    let lp = 0
    const alpha = 1 - spec.damp
    for (let i = 0; i < len; i++) {
      const t = i / sr
      const env = exp(-t * spec.decay)
      // Gentle attack bloom so early taps stay clear
      const bloom = t < .025 ? t / .025 : 1
      const w = rnd() * env * bloom * .26
      lp = lp * (1 - alpha) + w * alpha
      out[i] = lp
    }
    for (let k = 0; k < spec.early.length; k++) {
      const [et, amp] = spec.early[k]
      const idx = Math.floor((et + (ch ? .0043 : 0)) * sr)
      if (idx > 0 && idx < len - 2) {
        const sgn = ((k + ch) & 1) ? -1 : 1
        out[idx] += sgn * amp * .45
        out[idx + 1] += sgn * amp * .22
      }
    }
  }
  return buf
}

// Syllabic Latin ritual sequence for the subterranean choir ("O-le-um nos-trum"):
// pitch ratio (relative to D), formants [F1, F2, F3], duration (s), gain envelope weight.
const CHANT_PHRASE = [
  { k: 1.0,    f: [370, 720, 2320], dur: 2.7, v: 1.0 },  // O-
  { k: 1.0,    f: [440, 1580, 2460], dur: 1.9, v: .92 }, // le-
  { k: .8909,  f: [305, 620, 2180], dur: 2.5, v: .96 },  // um (C)
  { k: 1.0,    f: [390, 760, 2340], dur: 2.4, v: 1.0 },  // nos-
  { k: 1.0595, f: [340, 680, 2240], dur: 1.8, v: .88 },  // -trum (Eb Phrygian sigh)
  { k: .7492,  f: [295, 590, 2120], dur: 3.1, v: .94 },  // ... (low A cadence)
  { k: 1.0,    f: [320, 640, 2150], dur: 1.3, v: .22 },  // breath pause
]

// Interior room tone timbre lookup: [lowpassHz, humHz, humVol, airVol]
const ROOM_PROFILES = {
  control:    [1400, 100, .016, .042],
  switchgear: [900,   50, .052, .022],
  warehouse:  [1100, 100, .022, .036],
  lab:        [1800, 120, .014, .038],
  canteen:    [1000,  85, .02,   .032],
  workshop:   [1300,  60, .018, .03 ],
  office:     [1200, 100, .01,  .024],
  hall:       [1500, 100, .01,  .028],
  guard:      [950,   90, .012, .022],
  changing:   [1100, 100, .012, .026],
  oldoffice:  [680,   60, .001, .012],
  shed:       [1050,  80, .014, .024],
  none:       [900,   80, .0001, .0001],
}

export function createOilAudio(getAudio = () => null) {
  let G = null // live Web Audio graph, built lazily on first unlocked frame
  let disposed = false
  let curEye = { x: 0, y: 0, z: 0, rx: 1, rz: 0 }
  let curSpace = 'outdoor'
  let wasBraking = false
  let lastThunder = 0
  let chantStep = 0, chantLeft = 1.6
  let creakIn = 9, owlIn = 8, gullIn = 6, dripIn = 3.5, relayIn = 4.5

  // Smoothly glide an AudioParam only when target changed meaningfully (zero unnecessary automation events).
  function glide(state, key, param, target, t, tc = .28) {
    const prev = state[key]
    if (prev !== undefined && abs(target - prev) <= 1e-4) return
    state[key] = target
    param.setTargetAtTime(target, t, tc)
  }

  function build(bus) {
    const { ctx, sfx, amb, noise, brown } = bus
    const sources = []
    const rootNodes = []
    const cache = Object.create(null)

    const gain = (v = 0) => { const g = ctx.createGain(); g.gain.value = v; return g }
    const flt = (type, f, q = .7) => { const l = ctx.createBiquadFilter(); l.type = type; l.frequency.value = f; l.Q.value = q; return l }
    const loop = buf => {
      const s = ctx.createBufferSource()
      s.buffer = buf; s.loop = true
      s.start(0, random() * 5)
      sources.push(s)
      return s
    }
    const osc = (type, f) => {
      const o = ctx.createOscillator()
      o.type = type; o.frequency.value = f; o.start()
      sources.push(o)
      return o
    }
    const lfo = (param, rate, depth, type = 'sine') => {
      const o = osc(type, rate), g = gain(depth)
      o.connect(g).connect(param)
      return o
    }
    const panner = () => (ctx.createStereoPanner ? ctx.createStereoPanner() : null)

    // ----- Master buses for this level (cleanly disconnected on dispose) -----
    const ambMaster = gain(1); ambMaster.connect(amb); rootNodes.push(ambMaster)
    const sfxMaster = gain(1); sfxMaster.connect(sfx); rootNodes.push(sfxMaster)

    // ----- 3-Space Synthetic Convolver Reverb Bank -----
    const wetInput = gain(1)
    const reverbGains = { yard: gain(.38), metal: gain(0), stone: gain(0) }
    if (ctx.createConvolver) {
      for (const kind of ['yard', 'metal', 'stone']) {
        const conv = ctx.createConvolver()
        conv.buffer = buildImpulse(ctx, kind)
        wetInput.connect(conv)
        conv.connect(reverbGains[kind])
        reverbGains[kind].connect(sfxMaster)
      }
    } else {
      // Minimal fallback for headless mocks without createConvolver
      for (const kind of ['yard', 'metal', 'stone']) {
        wetInput.connect(reverbGains[kind])
        reverbGains[kind].connect(sfxMaster)
      }
    }

    // Exterior occlusion filter: smoothly muffles all outdoor beds when stepping indoors, into cab, or underground.
    const extLPF = flt('lowpass', 18000, .65)
    extLPF.connect(ambMaster)

    // Helper: create a stereo-panned continuous bed wired to `dest` (default: extLPF).
    function makeBed(fill, dest = extLPF) {
      const g = gain(0), p = panner()
      if (p) g.connect(p).connect(dest); else g.connect(dest)
      const extra = fill(g)
      return { g, p, ...extra }
    }

    // 1. Refinery Process Units & Compressors
    const plant = makeBed(g => {
      const humBus = gain(.55), humLP = flt('lowpass', 240, 1.1)
      lfo(humBus.gain, .09, .1)
      for (const [f, v, type] of [[49.8, .44, 'sine'], [99.6, .26, 'triangle'], [149.4, .1, 'sine'], [199.2, .05, 'sine']]) {
        osc(type, f).connect(gain(v)).connect(humLP)
      }
      humLP.connect(humBus).connect(g)
      const rumbleLP = flt('lowpass', 220, .8)
      loop(brown).connect(rumbleLP).connect(gain(.85)).connect(g)
      const airBP = flt('bandpass', 1180, .75)
      lfo(airBP.frequency, .06, 180)
      loop(noise).connect(airBP).connect(gain(.12)).connect(g)
      return { humLP, rumbleLP }
    })

    // 2. Flare Towers & Distillation Furnace
    const flare = makeBed(g => {
      const subGain = gain(.85), subLP = flt('lowpass', 280, .9)
      lfo(subGain.gain, .68, .22); lfo(subGain.gain, 2.15, .13)
      lfo(subLP.frequency, .37, 85)
      loop(brown).connect(subLP).connect(subGain).connect(g)
      const crackleBP = flt('bandpass', 820, .75), crackleG = gain(.18)
      lfo(crackleG.gain, 4.7, .09); lfo(crackleBP.frequency, 1.3, 210)
      loop(noise).connect(crackleBP).connect(crackleG).connect(g)
      return { subLP, crackleBP, crackleG }
    })

    // 3. High-Pressure Steam Vents
    const steam = makeBed(g => {
      const hp = flt('highpass', 3100, .8), bp = flt('bandpass', 2100, 1.1)
      lfo(bp.frequency, .42, 260)
      loop(noise).connect(hp).connect(gain(.52)).connect(g)
      loop(noise).connect(bp).connect(gain(.34)).connect(g)
      return {}
    })

    // 4. Cooling Towers (blade-pass fan pulse + falling water curtain)
    const cooler = makeBed(g => {
      const bladeG = gain(.55), bladeLP = flt('bandpass', 170, 1.2)
      lfo(bladeG.gain, 15.5, .22)
      loop(brown).connect(bladeLP).connect(bladeG).connect(g)
      const waterBP = flt('bandpass', 1350, .55)
      loop(noise).connect(waterBP).connect(gain(.22)).connect(g)
      return {}
    })

    // 5. Baltic Sea & Eagle S Ship Generator Throb
    const sea = makeBed(g => {
      const swellG = gain(.6), washG = gain(.24)
      lfo(swellG.gain, .085, .36); lfo(washG.gain, .13, .18)
      loop(brown).connect(flt('lowpass', 420, .7)).connect(swellG).connect(g)
      const washBP = flt('bandpass', 960, .55); lfo(washBP.frequency, .13, 320)
      loop(noise).connect(washBP).connect(washG).connect(g)
      return {}
    })
    const ship = makeBed(g => {
      const lp = flt('lowpass', 135, 1.4), throbG = gain(.65)
      lfo(throbG.gain, 1.9, .18)
      osc('sawtooth', 37.5).connect(gain(.45)).connect(lp)
      osc('triangle', 75).connect(gain(.25)).connect(lp)
      lp.connect(throbG).connect(g)
      return {}
    })

    // 6. Forest Pines & Birches (Gamla delen / Skogsbacken)
    const forest = makeBed(g => {
      const bp = flt('bandpass', 2400, .48), k = gain(.52)
      lfo(bp.frequency, .055, 650); lfo(k.gain, .08, .32)
      loop(noise).connect(bp).connect(k).connect(g)
      return {}
    })

    // 7. Ground Breeze + High-Altitude Steel-Lattice Wind
    const wind = makeBed(g => {
      const lowLP = flt('lowpass', 520, .8), lowG = gain(.55)
      lfo(lowLP.frequency, .06, 220); lfo(lowG.gain, .09, .28)
      loop(noise).connect(lowLP).connect(lowG).connect(g)
      // High-altitude wire/truss whistling resonances (scaled up by wind.high)
      const whistleG = gain(0)
      const w1 = flt('bandpass', 480, 7.5), w2 = flt('bandpass', 810, 8.5)
      lfo(w1.frequency, .14, 95); lfo(w2.frequency, .19, 130)
      loop(noise).connect(w1).connect(gain(.36)).connect(whistleG)
      loop(noise).connect(w2).connect(gain(.22)).connect(whistleG)
      loop(noise).connect(flt('bandpass', 1400, .7)).connect(gain(.18)).connect(whistleG)
      whistleG.connect(g)
      return { whistleG }
    })

    // 8. Rain (outdoor + metal roof drumming)
    const rain = makeBed(g => {
      loop(noise).connect(flt('bandpass', 2500, .45)).connect(gain(.7)).connect(g)
      loop(brown).connect(flt('lowpass', 520, .7)).connect(gain(.6)).connect(g)
      return {}
    })
    const roofRain = makeBed(g => {
      // Resonant metallic drumming inside Warehouse 5, sheds, and van cab
      loop(noise).connect(flt('bandpass', 1120, 1.8)).connect(gain(.55)).connect(g)
      loop(brown).connect(flt('bandpass', 280, 1.3)).connect(gain(.75)).connect(g)
      return {}
    }, ambMaster)

    // 9. Live Moving Tanker Trucks
    const truck = makeBed(g => {
      const engLP = flt('lowpass', 190, 1.5)
      const o1 = osc('sawtooth', 42), o2 = osc('triangle', 84)
      o1.connect(gain(.34)).connect(engLP)
      o2.connect(gain(.18)).connect(engLP)
      engLP.connect(g)
      const tyreLP = flt('lowpass', 320, .8), tyreG = gain(0)
      loop(brown).connect(tyreLP).connect(tyreG).connect(g)
      return { o1, o2, engLP, tyreG }
    })

    // 10. Interior Room Tone (adapts cleanly to Control Room, Switchgear, Warehouse 5, Lab, Canteen, Old Office...)
    const room = makeBed(g => {
      const airLP = flt('lowpass', 1100, .8), airG = gain(.025)
      loop(noise).connect(airLP).connect(airG).connect(g)
      const humLP = flt('lowpass', 320, 1.2), humG = gain(.015)
      const h1 = osc('sine', 100), h2 = osc('triangle', 200)
      h1.connect(gain(.7)).connect(humLP)
      h2.connect(gain(.22)).connect(humLP)
      humLP.connect(humG).connect(g)
      return { airLP, airG, h1, h2, humG }
    }, ambMaster)

    // 11. Subterranean Cult Hall: 8-Voice Formant Choir ("Oleum nostrum") + Abyssal Hollow Drone + Dark Dread Pulse
    const cult = makeBed(g => {
      const mouth = gain(1)
      // Send choir both dry and generously into the Stone Vault reverb
      mouth.connect(g)
      const stoneSend = gain(.95)
      mouth.connect(stoneSend).connect(wetInput)

      // 3 morphing vocal-tract formant bandpass filters
      const formants = [
        { f: 370, q: 4.8, v: 1.0 },
        { f: 720, q: 6.4, v: .68 },
        { f: 2320, q: 8.5, v: .11 },
      ].map(({ f, q, v }) => {
        const bp = flt('bandpass', f, q)
        bp.connect(gain(v)).connect(mouth)
        return bp
      })
      const swell = gain(.62)
      lfo(swell.gain, .14, .14)
      for (const bp of formants) swell.connect(bp)
      // Soft breathy aspiration feeding the formants
      loop(noise).connect(flt('bandpass', 1800, 1.2)).connect(gain(.035)).connect(swell)

      // 8 male voices: 4 basses (D2), 2 baritones (A2), 2 tenors (D3), with natural detuning & vibrato
      const baseFreqs = [73.42, 73.78, 73.06, 73.55, 110.0, 110.55, 146.83, 146.32]
      const voices = baseFreqs.map((f, i) => {
        const o = osc(i < 5 ? 'sawtooth' : 'triangle', f)
        const v = gain(i < 4 ? .24 : i < 6 ? .18 : .12)
        o.connect(v).connect(swell)
        lfo(o.detune ?? o.frequency, 4.3 + i * .29, 7.5)
        return { base: f, o }
      })
      return { formants, voices, swell }
    }, ambMaster)

    const abyss = makeBed(g => {
      const lp = flt('lowpass', 180, 1.6)
      osc('sine', 36.71).connect(gain(.55)).connect(lp)     // D1 pedal
      osc('triangle', 55.0).connect(gain(.28)).connect(lp)  // A1 fifth
      lp.connect(g)
      // Hollow wind blowing across the endless inverted refinery void
      const voidBP = flt('bandpass', 220, 3.2), voidG = gain(.32)
      lfo(voidBP.frequency, .08, 65); lfo(voidG.gain, .11, .14)
      loop(brown).connect(voidBP).connect(voidG).connect(g)
      return {}
    }, ambMaster)

    const dread = makeBed(g => {
      // Sub-bass pulsing tension only active when the candles are blown out in the dark
      const pG = gain(.55)
      lfo(pG.gain, 1.15, .38)
      osc('sine', 34).connect(pG).connect(g)
      osc('sine', 35.8).connect(gain(.4)).connect(g)
      loop(brown).connect(flt('lowpass', 95, 1.8)).connect(gain(.6)).connect(g)
      return {}
    }, ambMaster)

    // 12. Bicycle Motion (surface-reactive tyres + chain whir)
    const bike = makeBed(g => {
      const tyreLP = flt('lowpass', 420, .8), tyreG = gain(.8)
      loop(brown).connect(tyreLP).connect(tyreG).connect(g)
      const gritBP = flt('bandpass', 1500, .7), gritG = gain(.18)
      loop(noise).connect(gritBP).connect(gritG).connect(g)
      const chainBP = flt('bandpass', 2800, 3.2), chainG = gain(0)
      loop(noise).connect(chainBP).connect(chainG).connect(g)
      return { tyreLP, gritBP, gritG, chainG }
    }, ambMaster)

    // 13. Oil-Drum Shortcut ("Genvägen ner" — rollers on greased pipe + hollow drum hull + 100 km/h wind)
    const tub = makeBed(g => {
      const rollBP = flt('bandpass', 240, 1.4), rollG = gain(.75)
      loop(brown).connect(rollBP).connect(rollG).connect(g)
      const drumBP = flt('bandpass', 580, 2.8), drumG = gain(.24)
      loop(noise).connect(drumBP).connect(drumG).connect(g)
      const airBP = flt('bandpass', 950, .65), airG = gain(0)
      loop(noise).connect(airBP).connect(airG).connect(g)
      return { rollBP, rollG, drumBP, drumG, airBP, airG }
    }, ambMaster)

    // 14. Tower Hoist Lift (continuous electric hoist motor + guide-rail rattle)
    const lift = makeBed(g => {
      const motorLP = flt('lowpass', 380, 1.6)
      const m1 = osc('sawtooth', 76), m2 = osc('triangle', 152)
      m1.connect(gain(.22)).connect(motorLP)
      m2.connect(gain(.12)).connect(motorLP)
      motorLP.connect(g)
      const railBP = flt('bandpass', 420, 1.4)
      lfo(railBP.frequency, 3.6, 85)
      loop(brown).connect(railBP).connect(gain(.48)).connect(g)
      return { m1, m2 }
    }, ambMaster)

    const fx = createOilFx({
      ctx, sfxOut: sfxMaster, wetOut: wetInput, noiseBuf: noise, brownBuf: brown,
      getEye: () => curEye,
      getSpace: () => curSpace,
    })

    return {
      ctx, sources, rootNodes, cache, fx,
      ambMaster, sfxMaster, reverbGains, extLPF,
      plant, flare, steam, cooler, sea, ship, forest, wind, rain, roofRain,
      truck, room, cult, abyss, dread, bike, tub, lift,
    }
  }

  function ensure() {
    if (disposed) return null
    const bus = getAudio()
    if (!bus) return null
    if (!G || G.ctx !== bus.ctx) {
      teardown()
      G = build(bus)
    }
    return G
  }

  function teardown() {
    if (!G) return
    const g = G
    G = null
    const t = g.ctx.currentTime
    try {
      g.ambMaster.gain.setTargetAtTime(0, t, .03)
      g.sfxMaster.gain.setTargetAtTime(0, t, .03)
    } catch { /* context closed */ }
    for (const s of g.sources) {
      try { s.stop(t + .12) } catch { /* already stopped */ }
    }
    for (const n of g.rootNodes) {
      try { n.disconnect() } catch { /* already disconnected */ }
    }
  }

  // Update every continuous bed, acoustic reverb space, occlusion cutoff, choir cadence, and micro-event.
  function update(scape, dt = .016) {
    if (!scape) return
    curEye = scape.eye
    curSpace = scape.space
    const g = ensure()
    if (!g) return
    const t = g.ctx.currentTime, c = g.cache

    // ----- Acoustic reverb crossfade -----
    const rev = scape.reverb
    glide(c, 'rv_y', g.reverbGains.yard.gain, rev === 'yard' ? .36 : rev === 'dry' ? .05 : 0, t, .35)
    glide(c, 'rv_m', g.reverbGains.metal.gain, rev === 'metal' ? .52 : 0, t, .35)
    glide(c, 'rv_s', g.reverbGains.stone.gain, rev === 'stone' ? .68 : 0, t, .35)

    // ----- Exterior occlusion lowpass cutoff (18 kHz open air -> 180 Hz buried) -----
    const occCutoff = 180 + 17820 * pow(1 - clamp(scape.occlusion, 0, 1), 3.1)
    glide(c, 'occ', g.extLPF.frequency, occCutoff, t, .22)

    // ----- 1. Plant machinery -----
    glide(c, 'pl_g', g.plant.g.gain, .095 * scape.plant.level, t, .45)
    if (g.plant.p) glide(c, 'pl_p', g.plant.p.pan, scape.plant.pan, t, .25)
    glide(c, 'pl_f', g.plant.humLP.frequency, 190 + (1 - scape.plant.heavy) * 140, t, .5)

    // ----- 2. Flares & distillation furnace -----
    const fl = scape.flare
    glide(c, 'fl_g', g.flare.g.gain, .48 * fl.level, t, .22)
    if (g.flare.p) glide(c, 'fl_p', g.flare.p.pan, fl.pan, t, .18)
    glide(c, 'fl_f', g.flare.subLP.frequency, 240 + fl.surge * 360 + fl.furnace * 110, t, .2)
    glide(c, 'fl_c', g.flare.crackleG.gain, .14 + fl.surge * .22 + fl.furnace * .18, t, .2)

    // ----- 3. Steam vents -----
    glide(c, 'st_g', g.steam.g.gain, .078 * scape.steam.level, t, .22)
    if (g.steam.p) glide(c, 'st_p', g.steam.p.pan, scape.steam.pan, t, .18)

    // ----- 4. Cooling towers -----
    glide(c, 'co_g', g.cooler.g.gain, .14 * scape.cooler.level, t, .35)
    if (g.cooler.p) glide(c, 'co_p', g.cooler.p.pan, scape.cooler.pan, t, .25)

    // ----- 5. Sea & Eagle S -----
    glide(c, 'se_g', g.sea.g.gain, .11 * scape.sea.level, t, .45)
    if (g.sea.p) glide(c, 'se_p', g.sea.p.pan, scape.sea.pan, t, .3)
    glide(c, 'sh_g', g.ship.g.gain, .075 * scape.sea.ship, t, .45)
    if (g.ship.p) glide(c, 'sh_p', g.ship.p.pan, scape.sea.pan, t, .3)

    // ----- 6. Forest -----
    glide(c, 'fo_g', g.forest.g.gain, .062 * scape.forest.level, t, .45)
    if (g.forest.p) glide(c, 'fo_p', g.forest.p.pan, scape.forest.pan, t, .3)

    // ----- 7. Wind & High-Altitude Exposure -----
    glide(c, 'wi_g', g.wind.g.gain, .068 * scape.wind.level, t, .38)
    glide(c, 'wi_h', g.wind.whistleG.gain, .55 * scape.wind.high, t, .4)

    // ----- 8. Rain & Thunder -----
    glide(c, 'ra_g', g.rain.g.gain, .095 * scape.rain.level, t, .5)
    glide(c, 'rr_g', g.roofRain.g.gain, .09 * scape.rain.roof, t, .35)
    if (scape.rain.thunder && scape.rain.thunder !== lastThunder) {
      lastThunder = scape.rain.thunder
      if (scape.rain.level > .05 || scape.rain.roof > .05) g.fx.play('distantThunder', rand(-.6, .6))
    }

    // ----- 9. Live Moving Tanker Trucks -----
    const tr = scape.truck
    glide(c, 'tr_g', g.truck.g.gain, .16 * tr.level, t, .18)
    if (g.truck.p) glide(c, 'tr_p', g.truck.p.pan, tr.pan, t, .14)
    const tFreq = 36 + tr.speed * 32
    glide(c, 'tr_f1', g.truck.o1.frequency, tFreq, t, .18)
    glide(c, 'tr_f2', g.truck.o2.frequency, tFreq * 2, t, .18)
    glide(c, 'tr_lp', g.truck.engLP.frequency, 140 + tr.speed * 190, t, .2)
    glide(c, 'tr_ty', g.truck.tyreG.gain, tr.speed * .65, t, .2)
    if (tr.braking && !wasBraking && tr.level > .15) g.fx.play('airBrake', { pan: tr.pan, gain: clamp(tr.level * 1.1, .2, 1) })
    wasBraking = tr.braking

    // ----- 10. Interior Room Tone -----
    const rp = ROOM_PROFILES[scape.room.kind] ?? ROOM_PROFILES.none
    glide(c, 'rm_g', g.room.g.gain, scape.room.level, t, .32)
    glide(c, 'rm_af', g.room.airLP.frequency, rp[0], t, .35)
    glide(c, 'rm_ag', g.room.airG.gain, rp[3], t, .35)
    glide(c, 'rm_h1', g.room.h1.frequency, rp[1], t, .35)
    glide(c, 'rm_h2', g.room.h2.frequency, rp[1] * 2, t, .35)
    glide(c, 'rm_hg', g.room.humG.gain, rp[2], t, .35)

    // ----- 11. Subterranean Cult Choir, Abyssal Drone, & Dark Dread -----
    const cu = scape.cult
    const kneelBoost = cu.kneeling ? (cu.kneelT >= 18.5 ? 1.32 : 1.05 - .22 * min(1, cu.kneelT / 9)) : 1
    glide(c, 'cu_g', g.cult.g.gain, .26 * cu.level * kneelBoost, t, cu.dark ? .08 : .42)
    if (g.cult.p) glide(c, 'cu_p', g.cult.p.pan, cu.pan, t, .25)
    glide(c, 'ab_g', g.abyss.g.gain, .22 * cu.abyss, t, .45)
    glide(c, 'dr_g', g.dread.g.gain, cu.dark && (cu.under || cu.passage) ? .24 : 0, t, .25)

    if (cu.level > .02 && !cu.dark) {
      if (cu.kneeling && cu.bow > .05) {
        // Bowing on the solemn low fifth pedal
        for (let i = 0; i < g.cult.voices.length; i++) {
          const v = g.cult.voices[i]
          const k = i < 4 ? .7492 : 1.0 // basses drop to A1, upper voices hold D
          glide(c, `cv_${i}`, v.o.frequency, v.base * k, t, .35)
        }
        glide(c, 'cf_0', g.cult.formants[0].frequency, 310, t, .35)
        glide(c, 'cf_1', g.cult.formants[1].frequency, 610, t, .35)
        glide(c, 'cf_2', g.cult.formants[2].frequency, 2100, t, .35)
        glide(c, 'cs_w', g.cult.swell.gain, .72 + cu.bow * .25, t, .3)
      } else if ((chantLeft -= dt) <= 0) {
        chantStep = (chantStep + 1) % CHANT_PHRASE.length
        const ph = CHANT_PHRASE[chantStep]
        chantLeft = ph.dur * rand(.92, 1.08)
        const openBright = cu.kneeling && cu.kneelT >= 18.5 ? 1.18 : 1
        for (let i = 0; i < g.cult.voices.length; i++) {
          const v = g.cult.voices[i]
          glide(c, `cv_${i}`, v.o.frequency, v.base * ph.k, t, .26)
        }
        glide(c, 'cf_0', g.cult.formants[0].frequency, ph.f[0] * openBright, t, .28)
        glide(c, 'cf_1', g.cult.formants[1].frequency, ph.f[1] * openBright, t, .28)
        glide(c, 'cf_2', g.cult.formants[2].frequency, ph.f[2], t, .28)
        glide(c, 'cs_w', g.cult.swell.gain, .65 * ph.v, t, .3)
      }
    }

    // ----- 12. Bicycle Motion -----
    const bk = scape.bike
    const bSpd = bk.speed
    const rough = bk.surface === 'grass' ? 1 : bk.surface === 'grating' ? .7 : 0
    glide(c, 'bk_g', g.bike.g.gain, bSpd > .02 ? .15 * bSpd : 0, t, .12)
    glide(c, 'bk_lp', g.bike.tyreLP.frequency, 280 + bSpd * 290, t, .12)
    glide(c, 'bk_gg', g.bike.gritG.gain, (.12 + rough * .42) * bSpd, t, .12)
    glide(c, 'bk_gf', g.bike.gritBP.frequency, rough ? 2300 : 1250, t, .15)
    glide(c, 'bk_ch', g.bike.chainG.gain, bk.pedaling && bSpd > .04 ? .065 * min(1, bSpd * 1.4) : 0, t, .1)

    // ----- 13. Oil-Drum Shortcut ("Genvägen ner") -----
    const tb = scape.tub
    glide(c, 'tb_g', g.tub.g.gain, tb.active ? .24 : 0, t, .1)
    if (tb.active) {
      const onPipe = tb.air ? 0 : 1
      glide(c, 'tb_rg', g.tub.rollG.gain, onPipe * (.35 + tb.speed * .65), t, .08)
      glide(c, 'tb_rf', g.tub.rollBP.frequency, 180 + tb.speed * 260, t, .08)
      glide(c, 'tb_dg', g.tub.drumG.gain, onPipe * (.12 + tb.speed * .24 + tb.swing * .22), t, .08)
      glide(c, 'tb_df', g.tub.drumBP.frequency, 460 + tb.speed * 320 + tb.swing * 180, t, .08)
      glide(c, 'tb_ag', g.tub.airG.gain, tb.air ? .65 : clamp(tb.speed - .15, 0, 1) * .55, t, .1)
      glide(c, 'tb_af', g.tub.airBP.frequency, tb.air ? 1500 : 620 + tb.speed * 980, t, .1)
    }

    // ----- 14. Tower Hoist Lift -----
    const lf = scape.lift
    glide(c, 'lf_g', g.lift.g.gain, lf.moving ? .16 * lf.level : 0, t, .15)
    if (g.lift.p) glide(c, 'lf_p', g.lift.p.pan, lf.pan, t, .15)
    if (lf.moving) {
      const f = lf.dir > 0 ? 82 : 68
      glide(c, 'lf_1', g.lift.m1.frequency, f, t, .15)
      glide(c, 'lf_2', g.lift.m2.frequency, f * 2, t, .15)
    }

    // ----- Ambient Micro-Events -----
    if (scape.plant.level > .28 && !cu.under && !cu.passage && (creakIn -= dt) <= 0) {
      creakIn = rand(11, 26)
      g.fx.play('steelCreak', rand(-.85, .85), min(.7, scape.plant.level * .85))
    }
    if (!scape.day && scape.forest.level > .32 && (owlIn -= dt) <= 0) {
      owlIn = rand(12, 26)
      g.fx.play('distantOwl', clamp(scape.forest.pan + rand(-.35, .35), -1, 1), min(.75, scape.forest.level))
    }
    if (scape.day && scape.sea.level > .25 && (gullIn -= dt) <= 0) {
      gullIn = rand(7, 17)
      g.fx.play('distantGull', clamp(scape.sea.pan + rand(-.3, .3), -1, 1), min(.7, scape.sea.level))
    }
    if ((cu.under || cu.passage) && !cu.dark && (dripIn -= dt) <= 0) {
      dripIn = rand(2.6, 7.5)
      g.fx.play('vaultDrip', rand(-.8, .8), .5)
    }
    if (scape.room.kind === 'control' && (relayIn -= dt) <= 0) {
      relayIn = rand(3.5, 11)
      g.fx.play('controlRelay', rand(-.7, .7))
    }
  }

  function play(name, ...args) {
    const g = ensure()
    if (!g) return
    g.fx.play(name, ...args)
  }

  function dispose() {
    disposed = true
    teardown()
  }

  // Diagnostic snapshot for tests and dev inspection
  function levels() {
    if (!G) return null
    return {
      space: curSpace,
      plant: +G.plant.g.gain.value.toFixed(4),
      flare: +G.flare.g.gain.value.toFixed(4),
      steam: +G.steam.g.gain.value.toFixed(4),
      cooler: +G.cooler.g.gain.value.toFixed(4),
      sea: +G.sea.g.gain.value.toFixed(4),
      ship: +G.ship.g.gain.value.toFixed(4),
      forest: +G.forest.g.gain.value.toFixed(4),
      wind: +G.wind.g.gain.value.toFixed(4),
      truck: +G.truck.g.gain.value.toFixed(4),
      room: +G.room.g.gain.value.toFixed(4),
      cult: +G.cult.g.gain.value.toFixed(4),
      abyss: +G.abyss.g.gain.value.toFixed(4),
      dread: +G.dread.g.gain.value.toFixed(4),
      bike: +G.bike.g.gain.value.toFixed(4),
      tub: +G.tub.g.gain.value.toFixed(4),
      lift: +G.lift.g.gain.value.toFixed(4),
    }
  }

  return { update, play, dispose, levels, get active() { return !!G } }
}
