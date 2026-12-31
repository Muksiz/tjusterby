// The cars and trucks that pass (world/trafficear.js): a voice for each slot, of the tyres' wash on the road, its rumble and the engine under
// it, louder and brighter the nearer and faster, its pitch falling as it passes. Made the first time one is heard and kept: a voice only
// ever glides, down before it goes over to another vehicle.
const GLIDE = .1, OFF = .18

export function createTrafficSound({ ctx, out, noise, brown }) {
  const gain = (v = 0) => { const g = ctx.createGain(); g.gain.value = v; return g }
  const filter = (type, f, q = .7) => { const l = ctx.createBiquadFilter(); l.type = type; l.frequency.value = f; l.Q.value = q; return l }
  const loop = buf => { const s = ctx.createBufferSource(); s.buffer = buf; s.loop = true; s.start(0, Math.random() * 6); return s }
  const to = (param, v, tc = GLIDE) => param.setTargetAtTime(v, ctx.currentTime, tc)
  function voice() {
    const g = gain(), air = filter('lowpass', 2000, .4), pan = ctx.createStereoPanner ? ctx.createStereoPanner() : null
    air.connect(g); if (pan) g.connect(pan).connect(out); else g.connect(out)
    // the tyres' hiss, the road's rumble, and the engine: a dull saw and its octave
    const hiss = loop(noise), hissF = filter('bandpass', 900, .55), hissG = gain(), low = loop(brown), lowG = gain()
    hiss.connect(hissF).connect(hissG).connect(air); low.connect(filter('lowpass', 240)).connect(lowG).connect(air)
    const a = ctx.createOscillator(), b = ctx.createOscillator(), engF = filter('lowpass', 260, .8), engG = gain()
    a.type = 'sawtooth'; b.type = 'triangle'; a.start(); b.start(); a.connect(engF); b.connect(engF); engF.connect(engG).connect(air)
    // (each a little different)
    return { g, air, pan, hiss, hissF, hissG, low, lowG, a, b, engF, engG, tune: .88 + Math.random() * .24, ref: null, free: 0 }
  }
  const voices = []
  return {
    // slots: trafficear.js hear's; k: how much of it comes through (inside a car, less)
    update(slots, k = 1) {
      const t = ctx.currentTime
      slots.forEach((s, i) => {
        const v = voices[i] ??= s.ref ? voice() : undefined
        if (!v) return
        if (v.ref !== s.ref) {
          if (v.ref) { to(v.g.gain, 0, .06); v.free = t + OFF; v.ref = null }
          if (!s.ref || t < v.free) return
          v.ref = s.ref; v.tune = .88 + Math.random() * .24
        }
        if (!s.ref) return
        const fast = Math.min(1, s.v / 18), rpm = s.heavy ? 30 + 24 * fast : 46 + 60 * ((s.v / 7) % 1 * .5 + fast * .5), f = rpm * v.tune * s.rate
        to(v.g.gain, s.gain * k)
        if (v.pan) to(v.pan.pan, s.pan)
        // (the high notes are lost on the way)
        to(v.air.frequency, 700 + 7000 / (1 + (s.d / 22) ** 1.4))
        to(v.hissG.gain, (.05 + .62 * fast) * (s.heavy ? 1.15 : 1)); to(v.hissF.frequency, (620 + 620 * fast) * s.rate); to(v.hiss.playbackRate, s.rate)
        to(v.lowG.gain, .1 + .75 * fast)
        to(v.a.frequency, f); to(v.b.frequency, f * 2)
        to(v.engF.frequency, (s.heavy ? 170 : 210) + 260 * fast); to(v.engG.gain, s.heavy ? .3 : .13)
      })
    },
    // all of them down (a level with sounds of its own, the map gone)
    quiet() { for (const v of voices) if (v) { to(v.g.gain, 0, .2); v.free = ctx.currentTime + OFF; v.ref = null } },
    get size() { return voices.filter(Boolean).length },
  }
}
