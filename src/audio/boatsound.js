// The outboard of the player's boat out on the map (world/boatride.js): two strokes put together from oscillators, the exhaust
// bubbling under water, and the water along the hull. Loaded by tycoon/main.js when the player is in the boat.
// audio(): the effects' bus while sound can play, or null (sound.js engineAudio)
export function createBoatSound(audio) {
  let on = null
  function build({ ctx, out, noise }) {
    const gain = (to, v = 0) => { const g = ctx.createGain(); g.gain.value = v; g.connect(to); return g }
    const master = gain(out), low = ctx.createBiquadFilter(), body = gain(low, .5), nodes = []
    low.type = 'lowpass'; low.frequency.value = 500; low.connect(master)
    const osc = [['sawtooth', 1, .5], ['square', .5, .28], ['triangle', 2.01, .2]].map(([type, k, v]) => { const o = ctx.createOscillator(); o.type = type; o.connect(gain(body, v)); o.start(); nodes.push(o); return { o, k } })
    const wash = ctx.createBufferSource(), band = ctx.createBiquadFilter(), water = gain(master)
    wash.buffer = noise; wash.loop = true; band.type = 'bandpass'; band.frequency.value = 700; band.Q.value = .5; wash.connect(band); band.connect(water); wash.start(); nodes.push(wash)
    return { ctx, master, low, osc, band, water, stop() { const t = ctx.currentTime; master.gain.setTargetAtTime(0, t, .12); for (const n of nodes) n.stop(t + .7) } }
  }
  return {
    // every frame; boat: the one the player is in, or null; top: its top speed
    update(boat, top) {
      const bus = boat ? audio() : null
      if (!bus) { on?.stop(); on = null; return }
      on ??= build(bus)
      const t = on.ctx.currentTime, speed = Math.min(1, Math.abs(boat.v) / top), gas = Math.abs(boat.gas), hz = 34 + 46 * speed + 26 * gas
      for (const { o, k } of on.osc) o.frequency.setTargetAtTime(hz * k, t, .08)
      on.low.frequency.setTargetAtTime(260 + 500 * gas + 420 * speed, t, .1)
      on.master.gain.setTargetAtTime(.16 + .14 * gas, t, .1)
      on.band.frequency.setTargetAtTime(500 + 900 * speed, t, .2); on.water.gain.setTargetAtTime(.9 * speed, t, .2)
    },
  }
}
