// Jumping (Space) and crouching (C) on foot, the same wherever the game is walked in first person: on the map, in Lovisa,
// in the house, the simhall and the old prologue. Valve Source-style crouch jumping: crouching in mid-air tucks the feet
// up by `low` (faster than the eye eases down, keeping horizontal takeoff speed) so the walker clears higher ledges and
// lands crouched. No DOM, no three.js (tests/legs.test.js).
//
// createLegs(): { h (how high the feet are over the floor), v (speed up), arc (ballistic height before tuck), up (in the
// air), duck (0 standing, 1 crouched), tuck (airborne leg tuck, 0..1), duck0 (duck at takeoff), airPace (takeoff pace),
// landed (true the frame the feet are back), ground (seconds since landing), hop (bunnyhop bonus on the pace, 0..HOP.max) }.
// legsStep(b, input, dt, spec): one frame; input { jump, crouch, f, s }: the keys held (f, s: moving forward, sideways).
// Holding jump launches again after landing. Returns how far the eyes are from where they stand (above 0 up).
// The numbers are in metres; the map's unit is longer, and has its own (walk.js)
export const LEGS = { jump: 3.1, gravity: 9.8, low: .68, slow: .5 }
// where things are there to be jumped up on and over (the house, the refinery, the simhall): a table takes a jump, what is chest high
// (a railing, a barrel on its pallet) a crouch in mid-air
export const HIGH_LEGS = { ...LEGS, jump: 3.8 }
// Bunnyhopping: a jump taken within `chain` seconds of landing while moving adds `step` to the pace, up to `max` (a slight
// speedup, nothing like Quake's); once on the ground longer than that, the bonus fades at `fade` a second
export const HOP = { step: .04, max: .16, chain: .15, fade: 5 }
export const createLegs = () => ({ h: 0, v: 0, arc: 0, up: false, duck: 0, tuck: 0, duck0: 0, airPace: 1, landed: false, ground: Infinity, hop: 0 })

export function legsStep(b, input, dt, spec = LEGS) {
  b.landed = false
  if (dt > 0) {
    if (input.jump && !b.up) {
      if (b.ground <= HOP.chain && (input.f || input.s)) b.hop = Math.min(HOP.max, b.hop + HOP.step)
      b.up = true; b.v = spec.jump
      b.arc = 0; b.duck0 = b.duck; b.tuck = b.duck
      b.airPace = 1 - b.duck * (1 - spec.slow)
    }
    const want = input.crouch ? 1 : 0
    b.duck += (want - b.duck) * (1 - Math.exp(-11 * dt))
    if (b.duck < 1e-3 && !want) b.duck = 0
    if (b.up) {
      b.tuck += (want - b.tuck) * (1 - Math.exp(-28 * dt))
      if (b.tuck < 1e-3 && !want) b.tuck = 0
      // (exact for a steady pull, so the jump is as high at 30 frames a second as at 144)
      b.arc += b.v * dt - spec.gravity * dt * dt / 2
      b.v -= spec.gravity * dt
      b.h = b.arc + (b.tuck - b.duck0) * spec.low
      if (b.h <= 0) {
        if (b.v <= 0) {
          b.h = b.arc = b.v = b.tuck = b.duck0 = 0
          b.up = false; b.landed = true; b.ground = 0
        } else {
          // (uncrouching right after a crouched takeoff: legs push off the floor, never below it)
          b.arc -= b.h; b.h = 0
          if (b.tuck < b.duck0) b.duck0 = b.tuck
        }
      }
    } else {
      b.tuck = b.duck
      if (!b.landed) b.ground += dt
      if (b.ground > HOP.chain && b.hop > 0) { b.hop *= Math.exp(-HOP.fade * dt); if (b.hop < 1e-3) b.hop = 0 }
    }
  }
  return b.h - b.duck * spec.low
}

// the floor under somebody in the air rose by dy (a kerb, a step, a slope; below 0 it fell): the feet stay where they are
export function legsFloor(b, dy) {
  if (!b.up) return
  b.arc -= dy
  b.h -= dy
  if (b.h <= 0) { b.h = b.arc = b.v = b.tuck = b.duck0 = 0; b.up = false; b.landed = true; b.ground = 0 }
}
// walked off an edge: in the air from where the feet are, without a jump
export function legsFall(b, spec = LEGS) {
  Object.assign(b, { up: true, v: 0, arc: 0, h: 0, tuck: b.duck, duck0: b.duck, airPace: 1 - b.duck * (1 - spec.slow) })
}
// the pace's share left with the knees bent (kept from takeoff while airborne so crouch-jumping doesn't brake mid-air),
// times the bunnyhop bonus
export const legsPace = (b, spec = LEGS) => (b.up ? b.airPace : 1 - b.duck * (1 - spec.slow)) * (1 + (b.hop ?? 0))
