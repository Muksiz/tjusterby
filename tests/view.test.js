// Headless tests for the camera view under the floating panel, src/world/view.js: run with `bun test`.
// The maths is checked on its own and through a real three.js camera, so the free part's centre and edges land
// where the projection, the raycaster and the labels (all through the camera's matrices) expect them.
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three'
import { freeRect, viewWindow, easeCover, sameCover } from '../src/world/view.js'

// a camera framed with viewWindow, looking down -z from the origin
function camFor(W, H, cover, fov = 36) {
  const cam = new THREE.PerspectiveCamera(fov, 1, 1, 1000)
  const v = viewWindow(W, H, cover)
  cam.aspect = v.aspect
  cam.setViewOffset(...v.view)
  cam.updateProjectionMatrix()
  cam.updateMatrixWorld()
  return { cam, v }
}
// where a world point lands on the canvas, in px
function px(cam, W, H, p) {
  const n = new THREE.Vector3(...p).project(cam)
  return [(n.x * .5 + .5) * W, (-n.y * .5 + .5) * H]
}

describe('the free part of the canvas', () => {
  test('nothing covered: the whole canvas', () => {
    expect(freeRect(1600, 900)).toEqual({ x: 0, y: 0, w: 1600, h: 900 })
    expect(freeRect(1600, 900, { left: 0, bottom: 0 })).toEqual({ x: 0, y: 0, w: 1600, h: 900 })
  })

  test('the panel on the left: the rest to its right', () => {
    expect(freeRect(1600, 900, { left: 424 })).toEqual({ x: 424, y: 0, w: 1176, h: 900 })
  })

  test('the phone sheet at the bottom: the band above it', () => {
    expect(freeRect(390, 844, { bottom: 490 })).toEqual({ x: 0, y: 0, w: 390, h: 354 })
  })

  test('a cover larger than the canvas still leaves a quarter of it free', () => {
    const f = freeRect(400, 300, { left: 500 })
    expect(f.w).toBeCloseTo(100)
    expect(f.x).toBeCloseTo(300)
    const g = freeRect(400, 300, { top: 400, bottom: 400 })
    expect(g.h).toBeCloseTo(75)
    expect(g.y).toBeCloseTo(112.5)
  })

  test('negative, missing and nonsense sides count as nothing', () => {
    expect(freeRect(800, 600, { left: -50, top: undefined, right: 'x' })).toEqual({ x: 0, y: 0, w: 800, h: 600 })
  })
})

describe('the camera framed on the free part', () => {
  test('with nothing covered it is the plain camera', () => {
    const { cam } = camFor(1600, 900, {})
    const plain = new THREE.PerspectiveCamera(36, 1600 / 900, 1, 1000)
    plain.updateProjectionMatrix()
    expect(cam.projectionMatrix.elements.map(e => +e.toFixed(9))).toEqual(plain.projectionMatrix.elements.map(e => +e.toFixed(9)))
  })

  test('what the camera looks at lands in the middle of the free part, not of the canvas', () => {
    const W = 1600, H = 900, left = 424
    const { cam } = camFor(W, H, { left })
    const [x, y] = px(cam, W, H, [0, 0, -100])
    expect(x).toBeCloseTo(left + (W - left) / 2, 6)
    expect(y).toBeCloseTo(H / 2, 6)
  })

  test('on a phone it lands in the middle of the band above the sheet', () => {
    const W = 390, H = 844, bottom = 490
    const { cam } = camFor(W, H, { bottom })
    const [x, y] = px(cam, W, H, [0, 0, -100])
    expect(x).toBeCloseTo(W / 2, 6)
    expect(y).toBeCloseTo((H - bottom) / 2, 6)
  })

  test('the field of view spans the free part\'s height, so the framing is the one the smaller canvas had', () => {
    // a point at the top edge of a 36° field of view
    const W = 390, H = 844, bottom = 490, d = 100, top = d * Math.tan(18 * Math.PI / 180)
    const { cam } = camFor(W, H, { bottom })
    expect(px(cam, W, H, [0, top, -d])[1]).toBeCloseTo(0, 6)
    expect(px(cam, W, H, [0, -top, -d])[1]).toBeCloseTo(H - bottom, 6)
    // and sideways the free part's aspect: its edges are its own, not the canvas's
    const side = top * (W / (H - bottom))
    expect(px(cam, W, H, [side, 0, -d])[0]).toBeCloseTo(W, 6)
  })

  test('the same view as the old canvas beside the panel: the panel only adds what lies under it', () => {
    // before #101 the canvas was the map's own column (W - left wide); now it is the whole window with the panel over it
    const W = 1600, H = 900, left = 424, p = [37, -12, -300]
    const old = new THREE.PerspectiveCamera(36, (W - left) / H, 1, 1000)
    old.updateProjectionMatrix(); old.updateMatrixWorld()
    const before = px(old, W - left, H, p)
    const { cam } = camFor(W, H, { left })
    const after = px(cam, W, H, p)
    expect(after[0]).toBeCloseTo(before[0] + left, 6)
    expect(after[1]).toBeCloseTo(before[1], 6)
  })

  test('a ray from the free part\'s centre goes straight ahead, as picking needs', () => {
    const W = 1600, H = 900, left = 424
    const { cam } = camFor(W, H, { left })
    const ray = new THREE.Raycaster()
    const cx = left + (W - left) / 2, cy = H / 2
    ray.setFromCamera(new THREE.Vector2(cx / W * 2 - 1, -cy / H * 2 + 1), cam)
    expect(ray.ray.direction.x).toBeCloseTo(0, 9)
    expect(ray.ray.direction.y).toBeCloseTo(0, 9)
    expect(ray.ray.direction.z).toBeCloseTo(-1, 9)
  })
})

describe('easing the cover when the panel slides', () => {
  test('moves towards the target, the same at any frame rate', () => {
    const from = { left: 0 }, to = { left: 424 }
    let a = { ...from }, b = { ...from }
    for (let i = 0; i < 6; i++) a = easeCover(a, to, 1 / 60).cover
    for (let i = 0; i < 12; i++) b = easeCover(b, to, 1 / 120).cover
    expect(a.left).toBeGreaterThan(0)
    expect(a.left).toBeLessThan(424)
    expect(a.left).toBeCloseTo(b.left, 6)
  })

  test('settles exactly on the target and then stops', () => {
    let c = { left: 0 }, moving = true, frames = 0
    while (moving && frames < 1000) { ({ cover: c, moving } = easeCover(c, { left: 424 }, 1 / 60)); frames++ }
    expect(c.left).toBe(424)
    expect(frames).toBeLessThan(90) // well under a second and a half
    expect(easeCover(c, { left: 424 }, 1 / 60).moving).toBe(false)
  })

  test('reduced motion jumps', () => {
    const r = easeCover({ left: 0, bottom: 300 }, { left: 424, bottom: 0 }, 1 / 60, true)
    expect(r.cover).toEqual({ left: 424, top: 0, right: 0, bottom: 0 })
    expect(r.moving).toBe(false)
  })

  test('a long pause between frames does not overshoot', () => {
    const r = easeCover({ left: 0 }, { left: 424 }, 5)
    expect(r.cover.left).toBe(424)
  })

  test('sameCover compares every side, missing ones as 0', () => {
    expect(sameCover({ left: 10 }, { left: 10, top: 0 })).toBe(true)
    expect(sameCover({ left: 10 }, { left: 11 })).toBe(false)
  })
})
