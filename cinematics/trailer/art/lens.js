// Camera tricks shared by the dream reels. Every move is a pure function of the shot's progress or the clock,
// so the review tools can seek into the middle of one.
import { V, E, PI, sin, cos, mix, shot } from './workshop.js'

const rad = PI / 180

// Dolly zoom. The subject keeps its size in frame while the room behind it stretches or folds up.
// `width` is how many metres of the subject's plane fill the picture vertically.
export function vertigo(cam, target, direction, near, far, width, k, roll = 0) {
  const d = mix(near, far, k)
  const way = V(...direction).normalize()
  const eye = target.map((v, i) => v + way.getComponent(i) * d)
  shot(cam, eye, target, (2 * Math.atan(width / (2 * d))) / rad, roll, d)
}

// Blend two framings in one take. Each is [eye, target, fov, roll].
export function glide(cam, a, b, k, focus) {
  const lerp = (p, q) => p.map((v, i) => mix(v, q[i], k))
  shot(cam, lerp(a[0], b[0]), lerp(a[1], b[1]), mix(a[2], b[2], k), mix(a[3] ?? 0, b[3] ?? 0, k), focus)
}

// Pull focus between two distances without moving the frame.
export const rack = (near, far, k) => 1 / mix(1 / near, 1 / far, k)

// A camera that breathes. Three slow sines that never line up, far below handheld shake.
export function breathe(cam, t, amount = 1) {
  cam.position.x += 0.013 * amount * sin(t * 0.83)
  cam.position.y += 0.017 * amount * sin(t * 0.61 + 1.3)
  cam.rotateZ(0.006 * amount * sin(t * 0.47 + 0.4))
}

// Whip pan at the head or the tail of a shot. Two shots whipping the same way cut together as one move.
export function whip(cam, u, seconds, { enter = 0, leave = 0, length = 0.29 } = {}) {
  const left = seconds * (1 - u),
    since = seconds * u
  if (enter) cam.rotateY(enter * (1 - E(since, 0, length)) ** 2)
  if (leave) cam.rotateY(-leave * (1 - E(left, 0, length)) ** 2)
}

// Orbit a target at a fixed height. Angles in turns.
export function orbit(cam, target, radius, height, turn, fov, roll = 0) {
  const a = turn * 2 * PI
  shot(cam, [target[0] + radius * sin(a), height, target[2] + radius * cos(a)], target, fov, roll)
}

// Crane straight down, then settle on the horizon.
export function crane(cam, top, bottom, target, k, fov) {
  const y = mix(top, bottom, k)
  shot(cam, [target[0], y, target[2] + mix(0.4, 14, k)], target, fov)
}

// The horizon rolls over slowly. Half a turn puts the sky under the floor.
export const capsize = (u, a, b) => PI * E(u, a, b)
