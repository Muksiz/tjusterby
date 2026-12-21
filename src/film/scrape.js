// The 745's bumper catching the gravel road in the intro film (src/film/main.js, where rideOf finds the spots): a dull
// clunk as it touches and a gritty scrape of stones under it while it drags, synthesised. scrapeSamples is pure (no Web
// Audio: tests/film.test.js); scrape plays it on the film's audio bus.

// a scrape `dur` seconds long at `rate` samples a second, with `rnd` for the grit: { data: Float32Array }, its peak .9
export function scrapeSamples(rate, dur, rnd = Math.random) {
  const n = Math.max(1, Math.floor(rate * dur)), out = new Float32Array(n)
  // (one-pole filters' coefficients for a cut-off in Hz)
  const pole = hz => Math.exp(-2 * Math.PI * hz / rate)
  const lpHi = pole(2600), lpLo = pole(500), lpThud = pole(240)
  let a = 0, b = 0, c = 0, grain = 0, peak = 1e-9
  // the stones: grains of grit at random, most of them small, now and then a bigger one
  const perSample = 320 / rate, grainFall = Math.exp(-1 / (rate * .004))
  for (let i = 0; i < n; i++) {
    const t = i / rate, u = i / n
    const noise = rnd() * 2 - 1
    if (rnd() < perSample) grain = Math.max(grain, .25 + rnd() ** 3 * .75)
    grain *= grainFall
    // (the grit: the noise between 500 Hz and 2.6 kHz, in grains, under the scrape's swell and fade)
    a = lpHi * a + (1 - lpHi) * noise; b = lpLo * b + (1 - lpLo) * noise
    const swell = Math.min(1, t / .015) * (u > .7 ? (1 - u) / .3 : 1)
    const grit = (a - b) * (.35 + grain) * swell * 2.2
    // the clunk: a low knock as the bumper meets the road, some of it the body's ring
    c = lpThud * c + (1 - lpThud) * noise
    const thud = (Math.sin(2 * Math.PI * 82 * t) * .9 + Math.sin(2 * Math.PI * 147 * t) * .35) * Math.exp(-t / .045) + c * 6 * Math.exp(-t / .03)
    out[i] = grit + thud
    peak = Math.max(peak, Math.abs(out[i]))
  }
  for (let i = 0; i < n; i++) out[i] *= .9 / peak
  return { data: out }
}

// play a scrape on the film's audio (A: sound.js engineAudio, { ctx, out }): dur seconds, at `level` (0–1)
export function scrape(A, dur, level) {
  const { ctx } = A, d = Math.min(1.2, Math.max(.15, dur))
  const buf = ctx.createBuffer(1, Math.floor(ctx.sampleRate * d), ctx.sampleRate)
  buf.copyToChannel(scrapeSamples(ctx.sampleRate, d).data, 0)
  const src = ctx.createBufferSource(), g = ctx.createGain()
  src.buffer = buf; g.gain.value = .5 * Math.max(0, Math.min(1, level))
  src.connect(g).connect(A.out)
  src.start()
}
