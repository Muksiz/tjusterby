// The cars and trucks that pass (world/trafficear.js): a voice for each slot, of its engine (motorloop.js), the tyres' wash on the road and
// the rumble under it, louder and brighter the nearer, its pitch falling as it passes. Slow, it is the engine one hears; fast, the
// tyres. Made the first time one is heard and kept: a voice only ever glides, down before it goes over to another vehicle.
import { LOOP_RPM, motorBuffer, passingRevs } from './motorloop.js'

const GLIDE = .1, OFF = .18

export function createTrafficSound({ ctx, out, noise, brown }) {
  const gain = (v = 0) => { const g = ctx.createGain(); g.gain.value = v; return g }
  const filter = (type, f, q = .7) => { const l = ctx.createBiquadFilter(); l.type = type; l.frequency.value = f; l.Q.value = q; return l }
  const loop = buf => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(0, Math.random()); return s }
  const to = (param, v, tc = GLIDE) => param.setTargetAtTime(v, ctx.currentTime, tc)
  function voice() {
    const g = gain(), air = filter('lowpass', 2000, .4), pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null
    air.connect(g); if (pan) g.connect(pan).connect(out); else g.connect(out)
    const hiss = loop(noise), hissF = filter('bandpass', 900, .55), hissG = gain(), low = loop(brown), lowG = gain()
    hiss.connect(hissF).connect(hissG).connect(air); low.connect(filter('lowpass', 240)).connect(lowG).connect(air)
    // (a car's engine and a truck's, one of them silent)
    const engF = filter('lowpass', 900, .5), engs = [motorBuffer(ctx), motorBuffer(ctx, { cylinders: 6, body: .55 })].map(b => { const s = loop(b), k = gain(); s.connect(k).connect(engF); return { s, k } })
    engF.connect(air)
    return { g, air, pan, hiss, hissF, hissG, lowG, engF, engs, tune: 1, ref: null, free: 0, gear: 0, v: 0, push: 0 }
  }
  const voices = []
  return {
    // slots: trafficear.js hear's; k: how much of it comes through
    update(slots, k = 1) {
      const t = ctx.currentTime
      slots.forEach((s, i) => {
        const v = voices[i] ??= s.ref ? voice() : undefined
        if (!v) return
        if (v.ref !== s.ref) {
          if (v.ref) { to(v.g.gain, 0, .06); v.free = t + OFF; v.ref = null }
          if (!s.ref || t < v.free) return
          // (each a little different)
          v.ref = s.ref; v.tune = .88 + Math.random() * .24; v.gear = 0; v.v = s.v; v.push = 0
        }
        if (!s.ref) return
        const fast = Math.min(1, s.v / 18), { gear, rpm } = passingRevs(s.v, v.gear, s.heavy)
        // (it pulls while it gains speed)
        v.push += (Math.max(0, Math.min(1, (s.v - v.v) * 2.5)) - v.push) * .25; v.v = s.v; v.gear = gear
        to(v.g.gain, s.gain * k)
        if (v.pan) to(v.pan.pan, s.pan)
        // (the high notes are lost on the way)
        to(v.air.frequency, 700 + 7000 / (1 + (s.d / 22) ** 1.4))
        to(v.hissG.gain, .62 * fast ** 1.6 * (s.heavy ? 1.15 : 1)); to(v.hissF.frequency, (620 + 620 * fast) * s.rate); to(v.hiss.playbackRate, s.rate)
        to(v.lowG.gain, .7 * fast ** 1.4)
        v.engs.forEach((e, j) => { to(e.k.gain, j === +!!s.heavy ? (s.heavy ? 1.5 : 1.1) * (.75 + .6 * v.push) : 0); to(e.s.playbackRate, rpm / LOOP_RPM * v.tune * s.rate, .14) })
        to(v.engF.frequency, 700 + 500 * v.push + 700 * fast)
      })
    },
    // all of them down (a level with sounds of its own, the map gone)
    quiet() { for (const v of voices) if (v) { to(v.g.gain, 0, .2); v.free = ctx.currentTime + OFF; v.ref = null } },
    get size() { return voices.filter(Boolean).length },
  }
}
