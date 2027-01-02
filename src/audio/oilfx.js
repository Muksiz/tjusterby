// Natural, understated procedural foley and sound effects for Sköldvik's refinery (Level 1).
// Built on demand by src/audio/oilsound.js with stereo panning, distance attenuation, and automatic
// routing into the active acoustic space reverb (yard slapback, Warehouse 5 metal hall, stone vault,
// or dry interior). Uses true 1/f pink & brown noise and smooth custom PeriodicWave harmonics (zero
// raw buzzing sawtooth/square waves, no player-body sounds but the hands on a ladder, no ear-fatiguing
// highs). Every oscillator and noise burst is finite and self-cleaning.
import { spatialOf } from '../world/oil/oillisten.js'

const { abs, min, max, random } = Math
const clamp = (v, a, b) => v < a ? a : v > b ? b : v
const rand = (a, b) => a + random() * (b - a)

// Build the refinery's one-shot SFX player bound to an AudioContext, noise buffers, custom waves,
// dry SFX bus, reverb send bus, and live listener pose provider.
export function createOilFx({ ctx, sfxOut, wetOut, noiseBuf, pinkBuf, brownBuf, waves = {}, getEye, getSpace }) {
  const pink = pinkBuf || noiseBuf
  const W = waves || {}
  const now = () => ctx.currentTime

  function env(param, t, a, peak, d, end = .0001) {
    const p = max(.0002, peak)
    param.setValueAtTime(.0001, t)
    param.exponentialRampToValueAtTime(p, t + max(.002, a))
    param.exponentialRampToValueAtTime(max(.0001, end), t + max(.002, a) + max(.006, d))
  }

  // Create a routed destination node with optional stereo pan and reverb send amount (0..1).
  function route(pan = 0, wet = .24, gainScale = 1) {
    const g = ctx.createGain()
    g.gain.value = clamp(gainScale, 0, 1.8)
    let out = g
    if (ctx.createStereoPanner && abs(pan) > .01) {
      const p = ctx.createStereoPanner()
      p.pan.value = clamp(pan, -1, 1)
      g.connect(p)
      out = p
    }
    out.connect(sfxOut)
    if (wetOut && wet > .005) {
      const wg = ctx.createGain()
      wg.gain.value = clamp(wet, 0, 1.35)
      out.connect(wg)
      wg.connect(wetOut)
    }
    return g
  }

  // Resolve optional spatial options: either { x, y, z, ref, maxDist } or { pan, gain }.
  function place(opts, defaultWet = .24) {
    if (!opts) return route(0, defaultWet, 1)
    if (opts.x !== undefined && getEye) {
      const e = getEye()
      const sp = spatialOf(e.x, e.y, e.z, e.rx, e.rz, opts.x, opts.y ?? e.y, opts.z, opts.ref ?? 14, opts.maxDist ?? 220)
      if (sp.gain <= .003) return null
      const wetBoost = clamp(defaultWet + (1 - sp.gain) * .42, 0, 1.05)
      return route(sp.pan, wetBoost, sp.gain * (opts.gain ?? 1))
    }
    return route(opts.pan ?? 0, opts.wet ?? defaultWet, opts.gain ?? 1)
  }

  // Tone oscillator accepting either standard soft types ('sine', 'triangle') or a PeriodicWave.
  function tone(freq, { type = 'sine', t = now(), a = .006, d = .25, vol = .16, to = null, glide = d, detune = 0, out = sfxOut } = {}) {
    if (!out || vol <= .0002) return null
    const o = ctx.createOscillator(), g = ctx.createGain()
    if (type && typeof type === 'object' && o.setPeriodicWave) o.setPeriodicWave(type)
    else o.type = typeof type === 'string' ? type : 'triangle'
    o.frequency.setValueAtTime(max(12, freq), t)
    if (detune) o.detune.setValueAtTime(detune, t)
    if (to) o.frequency.exponentialRampToValueAtTime(max(12, to), t + max(.006, glide))
    env(g.gain, t, a, vol, d)
    o.connect(g).connect(out)
    o.start(t)
    o.stop(t + a + d + .06)
    return o
  }

  // A horn: notes [frequency, loudness] that come on at once, hold as long as it is pressed (len) and stop
  function blare(notes, len, out, t = now()) {
    for (const [f, v] of notes) {
      const o = ctx.createOscillator(), g = ctx.createGain()
      if (W.brass && o.setPeriodicWave) o.setPeriodicWave(W.brass); else o.type = 'triangle'
      o.frequency.setValueAtTime(f, t); o.detune.setValueAtTime(rand(-4, 4), t)
      g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(v, t + .025)
      g.gain.setValueAtTime(v, t + len); g.gain.exponentialRampToValueAtTime(.0001, t + len + .12)
      o.connect(g).connect(out); o.start(t); o.stop(t + len + .15)
    }
  }

  // Natural filtered noise burst; defaults to true 1/f pink noise for organic, fatigue-free texture.
  function noise({ buf = pink, t = now(), a = .005, d = .18, vol = .16, type = 'bandpass', f = 1200, q = .9, to = null, out = sfxOut } = {}) {
    if (!out || vol <= .0002) return null
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain()
    s.buffer = buf; s.loop = true
    fl.type = type; fl.frequency.setValueAtTime(max(20, f), t); fl.Q.value = q
    if (to) fl.frequency.exponentialRampToValueAtTime(max(20, to), t + max(.006, a + d))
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

  // Space-aware default reverb send for nearby interactions and objects.
  function spaceWet(base = .2) {
    const sp = getSpace?.() ?? 'outdoor'
    if (sp === 'cult' || sp === 'passage') return min(1, base + .54)
    if (sp === 'warehouse') return min(1, base + .44)
    if (sp === 'indoor' || sp === 'oldoffice' || sp === 'cab') return base * .32
    return base
  }

  // ---------- Bensa the Cat: Warm Natural Vocal-Tract Synthesis ----------
  // Uses smooth glottal PeriodicWave through three soft, wider-Q feline vocal-tract formants
  // plus a gentle 2.5 kHz low-pass rolloff so every meow sounds soft, organic, and endearing.
  const MEOW_MOODS = {
    curious: { f0: 440, f1: 650, f2: 455, len: .46, v1: [420, 1450, 2450], v2: [740, 1280, 2250] },
    steal:   { f0: 510, f1: 770, f2: 480, len: .40, v1: [460, 1650, 2550], v2: [780, 1380, 2350] },
    hungry:  { f0: 405, f1: 635, f2: 370, len: .64, v1: [430, 1380, 2350], v2: [700, 1180, 2150] },
    scold:   { f0: 455, f1: 590, f2: 345, len: .50, v1: [490, 1320, 2300], v2: [650, 1080, 2100] },
    startled:{ f0: 575, f1: 830, f2: 530, len: .28, v1: [520, 1750, 2650], v2: [820, 1460, 2420] },
    happy:   { f0: 485, f1: 720, f2: 575, len: .42, v1: [440, 1600, 2500], v2: [690, 1420, 2350] },
  }

  function meow(k = 1, mood = 'curious', opts = null) {
    const out = place(opts, spaceWet(.22))
    if (!out) return
    const M = MEOW_MOODS[mood] ?? MEOW_MOODS.curious
    const t = now(), p = rand(.94, 1.06), len = M.len * rand(.92, 1.08), vol = clamp(k, .06, 1.1)
    const lp = filterNode('lowpass', 2500, .7, out)
    const src = ctx.createGain(); src.gain.value = 1
    const o1 = ctx.createOscillator(), o2 = ctx.createOscillator(), g1 = ctx.createGain(), g2 = ctx.createGain()
    if (W.voice && o1.setPeriodicWave) o1.setPeriodicWave(W.voice)
    else o1.type = 'triangle'
    o2.type = 'sine'
    const a0 = M.f0 * p, a1 = M.f1 * p, a2 = M.f2 * p
    o1.frequency.setValueAtTime(a0, t)
    o1.frequency.exponentialRampToValueAtTime(a1, t + len * .36)
    o1.frequency.exponentialRampToValueAtTime(a2, t + len)
    o2.frequency.setValueAtTime(a0 * 2, t)
    o2.frequency.exponentialRampToValueAtTime(a1 * 2, t + len * .36)
    o2.frequency.exponentialRampToValueAtTime(a2 * 2, t + len)
    // Gentle natural feline trill vibrato
    const vib = ctx.createOscillator(), vg = ctx.createGain()
    vib.frequency.value = rand(16, 22); vg.gain.value = mood === 'happy' ? 22 : 11
    vib.connect(vg).connect(o1.detune)
    vib.start(t); vib.stop(t + len + .08)
    env(g1.gain, t, len * .18, .13 * vol, len * .82)
    env(g2.gain, t, len * .22, .036 * vol, len * .78)
    o1.connect(g1).connect(src); o2.connect(g2).connect(src)
    o1.start(t); o1.stop(t + len + .08)
    o2.start(t); o2.stop(t + len + .08)
    // Soft breathy pink-noise aspiration
    noise({ t, a: len * .14, d: len * .76, vol: .02 * vol, f: 1750, q: 1.0, out: src })
    // Three soft morphing vocal-tract formants
    const qs = [3.2, 4.2, 5.2], gains = [1.0, .54, .18]
    for (let i = 0; i < 3; i++) {
      const bp = ctx.createBiquadFilter(), fg = ctx.createGain()
      bp.type = 'bandpass'; bp.Q.value = qs[i]
      bp.frequency.setValueAtTime(M.v1[i] * p, t)
      bp.frequency.exponentialRampToValueAtTime(M.v2[i] * p, t + len * .52)
      bp.frequency.exponentialRampToValueAtTime(M.v1[i] * .88 * p, t + len)
      fg.gain.value = gains[i]
      src.connect(bp).connect(fg).connect(lp)
    }
  }

  function purr(k = 1, opts = null) {
    const out = place(opts, spaceWet(.1))
    if (!out) return
    const t = now(), dur = 2.1, vol = clamp(k, .08, 1.05)
    // Velvety thoracic rumble amplitude-modulated at ~26 Hz with soft breathing contour
    const chest = ctx.createGain(), lp = filterNode('lowpass', 260, .9, out)
    chest.connect(lp)
    const o = ctx.createOscillator(), og = ctx.createGain()
    if (W.warm && o.setPeriodicWave) o.setPeriodicWave(W.warm)
    else o.type = 'triangle'
    o.frequency.setValueAtTime(rand(25, 27.5), t)
    o.frequency.linearRampToValueAtTime(rand(23.5, 26), t + dur)
    og.gain.value = .11 * vol
    o.connect(og).connect(chest)
    const ns = ctx.createBufferSource(), ng = ctx.createGain(), nbp = ctx.createBiquadFilter()
    ns.buffer = brownBuf; ns.loop = true
    nbp.type = 'bandpass'; nbp.frequency.value = 165; nbp.Q.value = 1.1
    ng.gain.value = .18 * vol
    ns.connect(nbp).connect(ng).connect(chest)
    chest.gain.setValueAtTime(.0001, t)
    chest.gain.linearRampToValueAtTime(.85, t + .48)
    chest.gain.linearRampToValueAtTime(.32, t + 1.08)
    chest.gain.linearRampToValueAtTime(.8, t + 1.56)
    chest.gain.exponentialRampToValueAtTime(.0001, t + dur)
    const lfo = ctx.createOscillator(), lg = ctx.createGain()
    lfo.frequency.value = 26; lg.gain.value = .28
    lfo.connect(lg).connect(chest.gain)
    o.start(t); o.stop(t + dur + .06)
    ns.start(t, random() * 5); ns.stop(t + dur + .06)
    lfo.start(t); lfo.stop(t + dur + .06)
  }

  function hiss(k = 1, opts = null) {
    const out = place(opts, spaceWet(.18))
    if (!out) return
    const t = now(), vol = clamp(k, .18, 1.05)
    // Natural airy feline puff (pink noise, soft mouth resonance — never piercing static)
    noise({ t, a: .022, d: .38, vol: .11 * vol, type: 'bandpass', f: 2450, to: 1450, q: .9, out })
    noise({ buf: brownBuf, t: t + .01, a: .02, d: .28, vol: .06 * vol, type: 'bandpass', f: 680, q: 1.1, out })
  }

  // ---------- Natural Environment, Story, Vehicle & Prop SFX Dictionary ----------
  const FX = {
    // ----- Story Events -----
    // Night guard pressing button to open Warehouse 5's giant steel doors
    doorMotor(opts = null) {
      const out = place(opts, .5)
      if (!out) return
      const t = now()
      // Soft switch click + warm industrial worm-gear motor + rolling door track
      noise({ t, a: .003, d: .022, vol: .07, f: 1750, q: 1.8, out })
      tone(92, { type: W.warm, t: t + .08, a: .26, d: 2.5, vol: .06, to: 104, glide: .55, out: filterNode('lowpass', 300, 1.0, out) })
      tone(184, { type: 'sine', t: t + .08, a: .28, d: 2.45, vol: .022, out })
      noise({ buf: brownBuf, t: t + .12, a: .32, d: 2.48, vol: .22, type: 'bandpass', f: 185, to: 250, q: 1.0, out })
      noise({ t: t + .16, a: .28, d: 2.35, vol: .038, type: 'bandpass', f: 920, to: 760, q: 1.4, out })
      // Damped limit-switch settle
      tone(72, { t: t + 2.74, a: .006, d: .18, vol: .13, to: 42, out })
      noise({ t: t + 2.74, a: .004, d: .06, vol: .08, f: 1150, q: 1.4, out })
    },

    // Warehouse 5's 7-metre steel doors closing behind the player
    slam(opts = null) {
      const out = place(opts, .82)
      if (!out) return
      const t = now()
      // Air cushion just before the heavy leaves meet
      noise({ buf: brownBuf, t, a: .025, d: .15, vol: .18, type: 'lowpass', f: 340, to: 150, out })
      // Deep weighty low-frequency impact + muted steel sheet resonance (felt, never ear-piercing)
      tone(56, { t: t + .012, a: .005, d: .82, vol: .36, to: 26, out })
      noise({ buf: brownBuf, t: t + .012, a: .006, d: .52, vol: .46, type: 'lowpass', f: 280, to: 85, out })
      for (const [f, d, v] of [[112, .85, .095], [228, .58, .055], [374, .38, .028]]) {
        tone(f, { type: 'triangle', t: t + .014, a: .004, d, vol: v, to: f * .96, out })
      }
      // Rebound settle & latch catch
      noise({ t: t + .018, a: .004, d: .12, vol: .14, f: 880, to: 360, q: .9, out })
      tone(68, { t: t + .17, a: .006, d: .28, vol: .15, to: 38, out })
      noise({ t: t + .18, a: .004, d: .075, vol: .085, f: 1450, q: 1.6, out })
    },

    // Stone floor opening beneath the Control Building
    stoneGrind(opts = null) {
      const out = place(opts, .72)
      if (!out) return
      const t = now()
      // Deep seismic weight + granite sliding on concrete + subtle falling grains
      tone(38, { t, a: .38, d: 3.05, vol: .26, to: 30, out })
      tone(56, { type: W.warm, t: t + .12, a: .42, d: 2.85, vol: .065, to: 44, out: filterNode('lowpass', 125, 1.2, out) })
      noise({ buf: brownBuf, t, a: .36, d: 3.05, vol: .38, type: 'lowpass', f: 170, to: 98, q: 1.3, out })
      noise({ t: t + .2, a: .45, d: 2.55, vol: .06, type: 'bandpass', f: 440, to: 260, q: 1.2, out })
      for (let i = 0; i < 5; i++) {
        noise({ t: t + .55 + i * .42 + random() * .15, a: .012, d: .11, vol: .022, f: rand(1100, 2000), q: 1.4, out })
      }
      // Solid seated stone stop
      tone(50, { t: t + 3.15, a: .008, d: .62, vol: .28, to: 28, out })
      noise({ buf: brownBuf, t: t + 3.15, a: .008, d: .42, vol: .28, type: 'lowpass', f: 210, to: 76, out })
    },

    grind(opts = null) { FX.stoneGrind(opts) },

    // Every candle in the cult hall blown out at once by the camera flash
    blowOut() {
      const t = now(), out = route(0, .82, 1)
      // Natural rushing air draft snuffing 50 flames into vaulted silence
      noise({ t, a: .018, d: .9, vol: .2, type: 'bandpass', f: 960, to: 220, q: .7, out })
      noise({ buf: brownBuf, t: t + .04, a: .05, d: 1.75, vol: .38, type: 'lowpass', f: 135, to: 46, out })
      tone(60, { t: t + .02, a: .015, d: 1.0, vol: .22, to: 30, out })
      // Soft stereo hush of air settling across the chamber
      noise({ t: t + .14, a: .1, d: .65, vol: .035, type: 'bandpass', f: 1600, to: 900, q: .75, out: route(-.55, .45, 1) })
      noise({ t: t + .18, a: .1, d: .65, vol: .035, type: 'bandpass', f: 1450, to: 850, q: .75, out: route(.55, .45, 1) })
    },

    // Each subsequent flash in the dark: robed figures quietly closing in
    nearer(step = 1) {
      const t = now(), k = clamp(step / 5, .2, 1.1)
      const out = route(0, .88, 1)
      // Subtle low dread heartbeat + gentle beating sub-interval (atmospheric, never startling)
      tone(38 + k * 3.5, { t: t + .04, a: .02, d: 1.1, vol: .26 * (.6 + .45 * k), to: 33, out })
      tone(40.4 + k * 4.0, { t: t + .04, a: .02, d: 1.1, vol: .21 * (.6 + .45 * k), to: 35, out })
      // Soft heavy wool robe rustle closing in from left & right
      const spread = clamp(.22 + k * .68, .22, .9)
      noise({ t: t + .14, a: .14, d: .62, vol: .042 * k, type: 'bandpass', f: 680 + k * 480, to: 1150, q: 1.1, out: route(-spread, .6, 1) })
      noise({ t: t + .19, a: .14, d: .62, vol: .042 * k, type: 'bandpass', f: 740 + k * 480, to: 1220, q: 1.1, out: route(spread, .6, 1) })
      // Warm dark low cello-like cluster (glottal PeriodicWave, softly low-passed)
      const lp = filterNode('lowpass', 420 + k * 340, .9, out)
      for (const [f, v] of [[110, .026], [155.6, .022], [220, .016]]) {
        tone(f, { type: W.voice, t: t + .04, a: .1, d: .8 + k * .35, vol: v * (.55 + .6 * k), detune: rand(-6, 6), out: lp })
      }
    },

    // Candles relighting after the final flash in the dark
    relight() {
      const t = now(), out = route(0, .82, 1)
      noise({ t, a: .07, d: 1.05, vol: .14, type: 'bandpass', f: 380, to: 920, q: .75, out })
      noise({ buf: brownBuf, t, a: .09, d: 1.25, vol: .2, type: 'lowpass', f: 220, out })
      const lp = filterNode('lowpass', 760, .85, out)
      for (const f of [146.8, 220, 293.7]) {
        tone(f, { type: W.voice, t: t + .16, a: .38, d: 1.55, vol: .028, out: lp })
      }
    },

    // Mechanical 35mm SLR camera shutter + mirror flip + quiet film advance
    shutter() {
      const t = now(), out = route(0, spaceWet(.12), 1)
      noise({ t, a: .002, d: .02, vol: .14, type: 'bandpass', f: 2150, q: 1.3, out })
      tone(175, { t, a: .002, d: .026, vol: .08, to: 92, out })
      noise({ t: t + .07, a: .002, d: .026, vol: .12, type: 'bandpass', f: 1550, q: 1.3, out })
      tone(135, { t: t + .07, a: .002, d: .03, vol: .065, to: 76, out })
      // Quiet mechanical film wind
      noise({ t: t + .14, a: .025, d: .15, vol: .032, type: 'bandpass', f: 1150, to: 1400, q: 2.0, out })
    },

    // Mission photo worth keeping: very soft, warm understated acoustic confirmation
    photoKeep() {
      const t = now(), out = route(0, .35, 1), lp = filterNode('lowpass', 1750, .7, out)
      for (const [f, d, v, at] of [[523.3, .85, .048, 0], [784, 1.15, .042, .12], [1046.5, 1.3, .022, .24]]) {
        tone(f, { type: 'sine', t: t + at, a: .016, d, vol: v, out: lp })
        tone(f * 2, { type: 'sine', t: t + at, a: .02, d: d * .55, vol: v * .16, out: lp })
      }
    },

    // "Välkommen till familjen": solemn velvet choir/organ fifth bloom in the stone vault
    cultSworn() {
      const t = now(), out = route(0, .92, 1), lp = filterNode('lowpass', 920, .8, out)
      for (const [f, v] of [[73.4, .095], [110, .078], [146.8, .07], [220, .052], [293.7, .036]]) {
        tone(f, { type: W.voice, t, a: .5, d: 3.8, vol: v * .65, detune: -4, out: lp })
        tone(f, { type: 'triangle', t, a: .42, d: 4.0, vol: v * .6, detune: 4, out: lp })
      }
      noise({ buf: brownBuf, t, a: .3, d: 2.1, vol: .14, type: 'lowpass', f: 145, out })
    },

    chime() { FX.photoKeep() },

    // Taking Näste workwear & hard hat off the hook (soft cloth rustle + muted plastic tap)
    zip() {
      const t = now(), out = route(0, spaceWet(.12), 1)
      noise({ t, a: .045, d: .26, vol: .065, type: 'bandpass', f: 780, to: 1050, q: .75, out })
      noise({ t: t + .18, a: .035, d: .2, vol: .05, type: 'bandpass', f: 1150, to: 820, q: .8, out })
      tone(285, { t: t + .38, a: .004, d: .055, vol: .048, to: 175, out })
      noise({ t: t + .38, a: .003, d: .03, vol: .032, f: 1650, q: 1.4, out })
    },

    // Picking up Rolf's brass & steel key bunch in the 1987 Old Office (warm metal, zero ear fatigue)
    keys() {
      const t = now(), out = route(0, spaceWet(.18), 1), lp = filterNode('lowpass', 3400, .7, out)
      const partials = [
        [2180, 0, .032], [2840, .038, .026], [2460, .08, .028],
        [3240, .125, .02], [1980, .17, .028], [2960, .22, .022],
      ]
      for (const [f, at, v] of partials) {
        tone(f, { t: t + at, a: .002, d: .15, vol: v, out: lp })
        tone(f * 1.41, { t: t + at, a: .002, d: .1, vol: v * .42, out: lp })
        noise({ t: t + at, a: .002, d: .022, vol: v * .8, f: f * 1.05, q: 2.8, out: lp })
      }
    },

    // Unlocking the Control Building's heavy door
    unlock() {
      const t = now(), out = route(0, spaceWet(.25), 1)
      // Key entering brass cylinder
      noise({ t, a: .005, d: .048, vol: .055, f: 2250, q: 2.2, out })
      // Tumbler pins clicking softly
      for (const [at, f] of [[.11, 2100], [.19, 2450], [.28, 1850]]) {
        noise({ t: t + at, a: .002, d: .018, vol: .065, f, q: 2.4, out })
        tone(f * .26, { t: t + at, a: .002, d: .032, vol: .038, out })
      }
      // Solid deadbolt slide & latch release
      tone(132, { t: t + .36, a: .004, d: .11, vol: .14, to: 74, out })
      noise({ t: t + .36, a: .003, d: .06, vol: .11, type: 'lowpass', f: 1100, out })
      // Faint oiled door hinge movement
      tone(270, { type: W.warm, t: t + .52, a: .1, d: .48, vol: .012, to: 310, out: filterNode('bandpass', 520, 2.2, out) })
    },

    // Logbook or note page turn
    page() {
      const t = now(), out = route(0, spaceWet(.1), 1)
      noise({ t, a: .016, d: .09, vol: .058, type: 'bandpass', f: 1650, to: 2400, q: .8, out })
      noise({ t: t + .075, a: .014, d: .11, vol: .048, type: 'bandpass', f: 2300, to: 1400, q: .9, out })
    },

    // Pressing the forbidden flare surge button: pure physical valve + rolling thermal gas flame roar
    flareUp(opts = null) {
      const out = place(opts, .58)
      if (!out) return
      const t = now()
      // Pneumatic control valve click + soft gas line rush + warm rolling ignition & flame roar
      noise({ t, a: .003, d: .038, vol: .11, f: 1550, q: 1.6, out })
      noise({ t: t + .05, a: .06, d: .75, vol: .11, type: 'bandpass', f: 1450, to: 720, q: .75, out })
      tone(52, { t: t + .28, a: .05, d: 1.25, vol: .28, to: 28, out })
      noise({ buf: brownBuf, t: t + .24, a: .6, d: 7.4, vol: .42, type: 'lowpass', f: 150, to: 520, q: .8, out })
      noise({ t: t + .4, a: .85, d: 6.2, vol: .12, type: 'bandpass', f: 520, to: 920, q: .65, out })
    },

    // ----- Bensa the Cat -----
    meow,
    purr,
    hiss,

    barrelTip(pitch = 150, intensity = .9, opts = null) {
      const out = place(opts, .44)
      if (!out) return
      const t = now(), v = clamp(intensity, .2, 1.1)
      // Hollow 200L oil drum tipping over & rolling onto concrete
      noise({ buf: brownBuf, t, a: .005, d: .18, vol: .26 * v, type: 'lowpass', f: 360, out })
      for (const [m, d, a] of [[1, .88, .14], [1.94, .58, .08], [2.87, .36, .038]]) {
        tone(pitch * m, { type: 'triangle', t, a: .004, d, vol: a * v, to: pitch * m * .97, out })
      }
      tone(pitch * 1.15, { t: t + .28, a: .004, d: .32, vol: .068 * v, out })
      noise({ t: t + .28, a: .004, d: .075, vol: .08 * v, f: 1250, q: 1.4, out })
    },

    catJump(k = .6, opts = null) {
      const out = place(opts, spaceWet(.15))
      if (!out) return
      const t = now()
      noise({ t, a: .018, d: .13, vol: .048 * k, type: 'bandpass', f: 720, to: 1450, q: .9, out })
      tone(148, { t, a: .006, d: .055, vol: .032 * k, to: 210, out })
    },

    // ----- Vehicles & Traffic -----
    // Hands on a ladder's rungs: a soft ring of the steel and a dull knock
    rung() {
      const t = now(), f = rand(520, 700)
      tone(f, { t, a: .005, d: .16, vol: .035 })
      tone(f * 2.4, { t, a: .005, d: .1, vol: .014 })
      noise({ buf: noiseBuf, t, type: 'lowpass', f: 900, q: 1, d: .05, vol: .06 })
    },

    carDoor() {
      const t = now(), out = route(0, spaceWet(.22), 1)
      // Heavy 1980s van door: latch click + damped body thump + weatherstrip seal
      noise({ t, a: .003, d: .03, vol: .085, type: 'bandpass', f: 1650, q: 1.6, out })
      tone(90, { t: t + .12, a: .004, d: .16, vol: .24, to: 44, out })
      noise({ buf: brownBuf, t: t + .12, a: .004, d: .14, vol: .28, type: 'lowpass', f: 380, to: 130, out })
      tone(198, { type: 'triangle', t: t + .125, a: .003, d: .085, vol: .055, out })
      noise({ t: t + .15, a: .003, d: .028, vol: .055, f: 1950, q: 1.8, out })
    },

    vanStart() {
      // Brief vintage Volvo D24 diesel starter compression pulses catching into idle
      const t = now(), out = route(0, .08, 1), lp = filterNode('lowpass', 460, .9, out)
      for (let i = 0; i < 4; i++) {
        const s = t + i * .108
        tone(78 + i * 6, { type: W.brass, t: s, a: .015, d: .085, vol: .055, to: 100 + i * 7, out: lp })
        noise({ buf: brownBuf, t: s, a: .012, d: .08, vol: .08, type: 'bandpass', f: 210, q: 1.2, out })
      }
      tone(54, { type: W.brass, t: t + .45, a: .018, d: .22, vol: .085, to: 42, out: lp })
    },

    // (its own horn must be heard over the diesel one sits by, in the seat and from behind)
    vanHorn() {
      blare([[395, .27], [498, .24], [790, .08]], .42, filterNode('bandpass', 820, .95, route(0, spaceWet(.3), 1)))
    },

    truckHorn(opts = null) {
      const out = place(opts, .58)
      if (!out) return
      const t = now(), lp = filterNode('lowpass', 960, .95, out)
      // Twin-trumpet compressed-air tanker horn (deep resonant major third)
      noise({ t, a: .014, d: .11, vol: .06, type: 'bandpass', f: 1150, q: 1.0, out })
      // (opts: another truck's, somewhere in the yard; none: the player's own, over its diesel)
      const k = opts ? .17 : 1
      blare([[164.8, .2 * k], [207.6, .18 * k], [329.6, .065 * k]], .75, lp, t + .012)
    },

    airBrake(opts = null) {
      const out = place(opts, .34)
      if (!out) return
      const t = now()
      // Soft realistic pneumatic brake air release (pink noise, gentle mid-high rolloff)
      noise({ t, a: .02, d: .45, vol: .11, type: 'bandpass', f: 1750, to: 780, q: .85, out })
      noise({ t: t + .44, a: .003, d: .024, vol: .055, f: 1350, q: 1.8, out })
    },

    bell() {
      // Warm brass bicycle thumb-bell: clean natural double-strike
      const t = now(), out = route(0, spaceWet(.28), 1), lp = filterNode('lowpass', 3600, .7, out)
      for (const at of [0, .14]) {
        for (const [f, d, v] of [[1980, .58, .042], [3260, .38, .018]]) {
          tone(f, { t: t + at, a: .002, d, vol: v, detune: rand(-4, 4), out: lp })
        }
        noise({ t: t + at, a: .002, d: .014, vol: .028, f: 2800, q: 1.8, out: lp })
      }
    },

    freewheel() {
      const t = now(), out = route(0, .05, 1)
      noise({ t, a: .002, d: .009, vol: .022, f: rand(2200, 2750), q: 2.6, out })
      tone(rand(1350, 1650), { t, a: .002, d: .008, vol: .008, out })
    },

    lightSwitch() {
      const t = now(), out = route(0, .04, 1)
      noise({ t, a: .002, d: .014, vol: .05, f: 1950, q: 2.0, out })
      tone(740, { t: t + .008, a: .002, d: .018, vol: .022, to: 480, out })
    },

    tick() { FX.lightSwitch() },

    bikeMount() {
      const t = now(), out = route(0, spaceWet(.14), 1)
      tone(560, { t, a: .003, d: .085, vol: .035, to: 440, out })
      noise({ t: t + .02, a: .003, d: .038, vol: .045, f: 1850, q: 1.8, out })
    },

    bump(k = 1) {
      const t = now(), s = clamp(k, .1, 1.2), out = route(0, spaceWet(.24), 1)
      tone(74, { t, a: .004, d: .18 + .12 * s, vol: .14 + .22 * s, to: 34, out })
      noise({ buf: brownBuf, t, a: .004, d: .16 + .11 * s, vol: .16 + .22 * s, type: 'lowpass', f: 340, out })
      if (s > .28) {
        noise({ t: t + .012, a: .004, d: .12, vol: .08 * s, f: 1150, q: 1.2, out })
        tone(240, { type: 'triangle', t: t + .05, a: .02, d: .14, vol: .022 * s, to: 175, out })
      }
    },

    // ----- Minigames (sideworld.js) -----
    liftStart(opts = null) {
      const out = place(opts, .34)
      if (!out) return
      const t = now()
      noise({ t, a: .003, d: .026, vol: .09, f: 1550, q: 1.8, out })
      tone(106, { t: t + .04, a: .005, d: .16, vol: .15, to: 56, out })
      noise({ buf: brownBuf, t: t + .04, a: .005, d: .14, vol: .18, type: 'lowpass', f: 360, out })
    },

    liftArrive(opts = null) {
      const out = place(opts, .4)
      if (!out) return
      const t = now()
      tone(90, { t, a: .005, d: .15, vol: .14, to: 48, out })
      noise({ buf: brownBuf, t, a: .004, d: .11, vol: .14, type: 'lowpass', f: 320, out })
      // Warm gentle elevator bell ding
      tone(1046.5, { t: t + .09, a: .004, d: 1.0, vol: .062, out })
      tone(2093, { t: t + .09, a: .004, d: .5, vol: .02, out })
    },

    raceStart: () => FX.bell(),

    raceGate() {
      const t = now(), out = route(0, .28, 1), lp = filterNode('lowpass', 2200, .7, out)
      tone(784, { type: 'sine', t, a: .006, d: .14, vol: .058, out: lp })
      tone(1174.7, { type: 'sine', t: t + .065, a: .006, d: .26, vol: .062, out: lp })
    },

    win() {
      const t = now(), out = route(0, .42, 1), lp = filterNode('lowpass', 2000, .7, out)
      const notes = [523.3, 659.3, 784, 1046.5, 784, 1046.5]
      notes.forEach((f, i) => {
        const at = t + i * .13, last = i === 5
        tone(f, { type: 'triangle', t: at, a: .01, d: last ? 1.3 : .25, vol: last ? .075 : .058, out: lp })
        tone(f * .5, { t: at, a: .012, d: last ? 1.15 : .2, vol: .028, out: lp })
      })
    },

    // Genvägen ner (Oil Drum Shortcut)
    tubLaunch() {
      const t = now(), out = route(0, .36, 1)
      tone(138, { t, a: .005, d: .18, vol: .16, to: 70, out })
      noise({ buf: brownBuf, t, a: .012, d: .36, vol: .24, type: 'bandpass', f: 240, to: 440, q: 1.0, out })
      noise({ t: t + .06, a: .012, d: .26, vol: .08, f: 1150, q: 1.4, out })
    },

    tubValveHit(pitch = 175) {
      const t = now(), out = route(0, .48, 1)
      // Hollow steel-drum thump + soft escaping valve steam rush
      tone(66, { t, a: .004, d: .26, vol: .26, to: 32, out })
      for (const [m, d, v] of [[1, .95, .14], [2.22, .62, .078], [3.6, .38, .034]]) {
        tone(pitch * m, { type: 'triangle', t, a: .004, d, vol: v, out })
      }
      noise({ t, a: .003, d: .055, vol: .14, f: 1450, q: 1.2, out })
      noise({ t: t + .035, a: .035, d: 1.35, vol: .11, type: 'bandpass', f: 1750, to: 780, q: .8, out })
    },

    tubWhoosh(k = 1) {
      const t = now(), s = clamp(k, .15, 1.05), out = route(rand(-.5, .5), .22, 1)
      noise({ t, a: .05, d: .24, vol: .13 * s, type: 'bandpass', f: 380, to: 1350, q: .8, out })
      noise({ buf: brownBuf, t, a: .045, d: .22, vol: .14 * s, type: 'lowpass', f: 310, out })
    },

    tubSeam(k = .2) {
      const t = now(), s = clamp(k, .05, .55), out = route(0, .16, 1)
      tone(155, { t, a: .003, d: .06, vol: .1 * s, to: 84, out })
      noise({ t, a: .003, d: .036, vol: .09 * s, f: 1350, q: 1.5, out })
    },

    tubOffPipe() {
      const t = now(), out = route(0, .44, 1)
      for (const [f, d, v] of [[110, .85, .16], [244, .52, .08], [410, .28, .038]]) {
        tone(f, { type: 'triangle', t, a: .004, d, vol: v, out })
      }
      noise({ t: t + .025, a: .045, d: .5, vol: .14, type: 'bandpass', f: 580, to: 1200, q: .7, out })
    },

    sulphurLand() {
      // Soft powdery yellow sulphur heap landing: muffled deep cushion + gentle granular rustle
      const t = now(), out = route(0, .32, 1)
      tone(70, { t, a: .01, d: .36, vol: .32, to: 30, out })
      noise({ buf: brownBuf, t, a: .015, d: .46, vol: .32, type: 'lowpass', f: 400, to: 125, out })
      noise({ t: t + .025, a: .035, d: .62, vol: .11, type: 'bandpass', f: 1550, to: 720, q: .75, out })
    },

    // Nattskiftets bowling
    rollBarrel(v = 9) {
      const t = now(), dur = clamp(24 / max(3, v), .9, 4.5), out = route(0, .3, 1)
      noise({ buf: brownBuf, t, a: .14, d: dur, vol: .3, type: 'lowpass', f: 200, to: 280, out })
      noise({ t, a: .12, d: dur, vol: .045, type: 'bandpass', f: 560, to: 720, q: 1.2, out })
      const step = clamp(1.3 / max(3, v), .12, .28)
      for (let at = .08; at < dur; at += step) {
        tone(rand(68, 80), { t: t + at, a: .008, d: .07, vol: .062, to: 50, out })
      }
    },

    // (an empty oil drum into ten cones: a hollow boom, and plastic that gives)
    barrelCrash(k = 1) {
      const t = now(), s = clamp(k, .2, 1), out = route(0, .34, 1)
      tone(96, { t, a: .003, d: .5, vol: .34 * s, to: 44, out })
      tone(218, { type: 'triangle', t, a: .003, d: .3, vol: .1 * s, to: 170, out })
      noise({ buf: brownBuf, t, a: .003, d: .24, vol: .34 * s, type: 'lowpass', f: 900, to: 220, out })
      for (let i = 0; i < 6; i++) noise({ t: t + .01 + i * .045 + random() * .03, a: .003, d: .06, vol: .1 * s, f: rand(700, 1500), q: 1.1, out })
    },

    pins(k = 1) {
      const t = now(), s = clamp(k, .15, 1.05), out = route(rand(-.16, .16), .35, 1)
      const count = 3 + Math.round(s * 5)
      for (let i = 0; i < count; i++) {
        const at = t + i * .034 + random() * .025
        tone(rand(210, 340) + i * 26, { type: 'triangle', t: at, a: .004, d: .09, vol: .09 * s, to: 130, out })
        noise({ t: at, a: .003, d: .05, vol: .075 * s, f: rand(900, 1650), q: 1.2, out })
      }
    },

    gutter() {
      const t = now(), out = route(0, .28, 1)
      tone(82, { t, a: .006, d: .25, vol: .24, to: 38, out })
      noise({ buf: brownBuf, t, a: .006, d: .26, vol: .22, type: 'lowpass', f: 440, to: 145, out })
    },

    backWall() {
      const t = now(), out = route(0, .46, 1)
      tone(88, { t, a: .005, d: .72, vol: .22, to: 46, out })
      tone(196, { type: 'triangle', t, a: .004, d: .42, vol: .068, out })
      noise({ buf: brownBuf, t, a: .004, d: .22, vol: .2, type: 'lowpass', f: 360, out })
    },

    // Lunchbiljard (Canteen pool table)
    poolHit(k = .7) {
      const t = now(), s = clamp(k, .15, 1.1), out = route(0, spaceWet(.18), 1), lp = filterNode('lowpass', 3200, .7, out)
      noise({ t, a: .002, d: .022, vol: .11 * s, f: 1650, q: 1.5, out: lp })
      tone(420, { t, a: .002, d: .048, vol: .08 * s, to: 210, out: lp })
      tone(1520, { t, a: .002, d: .035, vol: .045 * s, to: 1180, out: lp })
    },

    poolClack(k = .7) {
      const t = now(), s = clamp(k, .12, 1.1), out = route(rand(-.2, .2), spaceWet(.18), 1), lp = filterNode('lowpass', 3600, .7, out)
      tone(2280, { t, a: .001, d: .028, vol: .085 * s, to: 1850, out: lp })
      tone(3180, { t, a: .001, d: .02, vol: .045 * s, out: lp })
      noise({ t, a: .001, d: .014, vol: .09 * s, f: 2400, q: 2.0, out: lp })
    },

    poolRail(k = .5) {
      const t = now(), s = clamp(k, .1, 1), out = route(rand(-.2, .2), spaceWet(.18), 1)
      tone(150, { t, a: .002, d: .07, vol: .13 * s, to: 88, out })
      noise({ buf: brownBuf, t, a: .002, d: .06, vol: .14 * s, type: 'lowpass', f: 620, out })
    },

    poolPocket() {
      const t = now(), out = route(rand(-.25, .25), spaceWet(.2), 1)
      tone(135, { t, a: .004, d: .12, vol: .14, to: 72, out })
      noise({ buf: brownBuf, t: t + .015, a: .006, d: .14, vol: .14, type: 'lowpass', f: 420, out })
      tone(260, { t: t + .09, a: .003, d: .07, vol: .06, to: 165, out })
    },

    // Truckkörkortet (Forklift hydraulic lift / drop)
    forkLift(up = true) {
      const t = now(), out = route(0, spaceWet(.22), 1), bp = filterNode('bandpass', 480, 1.1, out)
      tone(up ? 145 : 190, { type: W.warm, t, a: .04, d: .32, vol: .065, to: up ? 210 : 125, glide: .28, out: bp })
      noise({ t: t + .02, a: .03, d: .24, vol: .05, f: up ? 1050 : 820, q: 1.4, out })
    },

    // Cisternerna (Musical Storage Tanks)
    tank(f = 130, loudness = 1, opts = null) {
      const out = place(opts, .58)
      if (!out) return
      const t = now(), v = clamp(loudness, .12, 1.1)
      // Monumental hollow steel storage tank: deep warm shell resonance + damped mallet thump
      const modes = [
        [1, 3.6, .25, 'sine'],
        [1.003, 3.3, .11, 'sine'],
        [2, 2.3, .11, 'triangle'],
        [2.76, 1.3, .046, 'sine'],
        [4.07, .7, .02, 'sine'],
      ]
      for (const [m, d, amp, type] of modes) {
        tone(f * m, { type, t, a: .005, d, vol: amp * v, out })
      }
      noise({ buf: brownBuf, t, a: .003, d: .08, vol: .2 * v, type: 'lowpass', f: 620, out })
      noise({ t, a: .002, d: .022, vol: .075 * v, f: 1650, q: 1.6, out })
    },

    speaker(f = 262, opts = null) {
      const out = place(opts, .48)
      if (!out) return
      const t = now()
      // Realistic mellow pole-mounted PA loudspeaker (warm PeriodicWave through horn bandpass)
      const horn = filterNode('bandpass', 1150, 1.2, out)
      noise({ t, a: .003, d: .018, vol: .028, f: 1850, q: 1.5, out })
      tone(f * 2, { type: W.warm, t: t + .008, a: .018, d: .44, vol: .052, out: horn })
      tone(f * 4, { type: 'sine', t: t + .008, a: .02, d: .32, vol: .028, out: horn })
    },

    tankWrong() {
      const t = now(), out = route(0, .28, 1), lp = filterNode('lowpass', 480, 1.0, out)
      // Soft muted low double-thud (never an abrasive buzzer)
      tone(118, { type: W.warm, t, a: .014, d: .26, vol: .058, to: 92, out: lp })
      tone(125, { type: 'triangle', t, a: .014, d: .26, vol: .045, to: 98, out: lp })
    },

    // ----- Interactive Refinery Props & Easter Eggs (oilworld.js SAYS) -----
    coffee() {
      const t = now(), out = route(0, spaceWet(.12), 1)
      tone(98, { type: W.warm, t, a: .09, d: .68, vol: .026, out: filterNode('lowpass', 220, .9, out) })
      noise({ t: t + .35, a: .22, d: 1.7, vol: .048, type: 'bandpass', f: 1150, to: 620, q: 1.1, out })
      for (let i = 0; i < 6; i++) {
        const f = rand(480, 960) + i * 65
        tone(f, { t: t + 1.82 + i * .11, a: .006, d: .055, vol: .022, to: f * 1.4, glide: .042, out })
      }
    },

    piano() {
      // "Ostämt sedan oljekrisen — någon har lagt en skiftnyckel i det"
      const t = now(), out = route(0, .5, 1), lp = filterNode('lowpass', 2000, .8, out)
      for (const [f, det, at] of [[261.6, -22, 0], [261.6, 17, 0], [311.1, 28, .03], [392, -16, .06], [466.2, 24, .09]]) {
        tone(f, { type: W.warm, t: t + at, a: .006, d: 1.4, vol: .034, detune: det, out: lp })
        tone(f * 2, { type: 'triangle', t: t + at, a: .005, d: .8, vol: .018, detune: det * 1.25, out: lp })
      }
      // Subtle muted wrench buzz on strings
      for (let i = 0; i < 4; i++) {
        tone(rand(1220, 1580), { t: t + .06 + i * .07, a: .003, d: .075, vol: .016 * (1 - i * .18), out: lp })
      }
    },

    forge() {
      // "Klang. Det hörs ända till Emsalö" — warm resonant anvil ring, never ear-piercing
      const t = now(), out = route(0, .68, 1), lp = filterNode('lowpass', 3000, .7, out)
      for (const [f, d, v] of [[640, 2.1, .085], [1120, 1.55, .052], [1780, .95, .026]]) {
        tone(f, { type: 'triangle', t, a: .002, d, vol: v, out: lp })
      }
      noise({ t, a: .002, d: .032, vol: .11, f: 2200, q: 1.3, out: lp })
    },

    forklift() {
      // Polite short double electric forklift horn ("Tut tut")
      const t = now(), out = route(0, spaceWet(.26), 1), bp = filterNode('bandpass', 1200, 1.1, out)
      for (const at of [0, .19]) {
        tone(620, { type: W.brass, t: t + at, a: .012, d: .11, vol: .038, out: bp })
        tone(780, { type: W.brass, t: t + at, a: .012, d: .11, vol: .03, out: bp })
      }
    },

    switchgear() {
      // Calm 50 Hz high-voltage transformer hum & faint relay click
      const t = now(), out = route(0, spaceWet(.22), 1), lp = filterNode('lowpass', 380, 1.0, out)
      for (const [f, v] of [[50, .068], [100, .048], [150, .028]]) {
        tone(f, { type: W.warm, t, a: .05, d: .95, vol: v, out: lp })
      }
      noise({ t: t + .14, a: .005, d: .055, vol: .032, f: 2200, q: 2.0, out })
    },

    campfire() {
      const t = now(), out = route(0, .14, 1)
      noise({ buf: brownBuf, t, a: .09, d: .9, vol: .12, type: 'lowpass', f: 280, out })
      for (let i = 0; i < 7; i++) {
        noise({ t: t + i * .11 + random() * .07, a: .002, d: .018, vol: rand(.022, .052), f: rand(1650, 2900), q: 1.8, out })
      }
    },

    lathe() {
      const t = now(), out = route(0, spaceWet(.2), 1), bp = filterNode('bandpass', 520, 1.2, out)
      tone(120, { type: W.warm, t, a: .2, d: .85, vol: .055, to: 175, glide: .42, out: bp })
      noise({ t: t + .12, a: .14, d: .68, vol: .036, f: 1650, to: 2150, q: 1.6, out })
    },

    bubble() {
      const t = now(), out = route(0, spaceWet(.14), 1)
      for (let i = 0; i < 6; i++) {
        const f = rand(360, 780)
        tone(f, { t: t + i * .11 + random() * .06, a: .006, d: .065, vol: .03, to: f * 1.8, glide: .055, out })
      }
    },

    pumphouse() {
      const t = now(), out = route(rand(-.2, .2), .72, 1)
      for (const [at, f, v] of [[0, 860, .048], [.55, 740, .038]]) {
        tone(f, { t: t + at, a: .003, d: .075, vol: v, to: f * 1.65, glide: .048, out })
      }
    },

    peephole() {
      const t = now(), out = route(0, .32, 1)
      noise({ buf: brownBuf, t, a: .07, d: .85, vol: .26, type: 'lowpass', f: 240, to: 440, out })
      noise({ t: t + .05, a: .09, d: .68, vol: .065, f: 860, q: .75, out })
    },

    crudepumps() {
      // "Fyra pumpar, fyra toner. Tillsammans blir det nästan Finlandia"
      const t = now(), out = route(0, .34, 1), lp = filterNode('lowpass', 420, 1.0, out)
      for (const [f, at] of [[116.5, 0], [130.8, .23], [146.8, .46], [130.8, .69]]) {
        tone(f, { type: W.brass, t: t + at, a: .035, d: .26, vol: .048, out: lp })
      }
    },

    water() {
      const t = now(), out = route(0, spaceWet(.18), 1)
      noise({ t, a: .05, d: .65, vol: .07, type: 'bandpass', f: 1650, to: 1150, q: .8, out })
      for (let i = 0; i < 4; i++) {
        const f = rand(640, 1120)
        tone(f, { t: t + .1 + i * .12, a: .004, d: .05, vol: .022, to: f * 1.55, glide: .04, out })
      }
    },

    // ----- Subtle Real-World Ambient Micro-Events (called by oilsound.js) -----
    steelCreak(pan = 0, vol = .5) {
      const t = now(), out = route(pan, .5, vol)
      const f = rand(170, 290)
      const bp = filterNode('bandpass', f * 2.0, 2.8, out)
      tone(f, { type: W.warm, t, a: .16, d: .85, vol: .024, to: f * rand(.82, 1.12), out: bp })
      noise({ t: t + .06, a: .12, d: .42, vol: .015, f: rand(850, 1450), q: 1.8, out })
    },

    // something set down far off, a truck backing, a hatch: work going on
    distantClank(pan = 0, vol = .5) {
      const t = now(), out = route(pan, .7, vol)
      if (random() < .35) { for (let i = 0; i < 6; i++) tone(1120, { type: W.warm, t: t + i * .64, a: .012, d: .26, vol: .02, out }); return }
      const f = rand(210, 390)
      for (const [k, v] of [[1, .07], [2.32, .04], [4.05, .018]]) tone(f * k, { type: W.warm, t, a: .003, d: .85 / k + .1, vol: v, out })
      noise({ buf: brownBuf, t, type: 'lowpass', f: 800, d: .14, vol: .2, out })
    },
    // a valve letting off a little steam
    distantPuff(pan = 0, vol = .5) {
      noise({ t: now(), f: 1900, to: 1200, q: .6, a: .3, d: rand(.9, 2.6), vol: .1, out: route(pan, .5, vol) })
    },

    distantGull(pan = 0, vol = .5) {
      const t = now(), out = route(pan, .38, vol), lp = filterNode('lowpass', 2200, .7, out)
      const base = rand(1220, 1500)
      for (let i = 0; i < 2; i++) {
        const s = t + i * .34
        const o = tone(base, { t: s, a: .028, d: .24, vol: .024, to: base * .66, glide: .24, out: lp })
        if (o) {
          const lfo = ctx.createOscillator(), lg = ctx.createGain()
          lfo.frequency.value = 30; lg.gain.value = 42
          lfo.connect(lg).connect(o.frequency); lfo.start(s); lfo.stop(s + .3)
        }
      }
    },

    vaultDrip(pan = 0, vol = .5) {
      const t = now(), out = route(pan, .9, vol)
      const f = rand(720, 1250)
      tone(f, { t, a: .003, d: .06, vol: .036, to: f * 1.75, glide: .045, out })
    },

    controlRelay(pan = 0) {
      const t = now(), out = route(pan, .1, .45)
      noise({ t, a: .002, d: .012, vol: .026, f: rand(1850, 2650), q: 2.2, out })
    },

    distantThunder(pan = 0) {
      const t = now() + rand(1.4, 3.0), out = route(pan, .62, 1)
      for (let i = 0; i < 4; i++) {
        noise({ buf: brownBuf, t: t + i * .45, type: 'lowpass', f: 260 - i * 44, to: 55, q: 1.1, a: .1 + i * .12, d: 3.1 + i * .5, vol: .46 / (1 + i * .4), out })
      }
    },
  }

  function play(name, ...args) {
    const fn = FX[name]
    if (fn) fn(...args)
  }

  return { play, has: name => name in FX }
}
