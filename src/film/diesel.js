// The intro film's 745 (src/film/main.js): an old, tired diesel, synthesised with Web Audio. The firing is a train of
// hard pulses (a five-cylinder: two and a half a revolution), rough through a clipper and a low filter, with a knock of
// filtered noise on every pulse, so at low revs it chugs like a tractor. Shifts grind through worn synchros (crunch).
// When it dies (die) the revs fall away to a last few coughs. All of it goes to the effects bus (sound.js engineAudio).

const firing = rpm => rpm / 60 * 2.5

export function createDiesel({ ctx, out, noise }) {
  const t0 = () => ctx.currentTime
  const master = ctx.createGain()
  master.gain.value = 0
  master.connect(out)

  // the firing: a pulse wave (a sharp peak a cycle), clipped and filtered
  const n = 32, re = new Float32Array(n), im = new Float32Array(n)
  for (let k = 1; k < n; k++) re[k] = Math.pow(.86, k) * (k % 2 ? 1 : .7)
  const pulse = ctx.createOscillator()
  pulse.setPeriodicWave(ctx.createPeriodicWave(re, im))
  pulse.frequency.value = firing(750)
  const shaper = ctx.createWaveShaper()
  const curve = new Float32Array(1024)
  for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; curve[i] = Math.tanh(x * 3.2) }
  shaper.curve = curve
  const body = ctx.createBiquadFilter()
  body.type = 'lowpass'; body.frequency.value = 420; body.Q.value = 1.4
  const bodyGain = ctx.createGain(); bodyGain.gain.value = .55
  pulse.connect(shaper).connect(body).connect(bodyGain).connect(master)

  // the rumble under it: half the firing rate, a sine
  const sub = ctx.createOscillator(); sub.type = 'sine'; sub.frequency.value = firing(750) / 2
  const subGain = ctx.createGain(); subGain.gain.value = .35
  sub.connect(subGain).connect(master)

  // the clatter: noise through a band, opened on each firing by a square wave at the firing rate
  const clat = ctx.createBufferSource(); clat.buffer = noise; clat.loop = true
  const band = ctx.createBiquadFilter(); band.type = 'bandpass'; band.frequency.value = 1900; band.Q.value = 1.1
  const gate = ctx.createGain(); gate.gain.value = 0
  const tick = ctx.createOscillator(); tick.type = 'square'; tick.frequency.value = firing(750)
  const tickDepth = ctx.createGain(); tickDepth.gain.value = .16
  tick.connect(tickDepth).connect(gate.gain)
  const clatGain = ctx.createGain(); clatGain.gain.value = .9
  clat.connect(band).connect(gate).connect(clatGain).connect(master)

  // the exhaust's breath: low noise, louder under load
  const breath = ctx.createBufferSource(); breath.buffer = noise; breath.loop = true
  const low = ctx.createBiquadFilter(); low.type = 'lowpass'; low.frequency.value = 260
  const breathGain = ctx.createGain(); breathGain.gain.value = .12
  breath.connect(low).connect(breathGain).connect(master)

  for (const s of [pulse, sub, clat, tick, breath]) s.start()
  let dead = false

  return {
    // rpm, load (0..1: how hard it pulls), level (0..1: how loud, by the camera's distance)
    set(rpm, load, level) {
      if (dead) return
      const t = t0(), f = firing(rpm)
      for (const o of [pulse, tick]) o.frequency.setTargetAtTime(f, t, .05)
      sub.frequency.setTargetAtTime(f / 2, t, .05)
      body.frequency.setTargetAtTime(320 + rpm * .12 + load * 260, t, .08)
      band.frequency.setTargetAtTime(1500 + rpm * .25, t, .1)
      bodyGain.gain.setTargetAtTime(.42 + .35 * load, t, .08)
      clatGain.gain.setTargetAtTime(.7 + .5 * (1 - rpm / 4000), t, .1)
      breathGain.gain.setTargetAtTime(.08 + .22 * load, t, .1)
      master.gain.setTargetAtTime(level * .55, t, .12)
    },
    // a shift through worn synchros: the clutch, then a grinding crunch as the gears meet, then the lever's clunk home
    crunch(level = 1) {
      if (dead || level < .02) return
      const t = t0(), g = ctx.createGain()
      g.gain.value = 0
      g.connect(out)
      const grind = ctx.createBufferSource(); grind.buffer = noise
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 2.2
      const am = ctx.createGain(); am.gain.value = 0
      const rasp = ctx.createOscillator(); rasp.type = 'sawtooth'; rasp.frequency.value = 55 + Math.random() * 25
      const raspDepth = ctx.createGain(); raspDepth.gain.value = .9
      rasp.connect(raspDepth).connect(am.gain)
      grind.connect(bp).connect(am).connect(g)
      // (the teeth: a metallic ring, out of tune with itself)
      const ring = ctx.createOscillator(), ring2 = ctx.createOscillator(), rg = ctx.createGain()
      ring.type = ring2.type = 'square'; ring.frequency.value = 820 + Math.random() * 200; ring2.frequency.value = ring.frequency.value * 1.47
      rg.gain.value = 0; ring.connect(rg); ring2.connect(rg)
      const rl = ctx.createBiquadFilter(); rl.type = 'bandpass'; rl.frequency.value = 1600; rl.Q.value = 3
      rg.connect(rl).connect(g)
      const d = .32 + Math.random() * .12, start = t + .1
      g.gain.setValueAtTime(0, t)
      g.gain.linearRampToValueAtTime(.55 * level, start + .02)
      g.gain.setValueAtTime(.55 * level, start + d * .7)
      g.gain.exponentialRampToValueAtTime(.001, start + d)
      rg.gain.setValueAtTime(0, start); rg.gain.linearRampToValueAtTime(.06, start + .03); rg.gain.exponentialRampToValueAtTime(.001, start + d * .8)
      for (const s of [grind, rasp, ring, ring2]) { s.start(t); s.stop(start + d + .05) }
      // (the lever home: a low clunk)
      const k = ctx.createOscillator(), kg = ctx.createGain()
      k.type = 'triangle'; k.frequency.setValueAtTime(140, start + d); k.frequency.exponentialRampToValueAtTime(60, start + d + .12)
      kg.gain.setValueAtTime(.3 * level, start + d); kg.gain.exponentialRampToValueAtTime(.001, start + d + .16)
      k.connect(kg).connect(out); k.start(start + d); k.stop(start + d + .2)
    },
    // the engine dies: the revs fall away over a second and a half with a few last coughs, then silence
    die() {
      if (dead) return
      dead = true
      const t = t0()
      for (const o of [pulse, tick]) { o.frequency.cancelScheduledValues(t); o.frequency.setValueAtTime(o.frequency.value, t); o.frequency.exponentialRampToValueAtTime(4, t + 1.6) }
      sub.frequency.setTargetAtTime(2, t, .4)
      master.gain.cancelScheduledValues(t)
      master.gain.setValueAtTime(master.gain.value, t)
      master.gain.linearRampToValueAtTime(master.gain.value * 1.2, t + .15)
      master.gain.exponentialRampToValueAtTime(.001, t + 1.9)
      for (const s of [pulse, sub, clat, tick, breath]) s.stop(t + 2)
    },
    stop() { if (!dead) { dead = true; master.gain.setTargetAtTime(0, t0(), .1); for (const s of [pulse, sub, clat, tick, breath]) s.stop(t0() + .5) } },
  }
}
