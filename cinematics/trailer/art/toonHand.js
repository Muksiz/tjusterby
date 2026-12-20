// A cartoon hand: a soft mitt of a palm, three thick fingers and a thumb. Wrist to fingertips is +X, the back of the
// hand +Y, like intro/gfx/hand.js, which it replaces for everybody in the trailer without gloves.
import * as T from 'three'

// Where the middle of a held bar lies in the hand, along Z: the fingers close round it here.
export const GRIP = new T.Vector3(0.03, -0.043, 0)
const FINGER = 0.0145,
  BEND = 0.0345

export function toonHand(skin, side, pose = 'grip') {
  const hand = new T.Group()
  hand.name = 'hand'
  hand.scale.z = side
  const add = (g, x, y, z) => {
    const m = new T.Mesh(g, skin)
    m.position.set(x, y, z)
    m.castShadow = m.receiveShadow = true
    hand.add(m)
    return m
  }
  const ball = (x, y, z, a, b = a, c = a) => add(new T.SphereGeometry(1, 24, 18), x, y, z).scale.set(a, b, c)
  // a fat tube through the points, round at both ends
  const sausage = (r, ...points) => {
    const line = points.map((q) => new T.Vector3(...q))
    add(new T.TubeGeometry(new T.CatmullRomCurve3(line), 20, r, 14), 0, 0, 0)
    for (const q of [line[0], line.at(-1)]) ball(q.x, q.y, q.z, r)
  }
  // round the bar, from angle a to b
  const hook = (r, z0, z1, a, b) =>
    sausage(
      r,
      ...Array.from({ length: 7 }, (_, i) => {
        const k = i / 6,
          q = a + (b - a) * k
        return [GRIP.x + BEND * Math.cos(q), GRIP.y + BEND * Math.sin(q), z0 + (z1 - z0) * k]
      }),
    )
  const rows = [-0.029, 0, 0.029]
  if (pose === 'grip') {
    ball(-0.008, 0.004, 0, 0.044, 0.025, 0.046)
    for (const z of rows) hook(FINGER, z, z, 1.9, -1.75)
    hook(0.0155, 0.03, 0.05, 2.5, 4.1)
  } else if (pose === 'gesture') {
    // a fist, and the one in the middle
    ball(0.004, 0, 0, 0.047, 0.034, 0.047)
    for (const z of [rows[0], rows[2]]) sausage(0.0165, [0.03, 0.01, z], [0.05, -0.006, z], [0.036, -0.028, z], [0.016, -0.03, z])
    sausage(0.0165, [0.03, 0.004, 0], [0.075, 0.006, 0], [0.118, 0.002, 0])
    sausage(0.0155, [-0.004, -0.018, 0.04], [0.026, -0.034, 0.034], [0.042, -0.04, 0.006])
  } else {
    ball(0, 0, 0, 0.046, 0.026, 0.045)
    rows.forEach((z, i) => sausage(FINGER, [0.03, 0.002, z], [0.066, 0, z * 1.25], [0.094 - 0.008 * Math.abs(i - 1), -0.014, z * 1.35]))
    sausage(0.0155, [-0.004, -0.006, 0.034], [0.024, -0.012, 0.062], [0.05, -0.016, 0.068])
  }
  return { hand, thumb: new T.Group() }
}
