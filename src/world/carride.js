// Up on a vehicle on foot: what a jump takes, how high it is where one stands, and how one glides off a moving one. Shared
// by the map (walk.js) and the refinery (oil/oilwalk.js, through oilworld.js). The heights are measured from the models
// (vehicletops.js) or written down (oil/oildrive.js, oil/oiltrucks.js). No DOM, no three.js (tests/carjump.test.js).
//
// A vehicle's tops: { y: [heights over its ground, from its back to its front], back, front: where the first begins and the
// last ends along it, its nose at + }. rise: how much it leans, up a unit ahead.

// reach: how far over the feet of somebody in the air a bonnet or roof may be and still be got up on (a plain jump takes a
// bonnet, a crouch-jump a roof); kerb: the same standing on the ground; aboard: from one part of a vehicle on to the next (up
// the windscreen); ledge: how far outside its side one still stands
export const UP = { reach: .5, kerb: .3, aboard: .55, ledge: .1 }
// carry: how much of a moving vehicle's speed one gets from it (never all: it goes on from under one); hold, stop, air: how
// fast one takes it up, loses it on the ground and in the air (1/s); foot: how little one's own steps do on it, by its speed;
// still: slower than this it stands
const GLIDE = { carry: .45, hold: 6, stop: 9, air: .4, foot: .35, still: .05 }

const clamp = (v, a, b) => v < a ? a : v > b ? b : v

// how high a vehicle is u along it from its middle, over its ground
export function topAt(T, u, rise = 0) {
  const n = T.y.length, s = clamp((u - T.back) / (T.front - T.back) * n - .5, 0, n - 1), i = Math.min(n - 2, Math.floor(s))
  return (n < 2 ? T.y[0] : T.y[i] + (T.y[i + 1] - T.y[i]) * (s - i)) + u * rise
}

// tops out of a side view, [[along, height]...] from the back to the front, sampled n times
export function sideTops(side, n = 28) {
  const back = side[0][0], front = side.at(-1)[0]
  return { back, front, y: Array.from({ length: n }, (_, i) => {
    const u = back + (i + .5) / n * (front - back), k = Math.max(1, side.findIndex(p => p[0] >= u)), [a, ya] = side[k - 1], [b, yb] = side[k]
    return ya + (yb - ya) * (u - a) / (b - a)
  }) }
}

// One frame of gliding: me.gx, me.gz is what one has of a vehicle's speed. on: standing on one that goes (vx, vz); up: in the air.
// Returns how much of one's own pace is left.
export function glideStep(me, on, vx, vz, up, dt) {
  const v = on ? Math.hypot(vx, vz) : 0, k = 1 - Math.exp(-dt * (on ? GLIDE.hold : up ? GLIDE.air : GLIDE.stop))
  me.gx ??= 0; me.gz ??= 0
  if (!on && !me.gx && !me.gz) return 1
  const c = v > GLIDE.still ? GLIDE.carry : 0
  me.gx += (vx * c - me.gx) * k; me.gz += (vz * c - me.gz) * k
  if (!c && Math.abs(me.gx) + Math.abs(me.gz) < GLIDE.still) me.gx = me.gz = 0
  return 1 / (1 + v * GLIDE.foot)
}
