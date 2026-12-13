import { test, expect } from 'bun:test'
import { turnsOf, blinkSide } from '../src/world/blinker.js'

// a path from points (one unit apart, as the routes are), with ids per point
const path = (pts, ids) => {
  const n = pts.length, P = { n, x: new Float32Array(n), z: new Float32Array(n), s: new Float32Array(n), ids }
  pts.forEach(([x, z], i) => { P.x[i] = x; P.z[i] = z; if (i) P.s[i] = P.s[i - 1] + Math.hypot(x - pts[i - 1][0], z - pts[i - 1][1]) })
  return P
}
// along +x for 40, a quarter turn of radius r, then 40 on: toward +z (right, sd 1) or -z (left, sd -1)
const corner = (sd, r = 6) => {
  const pts = []
  for (let x = 0; x < 40; x++) pts.push([x, 0])
  for (let k = 0; k <= 10; k++) { const a = k / 10 * Math.PI / 2; pts.push([40 + r * Math.sin(a), sd * r * (1 - Math.cos(a))]) }
  for (let d = 1; d <= 40; d++) pts.push([40 + r, sd * (r + d)])
  return path(pts)
}

test('a right turn: the right indicator from before it to just past it, and none on the straights', () => {
  const P = corner(1), T = turnsOf(P)
  expect(T.length).toBe(1)
  expect(T[0][2]).toBe(1)
  expect(blinkSide(T, 30, 1)).toBe(1) // coming up to it
  expect(blinkSide(T, 2, 1)).toBe(0) // far before
  expect(blinkSide(T, P.s[P.n - 1] - 5, 1)).toBe(0) // well past
})

test('a left turn shows left, and the same corner driven back the other way is a right turn', () => {
  const P = corner(-1), T = turnsOf(P)
  expect(T.length).toBe(1)
  expect(blinkSide(T, 30, 1)).toBe(-1)
  // driving back (dir -1), coming from the far end: before the corner is the higher s
  expect(blinkSide(T, 60, -1)).toBe(1)
  expect(blinkSide(T, 30, -1)).toBe(0) // past it, going back
})

test('a long gentle curve is no turn', () => {
  const pts = []
  for (let k = 0; k <= 160; k++) { const a = k / 160 * Math.PI / 2; pts.push([100 * Math.sin(a), 100 * (1 - Math.cos(a))]) }
  expect(turnsOf(path(pts))).toEqual([])
})

test('a roundabout: no left indicator round the ring, the right one on the way out, either way along the path', () => {
  const pts = [], ids = []
  for (let x = 0; x < 30; x++) { pts.push([x, 0]); ids.push('r1') }
  // three quarters round a ring of radius 8, anticlockwise seen from above with +z down the screen (a left curve)
  for (let k = 0; k <= 24; k++) { const a = k / 24 * 1.5 * Math.PI; pts.push([30 + 8 * Math.sin(a), -8 * (1 - Math.cos(a))]); ids.push('ring') }
  const [ex, ez] = pts.at(-1)
  for (let d = 1; d <= 30; d++) { pts.push([ex, ez - d]); ids.push('r2') }
  const P = path(pts, ids), T = turnsOf(P), exit = P.s[30 + 25]
  // in the middle of the ring: nothing
  expect(blinkSide(T, P.s[42], 1)).toBe(0)
  // just before the exit, going forward: right
  expect(blinkSide(T, exit - 3, 1)).toBe(1)
  // going back along the path, its exit is where the forward way went in
  expect(blinkSide(T, P.s[29] + 3, -1)).toBe(1)
  expect(blinkSide(T, exit - 3, -1)).toBe(0)
})

// a straight way, 300 long: a ramp (100), the E18 (100) and a ramp off it again (100)
const viaE18 = key => {
  const pts = Array.from({ length: 301 }, (_, x) => [x, 0]), tags = pts.map((_, x) => x >= 100 && x < 200 ? 'e18' : '')
  return Object.assign(path(pts), { [key]: tags })
}
test('onto the E18 left, off it right (both the fleets\' P.ids and a car\'s P.tag), each the way it is driven', () => {
  for (const key of ['ids', 'tag']) {
    const T = turnsOf(viaE18(key))
    // (along: on at 100, left from MERGE_LEAD before; off at 200, right from EXIT_LEAD before)
    expect(blinkSide(T, 70, 1)).toBe(-1)
    expect(blinkSide(T, 50, 1)).toBe(0)
    expect(blinkSide(T, 140, 1)).toBe(1)
    expect(blinkSide(T, 120, 1)).toBe(0)
    // (back along it: on at 200, off at 100)
    expect(blinkSide(T, 230, -1)).toBe(-1)
    expect(blinkSide(T, 160, -1)).toBe(1)
    expect(blinkSide(T, 260, -1)).toBe(0)
  }
})
