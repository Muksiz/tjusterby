// What the night falling film shows, and when (README.md): the cameras, the hour and the fox at any time in it. No DOM, no three.js.
import { HOLE, START_T } from '../../src/story/drive.js'
import { NIGHT_T } from '../../src/world/daytime.js'

const { cos, sin, min, max } = Math
const clamp = v => min(1, max(0, v)), ease = v => { v = clamp(v); return v * v * (3 - 2 * v) }, mix = (a, b, k) => a + (b - a) * k

// where the player's car stands: at the end of the gravel road, its nose towards the hole in the fence and the men by it
export const PARKED = { x: HOLE.x + 5, z: HOLE.z + 14.7, h: 1.9 }

// straight up from the car; round the refinery and Eagle S; a fox going to sleep in the forest; round Tjusterby as the stars
// turn; and down to the car again. SHOTS: where each begins (s)
export const SHOTS = { car: 0, plant: 8, fox: 23, village: 31, back: 43.5 }, FILM = 48.5
export const FOX = { x: 742, z: 1752 }
export const PLANT = { x: 925, z: 1560 }
const VILLAGE = { x: 937, z: 505 }
const DUSK = .686, STARS = .697
// the hour t seconds in
export function filmTod(t) {
  if (t < SHOTS.fox) return mix(START_T, DUSK, ease(t / SHOTS.fox))
  if (t < SHOTS.village) return mix(DUSK, STARS, (t - SHOTS.fox) / (SHOTS.village - SHOTS.fox))
  return mix(STARS, NIGHT_T, clamp((t - SHOTS.village) / (SHOTS.back - SHOTS.village)))
}
// how much of the picture there is: up from black and down to it, as the game before it and after it
export const fadeAt = t => clamp(min(t / .8, (FILM - t - .3) / 1.4))
// h over the car and looking down at it: behind it near the ground, in over it among the trees behind it, and out again higher up
const over = (car, h, turn) => { const back = mix(8.5, 2.5, ease((h - 2.8) / 10)) + .11 * h, a = car.h + turn, x = car.x - cos(a) * back, z = car.z + sin(a) * back; return { eye: [x, car.y + h, z], target: [car.x, car.y + 1, car.z] } }
const round = (c, y, a, r, h, up) => ({ eye: [c.x + sin(a) * r, y + h, c.z + cos(a) * r], target: [c.x, y + up, c.z] })
const between = (p, q, k) => ({ eye: p.eye.map((v, i) => mix(v, q.eye[i], k)), target: p.target.map((v, i) => mix(v, q.target[i], k)) })
// t seconds in: { shot, eye: [x, y, z], target: [x, y, z] }. car: { x, y, z, h } (h as rotation.y, its nose at +x);
// ground(x, z)
export function filmAt(t, car, ground) {
  const shot = Object.keys(SHOTS).findLast(n => t >= SHOTS[n]) ?? 'car'
  const k = (from, to) => clamp((t - from) / (to - from))
  const above = () => { const u = ease(k(0, SHOTS.plant + 3)); return over(car, 2.6 + 196 * u * u, .5 * u) }
  const orbit = () => { const u = k(SHOTS.car, SHOTS.fox); return round(PLANT, ground(PLANT.x, PLANT.z), mix(-.5, 2.1, u), mix(330, 250, u), mix(170, 62, ease(u)), mix(0, 22, u)) }
  // (from the car on up to the plant in one sweep)
  if (shot === 'car' || shot === 'plant') return { shot, ...between(above(), orbit(), ease(k(SHOTS.plant - 4.5, SHOTS.plant + 3.5))) }
  if (shot === 'fox') { const u = k(SHOTS.fox, SHOTS.village), y = ground(FOX.x, FOX.z), a = mix(.5, .05, ease(u)), r = mix(2.9, 1.7, ease(u)); return { shot, eye: [FOX.x + sin(a) * r, y + mix(.8, .6, ease(u)), FOX.z + cos(a) * r], target: [FOX.x, y + .28, FOX.z] } }
  if (shot === 'village') { const u = k(SHOTS.village, SHOTS.back); return { shot, ...round(VILLAGE, ground(VILLAGE.x, VILLAGE.z), mix(-.55, .55, u), mix(210, 170, u), mix(52, 38, u), mix(34, 44, ease(u))) } }
  const u = 1 - ease(k(SHOTS.back, FILM))
  return { shot, ...over(car, 2.6 + 90 * u, .4 * u) }
}
// how far the fox has got: 0 standing, 1 curled up with its nose under its tail; and its eyes: 1 open, 0 shut
export const foxAt = t => ({ down: ease((t - SHOTS.fox - 1.2) / 3.4), eyes: 1 - ease((t - SHOTS.fox - 5.2) / 1.1) })
