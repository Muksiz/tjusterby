// Procedural foley and sound effects for Sköldvik's refinery (first level, Välkommen till familjen).
// Built on demand by src/audio/oilsound.js with stereo panning, distance attenuation, and automatic
// routing into the active acoustic space reverb (yard slapback, cavernous metal hall, stone vault,
// or dry interior). Every oscillator and noise burst is finite and self-cleaning.
import { spatialOf } from '../world/oil/oillisten.js'

const { min, max, random } = Math
const clamp = (v, a, b) => v < a ? a : v > b ? b : v
const rand = (a, b) => a + random() * (b - a)

// Build the refinery's one-shot SFX player bound to an AudioContext, noise buffers, dry SFX bus,
// reverb send bus, and live listener pose provider.
export function createOilFx({ ctx, sfxOut, wetOut, noiseBuf, brownBuf, getEye, getSpace }) {
  const now = () => ctx.currentTime

  function env(param, t, a, peak, d, end = .0001) {
    const p = max(.0002, peak)
    param.setValueAtTime(.0001, t)
    param.exponentialRampToValueAtTime(p, t + max(.001, a))
    param.exponentialRampToValueAtTime(max(.0001, end), t + max(.001, a) + max(.005, d))
  }

  // Create a routed destination node with optional stereo pan and reverb send amount (0..1).
  function route(pan = 0, wet = .28, gainScale = 1) {
    const g = ctx.createGain()
    g.gain.value = clamp(gainScale, 0, 2)
    let out = g
    if (ctx.createStereoPanner && Math.abs(pan) > .01) {
      const p = ctx.createStereoPanner()
      p.pan.value = clamp(pan, -1, 1)
      g.connect(p)
      out = p
    }
    out.connect(sfxOut)
    if (wetOut && wet > .005) {
      const wg = ctx.createGain()
      wg.gain.value = clamp(wet, 0, 1.5)
      out.connect(wg)
      wg.connect(wetOut)
    }
    return g
  }

  // Resolve optional spatial options: either { x, y, z, ref, maxDist } or { pan, gain }.
  function place(opts, defaultWet = .28) {
    if (!opts) return route(0, defaultWet, 1)
    if (opts.x !== undefined && getEye) {
      const e = getEye()
      const sp = spatialOf(e.x, e.y, e.z, e.rx, e.rz, opts.x, opts.y ?? e.y, opts.z, opts.ref ?? 14, opts.maxDist ?? 220)
      if (sp.gain <= .003) return null
      const wetBoost = clamp(defaultWet + (1 - sp.gain) * .45, 0, 1.1)
      return route(sp.pan, wetBoost, sp.gain * (opts.gain ?? 1))
    }
    return route(opts.pan ?? 0, opts.wet ?? defaultWet, opts.gain ?? 1)
  }

  function tone(freq, { type = 'sine', t = now(), a = .005, d = .25, vol = .2, to = null, glide = d, detune = 0, out = sfxOut } = {}) {
    if (!out || vol <= .0002) return null
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.type = type
    o.frequency.setValueAtTime(max(12, freq), t)
    if (detune) o.detune.setValueAtTime(detune, t)
    if (to) o.frequency.exponentialRampToValueAtTime(max(12, to), t + max(.005, glide))
    env(g.gain, t, a, vol, d)
    o.connect(g).connect(out)
    o.start(t)
    o.stop(t + a + d + .06)
    return o
  }

  function noise({ buf = noiseBuf, t = now(), a = .004, d = .18, vol = .2, type = 'bandpass', f = 1800, q = 1, to = null, out = sfxOut } = {}) {
    if (!out || vol <= .0002) return null
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain()
    s.buffer = buf; s.loop = true
    fl.type = type; fl.frequency.setValueAtTime(max(20, f), t); fl.Q.value = q
    if (to) fl.frequency.exponentialRampToValueAtTime(max(20, to), t + max(.005, a + d))
    env(g.gain, t, a, vol, d)
    s.connect(fl).connect(g).connect(out)
    s.start(t, random() * 5)
    s.stop(t + a + d + .06)
    return s
  }

  function filterNode(type, f, q, out) {
    const l = ctx.createBiquadFilter()
    l.type = type; l.frequency.value = f; l.Q.value = q
    l.connect(out)
    return l
  }

  // Space-aware default reverb wet send for player-centric foley.
  function spaceWet(base = .22) {
    const sp = getSpace?.() ?? 'outdoor'
    if (sp === 'cult' || sp === 'passage') return min(1, base + .58)
    if (sp === 'warehouse') return min(1, base + .48)
    if (sp === 'indoor' || sp === 'oldoffice' || sp === 'cab') return base * .35
    return base
  }

  // ---------- Footsteps & Surface Foley ----------
  function footstep(surface = 'asphalt', weight = 1) {
    const t = now(), w = clamp(weight, .35, 1.8)
    const out = route(rand(-.08, .08), spaceWet(.2), w)
    const p = rand(.9, 1.12)
    if (surface === 'grating') {
      // Steel catwalk grating: crisp sole hit + hollow steel bar modes + high mesh zing
      const f = rand(340, 440) * p
      tone(f, { type: 'triangle', t, a: .002, d: .075, vol: .048, to: f * .86, out })
      tone(f * 2.71, { t, a: .002, d: .11, vol: .022, out })
      tone(f * 4.43, { t, a: .001, d: .065, vol: .012, out })
      noise({ t, a: .002, d: .048, vol: .065, f: rand(2500, 3600), q: 2.2, out })
      noise({ buf: brownBuf, t, a: .003, d: .05, vol: .08, type: 'lowpass', f: 340, out })
    } else if (surface === 'wood') {
      // 1987 Old Office floorboards: hollow wooden box thump + occasional faint creak
      tone(rand(115, 148) * p, { type: 'sine', t, a: .003, d: .075, vol: .09, to: 68, out })
      noise({ buf: brownBuf, t, a: .003, d: .055, vol: .08, type: 'bandpass', f: 420 * p, q: 1.8, out })
      if (random() < .38) {
        const cf = rand(460, 740)
        tone(cf, { type: 'sawtooth', t: t + .02, a: .015, d: .12, vol: .012, to: cf * rand(.85, 1.18), out: filterNode('bandpass', cf * 1.4, 4, out) })
      }
    } else if (surface === 'stone') {
      // Damp subterranean stone hall & stairs: crisp hard heel + heavy stone resonance
      tone(rand(170, 215) * p, { t, a: .002, d: .055, vol: .075, to: 72, out })
      noise({ t, a: .002, d: .035, vol: .07, f: rand(1900, 2700), q: 1.6, out })
      noise({ buf: brownBuf, t, a: .003, d: .07, vol: .09, type: 'lowpass', f: 280, out })
    } else if (surface === 'concrete') {
      // Warehouse 5 concrete slab: firm work-boot strike with metallic hall echo
      tone(rand(135, 170) * p, { t, a: .002, d: .06, vol: .08, to: 64, out })
      noise({ t, a: .002, d: .042, vol: .055, f: rand(1600, 2400), q: 1.3, out })
      noise({ buf: brownBuf, t, a: .002, d: .05, vol: .075, type: 'lowpass', f: 360, out })
    } else if (surface === 'tile') {
      // Control building / office / lab indoor floor: tidy muted sole tap
      tone(rand(165, 205) * p, { t, a: .002, d: .045, vol: .055, to: 85, out })
      noise({ t, a: .002, d: .028, vol: .038, f: rand(2100, 2900), q: 1.8, out })
    } else if (surface === 'grass') {
      // Overgrown old corner & forest path: soft earth thud + leafy brush
      noise({ buf: brownBuf, t, a: .006, d: .075, vol: .075, type: 'lowpass', f: 260, out })
      noise({ t, a: .012, d: .11, vol: .048, f: rand(2600, 4000), q: .7, out })
    } else if (surface === 'oil') {
      oilWade(w)
    } else {
      // Outdoor refinery asphalt & grit: rubber sole thump + subtle fine gravel grit
      tone(rand(125, 158) * p, { t, a: .003, d: .058, vol: .075, to: 58, out })
      noise({ t, a: .004, d: .048, vol: .048, f: rand(2000, 3200), q: 1.1, out })
      noise({ buf: brownBuf, t, a: .003, d: .05, vol: .06, type: 'lowpass', f: 300, out })
    }
  }

  function oilWade(weight = 1) {
    // Thick viscous crude oil settling pond: heavy low squelch + slow sticky suction bubbles
    const t = now(), out = route(rand(-.1, .1), spaceWet(.18), clamp(weight, .4, 1.5))
    noise({ buf: brownBuf, t, a: .02, d: .24, vol: .18, type: 'bandpass', f: rand(240, 380), to: 110, q: 1.6, out })
    noise({ t: t + .04, a: .03, d: .18, vol: .055, f: rand(650, 980), to: 320, q: 2.4, out })
    for (let i = 0; i < 3; i++) {
      const f = rand(140, 290)
      tone(f, { t: t + .06 + i * .055, a: .006, d: .07, vol: .045, to: f * 1.9, glide: .06, out })
    }
  }

  function oilSplash(weight = 1) {
    // Heavy landing into thick crude oil: dull heavy plop + deep suction + slow heavy droplets
    const t = now(), out = route(0, spaceWet(.28), clamp(weight, .5, 1.6))
    tone(115, { t, a: .004, d: .26, vol: .26, to: 42, out })
    noise({ buf: brownBuf, t, a: .01, d: .45, vol: .32, type: 'lowpass', f: 680, to: 160, out })
    noise({ t: t + .04, a: .03, d: .38, vol: .12, f: 950, to: 280, q: 1.3, out })
    for (let i = 0; i < 5; i++) {
      const f = rand(160, 360)
      tone(f, { t: t + .12 + i * .07 + random() * .04, a: .005, d: .08, vol: .042, to: f * 2.1, glide: .065, out })
    }
  }

  // ---------- Bensa the Cat: Formant Vocal-Tract Synthesis ----------
  // Three moving bandpass formants mimic a real feline vocal tract (/m/ -> /i/ -> /a/ -> /u/).
  const MEOW_MOODS = {
    curious: { f0: 470, f1: 710, f2: 490, len: .48, v1: [420, 1550, 2900], v2: [780, 1380, 2750] },
    steal:   { f0: 560, f1: 860, f2: 520, len: .42, v1: [480, 1850, 3100], v2: [820, 1500, 2850] },
    hungry:  { f0: 430, f1: 690, f2: 390, len: .66, v1: [450, 1450, 2700], v2: [740, 1220, 2550] },
    scold:   { f0: 490, f1: 640, f2: 360, len: .54, v1: [520, 1380, 2650], v2: [680, 1120, 2450] },
    startled:{ f0: 660, f1: 990, f2: 610, len: .30, v1: [560, 2000, 3300], v2: [900, 1650, 3000] },
    happy:   { f0: 520, f1: 790, f2: 620, len: .44, v1: [440, 1750, 3000], v2: [720, 1560, 2850] },
  }

  function meow(k = 1, mood = 'curious', opts = null) {
    const out = place(opts, spaceWet(.25))
    if (!out) return
    const M = MEOW_MOODS[mood] ?? MEOW_MOODS.curious
    const t = now(), p = rand(.93, 1.07), len = M.len * rand(.9, 1.1), vol = clamp(k, .06, 1.2)
    // Glottal source: sawtooth + warm triangle one octave up + slight breathiness
    const src = ctx.createGain(); src.gain.value = 1
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g1 = ctx.createGain(), g2 = ctx.createGain()
    o1.type = 'sawtooth'; o2.type = 'triangle'
    const a0 = M.f0 * p, a1 = M.f1 * p, a2 = M.f2 * p
    o1.frequency.setValueAtTime(a0, t)
    o1.frequency.exponentialRampToValueAtTime(a1, t + len * .34)
    o1.frequency.exponentialRampToValueAtTime(a2, t + len)
    o2.frequency.setValueAtTime(a0 * 2, t)
    o2.frequency.exponentialRampToValueAtTime(a1 * 2, t + len * .34)
    o2.frequency.exponentialRampToValueAtTime(a2 * 2, t + len)
    // Natural slight feline trill vibrato
    const vib = ctx.createOscillator(), vg = ctx.createGain()
    vib.frequency.value = rand(18, 25); vg.gain.value = mood === 'happy' ? 28 : 14
    vib.connect(vg).connect(o1.detune)
    vib.start(t); vib.stop(t + len + .08)
    env(g1.gain, t, len * .16, .16 * vol, len * .84)
    env(g2.gain, t, len * .2, .055 * vol, len * .8)
    o1.connect(g1).connect(src); o2.connect(g2).connect(src)
    o1.start(t); o1.stop(t + len + .08)
    o2.start(t); o2.stop(t + len + .08)
    // Soft breathy vocal aspiration
    noise({ t, a: len * .12, d: len * .78, vol: .028 * vol, f: 2400, q: 1.5, out: src })
    // Three morphing vocal-tract formants
    const qs = [4.5, 6.5, 8], gains = [1.0, .62, .22]
    for (let i = 0; i < 3; i++) {
      const bp = ctx.createBiquadFilter(), fg = ctx.createGain()
      bp.type = 'bandpass'; bp.Q.value = qs[i]
      bp.frequency.setValueAtTime(M.v1[i] * p, t)
      bp.frequency.exponentialRampToValueAtTime(M.v2[i] * p, t + len * .52)
      bp.frequency.exponentialRampToValueAtTime(M.v1[i] * .86 * p, t + len)
      fg.gain.value = gains[i]
      src.connect(bp).connect(fg).connect(out)
    }
  }

  function purr(k = 1, opts = null) {
    const out = place(opts, spaceWet(.12))
    if (!out) return
    const t = now(), dur = 2.1, vol = clamp(k, .08, 1.1)
    // Continuous thoracic rumble amplitude-modulated at ~26 Hz with breathing swell
    const chest = ctx.createGain(), lp = filterNode('lowpass', 310, 1.4, out)
    chest.connect(lp)
    // Carrier: warm low sawtooth + brown chest-air noise
    const o = ctx.createOscillator(), og = ctx.createGain()
    o.type = 'sawtooth'; o.frequency.setValueAtTime(rand(25, 28), t)
    o.frequency.linearRampToValueAtTime(rand(23, 26), t + dur)
    og.gain.value = .14 * vol
    o.connect(og).connect(chest)
    const ns = ctx.createBufferSource(), ng = ctx.createGain(), nbp = ctx.createBiquadFilter()
    ns.buffer = brownBuf; ns.loop = true
    nbp.type = 'bandpass'; nbp.frequency.value = 180; nbp.Q.value = 1.6
    ng.gain.value = .22 * vol
    ns.connect(nbp).connect(ng).connect(chest)
    // Breathing envelope (inhale + exhale)
    chest.gain.setValueAtTime(.0001, t)
    chest.gain.linearRampToValueAtTime(.9, t + .45)
    chest.gain.linearRampToValueAtTime(.35, t + 1.05)
    chest.gain.linearRampToValueAtTime(.85, t + 1.55)
    chest.gain.exponentialRampToValueAtTime(.0001, t + dur)
    // 26 Hz vocal fold modulation
    const lfo = ctx.createOscillator(), lg = ctx.createGain()
    lfo.frequency.value = 26; lg.gain.value = .32
    lfo.connect(lg).connect(chest.gain)
    o.start(t); o.stop(t + dur + .06)
    ns.start(t, random() * 5); ns.stop(t + dur + .06)
    lfo.start(t); lfo.stop(t + dur + .06)
  }

  function hiss(k = 1, opts = null) {
    const out = place(opts, spaceWet(.2))
    if (!out) return
    const t = now(), vol = clamp(k, .2, 1.2)
    noise({ t, a: .018, d: .42, vol: .19 * vol, type: 'bandpass', f: 4600, to: 2900, q: 1.4, out })
    noise({ t: t + .01, a: .02, d: .36, vol: .11 * vol, type: 'highpass', f: 6200, out })
    tone(195, { type: 'sawtooth', t, a: .01, d: .18, vol: .022 * vol, to: 130, out: filterNode('bandpass', 850, 2, out) })
  }

  // ---------- Full Redesigned Level-1 SFX Dictionary ----------
  const FX = {
    step: (surface = 'asphalt', weight = 1) => footstep(surface, weight),
    land(surface = 'asphalt', weight = 1.25) {
      if (surface === 'oil') return oilSplash(weight)
      footstep(surface, weight * 1.2)
      const t = now(), out = route(0, spaceWet(.28), clamp(weight, .5, 1.6))
      tone(surface === 'grating' ? 92 : 68, { t, a: .003, d: .14, vol: .15, to: 34, out })
    },
    grating: (w = 1) => footstep('grating', w),
    grass: (w = 1) => footstep('grass', w),
    wade: (w = 1) => oilWade(w),
    splash: (w = 1) => oilSplash(w),
    oilWade,
    oilSplash,

    // Hands & boots on steel ladder rungs
    rung() {
      const t = now(), out = route(rand(-.1, .1), spaceWet(.24), 1), f = rand(520, 680)
      tone(f, { type: 'triangle', t, a: .002, d: .14, vol: .042, to: f * .95, out })
      tone(f * 2.52, { t, a: .001, d: .09, vol: .018, out })
      tone(f * 4.18, { t, a: .001, d: .045, vol: .009, out })
      noise({ t, a: .002, d: .042, vol: .065, type: 'bandpass', f: rand(1400, 2200), q: 1.8, out })
    },

    // Kneeling onto cold stone in the cult hall
    kneel() {
      const t = now(), out = route(0, spaceWet(.35), 1)
      noise({ t, a: .03, d: .24, vol: .075, type: 'bandpass', f: 1100, to: 620, q: .9, out })
      tone(88, { t: t + .08, a: .008, d: .12, vol: .12, to: 42, out })
    },

    // ----- Story Events -----
    // Night guard pressing button to open Warehouse 5's giant steel doors
    doorMotor(opts = null) {
      const out = place(opts, .55)
      if (!out) return
      const t = now()
      // Button relay click + electric motor engage + steel chain & track roll
      noise({ t, a: .002, d: .022, vol: .12, f: 2800, q: 3, out })
      tone(98, { type: 'sawtooth', t: t + .08, a: .22, d: 2.55, vol: .075, to: 112, glide: .5, out: filterNode('lowpass', 360, 1.5, out) })
      tone(196, { type: 'triangle', t: t + .08, a: .25, d: 2.5, vol: .035, out: filterNode('bandpass', 480, 2, out) })
      noise({ buf: brownBuf, t: t + .12, a: .3, d: 2.5, vol: .26, type: 'bandpass', f: 210, to: 290, q: 1.2, out })
      noise({ t: t + .15, a: .25, d: 2.4, vol: .055, type: 'bandpass', f: 1450, to: 1150, q: 2.2, out })
      // Final limit-switch clunk
      tone(76, { t: t + 2.75, a: .004, d: .18, vol: .18, to: 40, out })
      noise({ t: t + 2.75, a: .003, d: .07, vol: .14, f: 1800, q: 2, out })
    },

    // Warehouse 5's 7-metre steel doors slamming shut behind the player
    slam(opts = null) {
      const out = place(opts, .88)
      if (!out) return
      const t = now()
      // Air rush just before impact
      noise({ buf: brownBuf, t, a: .02, d: .14, vol: .22, type: 'lowpass', f: 420, to: 180, out })
      // Colossal sub-bass shockwave + dual steel leaf collision
      tone(58, { t: t + .01, a: .003, d: .85, vol: .58, to: 24, out })
      noise({ buf: brownBuf, t: t + .01, a: .004, d: .55, vol: .68, type: 'lowpass', f: 340, to: 90, out })
      // Metallic sheet-steel reverberation modes
      for (const [f, d, v] of [[118, .9, .14], [247, .65, .09], [412, .45, .055], [735, .28, .035]]) {
        tone(f, { type: 'triangle', t: t + .012, a: .002, d, vol: v, to: f * .96, out })
      }
      // Second rebound bounce + locking bolt rattle
      noise({ t: t + .015, a: .002, d: .14, vol: .28, f: 1200, to: 420, q: 1.1, out })
      tone(72, { t: t + .16, a: .004, d: .32, vol: .22, to: 36, out })
      noise({ t: t + .17, a: .003, d: .09, vol: .16, f: 2200, q: 2.5, out })
      noise({ t: t + .32, a: .002, d: .05, vol: .09, f: 3400, q: 3.5, out })
    },

    // Stone floor opening beneath the Control Building
    stoneGrind(opts = null) {
      const out = place(opts, .75)
      if (!out) return
      const t = now()
      // Deep seismic rumble + grinding granite on concrete + subterranean air draft
      tone(38, { t, a: .35, d: 3.1, vol: .36, to: 29, out })
      tone(57, { type: 'sawtooth', t: t + .1, a: .4, d: 2.9, vol: .075, to: 44, out: filterNode('lowpass', 140, 2, out) })
      noise({ buf: brownBuf, t, a: .35, d: 3.1, vol: .48, type: 'lowpass', f: 185, to: 105, q: 1.8, out })
      noise({ t: t + .18, a: .45, d: 2.6, vol: .085, type: 'bandpass', f: 520, to: 290, q: 1.5, out })
      // Falling dust / stone grains
      for (let i = 0; i < 6; i++) {
        noise({ t: t + .5 + i * .38 + random() * .15, a: .01, d: .12, vol: .035, f: rand(1600, 3200), q: 2, out })
      }
      // Heavy final lock thud into place
      tone(52, { t: t + 3.15, a: .006, d: .65, vol: .42, to: 26, out })
      noise({ buf: brownBuf, t: t + 3.15, a: .005, d: .45, vol: .36, type: 'lowpass', f: 240, to: 80, out })
    },

    // Legacy name alias routed to stoneGrind so any generic caller gets rich audio
    grind(opts = null) { FX.stoneGrind(opts) },

    // Every candle in the cult hall blown out at once by the camera flash
    blowOut() {
      const t = now(), out = route(0, .85, 1)
      // Sharp sucking draft across 50 flames + sub-pressure drop into dead hush
      noise({ t, a: .012, d: .95, vol: .32, type: 'bandpass', f: 1350, to: 260, q: .75, out })
      noise({ buf: brownBuf, t: t + .04, a: .04, d: 1.85, vol: .52, type: 'lowpass', f: 140, to: 42, out })
      tone(64, { t: t + .02, a: .01, d: 1.1, vol: .32, to: 28, out })
      // Distant whispering hush across stereo field
      noise({ t: t + .12, a: .08, d: .7, vol: .06, type: 'highpass', f: 3400, out: route(-.6, .5, 1) })
      noise({ t: t + .16, a: .08, d: .7, vol: .06, type: 'highpass', f: 3100, out: route(.6, .5, 1) })
    },

    // Each subsequent flash in the dark: robed figures closing in step by step
    nearer(step = 1) {
      const t = now(), k = clamp(step / 5, .2, 1.15)
      const out = route(0, .9, 1)
      // Deepening dread heartbeat + beating sub-bass interval
      tone(38 + k * 4, { t: t + .03, a: .012, d: 1.15, vol: .42 * (.6 + .5 * k), to: 33, out })
      tone(40.8 + k * 4.6, { t: t + .03, a: .012, d: 1.15, vol: .36 * (.6 + .5 * k), to: 35, out })
      // Robe cloth rustling & soft steps closing in from left & right
      const spread = clamp(.2 + k * .75, .2, .95)
      noise({ t: t + .14, a: .12, d: .65, vol: .055 * k, type: 'bandpass', f: 950 + k * 900, to: 1800, q: 1.6, out: route(-spread, .65, 1) })
      noise({ t: t + .19, a: .12, d: .65, vol: .055 * k, type: 'bandpass', f: 1050 + k * 900, to: 1900, q: 1.6, out: route(spread, .65, 1) })
      // Dark low bowed-string tritone cluster growing more tense with each flash
      const lp = filterNode('lowpass', 620 + k * 680, 1.4, out)
      for (const [f, v] of [[110, .028], [155.6, .026], [233.1, .022]]) {
        tone(f, { type: 'sawtooth', t: t + .02, a: .06, d: .75 + k * .35, vol: v * (.5 + .7 * k), detune: rand(-8, 8), out: lp })
      }
    },

    // Candles relighting after the final flash in the dark
    relight() {
      const t = now(), out = route(0, .85, 1)
      noise({ t, a: .06, d: 1.1, vol: .18, type: 'bandpass', f: 420, to: 1200, q: .8, out })
      noise({ buf: brownBuf, t, a: .08, d: 1.3, vol: .24, type: 'lowpass', f: 260, out })
      const lp = filterNode('lowpass', 950, 1, out)
      for (const f of [146.8, 220, 293.7]) tone(f, { type: 'triangle', t: t + .15, a: .35, d: 1.6, vol: .035, out: lp })
    },

    // Mechanical 35mm SLR camera shutter + mirror slap + film advance whirr
    shutter() {
      const t = now(), out = route(0, spaceWet(.14), 1)
      // Mirror slap up
      noise({ t, a: .001, d: .022, vol: .26, type: 'bandpass', f: 3400, q: 1.8, out })
      tone(190, { t, a: .001, d: .028, vol: .11, to: 95, out })
      // Second shutter curtain close
      noise({ t: t + .072, a: .001, d: .032, vol: .22, type: 'bandpass', f: 2100, q: 1.6, out })
      tone(145, { t: t + .072, a: .001, d: .035, vol: .09, to: 78, out })
      // Subtle motorized film advance whirr
      noise({ t: t + .14, a: .025, d: .17, vol: .048, type: 'bandpass', f: 1650, to: 1950, q: 3.5, out })
      tone(420, { type: 'sawtooth', t: t + .14, a: .025, d: .16, vol: .012, to: 470, out: filterNode('bandpass', 1200, 2, out) })
    },

    // Mission photo worth keeping: warm understated documentary tone
    photoKeep() {
      const t = now(), out = route(0, .38, 1), lp = filterNode('lowpass', 2200, .8, out)
      for (const [f, d, v, at] of [[587.3, .85, .07, 0], [880, 1.15, .06, .12], [1174.7, 1.4, .035, .24]]) {
        tone(f, { type: 'triangle', t: t + at, a: .012, d, vol: v, out: lp })
        tone(f * 2, { t: t + at, a: .015, d: d * .7, vol: v * .25, out: lp })
      }
    },

    // "Välkommen till familjen": solemn resonant fifth bloom in the stone vault
    cultSworn() {
      const t = now(), out = route(0, .95, 1), lp = filterNode('lowpass', 1200, .9, out)
      for (const [f, v] of [[73.4, .11], [110, .09], [146.8, .085], [220, .065], [293.7, .048], [329.6, .028]]) {
        tone(f, { type: 'sawtooth', t, a: .45, d: 3.8, vol: v * .55, detune: -5, out: lp })
        tone(f, { type: 'triangle', t, a: .35, d: 4.1, vol: v * .85, detune: 5, out: lp })
      }
      noise({ buf: brownBuf, t, a: .25, d: 2.2, vol: .18, type: 'lowpass', f: 160, out })
    },

    // General understated confirmation chime (minigame non-record finish, etc.)
    chime() { FX.photoKeep() },

    // Putting on Näste workwear + helmet in the changing room
    zip() {
      const t = now(), out = route(0, spaceWet(.12), 1)
      // Heavy work-jacket fabric rustle
      noise({ t, a: .03, d: .22, vol: .085, type: 'bandpass', f: 1100, q: .8, out })
      // Metal zipper teeth zipping up
      for (let i = 0; i < 14; i++) {
        const u = i / 14
        noise({ t: t + .07 + i * .022, a: .002, d: .018, vol: .055 + u * .03, type: 'bandpass', f: 2200 + u * 2600, q: 5.5, out })
      }
      // Hard-hat clack
      tone(320, { t: t + .44, a: .002, d: .06, vol: .07, to: 185, out })
      noise({ t: t + .44, a: .002, d: .035, vol: .05, f: 2400, q: 2, out })
    },

    // Picking up Rolf's brass & steel key bunch in the 1987 Old Office
    keys() {
      const t = now(), out = route(0, spaceWet(.2), 1)
      const partials = [
        [2950, 0, .048], [4120, .035, .04], [3420, .075, .045],
        [5180, .115, .032], [2680, .16, .042], [4690, .21, .035], [3890, .27, .028],
      ]
      for (const [f, at, v] of partials) {
        tone(f, { t: t + at, a: .001, d: .18, vol: v, out })
        tone(f * 1.47, { t: t + at, a: .001, d: .12, vol: v * .5, out })
        noise({ t: t + at, a: .001, d: .028, vol: v * 1.2, f: f * 1.15, q: 6, out })
      }
    },

    // Unlocking the Control Building's heavy glass-and-steel door
    unlock() {
      const t = now(), out = route(0, spaceWet(.28), 1)
      // Key sliding into cylinder
      noise({ t, a: .004, d: .05, vol: .08, f: 3400, q: 4, out })
      // Lock tumblers clicking
      for (const [at, f] of [[.11, 2900], [.19, 3500], [.28, 2500]]) {
        noise({ t: t + at, a: .001, d: .018, vol: .11, f, q: 4.5, out })
        tone(f * .28, { t: t + at, a: .001, d: .035, vol: .05, out })
      }
      // Heavy deadbolt throw + door unlatching
      tone(138, { t: t + .36, a: .002, d: .11, vol: .18, to: 72, out })
      noise({ t: t + .36, a: .002, d: .065, vol: .18, type: 'lowpass', f: 1400, out })
      // Subtle hinge sigh as leaves swing open
      tone(295, { type: 'sawtooth', t: t + .52, a: .09, d: .55, vol: .014, to: 345, out: filterNode('bandpass', 640, 3.5, out) })
    },

    // Logbook or note page turn
    page() {
      const t = now(), out = route(0, spaceWet(.12), 1)
      noise({ t, a: .012, d: .09, vol: .08, type: 'bandpass', f: 2800, to: 4200, q: .9, out })
      noise({ t: t + .07, a: .01, d: .11, vol: .065, type: 'bandpass', f: 4400, to: 2600, q: 1.1, out })
    },

    // Pressing the forbidden flare surge button
    flareUp(opts = null) {
      const out = place(opts, .62)
      if (!out) return
      const t = now()
      // Pneumatic valve slam + gas release hiss + ignition boom + soaring flame roar
      noise({ t, a: .002, d: .04, vol: .18, f: 2400, q: 2.5, out })
      noise({ t: t + .05, a: .04, d: .7, vol: .18, type: 'highpass', f: 2600, out })
      tone(54, { t: t + .28, a: .04, d: 1.2, vol: .38, to: 28, out })
      noise({ buf: brownBuf, t: t + .25, a: .55, d: 7.5, vol: .52, type: 'lowpass', f: 160, to: 680, q: .9, out })
      noise({ t: t + .4, a: .8, d: 6.2, vol: .14, type: 'bandpass', f: 880, to: 1550, q: .65, out })
      // Industrial warning klaxon (three brassy dual-tone pulses)
      const lp = filterNode('bandpass', 1100, 1.4, out)
      for (let i = 0; i < 3; i++) {
        const s = t + .18 + i * .68
        tone(540, { type: 'sawtooth', t: s, a: .02, d: .36, vol: .036, out: lp })
        tone(680, { type: 'sawtooth', t: s, a: .02, d: .36, vol: .03, out: lp })
      }
    },

    // ----- Bensa the Cat -----
    meow,
    purr,
    hiss,
    barrelTip(pitch = 150, intensity = .9, opts = null) {
      const out = place(opts, .48)
      if (!out) return
      const t = now(), v = clamp(intensity, .2, 1.2)
      // Hollow 200L oil drum tipping over & ringing on concrete
      noise({ buf: brownBuf, t, a: .004, d: .18, vol: .32 * v, type: 'lowpass', f: 420, out })
      for (const [m, d, a] of [[1, .95, .18], [1.94, .65, .11], [2.87, .42, .06], [4.31, .22, .03]]) {
        tone(pitch * m, { type: 'triangle', t, a: .003, d, vol: a * v, to: pitch * m * .97, out })
      }
      // Secondary rim clatter as it settles
      tone(pitch * 1.15, { t: t + .28, a: .003, d: .35, vol: .09 * v, out })
      noise({ t: t + .28, a: .003, d: .08, vol: .12 * v, f: 1850, q: 1.8, out })
    },
    catJump(k = .6, opts = null) {
      const out = place(opts, spaceWet(.18))
      if (!out) return
      const t = now()
      noise({ t, a: .015, d: .14, vol: .07 * k, type: 'bandpass', f: 900, to: 2100, q: 1.1, out })
      tone(160, { t, a: .004, d: .06, vol: .045 * k, to: 240, out })
    },

    // ----- Vehicles & Traffic -----
    carDoor() {
      const t = now(), out = route(0, spaceWet(.25), 1)
      // Heavy 1980s van door: latch click + hollow sheet-metal body slam + weatherstrip seal
      noise({ t, a: .002, d: .035, vol: .15, type: 'bandpass', f: 2400, q: 2.4, out })
      tone(94, { t: t + .12, a: .003, d: .16, vol: .3, to: 44, out })
      noise({ buf: brownBuf, t: t + .12, a: .003, d: .14, vol: .36, type: 'lowpass', f: 460, to: 140, out })
      tone(215, { type: 'triangle', t: t + .125, a: .002, d: .09, vol: .08, out })
      noise({ t: t + .15, a: .002, d: .03, vol: .09, f: 3100, q: 3, out })
    },

    vanStart() {
      // Brief vintage Volvo D24 diesel starter crank catching into idle
      const t = now(), out = route(0, .1, 1), lp = filterNode('lowpass', 620, 1.2, out)
      for (let i = 0; i < 4; i++) {
        const s = t + i * .105
        tone(82 + i * 7, { type: 'sawtooth', t: s, a: .012, d: .085, vol: .07, to: 108 + i * 8, out: lp })
        noise({ buf: brownBuf, t: s, a: .01, d: .08, vol: .09, type: 'bandpass', f: 240, q: 1.5, out })
      }
      // Compression catch bark
      tone(56, { type: 'sawtooth', t: t + .44, a: .015, d: .22, vol: .11, to: 42, out: lp })
    },

    vanHorn() {
      const t = now(), out = route(0, spaceWet(.35), 1)
      const bp = filterNode('bandpass', 950, 1.1, out)
      for (const [f, v] of [[398, .065], [502, .058], [796, .022]]) {
        tone(f, { type: 'sawtooth', t, a: .012, d: .42, vol: v, detune: rand(-4, 4), out: bp })
      }
    },

    truckHorn(opts = null) {
      const out = place(opts, .62)
      if (!out) return
      const t = now(), lp = filterNode('lowpass', 1250, 1.2, out)
      // Twin-trumpet compressed-air tanker horn (deep resonant major third)
      noise({ t, a: .01, d: .12, vol: .09, type: 'bandpass', f: 1600, q: 1.2, out })
      for (const [f, v] of [[164.8, .085], [207.6, .078], [329.6, .032], [415.3, .022]]) {
        tone(f, { type: 'sawtooth', t: t + .01, a: .035, d: .82, vol: v, detune: rand(-5, 5), out: lp })
      }
    },

    airBrake(opts = null) {
      const out = place(opts, .38)
      if (!out) return
      const t = now()
      noise({ t, a: .015, d: .48, vol: .14, type: 'highpass', f: 2800, to: 1400, out })
      noise({ t: t + .01, a: .02, d: .36, vol: .1, type: 'bandpass', f: 4200, q: 1.8, out })
      noise({ t: t + .46, a: .002, d: .025, vol: .08, f: 1900, q: 3, out })
    },

    bell() {
      // Classic brass bicycle thumb-bell: crisp double-strike "bring-bring!"
      const t = now(), out = route(0, spaceWet(.32), 1)
      for (const at of [0, .14]) {
        for (const [f, d, v] of [[2240, .62, .055], [3720, .44, .03], [5980, .24, .016]]) {
          tone(f, { t: t + at, a: .001, d, vol: v, detune: rand(-6, 6), out })
        }
        noise({ t: t + at, a: .001, d: .015, vol: .05, f: 5200, q: 3, out })
      }
    },

    freewheel() {
      const t = now(), out = route(0, .06, 1)
      noise({ t, a: .001, d: .009, vol: .038, f: rand(3900, 4700), q: 5.5, out })
      tone(rand(1900, 2300), { t, a: .001, d: .008, vol: .014, out })
    },

    lightSwitch() {
      const t = now(), out = route(0, .05, 1)
      noise({ t, a: .001, d: .014, vol: .08, f: 2900, q: 3.5, out })
      tone(820, { t: t + .008, a: .001, d: .018, vol: .035, to: 520, out })
    },

    bikeMount() {
      const t = now(), out = route(0, spaceWet(.18), 1)
      tone(620, { t, a: .002, d: .09, vol: .05, to: 490, out })
      noise({ t: t + .02, a: .002, d: .04, vol: .07, f: 2600, q: 3, out })
    },

    bump(k = 1) {
      const t = now(), s = clamp(k, .1, 1.2), out = route(0, spaceWet(.26), 1)
      tone(78, { t, a: .003, d: .18 + .14 * s, vol: .16 + .28 * s, to: 32, out })
      noise({ buf: brownBuf, t, a: .003, d: .16 + .12 * s, vol: .18 + .28 * s, type: 'lowpass', f: 420, out })
      if (s > .28) {
        // Metallic chassis rattle + old van suspension spring creak
        noise({ t: t + .01, a: .003, d: .14, vol: .14 * s, f: 1750, q: 1.5, out })
        tone(280, { type: 'triangle', t: t + .05, a: .02, d: .16, vol: .03 * s, to: 195, out })
      }
    },

    // ----- Minigames (sideworld.js) -----
    liftStart(opts = null) {
      const out = place(opts, .36)
      if (!out) return
      const t = now()
      // Heavy contactor relay clack + brake release clunk
      noise({ t, a: .002, d: .028, vol: .16, f: 2100, q: 2.5, out })
      tone(112, { t: t + .04, a: .004, d: .16, vol: .2, to: 58, out })
      noise({ buf: brownBuf, t: t + .04, a: .004, d: .14, vol: .22, type: 'lowpass', f: 440, out })
    },

    liftArrive(opts = null) {
      const out = place(opts, .44)
      if (!out) return
      const t = now()
      // Brake clunk + crisp industrial elevator bell ding
      tone(94, { t, a: .004, d: .16, vol: .18, to: 48, out })
      noise({ buf: brownBuf, t, a: .003, d: .12, vol: .16, type: 'lowpass', f: 380, out })
      tone(1174.7, { t: t + .09, a: .002, d: 1.05, vol: .095, out })
      tone(2349.3, { t: t + .09, a: .002, d: .6, vol: .038, out })
      tone(3520, { t: t + .09, a: .001, d: .28, vol: .014, out })
    },

    raceStart: () => FX.bell(),
    raceGate() {
      const t = now(), out = route(0, .3, 1), lp = filterNode('lowpass', 3200, .7, out)
      tone(880, { type: 'triangle', t, a: .004, d: .14, vol: .085, out: lp })
      tone(1318.5, { type: 'triangle', t: t + .065, a: .004, d: .28, vol: .095, out: lp })
    },

    win() {
      const t = now(), out = route(0, .45, 1), lp = filterNode('lowpass', 2600, .7, out)
      const notes = [523.3, 659.3, 784, 1046.5, 784, 1046.5]
      notes.forEach((f, i) => {
        const at = t + i * .13, last = i === 5
        tone(f, { type: 'triangle', t: at, a: .008, d: last ? 1.35 : .26, vol: last ? .11 : .085, out: lp })
        tone(f * .5, { t: at, a: .01, d: last ? 1.2 : .22, vol: .035, out: lp })
      })
    },

    // Genvägen ner (Oil Drum Shortcut)
    tubLaunch() {
      const t = now(), out = route(0, .4, 1)
      tone(145, { t, a: .004, d: .18, vol: .2, to: 72, out })
      noise({ buf: brownBuf, t, a: .01, d: .38, vol: .28, type: 'bandpass', f: 280, to: 520, q: 1.2, out })
      noise({ t: t + .06, a: .01, d: .28, vol: .12, f: 1650, q: 2, out })
    },

    tubValveHit(pitch = 175) {
      const t = now(), out = route(0, .52, 1)
      // Heavy metallic steel-drum gong + escaping valve steam blast
      tone(68, { t, a: .003, d: .28, vol: .36, to: 32, out })
      for (const [m, d, v] of [[1, 1.05, .2], [2.26, .7, .12], [3.74, .45, .06], [5.12, .25, .03]]) {
        tone(pitch * m, { type: 'triangle', t, a: .002, d, vol: v, out })
      }
      noise({ t, a: .002, d: .06, vol: .24, f: 2200, q: 1.5, out })
      // Escaping steam hiss
      noise({ t: t + .03, a: .025, d: 1.45, vol: .15, type: 'highpass', f: 3600, to: 1100, out })
      noise({ t: t + .04, a: .03, d: 1.2, vol: .09, type: 'bandpass', f: 2100, to: 900, q: 1.2, out })
    },

    tubWhoosh(k = 1) {
      const t = now(), s = clamp(k, .15, 1.1), out = route(rand(-.55, .55), .25, 1)
      noise({ t, a: .045, d: .24, vol: .18 * s, type: 'bandpass', f: 420, to: 1850, q: .9, out })
      noise({ buf: brownBuf, t, a: .04, d: .22, vol: .16 * s, type: 'lowpass', f: 360, out })
    },

    tubSeam(k = .2) {
      const t = now(), s = clamp(k, .05, .6), out = route(0, .18, 1)
      tone(165, { t, a: .002, d: .06, vol: .14 * s, to: 88, out })
      noise({ t, a: .002, d: .038, vol: .14 * s, f: 1900, q: 2.2, out })
    },

    tubOffPipe() {
      const t = now(), out = route(0, .48, 1)
      for (const [f, d, v] of [[112, .9, .22], [254, .55, .12], [438, .3, .06]]) tone(f, { type: 'triangle', t, a: .002, d, vol: v, out })
      noise({ t: t + .02, a: .04, d: .55, vol: .2, type: 'bandpass', f: 700, to: 1600, q: .7, out })
    },

    sulphurLand() {
      // Soft powdery yellow sulphur heap landing: muffled deep thump + granular powder burst
      const t = now(), out = route(0, .35, 1)
      tone(74, { t, a: .008, d: .36, vol: .42, to: 30, out })
      noise({ buf: brownBuf, t, a: .012, d: .48, vol: .38, type: 'lowpass', f: 480, to: 140, out })
      noise({ t: t + .02, a: .03, d: .65, vol: .15, type: 'bandpass', f: 2200, to: 900, q: .75, out })
    },

    // Nattskiftets bowling
    rollBarrel(v = 9) {
      const t = now(), dur = clamp(24 / max(3, v), .9, 4.5), out = route(0, .32, 1)
      // Hollow steel drum rolling over timber bowling planks
      noise({ buf: brownBuf, t, a: .12, d: dur, vol: .36, type: 'lowpass', f: 220, to: 320, out })
      noise({ t, a: .1, d: dur, vol: .055, type: 'bandpass', f: 680, to: 880, q: 1.6, out })
      // Periodic barrel rib + plank seam thumps
      const step = clamp(1.3 / max(3, v), .12, .28)
      for (let at = .08; at < dur; at += step) {
        tone(rand(70, 82), { t: t + at, a: .006, d: .07, vol: .075, to: 52, out })
      }
    },

    pins(k = 1) {
      const t = now(), s = clamp(k, .15, 1.1), out = route(rand(-.18, .18), .38, 1)
      const count = 3 + Math.round(s * 5)
      for (let i = 0; i < count; i++) {
        const at = t + i * .032 + random() * .025
        // Plastic traffic cones knocking & bouncing
        tone(rand(220, 380) + i * 32, { type: 'triangle', t: at, a: .002, d: .095, vol: .12 * s, to: 135, out })
        noise({ t: at, a: .002, d: .055, vol: .11 * s, f: rand(1050, 2100), q: 1.4, out })
      }
    },

    gutter() {
      const t = now(), out = route(0, .3, 1)
      tone(86, { t, a: .005, d: .26, vol: .3, to: 38, out })
      noise({ buf: brownBuf, t, a: .005, d: .28, vol: .26, type: 'lowpass', f: 540, to: 160, out })
    },

    backWall() {
      const t = now(), out = route(0, .5, 1)
      tone(92, { t, a: .003, d: .75, vol: .26, to: 48, out })
      tone(210, { type: 'triangle', t, a: .002, d: .45, vol: .09, out })
      noise({ buf: brownBuf, t, a: .003, d: .24, vol: .24, type: 'lowpass', f: 420, out })
    },

    // Cisternerna (Musical Storage Tanks)
    tank(f = 130, loudness = 1, opts = null) {
      const out = place(opts, .62)
      if (!out) return
      const t = now(), v = clamp(loudness, .12, 1.15)
      // Monumental hollow steel storage tank: deep fundamental + cylindrical shell partials + striker ping
      const modes = [
        [1, 3.8, .3, 'sine'],
        [1.003, 3.5, .14, 'sine'],
        [2, 2.5, .14, 'triangle'],
        [2.76, 1.5, .065, 'sine'],
        [4.07, .85, .035, 'sine'],
        [5.4, .42, .018, 'sine'],
      ]
      for (const [m, d, amp, type] of modes) {
        tone(f * m, { type, t, a: .004, d, vol: amp * v, out })
      }
      // Physical mallet / wrench strike on painted steel plate
      noise({ buf: brownBuf, t, a: .002, d: .08, vol: .24 * v, type: 'lowpass', f: 750, out })
      noise({ t, a: .001, d: .025, vol: .12 * v, f: 2400, q: 2.2, out })
    },

    speaker(f = 262, opts = null) {
      const out = place(opts, .52)
      if (!out) return
      const t = now()
      // Pole-mounted horn PA loudspeaker: nasal compression-driver bandpass + faint static click
      const horn = filterNode('bandpass', 1420, 1.45, out)
      noise({ t, a: .002, d: .018, vol: .045, f: 2600, q: 2, out })
      tone(f * 2, { type: 'sawtooth', t: t + .008, a: .015, d: .44, vol: .062, out: horn })
      tone(f * 4, { type: 'triangle', t: t + .008, a: .015, d: .34, vol: .042, out: horn })
    },

    tankWrong() {
      const t = now(), out = route(0, .3, 1), lp = filterNode('lowpass', 720, 1.4, out)
      tone(124, { type: 'sawtooth', t, a: .01, d: .28, vol: .065, to: 96, out: lp })
      tone(131, { type: 'sawtooth', t, a: .01, d: .28, vol: .055, to: 102, out: lp })
    },

    // ----- Interactive Refinery Props & Easter Eggs (oilworld.js SAYS) -----
    coffee() {
      const t = now(), out = route(0, spaceWet(.14), 1)
      // Industrial machine pump buzz + percolating steam gurgle + hot coffee pouring into mug
      tone(100, { type: 'sawtooth', t, a: .08, d: .7, vol: .03, out: filterNode('lowpass', 260, 1, out) })
      noise({ t: t + .35, a: .2, d: 1.75, vol: .06, type: 'bandpass', f: 1450, to: 720, q: 1.5, out })
      for (let i = 0; i < 6; i++) {
        const f = rand(520, 1150) + i * 75
        tone(f, { t: t + 1.85 + i * .11, a: .004, d: .055, vol: .028, to: f * 1.45, glide: .04, out })
      }
    },

    piano() {
      // "Ostämt sedan oljekrisen — någon har lagt en skiftnyckel i det"
      const t = now(), out = route(0, .55, 1), lp = filterNode('lowpass', 2600, .9, out)
      // Gloriously honky-tonk detuned chord + metallic wrench rattle on strings
      for (const [f, det, at] of [[261.6, -24, 0], [261.6, 19, 0], [311.1, 31, .03], [392, -18, .06], [466.2, 27, .09]]) {
        tone(f, { type: 'sawtooth', t: t + at, a: .004, d: 1.4, vol: .035, detune: det, out: lp })
        tone(f * 2, { type: 'triangle', t: t + at, a: .003, d: .85, vol: .022, detune: det * 1.3, out: lp })
      }
      // Wrench buzzing against the soundboard strings
      for (let i = 0; i < 5; i++) {
        tone(rand(1480, 1920), { t: t + .05 + i * .065, a: .002, d: .08, vol: .024 * (1 - i * .15), out })
      }
    },

    forge() {
      // "Klang. Det hörs ända till Emsalö"
      const t = now(), out = route(0, .72, 1)
      for (const [f, d, v] of [[680, 2.2, .12], [1190, 1.7, .08], [1890, 1.1, .048], [2940, .6, .025]]) {
        tone(f, { type: 'triangle', t, a: .001, d, vol: v, out })
      }
      noise({ t, a: .001, d: .035, vol: .18, f: 3400, q: 1.6, out })
    },

    forklift() {
      // Cheeky short double electric forklift horn ("Tut tut")
      const t = now(), out = route(0, spaceWet(.3), 1), bp = filterNode('bandpass', 1500, 1.5, out)
      for (const at of [0, .18]) {
        tone(640, { type: 'square', t: t + at, a: .008, d: .11, vol: .038, out: bp })
        tone(805, { type: 'square', t: t + at, a: .008, d: .11, vol: .03, out: bp })
      }
    },

    switchgear() {
      // High-voltage 50 Hz transformer hum & faint relay crackle
      const t = now(), out = route(0, spaceWet(.25), 1), lp = filterNode('lowpass', 780, 1.3, out)
      for (const [f, v] of [[50, .08], [100, .06], [150, .04], [250, .02]]) {
        tone(f, { type: 'sawtooth', t, a: .04, d: .95, vol: v, out: lp })
      }
      noise({ t: t + .12, a: .004, d: .07, vol: .06, f: 4200, q: 3.5, out })
    },

    campfire() {
      const t = now(), out = route(0, .15, 1)
      noise({ buf: brownBuf, t, a: .08, d: .9, vol: .14, type: 'lowpass', f: 320, out })
      for (let i = 0; i < 8; i++) {
        noise({ t: t + i * .1 + random() * .07, a: .001, d: .018, vol: rand(.03, .08), f: rand(2600, 5200), q: 2.8, out })
      }
    },

    lathe() {
      const t = now(), out = route(0, spaceWet(.22), 1), bp = filterNode('bandpass', 620, 1.6, out)
      tone(125, { type: 'sawtooth', t, a: .18, d: .85, vol: .065, to: 185, glide: .4, out: bp })
      noise({ t: t + .1, a: .12, d: .7, vol: .05, f: 2400, to: 3200, q: 2.5, out })
    },

    bubble() {
      const t = now(), out = route(0, spaceWet(.16), 1)
      for (let i = 0; i < 6; i++) {
        const f = rand(380, 880)
        tone(f, { t: t + i * .11 + random() * .06, a: .004, d: .065, vol: .038, to: f * 1.9, glide: .055, out })
      }
    },

    pumphouse() {
      // Single echoing drop in a damp 1987 concrete cellar
      const t = now(), out = route(rand(-.2, .2), .75, 1)
      for (const [at, f, v] of [[0, 920, .065], [.55, 780, .05]]) {
        tone(f, { t: t + at, a: .002, d: .08, vol: v, to: f * 1.75, glide: .05, out })
      }
    },

    peephole() {
      // Hot puff of 350°C furnace roar when peering in
      const t = now(), out = route(0, .35, 1)
      noise({ buf: brownBuf, t, a: .06, d: .85, vol: .32, type: 'lowpass', f: 260, to: 520, out })
      noise({ t: t + .04, a: .08, d: .7, vol: .08, f: 1100, q: .8, out })
    },

    crudepumps() {
      // "Fyra pumpar, fyra toner. Tillsammans blir det nästan Finlandia"
      const t = now(), out = route(0, .38, 1), lp = filterNode('lowpass', 540, 1.4, out)
      for (const [f, at] of [[116.5, 0], [130.8, .22], [146.8, .44], [130.8, .66]]) {
        tone(f, { type: 'sawtooth', t: t + at, a: .03, d: .26, vol: .055, out: lp })
      }
    },

    water() {
      const t = now(), out = route(0, spaceWet(.2), 1)
      noise({ t, a: .04, d: .65, vol: .09, type: 'bandpass', f: 2400, to: 1600, q: .9, out })
      for (let i = 0; i < 4; i++) {
        const f = rand(720, 1300)
        tone(f, { t: t + .1 + i * .12, a: .003, d: .05, vol: .028, to: f * 1.6, glide: .04, out })
      }
    },

    // Micro ambient accents called periodically by oilsound.js (thermal steel creak, owls, gulls, drips, relays)
    steelCreak(pan = 0, vol = .5) {
      const t = now(), out = route(pan, .55, vol)
      const f = rand(180, 340)
      const bp = filterNode('bandpass', f * 2.2, 5, out)
      tone(f, { type: 'sawtooth', t, a: .12, d: .85, vol: .028, to: f * rand(.78, 1.16), out: bp })
      noise({ t: t + .05, a: .1, d: .45, vol: .02, f: rand(1200, 2100), q: 3, out })
    },

    distantOwl(pan = 0, vol = .6) {
      const t = now(), out = route(pan, .4, vol)
      tone(375, { t, a: .07, d: .36, vol: .048, to: 352, out })
      tone(378, { t: t + .58, a: .08, d: .72, vol: .055, to: 342, out })
    },

    distantGull(pan = 0, vol = .5) {
      const t = now(), out = route(pan, .38, vol)
      const base = rand(1480, 1820)
      for (let i = 0; i < 2; i++) {
        const s = t + i * .32
        const o = tone(base, { t: s, a: .02, d: .24, vol: .035, to: base * .64, glide: .24, out })
        if (o) {
          const lfo = ctx.createOscillator(), lg = ctx.createGain()
          lfo.frequency.value = 36; lg.gain.value = 60
          lfo.connect(lg).connect(o.frequency); lfo.start(s); lfo.stop(s + .3)
        }
      }
    },

    vaultDrip(pan = 0, vol = .55) {
      const t = now(), out = route(pan, .95, vol)
      const f = rand(760, 1420)
      tone(f, { t, a: .002, d: .065, vol: .048, to: f * 1.85, glide: .045, out })
    },

    controlRelay(pan = 0) {
      const t = now(), out = route(pan, .12, .55)
      noise({ t, a: .001, d: .012, vol: .04, f: rand(2600, 3800), q: 4, out })
    },

    distantThunder(pan = 0) {
      const t = now() + rand(1.4, 3.0), out = route(pan, .65, 1)
      for (let i = 0; i < 4; i++) {
        noise({ buf: brownBuf, t: t + i * .45, type: 'lowpass', f: 300 - i * 52, to: 58, q: 1.3, a: .08 + i * .12, d: 3.1 + i * .5, vol: .58 / (1 + i * .4), out })
      }
    },
  }

  function play(name, ...args) {
    const fn = FX[name]
    if (fn) fn(...args)
  }

  return { play, has: name => name in FX }
}
