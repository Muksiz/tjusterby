// The M5's engine, synthesised (no recordings): a twin-turbo V8 as two loops of exhaust pulses (made at low and high
// revs, played faster or slower and crossfaded), through a hard clipper and a lowpass that opens with the throttle,
// with a deep note and a rumble under them, the turbos' rush, the electric motor's whine and the backfires on top.
import { M5 } from './world/m5drive.js'

// cycles of the engine (two turns, eight firings) at rpm, as samples in -1..1 that loop without a seam. The firings are
// very uneven in strength and a little in time, the same pattern every cycle: a V8's lumpy burble
export function engineCycle(rate, rpm, cycles = 8, rnd = Math.random) {
  const cycle = 120 / rpm, out = new Float32Array(Math.round(rate * cycle * cycles))
  const strength = [1, .42, .88, .55, 1, .38, .74, .6], late = [0, .011, -.007, .014, 0, -.01, .009, -.006]
  for (let c = 0; c < cycles; c++) for (let k = 0; k < 8; k++) {
    const at = Math.round((c + k / 8 + late[k]) * cycle * rate), a = strength[k] * (.82 + .36 * rnd())
    const n = Math.round(rate * Math.min(.08, cycle / 2))
    for (let i = 0; i < n; i++) {
      const t = i / rate, fade = 1 - i / n
      out[(at + i + out.length) % out.length] += a * fade * fade *
        (1.2 * Math.sin(2 * Math.PI * 58 * t) * Math.exp(-t * 38) + .7 * Math.sin(2 * Math.PI * 128 * t) * Math.exp(-t * 62) +
          .3 * Math.sin(2 * Math.PI * 310 * t) * Math.exp(-t * 150) + (rnd() - .5) * 1.1 * Math.exp(-t * 240))
    }
  }
  let peak = 0
  for (const v of out) peak = Math.max(peak, Math.abs(v))
  for (let i = 0; i < out.length; i++) out[i] /= peak || 1
  return out
}

const LOW = 1400, HIGH = 4200

// audio: () => { ctx, out, noise } while sound can play, else null (sound.js). update(car) each frame while driving,
// update(null) otherwise. Nothing is built until the car is first driven
export function createEngineSound(audio) {
  let N = null, bangs = 0, f = 0, on = false
  function build({ ctx, out, noise }) {
    const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g }
    const filter = (type, freq, q, to, db = 0) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = freq; n.Q.value = q; n.gain.value = db; n.connect(to); return n }
    const loop = (buffer, to) => { const s = ctx.createBufferSource(); s.buffer = buffer; s.loop = true; s.connect(to); s.start(); return s }
    const osc = (type, to) => { const o = ctx.createOscillator(); o.type = type; o.connect(to); o.start(); return o }
    // (the bass lifted under everything, the pops included)
    const bass = filter('lowshelf', 140, .7, out, 7), all = gain(0, bass), pops = gain(1, bass)
    const tone = filter('lowpass', 600, 1.1, all), body = filter('peaking', 75, 1, tone, 9)
    const shaper = ctx.createWaveShaper(), curve = new Float32Array(513)
    // (clipped hard, and harder one way than the other: that is the rasp)
    for (let i = 0; i < curve.length; i++) { const x = i / 256 - 1; curve[i] = Math.tanh((x + .12) * 3.6) - Math.tanh(.43) }
    shaper.curve = curve; shaper.connect(body)
    const layer = rpm => {
      const data = engineCycle(ctx.sampleRate, rpm), b = ctx.createBuffer(1, data.length, ctx.sampleRate)
      b.getChannelData(0).set(data)
      const g = gain(0, shaper)
      return { g, src: loop(b, g), rpm }
    }
    const subGain = gain(0, all), sub = osc('sine', subGain)
    const rumbleGain = gain(0, all), rumble = filter('lowpass', 120, 1, rumbleGain)
    loop(noise, rumble)
    const turboGain = gain(0, all), turbo = filter('bandpass', 2500, 3, turboGain)
    loop(noise, turbo)
    const whineGain = gain(0, all), whine = osc('triangle', whineGain)
    return { ctx, noise, all, pops, tone, low: layer(LOW), high: layer(HIGH), sub, subGain, rumbleGain, turbo, turboGain, whine, whineGain }
  }
  // one backfire: a sharp crack, the pipe's bark and a thump under them, no two alike
  function pop() {
    const { ctx, noise, pops } = N, t = ctx.currentTime + .005, hard = .6 + .6 * Math.random()
    const burst = (type, freq, vol, len) => {
      const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain()
      s.buffer = noise; fl.type = type; fl.frequency.value = freq; fl.Q.value = .8
      g.gain.setValueAtTime(vol * hard, t); g.gain.exponentialRampToValueAtTime(.001, t + len)
      s.connect(fl).connect(g).connect(pops)
      s.start(t, Math.random() * 6); s.stop(t + len + .02)
    }
    burst('bandpass', 1500 + 900 * Math.random(), 1.1, .03)
    burst('lowpass', 520, 1.5, .13)
    const o = ctx.createOscillator(), g = ctx.createGain()
    o.frequency.setValueAtTime(125, t); o.frequency.exponentialRampToValueAtTime(36, t + .16)
    g.gain.setValueAtTime(.9 * hard, t); g.gain.exponentialRampToValueAtTime(.001, t + .2)
    o.connect(g).connect(pops)
    o.start(t); o.stop(t + .22)
  }
  return {
    update(car) {
      const A = car && audio()
      if (!A) {
        if (on) { N.all.gain.setTargetAtTime(0, N.ctx.currentTime, .08); on = false }
        return
      }
      N ??= build(A)
      const t = N.ctx.currentTime, box = car.box, rpm = box.rpm, gas = box.gear < 0 ? car.throttle < 0 : car.throttle > 0
      if (!on) { on = true; bangs = box.bangs; f = 0 }
      if (box.bangs !== bangs) { bangs = box.bangs; pop() }
      f += ((gas ? 1 : 0) - f) * .2
      const set = (p, v) => p.setTargetAtTime(v, t, .03)
      const mix = Math.min(1, Math.max(0, (rpm - 1800) / 2600)), revs = rpm / M5.redline
      for (const [l, share] of [[N.low, Math.cos(mix * Math.PI / 2)], [N.high, Math.sin(mix * Math.PI / 2)]]) {
        set(l.src.playbackRate, rpm / l.rpm); set(l.g.gain, share)
      }
      set(N.tone.frequency, 380 + rpm * .24 + f * 2000)
      set(N.all.gain, .24 + .26 * f + .12 * revs)
      // (half the firing rate: the deep note under the burble)
      set(N.sub.frequency, Math.max(28, rpm / 30)); set(N.subGain.gain, .2 + .2 * f * (1 - revs * .5))
      set(N.rumbleGain.gain, .5 + .7 * f)
      set(N.turbo.frequency, 1800 + 3500 * revs); set(N.turboGain.gain, .09 * f * revs * revs)
      const speed = Math.abs(car.v) / 63
      set(N.whine.frequency, 220 + 1800 * speed); set(N.whineGain.gain, .015 * f * Math.max(0, 1 - speed * 3))
    },
  }
}
