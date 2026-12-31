// How a car's tyres hold it and let go (walk.js driveStep; no DOM, no three.js). The car is a body with a speed ahead, a
// speed sideways and a rate of turning, held by an axle at each end. Each axle's tyres push sideways by how far they point
// away from the way they move (the slip angle): more and more up to PEAK, then less, so a car that lets go keeps sliding
// until it has turned back in line or lost its speed. Nothing here is steered by a wish for a slide: the tail comes out
// because the rear tyres are asked for more than they have (power, the handbrake, braking into a bend), and is caught by
// steering against it.
//
// Signs: angles and turning are above 0 to the left. car.beta: the way it moves, from its nose; car.turning: how fast it
// turns (rad/s); car.slip: how far the tail is out (above 0: the nose points left of the way the rear wheels go).
const clamp = (v, a, b) => Math.min(b, Math.max(a, v))
const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t) }

// peak: the slip angle a tyre holds best at, on asphalt and on what is loose or frozen (it lets go later and softer there);
// left: what is left of its grip when it slides far, there and there
export const TYRE = { peak: [.12, .2], left: [.5, .72], front: .74 }
// the sideways push of a tyre at slip angle a, -1 to 1
export function bite(a, peak, left) {
  const x = Math.abs(a) / peak, f = x < 1 ? x * (1.5 - .5 * x * x) : left + (1 - left) / (1 + ((x - 1) / 1.4) ** 2)
  return a < 0 ? -f : f
}
// under this speed the wheels roll where they point (units a second); over the other the tyres' sums are all there is
const ROLL = 3, FREE = 6.5
// how fast the driven wheels turn past the road when they spin all they can (units a second)
const SPIN = 9
// how much of its grip a spinning wheel pushes with
const SPUN = .86
// how far the weight moves between the axles for each unit/s² of pull or braking
const SHIFT = .02

// how much the front wheels turn by themselves into the way the car goes, as they do on their castor when the driver lets
// the wheel run: the angle, from how far the tail is out
export const castor = slip => { const s = Math.abs(slip); return s < .1 ? 0 : -Math.sign(slip) * Math.min(.68, (s - .1) * .93) }

// One step. C: the car's figures (walk.js CAR). grip: the most the tyres hold it (units/s²). a: the pull along its nose.
// hand: the rear wheels locked. spin: 0 to 1, how much the driven wheels spin. dsc: whether stability control helps.
// front: how much better than usual the front tyres bite. loose: 0 asphalt, 1 snow or gravel. knock: turning from outside.
// push: what the engine would give the rear wheels if they held (units/s²), for when they slide.
// snap: the clutch let up on an engine at full revs, 0 to 1: the rear tyres torn loose for a moment.
// gain: the speed the engine has just given it (in car.v already, but it is given along the nose, not the way it slides)
export function tyreStep(car, C, dt, { grip, a = 0, hand = false, spin = 0, dsc = true, front = 1, loose = 0, knock = 0, gain = 0, push = 0, snap = 0 }) {
  const lf = C.wheels[0], lb = -C.wheels[1], L = lf + lb, k2 = lf * lb * 1.35
  const peak = TYRE.peak[0] + (TYRE.peak[1] - TYRE.peak[0]) * loose, left = TYRE.left[0] + (TYRE.left[1] - TYRE.left[0]) * loose
  const move = clamp(car.gSmooth * SHIFT, -.24, .12), Nf = lb / L - move, Nr = lf / L + move
  const d = car.steer, cd = Math.cos(d), sd = Math.sin(d)
  let u = (car.v - gain) * Math.cos(car.beta) + gain, w = (car.v - gain) * Math.sin(car.beta), r = car.turning, side = 0, af = 0, ar = 0
  // (rolls: one that has no tyres to lose, the truck and the bicycle)
  const n = Math.max(1, Math.ceil(dt * 240)), h = dt / n
  for (let i = 0; i < n; i++) {
    const speed = Math.hypot(u, w), free = C.rolls ? 0 : smooth(ROLL, FREE, speed)
    r += knock * h
    // ----- the tyres -----
    const yf = w + lf * r, yr = w - lb * r
    af = Math.atan2(yf * cd - u * sd, Math.abs(u * cd + yf * sd) + .5); ar = Math.atan2(yr, Math.abs(u) + .5)
    // (what pulls or brakes takes its share of the grip: at the front of a car driven there, at the rear of all)
    const share = C.quattro ? .5 : C.awd ? .3 : 0, pullF = a > 0 ? share * a : .55 * a, pullR = a > 0 ? (1 - share) * a : .3 * a
    const heldF = Math.sqrt(Math.max(.3, 1 - (pullF / (grip * Nf)) ** 2))
    // (quattro: the front wheels spin with the rear ones, and then hold sideways no better than they do: the whole car drifts)
    const loseF = C.quattro && !hand ? spin * .8 * (heldF - Math.max(.46, Math.abs(yf) / Math.hypot(yf, SPIN * spin + .01))) : 0
    const Ff = -grip * Nf * front * bite(af, peak * 1.15, Math.max(left, TYRE.front)) * (heldF - Math.max(0, loseF))
    let Fr, Fx = 0
    if (hand) {
      // (locked: it only drags, against the way it goes)
      const q = Math.hypot(u, yr) || 1, F = grip * Nr * left * .8 * Math.min(1, q / 2)
      Fr = -F * yr / q; Fx = -F * u / q
    } else {
      const held = Math.sqrt(Math.max(.25, 1 - (pullR / (grip * Nr)) ** 2)), turning = Math.abs(yr) / Math.hypot(yr, SPIN * spin + .01)
      Fr = -grip * Nr * (C.rear ?? 1) * bite(ar, peak, left) * (held + (Math.max(.4, turning) - held) * spin * (C.awd ? .8 : 1)) * (1 - .3 * snap)
      // (spinning in a slide they still push: along the nose, with what the slide leaves of them. The straight run's pull, a, is
      // what the car's times are fitted to; this takes over from it as the tail goes out)
      const wild = smooth(.1, .32, Math.abs(ar)) * (dsc ? 0 : 1)
      Fx = wild * Math.max(0, Math.min(push, grip * (C.awd ? .72 : Nr) * SPUN * Math.max(.75, 1 - turning)) - Math.max(0, a))
    }
    // (and pull the way they are turned: out of the slide)
    const Fp = C.quattro ? Fx * .5 * sd : 0
    const du = -Ff * sd * .5 + r * w + Fx, dw = Ff * cd + Fr + Fp - r * u, dr = (lf * (Ff * cd + Fp) - lb * Fr) / k2
    // ----- the wheels rolling where they point, as far as the grip will do it -----
    const rk = clamp(u * sd / cd / L, -grip / Math.max(1, speed), grip / Math.max(1, speed)), wk = lb * rk
    const near = (x, to, most) => x + clamp(to - x, -most * h, most * h), sliding = Math.abs(yr) > .9
    const u1 = u + du * h, w1 = w + dw * h, r1 = r + dr * h
    const w0 = near(w, wk, grip * (sliding ? left : .9)), r0 = near(r, rk, sliding ? grip * .3 : grip + 6)
    u = u + (u1 - u) * free; w = w0 + (w1 - w0) * free; r = r0 + (r1 - r0) * free
    // ----- stability control: turns the car back in line by its brakes, once the tail starts to go -----
    if (dsc && !hand && free) {
      const out = clamp((Math.abs(ar) / peak - .75) / .6, 0, 1), most = .92 * grip / Math.max(1, speed), aim = clamp(u * sd / cd / L, -most, most)
      const k = 1 - Math.exp(-h * 14 * out * free)
      r += (aim - r) * k; w += (lb * aim - w) * k * .5
    }
    side = r * u
  }
  const back = u < 0
  car.v = back ? -Math.hypot(u, w) : Math.hypot(u, w)
  car.beta = car.v ? Math.atan2(back ? -w : w, Math.abs(u)) : 0
  car.turning = car.v ? r : 0
  if (Math.abs(car.beta) < 1e-7) car.beta = 0
  car.slip = !car.v || C.rolls ? 0 : -Math.atan2(w - lb * r, Math.abs(u) + .5) * (back ? -1 : 1)
  // (how hard each end works: over 1 it slides)
  car.workF = Math.abs(af) / peak; car.workR = Math.abs(ar) / peak
  return side
}
