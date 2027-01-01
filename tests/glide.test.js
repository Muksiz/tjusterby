// The camera's way down over Tjusterby, which the intro film's last scene and the map share, and the one back from the first
// mission (src/world/glide.js)
import { describe, expect, test } from 'bun:test'
import { FILMED, LENS, MEET, MENU_AT, REST, RISE, SHAPE, TAKEOVER, glideAt, lensAt, riseAt } from '../src/world/glide.js'
import { homeView } from '../src/world/camera.js'
import { RECT, darkAt, darkness } from '../src/story/regions.js'
import { freshStory, openOf } from '../src/story/state.js'

const at = (w, h) => ({ ...homeView(936.7, 505.7, { w, h }), y: 4 }), wide = at(16, 9), narrow = at(1, 1)
// what is seen of the map's black parts, as a share of the picture
function black(v, dark) {
  const { sin, cos, tan, PI } = Math, t = tan(LENS * PI / 360), eye = [v.x + v.dist * sin(v.phi) * sin(v.theta), v.dist * cos(v.phi), v.z + v.dist * sin(v.phi) * cos(v.theta)]
  const F = [(v.x - eye[0]) / v.dist, -eye[1] / v.dist, (v.z - eye[2]) / v.dist], R = [cos(v.theta), 0, -sin(v.theta)], U = [-R[2] * F[1], R[2] * F[0] - R[0] * F[2], R[0] * F[1]]
  let n = 0
  for (let i = -20; i <= 20; i++) for (let j = -20; j <= 20; j++) {
    const D = F.map((f, k) => f + i / 20 * t * SHAPE * R[k] + j / 20 * t * U[k])
    if (D[1] > -.004) continue
    const k = eye[1] / -D[1], x = eye[0] + k * D[0], z = eye[2] + k * D[2]
    if (x > RECT.x0 && x < RECT.x1 && z > RECT.z0 && z < RECT.z1 && darkAt(dark, x, z) > .5) n++
  }
  return n / 41 ** 2
}

describe('down over Tjusterby', () => {
  test('from high up to where the map begins, in one even movement', () => {
    expect(glideAt(REST, wide, narrow)).toEqual(glideAt(REST + 5, wide, narrow))
    for (const [k, v] of Object.entries(glideAt(REST, wide, narrow))) expect(v).toBeCloseTo(narrow[k], 6)
    let was = glideAt(0, wide, narrow), step = 0
    for (let s = .1; s <= REST; s += .1) {
      const v = glideAt(s, wide, narrow), d = Math.abs(Math.log(v.dist / was.dist))
      expect(v.dist).toBeLessThanOrEqual(was.dist); if (step) expect(Math.abs(d - step)).toBeLessThan(.006)
      was = v; step = d
    }
  })
  test('the film and the map are at the same place while the one fades over the other, whatever the window; the menu comes after', () => {
    expect(glideAt(TAKEOVER, wide, narrow)).toEqual(glideAt(TAKEOVER, wide)); expect(TAKEOVER + MEET).toBeCloseTo(FILMED, 9)
    expect(MENU_AT).toBeGreaterThan(FILMED); expect(MENU_AT).toBeLessThan(REST)
  })
  test('hardly any of the map that is still black is seen from high up', () => {
    const dark = darkness(openOf(freshStory()))
    for (const s of [0, 1, 2, 3, 4]) expect(black(glideAt(s, wide), dark)).toBeLessThan(.02)
  })
  test('a window narrower than the film begins as wide as the film is shown in it, and ends with the map\'s own lens', () => {
    const t = d => Math.tan(d * Math.PI / 360)
    expect(t(lensAt(TAKEOVER, 1.5)) * 1.5).toBeCloseTo(t(LENS) * SHAPE, 9); expect(lensAt(REST, 1.5)).toBeCloseTo(LENS, 9)
    for (const aspect of [SHAPE, 2.3, .5]) expect(lensAt(TAKEOVER, aspect)).toBe(LENS)
  })
})

test('back from the first mission: from over the player, up and home', () => {
  const me = { x: 858, z: 1740 }, a = riseAt(0, me, wide), b = riseAt(RISE, me, wide)
  expect([a.x, a.z]).toEqual([858, 1740]); expect(b.dist).toBeCloseTo(wide.dist, 6); expect(b.x).toBeCloseTo(wide.x, 6)
  expect(riseAt(RISE / 2, me, wide).dist).toBeGreaterThan(Math.max(a.dist, b.dist))
})
