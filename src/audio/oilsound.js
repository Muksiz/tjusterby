// Natural, warm spatial audio engine for Sköldvik's refinery (first level, Välkommen till familjen).
// Lazily built when entering the refinery and completely disposed on exit (zero leaked nodes).
// Uses true 1/f pink noise, smooth custom PeriodicWave harmonics (zero raw buzzing saw/square waves),
// gentle high-frequency ear-comfort conditioning, a 3-space stereo convolver reverb bank, exterior
// occlusion filtering, 14 spatialized continuous real-world beds, and natural foley (oilfx.js).
import { createOilFx } from './oilfx.js'

const { abs, exp, max, min, pow, random } = Math
const clamp = (v, a, b) => v < a ? a : v > b ? b : v
const rand = (a, b) => a + random() * (b - a)

// Deterministic PRNG for procedural buffers (fast, reproducible, zero external assets).
function lcg(seed) {
  let s = seed >>> 0
  return () => { s = (s * 1664525 + 1013904223) >>> 0; return (s / 4294967296) * 2 - 1 }
}

// True Paul Kellet 7-stage pink noise (1/f spectrum): foundation for natural wind, rain, forest,
// sea, steam, tyres, ventilation, and distant refinery flow without harsh white-noise fizz.
export function buildPinkNoise(ctx, secs = 7) {
  const sr = ctx.sampleRate || 44100
  const len = max(1, Math.floor(sr * secs))
  const buf = ctx.createBuffer(1, len, sr)
  const d = buf.getChannelData(0)
  const rnd = lcg(2026)
  let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0
  for (let i = 0; i < len; i++) {
    const w = rnd()
    b0 = .99886 * b0 + w * .0555179
    b1 = .99332 * b1 + w * .0750759
    b2 = .96900 * b2 + w * .1538520
    b3 = .86650 * b3 + w * .3104856
    b4 = .55000 * b4 + w * .5329522
    b5 = -.7616 * b5 - w * .0168980
    d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * .5362) * .11
    b6 = w * .115926
  }
  // Smooth crossfade at the loop seam so long loops never click
  const fade = min(2048, len >> 3)
  for (let i = 0; i < fade; i++) {
    const k = i / fade
    d[i] = d[i] * k + d[len - fade + i] * (1 - k)
  }
  return buf
}

// Custom smooth harmonic waveforms (replaces harsh digital sawtooth/square oscillators).
export function buildWaves(ctx) {
  if (!ctx.createPeriodicWave) return { voice: null, brass: null, warm: null }
  const make = (n, fn) => {
    const re = new Float32Array(n + 1), im = new Float32Array(n + 1)
    for (let k = 1; k <= n; k++) im[k] = fn(k)
    return ctx.createPeriodicWave(re, im)
  }
  return {
    // Natural human vocal glottal rolloff (-12 dB/oct, warm & velvety)
    voice: make(14, k => 1 / pow(k, 1.38)),
    // Acoustic horn / reed / heavy diesel fundamental + smooth upper harmonics
    brass: make(10, k => (k % 2 ? 1 : .72) / pow(k, 1.18)),
    // Mellow struck-wood / piano / warm motor body
    warm: make(8, k => 1 / pow(k, 1.65)),
  }
}

// Stereo impulse responses with natural air absorption (no metallic ringing or sizzle):
// 'yard' (subtle outdoor concrete/tank slapback), 'metal' (Warehouse 5), 'stone' (subterranean dome).
export function buildImpulse(ctx, kind) {
  const sr = ctx.sampleRate || 44100
  const spec = kind === 'stone'
    ? { dur: 2.7, decay: 2.7, damp: .52, early: [[.026, .45], [.055, .36], [.095, .3], [.15, .22], [.22, .16]], seed: 1965 }
    : kind === 'metal'
      ? { dur: 1.55, decay: 3.6, damp: .38, early: [[.021, .5], [.043, .4], [.074, .32], [.112, .25], [.16, .18]], seed: 1975 }
      : { dur: .62, decay: 5.8, damp: .48, early: [[.048, .28], [.12, .2], [.205, .14]], seed: 1987 }
  const len = max(1, Math.floor(sr * spec.dur))
  const buf = ctx.createBuffer(2, len, sr)
  const rnd = lcg(spec.seed)
  for (let ch = 0; ch < 2; ch++) {
    const out = buf.getChannelData(ch)
    let lp1 = 0, lp2 = 0
    const alpha = 1 - spec.damp
    for (let i = 0; i < len; i++) {
      const t = i / sr
      const env = exp(-t * spec.decay)
      const bloom = t < .03 ? t / .03 : 1
      const w = rnd() * env * bloom * .22
      lp1 = lp1 * (1 - alpha) + w * alpha
      lp2 = lp2 * (1 - alpha * .85) + lp1 * (alpha * .85)
      out[i] = lp2
    }
    for (let k = 0; k < spec.early.length; k++) {
      const [et, amp] = spec.early[k]
      const idx = Math.floor((et + (ch ? .0047 : 0)) * sr)
      if (idx > 0 && idx < len - 3) {
        const sgn = ((k + ch) & 1) ? -1 : 1
        out[idx] += sgn * amp * .32
        out[idx + 1] += sgn * amp * .24
        out[idx + 2] += sgn * amp * .12
      }
    }
  }
  return buf
}

// Slow, serene Latin chant phrasing for the subterranean choir ("O-le-um nos-trum"):
// pitch ratio (relative to D), warm open formants [F1, F2, F3], duration (s), breath weight.
const CHANT_PHRASE = [
  { k: 1.0,    f: [350, 700, 2050], dur: 3.1, v: .92 },  // O-
  { k: 1.0,    f: [410, 1420, 2180], dur: 2.2, v: .86 }, // le-
  { k: .8909,  f: [295, 610, 1920], dur: 2.9, v: .90 },  // um (C)
  { k: 1.0,    f: [365, 730, 2080], dur: 2.7, v: .94 },  // nos-
  { k: 1.0595, f: [325, 650, 1980], dur: 2.1, v: .82 },  // -trum (Eb)
  { k: .7492,  f: [285, 575, 1880], dur: 3.5, v: .88 },  // ... (low A cadence)
  { k: 1.0,    f: [310, 620, 1900], dur: 1.7, v: .18 },  // quiet breath
]

// Quiet, realistic interior room tones: [airLP_Hz, humHz, humVol, airVol]
const ROOM_PROFILES = {
  control:    [820, 100, .006, .022],
  switchgear: [620,  50, .022, .012],
  warehouse:  [680, 100, .008, .018],
  lab:        [960, 100, .005, .020],
  canteen:    [700,  85, .008, .016],
  workshop:   [740,  60, .007, .015],
  office:     [720, 100, .004, .012],
  hall:       [780, 100, .004, .014],
  guard:      [640,  80, .005, .011],
  changing:   [720, 100, .005, .013],
  oldoffice:  [480,  60, .0002, .006],
  shed:       [660,  80, .005, .012],
  none:       [600,  80, .0001, .0001],
}

export function createOilAudio(getAudio = () => null) {
  let G = null
  let disposed = false
  let curEye = { x: 0, y: 0, z: 0, rx: 1, rz: 0 }
  let curSpace = 'outdoor'
  let wasBraking = false
  let lastThunder = 0
  let chantStep = 0, chantLeft = 2.0
  let creakIn = 18, owlIn = 14, gullIn = 11, dripIn = 5.5, relayIn = 8

  function glide(state, key, param, target, t, tc = .32) {
    const prev = state[key]
    if (prev !== undefined && abs(target - prev) <= 1e-4) return
    state[key] = target
    param.setTargetAtTime(target, t, tc)
  }

  function build(bus) {
    const { ctx, sfx, amb, noise, brown } = bus
    const pink = buildPinkNoise(ctx, 7)
    const waves = buildWaves(ctx)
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
    const osc = (typeOrWave, f) => {
      const o = ctx.createOscillator()
      if (typeof typeOrWave === 'string') o.type = typeOrWave
      else if (typeOrWave && o.setPeriodicWave) o.setPeriodicWave(typeOrWave)
      else o.type = 'triangle'
      o.frequency.value = f; o.start()
      sources.push(o)
      return o
    }
    const lfo = (param, rate, depth, type = 'sine') => {
      const o = osc(type, rate), g = gain(depth)
      o.connect(g).connect(param)
      return o
    }
    const panner = () => (ctx.createStereoPanner ? ctx.createStereoPanner() : null)

    // ----- Warm ear-comfort output conditioning (removes shrill highs / digital harshness) -----
    function warmOut(dest) {
      const shelf = ctx.createBiquadFilter()
      shelf.type = 'highshelf'; shelf.frequency.value = 3800
      if (shelf.gain) shelf.gain.value = -5.5
      const lp = flt('lowpass', 7800, .5)
      const master = gain(1)
      master.connect(shelf).connect(lp).connect(dest)
      rootNodes.push(master, shelf, lp)
      return master
    }
    const ambMaster = warmOut(amb)
    const sfxMaster = warmOut(sfx)

    // ----- 3-Space Synthetic Convolver Reverb Bank -----
    const wetInput = gain(1)
    const reverbGains = { yard: gain(.3), metal: gain(0), stone: gain(0) }
    if (ctx.createConvolver) {
      for (const kind of ['yard', 'metal', 'stone']) {
        const conv = ctx.createConvolver()
        conv.buffer = buildImpulse(ctx, kind)
        wetInput.connect(conv)
        conv.connect(reverbGains[kind])
        reverbGains[kind].connect(sfxMaster)
      }
    } else {
      for (const kind of ['yard', 'metal', 'stone']) {
        wetInput.connect(reverbGains[kind])
        reverbGains[kind].connect(sfxMaster)
      }
    }

    // Exterior occlusion filter: smoothly muffles outdoor beds when stepping indoors, into cab, or underground.
    const extLPF = flt('lowpass', 9500, .55)
    extLPF.connect(ambMaster)

    function makeBed(fill, dest = extLPF) {
      const g = gain(0), p = panner()
      if (p) g.connect(p).connect(dest); else g.connect(dest)
      const extra = fill(g)
      return { g, p, ...extra }
    }

    // 1. Refinery Process Units: deep, velvety broadband air/fluid flow + subtle distant 50/100 Hz warmth
    const plant = makeBed(g => {
      const rumbleLP = flt('lowpass', 210, .65)
      loop(brown).connect(rumbleLP).connect(gain(.82)).connect(g)
      const flowLP = flt('lowpass', 580, .6), flowG = gain(.32)
      lfo(flowG.gain, .06, .06)
      loop(pink).connect(flowLP).connect(flowG).connect(g)
      // Very understated mains warmth felt in the low end rather than heard as a tone
      const humLP = flt('lowpass', 150, .8), humG = gain(.18)
      lfo(humG.gain, .08, .04)
      osc('sine', 50).connect(gain(.55)).connect(humLP)
      osc('sine', 100.1).connect(gain(.22)).connect(humLP)
      humLP.connect(humG).connect(g)
      return { rumbleLP, flowLP }
    })

    // 2. Flare Towers & Distillation Furnace: warm, deep hearth-like thermal convection roar
    const flare = makeBed(g => {
      const subGain = gain(.78), subLP = flt('lowpass', 210, .7)
      lfo(subGain.gain, .48, .18); lfo(subGain.gain, 1.45, .09)
      lfo(subLP.frequency, .29, 55)
      loop(brown).connect(subLP).connect(subGain).connect(g)
      const airBP = flt('bandpass', 540, .6), airG = gain(.16)
      lfo(airG.gain, 2.3, .05); lfo(airBP.frequency, .85, 110)
      loop(pink).connect(airBP).connect(airG).connect(g)
      return { subLP, airBP, airG }
    })

    // 3. Steam Vents: soft, natural misty pink-noise release (rolled off cleanly above 3.8 kHz)
    const steam = makeBed(g => {
      const lp = flt('lowpass', 3600, .6)
      const bp1 = flt('bandpass', 1250, .7), bp2 = flt('bandpass', 2350, .85)
      lfo(bp1.frequency, .34, 150)
      loop(pink).connect(bp1).connect(gain(.52)).connect(lp)
      loop(pink).connect(bp2).connect(gain(.3)).connect(lp)
      lp.connect(g)
      return {}
    })

    // 4. Cooling Towers: relaxing cascading water curtain + deep low-frequency fan-draft throb
    const cooler = makeBed(g => {
      const bladeG = gain(.48), bladeLP = flt('lowpass', 135, .9)
      lfo(bladeG.gain, 14.5, .14)
      loop(brown).connect(bladeLP).connect(bladeG).connect(g)
      const waterLP = flt('lowpass', 1750, .55)
      loop(pink).connect(flt('highpass', 320, .6)).connect(waterLP).connect(gain(.36)).connect(g)
      return {}
    })

    // 5. Baltic Sea & Eagle S: gentle coastal lapping + distant deep ship generator pulse
    const sea = makeBed(g => {
      const swellG = gain(.55), washG = gain(.28)
      lfo(swellG.gain, .08, .3); lfo(washG.gain, .125, .18)
      loop(brown).connect(flt('lowpass', 340, .6)).connect(swellG).connect(g)
      const washBP = flt('bandpass', 720, .55); lfo(washBP.frequency, .125, 210)
      loop(pink).connect(washBP).connect(washG).connect(g)
      return {}
    })
    const ship = makeBed(g => {
      const lp = flt('lowpass', 92, .9), throbG = gain(.52)
      lfo(throbG.gain, 1.85, .14)
      osc(waves.warm, 37.5).connect(gain(.55)).connect(lp)
      osc('sine', 75).connect(gain(.2)).connect(lp)
      lp.connect(throbG).connect(g)
      return {}
    })

    // 6. Nordic Conifer Forest: soft, warm pine-needle rustle (pink noise, gentle roll-off)
    const forest = makeBed(g => {
      const bp = flt('bandpass', 1280, .55), lp = flt('lowpass', 3200, .6), k = gain(.52)
      lfo(bp.frequency, .05, 360); lfo(k.gain, .075, .28)
      loop(pink).connect(bp).connect(lp).connect(k).connect(g)
      return {}
    })

    // 7. Natural Wind (ground breeze + broad, airy high-altitude gusts — zero shrieking whistles)
    const wind = makeBed(g => {
      const lowLP = flt('lowpass', 380, .65), lowG = gain(.52)
      lfo(lowLP.frequency, .055, 140); lfo(lowG.gain, .085, .24)
      loop(pink).connect(lowLP).connect(lowG).connect(g)
      // High-altitude open sky air: broad, velvety low-mid rush (low Q, smooth gusts)
      const highG = gain(0)
      const gustBP = flt('bandpass', 420, 1.35), airLP = flt('lowpass', 1350, .6)
      lfo(gustBP.frequency, .11, 125)
      loop(pink).connect(gustBP).connect(gain(.48)).connect(highG)
      loop(brown).connect(flt('lowpass', 240, .7)).connect(gain(.55)).connect(highG)
      loop(pink).connect(airLP).connect(gain(.22)).connect(highG)
      highG.connect(g)
      return { highG }
    })

    // 8. Rain (natural pink rainfall + warm hollow metal roof pattering)
    const rain = makeBed(g => {
      loop(pink).connect(flt('lowpass', 3100, .55)).connect(gain(.68)).connect(g)
      loop(brown).connect(flt('lowpass', 420, .65)).connect(gain(.52)).connect(g)
      return {}
    })
    const roofRain = makeBed(g => {
      loop(pink).connect(flt('bandpass', 880, 1.1)).connect(gain(.52)).connect(g)
      loop(brown).connect(flt('bandpass', 230, 1.1)).connect(gain(.68)).connect(g)
      return {}
    }, ambMaster)

    // 9. Live Moving Tanker Trucks: realistic deep heavy-diesel rumble + smooth tyre wash
    const truck = makeBed(g => {
      const engLP = flt('lowpass', 145, 1.0)
      const o1 = osc(waves.brass, 38), o2 = osc('sine', 76)
      o1.connect(gain(.36)).connect(engLP)
      o2.connect(gain(.16)).connect(engLP)
      engLP.connect(g)
      const tyreLP = flt('lowpass', 260, .65), tyreG = gain(0)
      loop(brown).connect(tyreLP).connect(tyreG).connect(g)
      const roadLP = flt('bandpass', 560, .7), roadG = gain(0)
      loop(pink).connect(roadLP).connect(roadG).connect(g)
      return { o1, o2, engLP, tyreG, roadG }
    })

    // 10. Quiet Realistic Interior Room Tone (pink ventilation breath + soft room warmth)
    const room = makeBed(g => {
      const airLP = flt('lowpass', 720, .6), airG = gain(.015)
      loop(pink).connect(airLP).connect(airG).connect(g)
      const humLP = flt('lowpass', 180, .8), humG = gain(.006)
      const h1 = osc('sine', 100), h2 = osc('sine', 200)
      h1.connect(gain(.75)).connect(humLP)
      h2.connect(gain(.15)).connect(humLP)
      humLP.connect(humG).connect(g)
      return { airLP, airG, h1, h2, humG }
    }, ambMaster)

    // 11. Subterranean Cult Hall: Velvet Glottal Male Choir ("Oleum nostrum") + Abyssal Hollow + Dark Breath
    const cult = makeBed(g => {
      const bodyLP = flt('lowpass', 1150, .65)
      bodyLP.connect(g)
      const stoneSend = gain(.92)
      bodyLP.connect(stoneSend).connect(wetInput)

      // Three warm, wide natural vocal formants (no nasal high-Q vocoder edge)
      const formants = [
        { f: 350, q: 2.8, v: 1.0 },
        { f: 700, q: 3.8, v: .62 },
        { f: 2050, q: 5.2, v: .08 },
      ].map(({ f, q, v }) => {
        const bp = flt('bandpass', f, q)
        bp.connect(gain(v)).connect(bodyLP)
        return bp
      })
      const swell = gain(.58)
      lfo(swell.gain, .12, .11)
      for (const bp of formants) swell.connect(bp)
      // Subtle human breathy aspiration using pink noise
      loop(pink).connect(flt('bandpass', 1150, 1.0)).connect(gain(.03)).connect(swell)

      // 8 warm human male voices using smooth glottal PeriodicWave
      const baseFreqs = [73.42, 73.72, 73.12, 73.52, 110.0, 110.45, 146.83, 146.4]
      const voices = baseFreqs.map((f, i) => {
        const o = osc(waves.voice, f)
        const v = gain(i < 4 ? .24 : i < 6 ? .17 : .1)
        o.connect(v).connect(swell)
        lfo(o.detune ?? o.frequency, 4.1 + i * .26, 6)
        return { base: f, o }
      })
      return { formants, voices, swell }
    }, ambMaster)

    const abyss = makeBed(g => {
      const lp = flt('lowpass', 145, 1.0)
      osc('sine', 36.71).connect(gain(.52)).connect(lp)    // D1 pedal
      osc('sine', 55.0).connect(gain(.22)).connect(lp)     // A1 fifth
      lp.connect(g)
      const voidBP = flt('bandpass', 195, 2.0), voidG = gain(.28)
      lfo(voidBP.frequency, .07, 45); lfo(voidG.gain, .09, .1)
      loop(brown).connect(voidBP).connect(voidG).connect(g)
      return {}
    }, ambMaster)

    const dread = makeBed(g => {
      // Quiet, tense subterranean dark sub-breath (felt, never harsh)
      const pG = gain(.48)
      lfo(pG.gain, 1.05, .28)
      osc('sine', 35).connect(pG).connect(g)
      loop(brown).connect(flt('lowpass', 85, 1.2)).connect(gain(.55)).connect(g)
      return {}
    }, ambMaster)

    // 12. Bicycle Motion: subtle, realistic rubber tyre roll on asphalt vs soft grass
    const bike = makeBed(g => {
      const tyreLP = flt('lowpass', 320, .65), tyreG = gain(.65)
      loop(brown).connect(tyreLP).connect(tyreG).connect(g)
      const gritBP = flt('bandpass', 1050, .65), gritG = gain(.14)
      loop(pink).connect(gritBP).connect(gritG).connect(g)
      return { tyreLP, gritBP, gritG }
    }, ambMaster)

    // 13. Oil-Drum Shortcut ("Genvägen ner"): natural rolling steel-on-pipe + hollow drum + wind rush
    const tub = makeBed(g => {
      const rollBP = flt('bandpass', 210, 1.1), rollG = gain(.72)
      loop(brown).connect(rollBP).connect(rollG).connect(g)
      const drumBP = flt('bandpass', 480, 1.9), drumG = gain(.2)
      loop(pink).connect(drumBP).connect(drumG).connect(g)
      const airLP = flt('lowpass', 1100, .65), airG = gain(0)
      loop(pink).connect(airLP).connect(airG).connect(g)
      return { rollBP, rollG, drumBP, drumG, airLP, airG }
    }, ambMaster)

    // 14. Tower Hoist Lift: smooth traction-motor hum + gentle guide-rail roll
    const lift = makeBed(g => {
      const motorLP = flt('lowpass', 240, 1.1)
      const m1 = osc(waves.warm, 74), m2 = osc('sine', 148)
      m1.connect(gain(.2)).connect(motorLP)
      m2.connect(gain(.09)).connect(motorLP)
      motorLP.connect(g)
      const railBP = flt('bandpass', 310, 1.0)
      lfo(railBP.frequency, 3.2, 55)
      loop(brown).connect(railBP).connect(gain(.42)).connect(g)
      return { m1, m2 }
    }, ambMaster)

    const fx = createOilFx({
      ctx, sfxOut: sfxMaster, wetOut: wetInput, noiseBuf: noise, pinkBuf: pink, brownBuf: brown, waves,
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

  function update(scape, dt = .016) {
    if (!scape) return
    curEye = scape.eye
    curSpace = scape.space
    const g = ensure()
    if (!g) return
    const t = g.ctx.currentTime, c = g.cache

    // ----- Acoustic reverb crossfade -----
    const rev = scape.reverb
    glide(c, 'rv_y', g.reverbGains.yard.gain, rev === 'yard' ? .28 : rev === 'dry' ? .04 : 0, t, .4)
    glide(c, 'rv_m', g.reverbGains.metal.gain, rev === 'metal' ? .46 : 0, t, .4)
    glide(c, 'rv_s', g.reverbGains.stone.gain, rev === 'stone' ? .62 : 0, t, .4)

    // ----- Exterior occlusion lowpass cutoff (9.5 kHz open air -> 160 Hz buried) -----
    const occCutoff = 160 + 9340 * pow(1 - clamp(scape.occlusion, 0, 1), 2.8)
    glide(c, 'occ', g.extLPF.frequency, occCutoff, t, .26)

    // ----- 1. Plant machinery -----
    glide(c, 'pl_g', g.plant.g.gain, .078 * scape.plant.level, t, .5)
    if (g.plant.p) glide(c, 'pl_p', g.plant.p.pan, scape.plant.pan, t, .28)
    glide(c, 'pl_f', g.plant.flowLP.frequency, 420 + (1 - scape.plant.heavy) * 240, t, .55)

    // ----- 2. Flares & distillation furnace -----
    const fl = scape.flare
    glide(c, 'fl_g', g.flare.g.gain, .34 * fl.level, t, .26)
    if (g.flare.p) glide(c, 'fl_p', g.flare.p.pan, fl.pan, t, .2)
    glide(c, 'fl_f', g.flare.subLP.frequency, 180 + fl.surge * 240 + fl.furnace * 90, t, .24)
    glide(c, 'fl_a', g.flare.airG.gain, .11 + fl.surge * .16 + fl.furnace * .12, t, .24)

    // ----- 3. Steam vents -----
    glide(c, 'st_g', g.steam.g.gain, .052 * scape.steam.level, t, .28)
    if (g.steam.p) glide(c, 'st_p', g.steam.p.pan, scape.steam.pan, t, .22)

    // ----- 4. Cooling towers -----
    glide(c, 'co_g', g.cooler.g.gain, .11 * scape.cooler.level, t, .4)
    if (g.cooler.p) glide(c, 'co_p', g.cooler.p.pan, scape.cooler.pan, t, .28)

    // ----- 5. Baltic Sea & Eagle S -----
    glide(c, 'se_g', g.sea.g.gain, .095 * scape.sea.level, t, .5)
    if (g.sea.p) glide(c, 'se_p', g.sea.p.pan, scape.sea.pan, t, .32)
    glide(c, 'sh_g', g.ship.g.gain, .058 * scape.sea.ship, t, .5)
    if (g.ship.p) glide(c, 'sh_p', g.ship.p.pan, scape.sea.pan, t, .32)

    // ----- 6. Nordic Conifer Forest -----
    glide(c, 'fo_g', g.forest.g.gain, .052 * scape.forest.level, t, .5)
    if (g.forest.p) glide(c, 'fo_p', g.forest.p.pan, scape.forest.pan, t, .32)

    // ----- 7. Wind & High-Altitude Exposure -----
    glide(c, 'wi_g', g.wind.g.gain, .058 * scape.wind.level, t, .45)
    glide(c, 'wi_h', g.wind.highG.gain, .48 * scape.wind.high, t, .45)

    // ----- 8. Rain & Thunder -----
    glide(c, 'ra_g', g.rain.g.gain, .082 * scape.rain.level, t, .55)
    glide(c, 'rr_g', g.roofRain.g.gain, .072 * scape.rain.roof, t, .4)
    if (scape.rain.thunder && scape.rain.thunder !== lastThunder) {
      lastThunder = scape.rain.thunder
      if (scape.rain.level > .05 || scape.rain.roof > .05) g.fx.play('distantThunder', rand(-.55, .55))
    }

    // ----- 9. Live Moving Tanker Trucks -----
    const tr = scape.truck
    glide(c, 'tr_g', g.truck.g.gain, .125 * tr.level, t, .22)
    if (g.truck.p) glide(c, 'tr_p', g.truck.p.pan, tr.pan, t, .16)
    const tFreq = 35 + tr.speed * 26
    glide(c, 'tr_f1', g.truck.o1.frequency, tFreq, t, .22)
    glide(c, 'tr_f2', g.truck.o2.frequency, tFreq * 2, t, .22)
    glide(c, 'tr_lp', g.truck.engLP.frequency, 115 + tr.speed * 130, t, .24)
    glide(c, 'tr_ty', g.truck.tyreG.gain, tr.speed * .58, t, .22)
    glide(c, 'tr_rd', g.truck.roadG.gain, tr.speed * .18, t, .22)
    if (tr.braking && !wasBraking && tr.level > .18) g.fx.play('airBrake', { pan: tr.pan, gain: clamp(tr.level * .85, .15, .75) })
    wasBraking = tr.braking

    // ----- 10. Interior Room Tone -----
    const rp = ROOM_PROFILES[scape.room.kind] ?? ROOM_PROFILES.none
    glide(c, 'rm_g', g.room.g.gain, scape.room.level, t, .38)
    glide(c, 'rm_af', g.room.airLP.frequency, rp[0], t, .4)
    glide(c, 'rm_ag', g.room.airG.gain, rp[3], t, .4)
    glide(c, 'rm_h1', g.room.h1.frequency, rp[1], t, .4)
    glide(c, 'rm_h2', g.room.h2.frequency, rp[1] * 2, t, .4)
    glide(c, 'rm_hg', g.room.humG.gain, rp[2], t, .4)

    // ----- 11. Subterranean Cult Choir, Abyssal Hollow & Dark Breath -----
    const cu = scape.cult
    const kneelBoost = cu.kneeling ? (cu.kneelT >= 18.5 ? 1.24 : 1.02 - .18 * min(1, cu.kneelT / 9)) : 1
    glide(c, 'cu_g', g.cult.g.gain, .21 * cu.level * kneelBoost, t, cu.dark ? .12 : .5)
    if (g.cult.p) glide(c, 'cu_p', g.cult.p.pan, cu.pan, t, .28)
    glide(c, 'ab_g', g.abyss.g.gain, .17 * cu.abyss, t, .5)
    glide(c, 'dr_g', g.dread.g.gain, cu.dark && (cu.under || cu.passage) ? .18 : 0, t, .3)

    if (cu.level > .02 && !cu.dark) {
      if (cu.kneeling && cu.bow > .05) {
        for (let i = 0; i < g.cult.voices.length; i++) {
          const v = g.cult.voices[i]
          const k = i < 4 ? .7492 : 1.0
          glide(c, `cv_${i}`, v.o.frequency, v.base * k, t, .45)
        }
        glide(c, 'cf_0', g.cult.formants[0].frequency, 300, t, .45)
        glide(c, 'cf_1', g.cult.formants[1].frequency, 595, t, .45)
        glide(c, 'cf_2', g.cult.formants[2].frequency, 1850, t, .45)
        glide(c, 'cs_w', g.cult.swell.gain, .65 + cu.bow * .2, t, .35)
      } else if ((chantLeft -= dt) <= 0) {
        chantStep = (chantStep + 1) % CHANT_PHRASE.length
        const ph = CHANT_PHRASE[chantStep]
        chantLeft = ph.dur * rand(.92, 1.08)
        const openBright = cu.kneeling && cu.kneelT >= 18.5 ? 1.14 : 1
        for (let i = 0; i < g.cult.voices.length; i++) {
          const v = g.cult.voices[i]
          glide(c, `cv_${i}`, v.o.frequency, v.base * ph.k, t, .42)
        }
        glide(c, 'cf_0', g.cult.formants[0].frequency, ph.f[0] * openBright, t, .4)
        glide(c, 'cf_1', g.cult.formants[1].frequency, ph.f[1] * openBright, t, .4)
        glide(c, 'cf_2', g.cult.formants[2].frequency, ph.f[2], t, .4)
        glide(c, 'cs_w', g.cult.swell.gain, .58 * ph.v, t, .42)
      }
    }

    // ----- 12. Bicycle Motion -----
    const bk = scape.bike
    const bSpd = bk.speed
    const rough = bk.surface === 'grass' ? 1 : 0
    glide(c, 'bk_g', g.bike.g.gain, bSpd > .02 ? .1 * bSpd : 0, t, .15)
    glide(c, 'bk_lp', g.bike.tyreLP.frequency, 220 + bSpd * 210, t, .15)
    glide(c, 'bk_gg', g.bike.gritG.gain, (.09 + rough * .32) * bSpd, t, .15)
    glide(c, 'bk_gf', g.bike.gritBP.frequency, rough ? 1650 : 950, t, .18)

    // ----- 13. Oil-Drum Shortcut ("Genvägen ner") -----
    const tb = scape.tub
    glide(c, 'tb_g', g.tub.g.gain, tb.active ? .19 : 0, t, .12)
    if (tb.active) {
      const onPipe = tb.air ? 0 : 1
      glide(c, 'tb_rg', g.tub.rollG.gain, onPipe * (.3 + tb.speed * .58), t, .1)
      glide(c, 'tb_rf', g.tub.rollBP.frequency, 160 + tb.speed * 210, t, .1)
      glide(c, 'tb_dg', g.tub.drumG.gain, onPipe * (.1 + tb.speed * .18 + tb.swing * .18), t, .1)
      glide(c, 'tb_df', g.tub.drumBP.frequency, 380 + tb.speed * 240 + tb.swing * 130, t, .1)
      glide(c, 'tb_ag', g.tub.airG.gain, tb.air ? .52 : clamp(tb.speed - .15, 0, 1) * .45, t, .12)
      glide(c, 'tb_af', g.tub.airLP.frequency, tb.air ? 1350 : 520 + tb.speed * 780, t, .12)
    }

    // ----- 14. Tower Hoist Lift -----
    const lf = scape.lift
    glide(c, 'lf_g', g.lift.g.gain, lf.moving ? .12 * lf.level : 0, t, .18)
    if (g.lift.p) glide(c, 'lf_p', g.lift.p.pan, lf.pan, t, .18)
    if (lf.moving) {
      const f = lf.dir > 0 ? 78 : 66
      glide(c, 'lf_1', g.lift.m1.frequency, f, t, .2)
      glide(c, 'lf_2', g.lift.m2.frequency, f * 2, t, .2)
    }

    // ----- Subtle Real-World Ambient Micro-Events -----
    if (scape.plant.level > .3 && !cu.under && !cu.passage && (creakIn -= dt) <= 0) {
      creakIn = rand(18, 38)
      g.fx.play('steelCreak', rand(-.75, .75), min(.5, scape.plant.level * .6))
    }
    if (!scape.day && scape.forest.level > .35 && (owlIn -= dt) <= 0) {
      owlIn = rand(16, 34)
      g.fx.play('distantOwl', clamp(scape.forest.pan + rand(-.3, .3), -1, 1), min(.6, scape.forest.level * .8))
    }
    if (scape.day && scape.sea.level > .28 && (gullIn -= dt) <= 0) {
      gullIn = rand(11, 24)
      g.fx.play('distantGull', clamp(scape.sea.pan + rand(-.3, .3), -1, 1), min(.55, scape.sea.level * .75))
    }
    if ((cu.under || cu.passage) && !cu.dark && (dripIn -= dt) <= 0) {
      dripIn = rand(4.2, 10.5)
      g.fx.play('vaultDrip', rand(-.75, .75), .4)
    }
    if (scape.room.kind === 'control' && (relayIn -= dt) <= 0) {
      relayIn = rand(6, 16)
      g.fx.play('controlRelay', rand(-.65, .65))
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
