// Jumping (Space) and crouching (C) on foot, the same wherever the game is walked in first person: on the map, in Lovisa,
// in the house, the simhall and the old prologue. No DOM, no three.js (tests/legs.test.js).
//
// createLegs(): { h (how high the feet are over the floor), v (speed up), up (in the air), duck (0 standing, 1 crouched),
// landed (true the frame the feet are back) }. legsStep(b, input, dt, spec): one frame; input { jump, crouch }: the keys
// held. One jump a press. Returns how far the eyes are from where they stand (above 0 up).
// The numbers are in metres; the map's unit is longer, and has its own (walk.js)
export const LEGS = { jump: 3.1, gravity: 9.8, low: .68, slow: .5 }
export const createLegs = () => ({ h: 0, v: 0, up: false, duck: 0, landed: false, ready: true })

export function legsStep(b, input, dt, spec = LEGS) {
  b.landed = false
  if (!input.jump) b.ready = true
  if (dt > 0) {
    b.duck += ((input.crouch ? 1 : 0) - b.duck) * (1 - Math.exp(-11 * dt))
    if (b.duck < 1e-3 && !input.crouch) b.duck = 0
    if (input.jump && b.ready && !b.up) { b.up = true; b.ready = false; b.v = spec.jump }
    if (b.up) {
      // (exact for a steady pull, so the jump is as high at 30 frames a second as at 144)
      b.h += b.v * dt - spec.gravity * dt * dt / 2
      b.v -= spec.gravity * dt
      if (b.h <= 0 && b.v < 0) { b.h = b.v = 0; b.up = false; b.landed = true }
    }
  }
  return b.h - b.duck * spec.low
}

// the floor under somebody in the air rose by dy (a kerb, a step, a slope; below 0 it fell): the feet stay where they are
export function legsFloor(b, dy) {
  if (!b.up) return
  b.h -= dy
  if (b.h <= 0) { b.h = b.v = 0; b.up = false; b.landed = true }
}
// the pace's share left with the knees bent
export const legsPace = (b, spec = LEGS) => 1 - b.duck * (1 - spec.slow)
