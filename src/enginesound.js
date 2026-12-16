// The M5's engine, synthesised (no recordings): a twin-turbo V8 as two loops of exhaust pulses (made at low and high
// revs, played faster or slower and crossfaded), through a soft clipper and a lowpass that opens with the throttle,
// with the turbos' rush, the electric motor's whine and the gear changes on top.
import { M5 } from './world/m5drive.js'

// cycles of the engine (two turns, eight firings) at rpm, as samples in -1..1 that loop without a seam. The firings are
// uneven in strength and a little in time, the same pattern every cycle: a V8's burble
export function engineCycle(rate, rpm, cycles = 8, rnd = Math.random) {
  const cycle = 120 / rpm, out = new Float32Array(Math.round(rate * cycle * cycles))
  const strength = [1, .62, .85, .7, .95, .58, .8, .74], late = [0, .006, -.004, .008, 0, -.006, .005, -.003]
  for (let c = 0; c < cycles; c++) for (let k = 0; k < 8; k++) {
    const at = Math.round((c + k / 8 + late[k]) * cycle * rate), a = strength[k] * (.9 + .2 * rnd())
    const n = Math.round(rate * Math.min(.05, cycle / 3))
    for (let i = 0; i < n; i++) {
      const t = i / rate, fade = 1 - i / n
      out[(at + i + out.length) % out.length] += a * fade * fade *
        (Math.sin(2 * Math.PI * 95 * t) * Math.exp(-t * 70) + .55 * Math.sin(2 * Math.PI * 260 * t) * Math.exp(-t * 130) +
          (rnd() - .5) * .7 * Math.exp(-t * 320))
    }
  }
  let peak = 0
  for (const v of out) peak = Math.max(peak, Math.abs(v))
  for (let i = 0; i < out.length; i++) out[i] /= peak || 1
  return out
}

const LOW = 1600, HIGH = 4800

// audio: () => { ctx, out, noise } while sound can play, else null (sound.js). update(car) each frame while driving,
// update(null) otherwise. Nothing is built until the car is first driven
export function createEngineSound(audio) {
  let N = null, shifts = 0, f = 0, on = false
  function build({ ctx, out, noise }) {
    const gain = (v, to) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g }
    const filter = (type, freq, q, to) => { const n = ctx.createBiquadFilter(); n.type = type; n.frequency.value = freq; n.Q.value = q; n.connect(to); return n }
    const loop = (buffer, to) => { const s = ctx.createBufferSource(); s.buffer = buffer; s.loop = true; s.connect(to); s.start(); return s }
    const all = gain(0, out), cut = gain(1, all), tone = filter('lowpass', 700, .8, cut), body = filter('peaking', 110, .9, tone)
    body.gain.value = 7
    const shaper = ctx.createWaveShaper(), curve = new Float32Array(257)
    for (let i = 0; i < curve.length; i++) curve[i] = Math.tanh((i / 128 - 1) * 2.2)
    shaper.curve = curve; shaper.connect(body)
    const layer = rpm => {
      const data = engineCycle(ctx.sampleRate, rpm), b = ctx.createBuffer(1, data.length, ctx.sampleRate)
      b.getChannelData(0).set(data)
      const g = gain(0, shaper)
      return { g, src: loop(b, g), rpm }
    }
    const turboGain = gain(0, all), turbo = filter('bandpass', 2500, 3, turboGain)
    loop(noise, turbo)
    const whineGain = gain(0, all), whine = ctx.createOscillator()
    whine.type = 'triangle'; whine.connect(whineGain); whine.start()
    return { ctx, noise, all, cut, tone, low: layer(LOW), high: layer(HIGH), turbo, turboGain, whine, whineGain }
  }
  // the change itself: the pull cut for a moment, a crack from the exhaust on the way up, a bark on the way down
  function change(up) {
    const { ctx, noise, cut, all } = N, t = ctx.currentTime
    cut.gain.cancelScheduledValues(t)
    cut.gain.setValueAtTime(up ? .15 : 1.5, t)
    cut.gain.setTargetAtTime(1, t + M5.shiftTime * .7, .03)
    const s = ctx.createBufferSource(), fl = ctx.createBiquadFilter(), g = ctx.createGain()
    s.buffer = noise; fl.type = 'lowpass'; fl.frequency.value = up ? 900 : 500
    g.gain.setValueAtTime(up ? 1.1 : .5, t + .04); g.gain.exponentialRampToValueAtTime(.001, t + .16)
    s.connect(fl).connect(g).connect(all)
    s.start(t + .04, Math.random()); s.stop(t + .18)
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
      if (!on) { on = true; shifts = box.shifts; f = 0 }
      if (box.shifts !== shifts) { shifts = box.shifts; change(box.up) }
      f += ((gas ? 1 : 0) - f) * .2
      const set = (p, v) => p.setTargetAtTime(v, t, .03)
      const mix = Math.min(1, Math.max(0, (rpm - 2000) / 2400)), revs = rpm / M5.redline
      for (const [l, share] of [[N.low, Math.cos(mix * Math.PI / 2)], [N.high, Math.sin(mix * Math.PI / 2)]]) {
        set(l.src.playbackRate, rpm / l.rpm); set(l.g.gain, share)
      }
      set(N.tone.frequency, 350 + rpm * .25 + f * 2200)
      set(N.all.gain, .2 + .22 * f + .12 * revs)
      set(N.turbo.frequency, 1800 + 3500 * revs); set(N.turboGain.gain, .12 * f * revs * revs)
      const speed = Math.abs(car.v) / 63
      set(N.whine.frequency, 220 + 1800 * speed); set(N.whineGain.gain, .025 * f * Math.max(0, 1 - speed * 3))
    },
  }
}
