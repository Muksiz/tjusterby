// How the butterflies and the bees move about the garden at home: where each is at a time, worked out from the clock alone.
// No DOM, no three.js; assets/home/insects.js draws them.

const clamp = (v, a, b) => v < a ? a : v > b ? b : v
const ease = x => { const k = clamp(x, 0, 1); return k * k * (3 - 2 * k) }
const turn = (a, b) => Math.atan2(Math.sin(b - a), Math.cos(b - a))

// Three butterflies, each round its own spot: [x, z]
export const BUTTERFLIES = [{ at: [-2, -12.4], phase: 0 }, { at: [1.8, -14.1], phase: 1.9 }, { at: [4.5, -10.2], phase: 4.1 }]
// into out: { x, y, z, yaw, flap }: flap the wings' angle up from level (they glide now and then)
export function butterflyAt({ at: [cx, cz], phase }, clock, out = {}) {
  const t = clock * .62 + phase
  out.x = cx + Math.sin(t * 1.1) * 1.7 + Math.cos(t * .45) * .7
  out.z = cz + Math.cos(t * .95) * 1.4
  out.y = .95 + Math.sin(t * 2.4) * .26 + Math.sin(clock * 5.3 + phase) * .025
  out.yaw = Math.atan2(Math.cos(t * 1.1) * 1.87 - Math.sin(t * .45) * .315, -Math.sin(t * .95) * 1.33)
  out.flap = .35 + Math.sin(clock * 17 + phase) * (.3 + .55 * ease(.5 + 1.4 * Math.sin(clock * .9 + phase * 2)))
  return out
}

// ---------- the bees ----------
// Where they work: each keeps to the flowers near its own spot, [x, z]. Two at the carrots' marigolds, two at the
// strawberries', one at the geraniums on the back deck
export const BEES = [[1.2, -14.2], [2.6, -14.2], [-2.8, -14.6], [-1.2, -14.6], [2, -7.46]]
const FLY = 1.9, STAY = 4.2, LEG = FLY + STAY

// The flowers of each bee: up to `most` of `spots` ([x, y, z], the middle of a flower) within `reach` metres, spread out
export function beeFlowers(spots, homes = BEES, { reach = 1.3, most = 9 } = {}) {
  return homes.map(([x, z]) => {
    const near = spots.filter(p => Math.hypot(p[0] - x, p[2] - z) < reach), n = Math.min(most, near.length)
    return Array.from({ length: n }, (_, i) => near[Math.floor(i * near.length / n)])
  })
}
// Which of n flowers the k:th bee is at after its i:th flight: round all of them, each with a stride of its own, so never
// the same one twice running
const shared = (a, b) => b ? shared(b, a % b) : a
function stop(i, k, n) {
  let stride = 1 + k % Math.max(1, n - 1)
  while (shared(stride, n) > 1) stride++
  return (i * stride + k * 3) % n
}
// into out: { x, y, z, yaw, fly }: fly 1 in the air, 0 when it sits in the flower
export function beeAt(k, flowers, clock, out = {}) {
  const t = clock / LEG + k * .377 + 40, i = Math.floor(t), s = (t - i) * LEG, n = flowers.length
  const a = flowers[stop(i, k, n)], b = flowers[stop(i + 1, k, n)], from = flowers[stop(i - 1, k, n)]
  const e = ease(s / FLY), up = Math.sin(e * Math.PI), sit = clamp((s - FLY) / STAY, 0, 1), about = Math.sin(sit * Math.PI)
  // (weaving a little on the way over, then walking round in the flower)
  out.x = a[0] + (b[0] - a[0]) * e + up * Math.sin(clock * 7 + k) * .04 + about * Math.cos(s * 1.9) * .009
  out.y = a[1] + (b[1] - a[1]) * e + up * (.16 + Math.sin(clock * 4.3 + k * 2) * .03)
  out.z = a[2] + (b[2] - a[2]) * e + up * Math.cos(clock * 6.1 + k) * .04 + about * Math.sin(s * 1.9) * .009
  const was = Math.atan2(a[0] - from[0], a[2] - from[2]) + 2.6, to = Math.atan2(b[0] - a[0], b[2] - a[2])
  out.yaw = (s < FLY ? was + turn(was, to) * ease(s / .5) : to + 2.6 * ease(sit)) || 0
  out.fly = Math.max(1 - ease(s / .25), ease(s / .25) * (1 - ease((s - FLY + .15) / .2)), 0)
  if (s < .25) out.fly = ease(s / .25)
  return out
}
