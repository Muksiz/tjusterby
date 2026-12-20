// The intro film's 745 (src/film/main.js): an old, tired diesel, synthesised with Web Audio from its combustion. A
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

// the injectors' ticks: one for each cylinder, a hollow knock (a struck bar's two partials, the second 2.76 times the
// first, ringing out over a few milliseconds, on the slightest click), each cylinder's a little higher or lower
function tickBuffers(ctx) {
  let seed = 11
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 }
  const sr = ctx.sampleRate, n = Math.round(sr * .016)
  return Array.from({ length: CYL }, () => {
    const b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0), f = 2700 + rnd() * 500, amp = .8 + rnd() * .3
    for (let i = 0; i < n; i++) {
      const t = i / sr
      d[i] = (Math.sin(2 * Math.PI * f * t) * Math.exp(-t / .0042) + .45 * Math.sin(2 * Math.PI * f * 2.76 * t + 1) * Math.exp(-t / .0022) + (rnd() * 2 - 1) * .25 * Math.exp(-t / .0003)) * amp
    }
    return b
  })
}

export function createDiesel({ ctx, out, noise }) {
  const now = () => ctx.currentTime
  const master = ctx.createGain()
  master.gain.value = 0
  master.connect(out)

  const src = ctx.createBufferSource()
  src.buffer = engineLoop(ctx); src.loop = true; src.playbackRate.value = 750 / BASE
  // (driven harder under load: the clipper's input)
  const drive = ctx.createGain(); drive.gain.value = 1.4
  const clip = ctx.createWaveShaper(), curve = new Float32Array(1024)
  for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; curve[i] = Math.tanh(x * 2.4) }
  clip.curve = curve
  // the exhaust: a resonance that stays put whatever the revs, and the tone, brighter under load
  const pipe = ctx.createBiquadFilter(); pipe.type = 'peaking'; pipe.frequency.value = 115; pipe.Q.value = 1.6; pipe.gain.value = 7
  const tone = ctx.createBiquadFilter(); tone.type = 'lowpass'; tone.frequency.value = 700; tone.Q.value = .8
  src.connect(drive).connect(clip).connect(pipe).connect(tone).connect(master)
  // the knock's clatter heard over it, through a high band past the clipper and the low tone
  const clat = ctx.createBiquadFilter(); clat.type = 'highpass'; clat.frequency.value = 2200; clat.Q.value = .7
  const clatGain = ctx.createGain(); clatGain.gain.value = .25
  // the injectors' ticks (tickBuffers), one at each firing, louder at idle
  const ticks = tickBuffers(ctx), tickGain = ctx.createGain(); tickGain.gain.value = .5
  tickGain.connect(master)
  let nextTick = 0, cylN = 0, fireRate = 750 / 60 * 2.5
  src.connect(clat).connect(clatGain).connect(master)
  // the intake and the exhaust's rush: low noise, under load
  const air = ctx.createBufferSource(); air.buffer = noise; air.loop = true
  const airTone = ctx.createBiquadFilter(); airTone.type = 'lowpass'; airTone.frequency.value = 320
  const airGain = ctx.createGain(); airGain.gain.value = .02
  air.connect(airTone).connect(airGain).connect(master)
  src.start(); air.start()
  let dead = false

  return {
    // rpm, load (0..1: how hard it pulls), level (0..1: how loud, by the camera's distance)
    set(rpm, load, level) {
      if (dead) return
      const t = now()
      src.playbackRate.setTargetAtTime(rpm / BASE, t, .06)
      drive.gain.setTargetAtTime(1.1 + 1.6 * load, t, .08)
      tone.frequency.setTargetAtTime(520 + rpm * .12 + load * 700, t, .08)
      clatGain.gain.setTargetAtTime(.2 + .12 * load, t, .1)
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
    },
    // the engine dies: the revs fall away over a second and a half, the firings further and further apart, to a stop
    die() {
      if (dead) return
      dead = true
      const t = now(), r = src.playbackRate.value
      src.playbackRate.cancelScheduledValues(t); src.playbackRate.setValueAtTime(r, t); src.playbackRate.exponentialRampToValueAtTime(.08, t + 1.6)
      master.gain.cancelScheduledValues(t); master.gain.setValueAtTime(master.gain.value, t)
      master.gain.linearRampToValueAtTime(master.gain.value * 1.15, t + .12)
      master.gain.exponentialRampToValueAtTime(.001, t + 1.8)
      src.stop(t + 1.9); air.stop(t + 1.9)
    },
    stop() { if (!dead) { dead = true; master.gain.setTargetAtTime(0, now(), .1); src.stop(now() + .5); air.stop(now() + .5) } },
  }
}
