// An engine at few revs, made here and not recorded: every cylinder's stroke by itself, each a little unlike the others, so that it
// ticks over and pulls with the notes above the hum too. The player's cars have it under their recordings, whose lowest loops are
// nearly all below what a small speaker plays (enginesound.js); the cars that pass have nothing else (trafficsound.js).
// The sums are pure: samples in, samples out.

// the revs a loop turns at as it is, played at its own pace
export const LOOP_RPM = 1500
const CYCLES = 14 // (a cycle: two turns, in which each cylinder fires once)

// rate: samples a second; cylinders; body: how low its exhaust sounds (1: a car's, less: a truck's); rnd. A loop without a seam
export function motorLoop(rate, { cylinders = 4, body = 1, rnd = Math.random } = {}) {
  const cycle = 120 / LOOP_RPM, n = Math.round(rate * cycle * CYCLES), out = new Float32Array(n), long = Math.round(rate * .045 / Math.sqrt(body))
  const each = Array.from({ length: cylinders }, () => ({ k: .82 + .36 * rnd(), late: (rnd() - .5) * .05 }))
  // (what a stroke rings with: Hz, how loud, how long)
  const ring = [[92, 1, .011], [187, .72, .0085], [338, .42, .006], [610, .2, .004]].map(([f, a, d]) => [2 * Math.PI * f * body, a, d / Math.sqrt(body)])
  for (let c = 0; c < CYCLES; c++) for (let i = 0; i < cylinders; i++) {
    const { k, late } = each[i], at = Math.round((c + (i + late + (rnd() - .5) * .025) / cylinders) * cycle * rate), a = k * (.92 + .16 * rnd())
    let hiss = 0
    for (let s = 0; s < long; s++) {
      const t = s / rate, up = Math.min(1, t / .0009)
      let v = 0
      for (const [w, g, d] of ring) v += g * Math.sin(w * t) * Math.exp(-t / d)
      hiss += (rnd() * 2 - 1 - hiss) * .35
      out[(at + s + n) % n] += a * up * (v + hiss * .5 * Math.exp(-t / .006))
    }
  }
  // (as loud as the recordings' loops: -15 dB)
  let sum = 0, mean = 0
  for (const v of out) mean += v / n
  for (const v of out) sum += (v - mean) ** 2
  const g = .178 / Math.sqrt(sum / n)
  for (let i = 0; i < n; i++) out[i] = (out[i] - mean) * g
  return out
}

const made = new Map()
// the same as a buffer to play, made once for each kind
export function motorBuffer(ctx, { cylinders = 4, body = 1 } = {}) {
  const key = `${cylinders}:${body}:${ctx.sampleRate}`
  if (!made.has(key)) {
    const loop = motorLoop(ctx.sampleRate, { cylinders, body }), b = ctx.createBuffer(1, loop.length, ctx.sampleRate)
    b.getChannelData(0).set(loop); made.set(key, b)
  }
  return made.get(key)
}

// The revs of a car that passes at v (map units a second), and its gear: up at the end of one, down a little under where it came in.
// A truck turns slower and has them closer
const CAR_GEARS = [4.2, 8, 12.5, 18, 60], TRUCK_GEARS = [2.4, 4.4, 7, 10, 13.5, 17, 60]
export function passingRevs(v, gear, heavy) {
  const G = heavy ? TRUCK_GEARS : CAR_GEARS
  let g = Math.min(gear, G.length - 1)
  while (v > G[g]) g++
  while (g > 0 && v < G[g - 1] * .82) g--
  const [idle, top] = heavy ? [560, 1650] : [820, 2850]
  return { gear: g, rpm: Math.max(idle, Math.min(top * 1.15, top * v / Math.min(G[g], 26))) }
}
