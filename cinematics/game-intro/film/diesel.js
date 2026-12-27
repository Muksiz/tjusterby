// The intro film's 745 (cinematics/game-intro/film/scene.js): an old, tired diesel, synthesised with Web Audio from its combustion. A
// short recording-like loop is built once: engine cycles of a five-cylinder four-stroke (five firings every two
// revolutions), each firing a thump (a damped low burst, the cylinder's pressure kick down the exhaust) with the
// diesel's knock on top (a hard click of noise), no two firings quite alike in strength or timing. Over the loop, at
// each firing, the injector's tick: a hollow, fairly high little knock, like a tap on a hollow metal block (two
// struck-bar partials ringing a few milliseconds), at the same pitch whatever the revs, so at idle it clatters
// tick-tick-tick; scheduled a little ahead from set(). The loop plays
// faster or slower with the revs, so the firings come closer together as it revs; a fixed exhaust resonance and a
// clipper over it give it the old engine's bark, rougher under load. When it dies (die) the revs fall away to a stop.
// All of it goes to the effects bus (sound.js engineAudio).

// the loop's revs: it is built at BASE and played at rpm / BASE
const BASE = 1000, CYCLES = 6, CYL = 5, RPM_IDLE = 750
// the seizure (seize): seconds of sagging revs, seconds of labouring, and the share of the revs left when it locks
export const SEIZE = { sag: .9, labour: .75, last: .42 }
// how loud the lock is (lockBuffer, at the seizure's end)
const LOCK_GAIN = .31

function engineLoop(ctx) {
  const sr = ctx.sampleRate, cycle = 120 / BASE, n = Math.round(sr * cycle * CYCLES), buf = ctx.createBuffer(1, n, sr), d = buf.getChannelData(0)
  // (seeded, so every page load sounds the same)
  let seed = 7
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  const firings = CYL * CYCLES, gap = n / firings
  // (each cylinder a little different from the others, the same every cycle: a worn engine's lope)
  const cyl = Array.from({ length: CYL }, () => ({ amp: .78 + rnd() * .38, f: 62 + rnd() * 26, knock: .5 + rnd() * .6 }))
  for (let k = 0; k < firings; k++) {
    const c = cyl[k % CYL], at = Math.round(k * gap + (rnd() - .5) * gap * .08), amp = c.amp * (.9 + rnd() * .2)
    for (let i = 0; i < gap * 1.6; i++) {
      const j = (at + i) % n, t = i / sr
      // the thump: a damped burst at the cylinder's own low pitch, the pressure wave down the pipe
      const thump = Math.sin(2 * Math.PI * c.f * t) * Math.exp(-t / .011) * amp
      // the knock: a hard click of noise right at ignition
      const knock = (rnd() * 2 - 1) * Math.exp(-t / .0016) * c.knock * amp
      d[j] += thump + knock
    }
  }
  let peak = 0
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(d[i]))
  for (let i = 0; i < n; i++) d[i] /= peak
  return buf
}

// the injectors' ticks: for each cylinder a short burst of noise (a quick rise, a few milliseconds' fall) that rings the
// engine block's hollow resonances (TICK_RES) as it goes through them; each cylinder a little stronger or weaker.
// Tuned by ear and by spectrum to an old Mercedes OM606 at idle: most of the sound between 0.8 and 2.5 kHz, the ring
// round 1.7, 1.3 and 1 kHz, each tick falling away over some ten milliseconds into the next one's
const TICK_RES = [[1700, 9, .85], [1000, 6, .85], [1300, 7, .75]]
function tickBuffers(ctx) {
  let seed = 11
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  const sr = ctx.sampleRate, n = Math.round(sr * .045)
  return Array.from({ length: CYL }, () => {
    const b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), amp = .75 + rnd() * .5
    for (let i = 0; i < n; i++) { const t = i / sr; d[i] = (rnd() * 2 - 1) * (1 - Math.exp(-t / .0014)) * Math.exp(-t / .0085) * amp }
    return b
  })
}

// The lock, after a recording of an engine seizing: not a ringing clank but a dull, heavy crunch drawn out over a
// third of a second, the parts grinding into each other as the last turn is forced to a stop. A hard edge as metal
// meets metal (not a soft swell, which sounds like a pop), a body of filtered noise, darker as it goes, a low thud
// under it (95 and 170 Hz) and only a trace of the block's ring (650 and 740 Hz); through it the parts catching, tooth
// on tooth, the knocks coming slower as the shaft stops, then gone
const LOCK_LEN = .42, LOCK_RING = [[95, .09, .45], [170, .07, .32], [330, .05, .16], [648, .03, .09], [738, .025, .06]]
let lockBuf = null
function lockBuffer(ctx) {
  if (lockBuf?.sampleRate === ctx.sampleRate) return lockBuf
  let seed = 23
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  const sr = ctx.sampleRate, n = Math.round(sr * LOCK_LEN), b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0)
  let l1 = 0, l2 = 0, lo = 0, kick = 0, next = 0
  for (let i = 0; i < n; i++) {
    const t = i / sr
    // (a hard edge, not a soft swell: metal meeting metal, then falling away over the rest)
    const env = (1 - Math.exp(-t / .0008)) * Math.exp(-t / .11)
    let v = 0
    for (const [f, tau, g] of LOCK_RING) v += Math.sin(2 * Math.PI * f * t) * Math.exp(-t / tau) * g
    // the crunch: noise through two low passes that close as it goes (from about 2.5 kHz to under 600 Hz), its lows
    // thinned (lo: what of it is under some 400 Hz, taken partly away)
    const k = .32 * Math.exp(-t / .12) + .08
    l1 += ((rnd() * 2 - 1) - l1) * k; l2 += (l1 - l2) * k; lo += (l2 - lo) * .055
    // the grinding: not a smooth rush but the parts catching, tooth on tooth, a little knock each time, coming slower
    // (from about 45 a second to 12) as the shaft is forced to a stop, each a little different
    if (t >= next) { kick = .6 + rnd() * .8; next = t + 1 / (12 + 33 * Math.exp(-t / .12)) * (.7 + rnd() * .6) }
    kick *= Math.exp(-1 / (sr * .006))
    const grind = .35 + kick
    d[i] = (v * .35 + (l2 - lo * .6) * 2.4 * grind) * env
  }
  // (the very end eased out, so it doesn't click off)
  for (let i = n - Math.round(sr * .03); i < n; i++) d[i] *= (n - i) / (sr * .03)
  let peak = 0
  for (let i = 0; i < n; i++) peak = Math.max(peak, Math.abs(d[i]))
  for (let i = 0; i < n; i++) d[i] /= peak
  return (lockBuf = b)
}

// The rev limiter: how many cuts a second, how much of the level goes at a cut, how much of the revs, how loud the
// pops are, and how loud all of the engine is on it against off it. limiterWaves: a
// second of it as three waves to loop. cut and sag are 0 on power and down to -1 at a cut: cut the level (gone in 5 ms,
// back in 9), sag the revs (falling through the cut, climbing back until the next). pop is sound: the unburnt fuel going
// off in the exhaust as it lights again, a short thump falling in pitch with a crack on it, and now and then a smaller
// one in the middle of the cut
const LIMIT = { rate: 11, cut: .6, sag: .1, pop: 1.6, level: .78 }, RPM_LIMIT = 4300
export function limiterWaves(rate, seed = 7) {
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  const n = Math.round(rate), cut = new Float32Array(n), sag = new Float32Array(n), pop = new Float32Array(n), lens = Array.from({ length: LIMIT.rate }, () => .85 + .3 * rnd())
  const sum = lens.reduce((a, b) => a + b, 0)
  const bang = (start, size) => {
    const f = 95 * (.85 + .3 * rnd()), crack = .75 + .5 * rnd()
    let lo = 0, hi = 0
    for (let i = 0; i < rate * .09; i++) {
      const t = i / rate, white = rnd() * 2 - 1
      // (the crack: noise between some 350 Hz and 2 kHz)
      lo += (white - lo) * (1 - Math.exp(-2 * Math.PI * 350 / rate)); hi += (white - hi) * (1 - Math.exp(-2 * Math.PI * 2000 / rate))
      const thump = Math.sin(2 * Math.PI * (f * t + f * 1.6 * .012 * (1 - Math.exp(-t / .012)))) * Math.exp(-t / .02)
      // (looped: what runs past the end goes on at the start)
      pop[(start + i) % n] += size * Math.tanh(1.7 * (thump + 2.6 * crack * (hi - lo) * Math.exp(-t / .009)) * Math.min(1, t / .0008))
    }
  }
  let at = 0
  for (const l of lens) {
    const a = Math.round(at / sum * n), b = Math.round((at += l) / sum * n), off = (b - a) * (.36 + .1 * rnd()), deep = .8 + .2 * rnd()
    bang(Math.round(a + off), .65 + .35 * rnd())
    if (rnd() < .35) bang(Math.round(a + off * (.3 + .4 * rnd())), .2 + .15 * rnd())
    for (let i = a; i < b; i++) {
      const x = i - a, t = x / rate, back = (x - off) / rate
      cut[i] = -deep * (back < 0 ? 1 - Math.exp(-t / .005) : Math.exp(-back / .009))
      sag[i] = -deep * (back < 0 ? x / off : 1 - (x - off) / (b - a - off))
    }
  }
  return { cut, sag, pop }
}

// now(): the time its changes are scheduled at; the context's own clock live, a film's clock when the trailer renders
// the sound offline (cinematics/trailer/sound.js)
export function createDiesel({ ctx, out, noise }, now = () => ctx.currentTime) {
  const master = ctx.createGain()
  master.gain.value = 0
  // (all of the engine through the rev limiter's gain: limiter below)
  const lim = ctx.createGain()
  master.connect(lim).connect(out)

  const src = ctx.createBufferSource()
  src.buffer = engineLoop(ctx); src.loop = true; src.playbackRate.value = 750 / BASE
  // (driven harder under load: the clipper's input)
  const drive = ctx.createGain(); drive.gain.value = 1.4
  const clip = ctx.createWaveShaper(), curve = new Float32Array(1024)
  for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; curve[i] = Math.tanh(x * 2.4) }
  clip.curve = curve
  // the exhaust: a resonance that stays put whatever the revs, and the tone, brighter under load
  const pipe = ctx.createBiquadFilter(); pipe.type = 'peaking'; pipe.frequency.value = 480; pipe.Q.value = 1.2; pipe.gain.value = 8
  const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 700; tone.Q.value = .8
  // (the thumps under the ticks, not over them: an old diesel at idle is mostly its clatter, its chug in the low mids,
  // not a rumble; the lows cut away)
  const cut = ctx.createBiquadFilter(); cut.type = 'highpass'; cut.frequency.value = 200; cut.Q.value = .7
  const body = ctx.createGain(); body.gain.value = .85
  src.connect(drive).connect(clip).connect(pipe).connect(tone).connect(cut).connect(body).connect(master)
  // the knock's clatter heard over it, through a high band past the clipper and the low tone
  const clat = ctx.createBiquadFilter(); clat.type = 'highpass'; clat.frequency.value = 2200; clat.Q.value = .7
  const clatGain = ctx.createGain(); clatGain.gain.value = .07
  // the injectors' ticks (tickBuffers), one at each firing, through the block's resonances, louder at idle; and a low
  // bed of the same ring between them, as the ticks never quite die away
  const ticks = tickBuffers(ctx), tickGain = ctx.createGain(); tickGain.gain.value = .5
  const res = ctx.createGain(); res.gain.value = 1
  const resTop = ctx.createBiquadFilter(); resTop.type = 'lowpass'; resTop.frequency.value = 2300; resTop.Q.value = .6
  res.connect(resTop).connect(master)
  for (const [f, q, g] of TICK_RES) {
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = q
    const bg = ctx.createGain(); bg.gain.value = g * 9
    tickGain.connect(bp).connect(bg).connect(res)
  }
  const hiss = ctx.createBufferSource(); hiss.buffer = noise; hiss.loop = true
  const hissGain = ctx.createGain(); hissGain.gain.value = .05
  hiss.connect(hissGain).connect(tickGain); hiss.start()
  let nextTick = 0, cylN = 0, fireRate = 750 / 60 * 2.5, lastLevel = 1
  src.connect(clat).connect(clatGain).connect(master)
  // the intake and the exhaust's rush: low noise, under load
  const air = ctx.createBufferSource(); air.buffer = noise; air.loop = true
  const airTone = ctx.createBiquadFilter(); airTone.type = 'bandpass'; airTone.frequency.value = 700
  const airGain = ctx.createGain(); airGain.gain.value = .02
  air.connect(airTone).connect(airGain).connect(master)
  src.start(); air.start()
  // the rev limiter: the fuel cut and given back LIMIT.rate times a second, no two alike, as looped waves always
  // running and let in by a gain each while it bounces: the level falling away at each cut, the revs dropping a little
  // with it and climbing again, and a pop in the exhaust as it lights
  const waves = limiterWaves(ctx.sampleRate), limits = []
  for (const [wave, param] of [[waves.cut, lim.gain], [waves.sag, src.playbackRate], [waves.pop, out]]) {
    const buf = ctx.createBuffer(1, wave.length, ctx.sampleRate), w = ctx.createBufferSource(), g = ctx.createGain()
    buf.copyToChannel(wave, 0); w.buffer = buf; w.loop = true; g.gain.value = 0
    w.connect(g).connect(param); w.start()
    limits.push([g, w])
  }
  let limiting = false
  let dead = false

  return {
    // on the rev limiter or off it
    limiter(on) {
      if (dead || on === limiting) return
      limiting = on
      lim.gain.setTargetAtTime(on ? LIMIT.level : 1, now(), .04)
      limits[0][0].gain.setTargetAtTime(on ? LIMIT.cut * LIMIT.level : 0, now(), .008)
      limits[1][0].gain.setTargetAtTime(on ? LIMIT.sag * RPM_LIMIT / BASE : 0, now(), .008)
      limits[2][0].gain.setTargetAtTime(on ? LIMIT.pop * lastLevel : 0, now(), .008)
    },
    // rpm, load (0..1: how hard it pulls), level (0..1: how loud, by the camera's distance)
    set(rpm, load, level) {
      if (dead) return
      const t = now()
      src.playbackRate.setTargetAtTime(rpm / BASE, t, .06)
      drive.gain.setTargetAtTime(1.1 + 1.6 * load, t, .08)
      tone.frequency.setTargetAtTime(520 + rpm * .12 + load * 700, t, .08)
      clatGain.gain.setTargetAtTime(.05 + .06 * load, t, .1)
      tickGain.gain.setTargetAtTime(.55 + .15 * load - .2 * Math.min(1, (rpm - RPM_IDLE) / 2000), t, .1)
      // (the ticks scheduled a little ahead, at the firing rate: five every two revolutions)
      fireRate = rpm / 60 * CYL / 2
      if (nextTick < t) nextTick = t + .01
      while (nextTick < t + .12) {
        const b = ctx.createBufferSource(); b.buffer = ticks[cylN++ % CYL]; b.connect(tickGain); b.start(nextTick)
        nextTick += 1 / fireRate * (.96 + Math.random() * .08)
      }
      airGain.gain.setTargetAtTime(.015 + .06 * load, t, .1)
      master.gain.setTargetAtTime(level * .6, t, .12)
      lastLevel = level
    },
    // The engine seizes (from no cooling, as a recording of a small petrol engine seizing does it): the revs sag by a
    // fifth over SEIZE.sag seconds as it tightens, then it labours, the firings heavier and further apart and uneven,
    // for SEIZE.labour more, down to SEIZE.last of the revs, and on the last firing it locks: a drawn-out crunch and at
    // once no sound at all. Returns the seconds until it locks.
    seize() {
      if (dead) return 0
      dead = true
      const t = now(), r = src.playbackRate.value, lock = t + SEIZE.sag + SEIZE.labour
      const rate = src.playbackRate
      rate.cancelScheduledValues(t); rate.setValueAtTime(r, t)
      rate.linearRampToValueAtTime(r * .8, t + SEIZE.sag)
      rate.exponentialRampToValueAtTime(r * SEIZE.last, lock)
      // (labouring: driven harder into the clipper, its tone darker)
      drive.gain.setTargetAtTime(2.6, t + SEIZE.sag, .2)
      tone.frequency.setTargetAtTime(520, t + SEIZE.sag, .3)
      // the ticks, each scheduled now as the revs fall, more and more unevenly spaced as it labours
      let at = Math.max(t, nextTick)
      while (at < lock) {
        const u = (at - t) / (lock - t), k = at < t + SEIZE.sag ? 1 - .2 * (at - t) / SEIZE.sag : .8 * Math.pow(SEIZE.last / .8, (at - t - SEIZE.sag) / SEIZE.labour)
        const b = ctx.createBufferSource(); b.buffer = ticks[cylN++ % CYL]; b.connect(tickGain); b.start(at)
        at += 1 / (fireRate * k) * (u > .55 ? .7 + Math.random() * .7 : .96 + Math.random() * .08)
      }
      // the lock: everything gone at once, in a few milliseconds
      for (const g of [master.gain, tickGain.gain]) { const v = g.value; g.cancelScheduledValues(t); g.setValueAtTime(v, t); g.setValueAtTime(v, lock); g.setTargetAtTime(0, lock + .008, .004) }
      // (the knock as it locks: lockBuffer, a metallic clank)
      const kn = ctx.createBufferSource(), kg = ctx.createGain()
      kn.buffer = lockBuffer(ctx); kg.gain.value = LOCK_GAIN * lastLevel
      kn.connect(kg).connect(out); kn.start(lock)
      for (const s of [src, air, hiss, ...limits.map(l => l[1])]) s.stop(lock + .06)
      return lock - t
    },
    stop() { if (!dead) { dead = true; master.gain.setTargetAtTime(0, now(), .1); src.stop(now() + .5); air.stop(now() + .5); hiss.stop(now() + .5) } },
  }
}
