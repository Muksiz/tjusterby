// The map's camera and day (issue #140): home, the follow chip's order, and the sun through the day.
import { test, expect, describe, afterAll } from 'bun:test'
import { homeView, followNext, FOLLOW_ORDER, FOLLOW_KINDS, boughtToFollow, nearestIndex, followDirIndex, followStep, dragLetsGo, CLICK_SLIP, ARROW_DIRS, groundCamera, CAM_CLEARANCE, snapShadow } from '../src/world/camera.js'
import { createKeys, keyStep } from '../src/world/keys.js'
import { mainMap, restoreMap } from '../scripts/lib/mainmap.js'
import { sunAt } from '../src/world/sky.js'
import { DAY_T, NIGHT_T } from '../src/world/daytime.js'

describe('home', () => {
  test('a wide window sees more than a narrow one, both over Tjusterby', () => {
    const wide = homeView(10, 20, { w: 1200, h: 700 }), narrow = homeView(10, 20, { w: 380, h: 700 })
    expect([wide.x, wide.z]).toEqual([10, 20]); expect([narrow.x, narrow.z]).toEqual([10, 20])
    expect(wide.dist).toBeGreaterThan(narrow.dist)
  })
})

describe('the follow chip', () => {
  const v = (kind, d) => ({ o: { kind, d }, kind, d })
  const list = [v('buss', 30), v('buss', 10), v('traktor', 5), v('flyg', 1), v('dumper-jok', 2)]
  test('nothing to follow: null', () => {
    expect(followNext([], null, 1)).toBeNull()
  })
  test('from nothing, the first kind there is, and its nearest', () => {
    expect(followNext(list, null, 1)).toEqual({ kind: 'traktor', d: 5 })
    expect(followNext(list, null, -1)).toEqual({ kind: 'flyg', d: 1 })
  })
  test('on to the next kind in order, round at the ends', () => {
    expect(followNext(list, 'traktor', 1).kind).toBe('dumper-jok')
    const bus = followNext(list, 'dumper-jok', 1)
    expect(bus).toEqual({ kind: 'buss', d: 10 })
    expect(followNext(list, 'flyg', 1).kind).toBe('traktor')
    expect(followNext(list, 'traktor', -1).kind).toBe('flyg')
  })
  test('a kind with none left goes on from where it would be', () => {
    // (lastbil comes between bonde and dumper-ifk)
    expect(FOLLOW_ORDER.indexOf('lastbil')).toBeLessThan(FOLLOW_ORDER.indexOf('dumper-jok'))
    expect(followNext(list, 'lastbil', 1).kind).toBe('dumper-jok')
    expect(followNext(list, 'lastbil', -1).kind).toBe('traktor')
  })
})

describe('the camera on what is followed', () => {
  const setup = () => ({ st: { last: null }, at: { x: 100, y: 5, z: -40 }, target: { x: 0, y: 0, z: 0 }, camera: { x: 0, y: 60, z: 80 } })
  // secs of following something moving at v units/s along x
  const run = (s, secs, v = 0, dt = 1 / 60) => { for (let t = 0; t < secs; t += dt) { s.at.x += v * dt; followStep(s.st, s.at, s.camera, s.target, dt) } }
  const gap = ({ at, target }) => Math.hypot(at.x - target.x, at.y - target.y, at.z - target.z)
  test('something fast ends up in the middle of the view, not ahead of it', () => {
    for (const v of [0, 5, 40, 120]) {
      const s = setup()
      run(s, 4, v)
      expect(gap(s)).toBeLessThan(.01)
    }
  })
  test('it glides there without a jerk, and the angle and distance stay', () => {
    const s = setup(), before = gap(s)
    run(s, 1 / 60)
    expect(gap(s)).toBeGreaterThan(before * .9)
    run(s, 3, 30)
    expect(s.camera.x - s.target.x).toBeCloseTo(0, 6)
    expect(s.camera.y - s.target.y).toBeCloseTo(60, 6)
    expect(s.camera.z - s.target.z).toBeCloseTo(80, 6)
  })
  test('turning the view round it keeps it in the middle', () => {
    const s = setup()
    run(s, 4, 10)
    Object.assign(s.camera, { x: s.target.x + 80, z: s.target.z })
    run(s, 2, 10)
    expect(gap(s)).toBeLessThan(.01)
    expect(s.camera.x - s.target.x).toBeCloseTo(80, 6)
    expect(s.camera.z - s.target.z).toBeCloseTo(0, 6)
  })
  test('a jump glides there instead of jumping along', () => {
    const s = setup()
    run(s, 4)
    s.at.x += 500
    run(s, 1 / 60)
    expect(gap(s)).toBeGreaterThan(400)
    run(s, 5)
    expect(gap(s)).toBeLessThan(.01)
  })
})

describe('letting go of what is followed by dragging', () => {
  const down = (o = {}) => ({ x: 100, y: 100, button: 0, mod: false, ...o })
  const move = (o = {}) => ({ clientX: 140, clientY: 100, buttons: 1, pointerType: 'mouse', ...o })
  test('a drag with the left button lets go', () => {
    expect(dragLetsGo(down(), move())).toBe(true)
  })
  test('the right button turns the view instead', () => {
    expect(dragLetsGo(down({ button: 2 }), move({ buttons: 2 }))).toBe(false)
  })
  test('a finger turns the view instead', () => {
    expect(dragLetsGo(down(), move({ pointerType: 'touch' }))).toBe(false)
  })
  test('so does the left button with a modifier held', () => {
    expect(dragLetsGo(down({ mod: true }), move())).toBe(false)
  })
  test('a click that slips a little does not let go, nor the mouse moving with no button down', () => {
    expect(dragLetsGo(down(), move({ clientX: 100 + CLICK_SLIP }))).toBe(false)
    expect(dragLetsGo(down(), move({ buttons: 0 }))).toBe(false)
    expect(dragLetsGo(null, move())).toBe(false)
  })
})

describe('the sun', () => {
  test('midday is day, midnight is night', () => {
    const d = sunAt(DAY_T), n = sunAt(NIGHT_T)
    expect(d.night).toBe(0); expect(d.up).toBeGreaterThan(.99)
    expect(n.night).toBe(1); expect(n.up).toBe(0)
  })
  test('the light comes from above, never under the horizon, as a unit vector', () => {
    for (let t = 0; t < 1; t += .01) {
      const { dir, night, dusk } = sunAt(t)
      expect(Math.hypot(...dir)).toBeCloseTo(1, 6)
      expect(dir[1]).toBeGreaterThan(.1)
      expect(night).toBeGreaterThanOrEqual(0); expect(night).toBeLessThanOrEqual(1)
      expect(dusk).toBeGreaterThanOrEqual(0); expect(dusk).toBeLessThanOrEqual(1)
    }
  })
  test('the sun goes across the sky: east in the morning, west in the evening', () => {
    expect(sunAt(.05).dir[0]).toBeGreaterThan(0); expect(sunAt(.65).dir[0]).toBeLessThan(0)
  })
  test('dusk is when the sun is low, not at midday', () => {
    const ts = Array.from({ length: 100 }, (_, i) => i / 100)
    const peak = ts.reduce((b, t) => sunAt(t).dusk > sunAt(b).dusk ? t : b, 0)
    expect(sunAt(peak).dusk).toBeGreaterThan(.8)
    expect(Math.abs(sunAt(peak).sinE)).toBeLessThan(.3)
    expect(sunAt(DAY_T).dusk).toBeLessThan(.05)
  })
})

describe('following a vehicle just bought (issue #186)', () => {
  const car = (kind, jokerit = false) => ({ userData: { kind, jokerit } })
  test('the first of its kind on the main board', () => {
    const old = car('buss'), nu = car('lastbil')
    expect(boughtToFollow(new Set([old]), [old, nu], 'main')).toBe(nu)
  })
  test('not another of a kind already there, unless it wears Jokerit\'s sticker', () => {
    const a = car('dumper'), b = car('dumper'), j = car('dumper', true)
    expect(boughtToFollow(new Set([a]), [a, b], 'main')).toBeNull()
    expect(boughtToFollow(new Set([a]), [a, b, j], 'main')).toBe(j)
  })
  test('nothing while the player is in Lovisa', () => {
    expect(boughtToFollow(new Set(), [car('lastbil')], 'lovisa')).toBeNull()
  })
  test('only the kinds the camera follows', () => {
    expect(FOLLOW_KINDS).not.toContain('sopbil')
    expect(boughtToFollow(new Set(), [car('sopbil')], 'main')).toBeNull()
    const t = car('traktor')
    expect(boughtToFollow(new Set(), [car('sopbil'), t], 'main')).toBe(t)
  })
})

describe('Space and the arrows: which vehicle to follow', () => {
  const list = [{ x: 10, z: 0 }, { x: -3, z: 1 }, { x: 0, z: 30 }, { x: 500, z: 0 }]
  test('Space follows the vehicle nearest the middle of the view, none if all are too far', () => {
    expect(nearestIndex(list, 0, 0)).toBe(1)
    expect(nearestIndex(list, 480, 0)).toBe(3)
    expect(nearestIndex(list, 2000, 2000)).toBe(-1)
    expect(nearestIndex([], 0, 0)).toBe(-1)
  })
  test('an arrow goes to the nearest vehicle that way on the screen, the one followed and those behind skipped', () => {
    // (the camera south of the point it looks at, theta 0: up the screen is -z, right is +x)
    const up = ARROW_DIRS.ArrowUp(0), right = ARROW_DIRS.ArrowRight(0), left = ARROW_DIRS.ArrowLeft(0), down = ARROW_DIRS.ArrowDown(0)
    expect(up[0]).toBeCloseTo(0); expect(up[1]).toBeCloseTo(-1); expect(right[0]).toBeCloseTo(1)
    const cars = [{ x: 0, z: 0 }, { x: 20, z: 2 }, { x: 12, z: -40 }, { x: -15, z: 0 }, { x: 0, z: -25 }, { x: 0, z: 18 }]
    const at = cars[0]
    expect(followDirIndex(cars, at, right)).toBe(1)
    expect(followDirIndex(cars, at, left)).toBe(3)
    // (straight up the screen beats one nearer as the crow flies but well off to the side)
    expect(followDirIndex(cars, at, up)).toBe(4)
    expect(followDirIndex(cars, at, down)).toBe(5)
  })
  test('nothing that way within 60°, or only too far: nowhere to go', () => {
    const cars = [{ x: 0, z: 0 }, { x: 5, z: -20 }, { x: 900, z: 0 }]
    expect(followDirIndex(cars, cars[0], [1, 0])).toBe(-1)
    // (a turned camera turns the arrows with it: theta π/2, the camera east of the point, up the screen is -x)
    const up = ARROW_DIRS.ArrowUp(Math.PI / 2)
    expect(followDirIndex([{ x: -30, z: 1 }, { x: 30, z: 0 }], { x: 0, z: 0 }, up)).toBe(0)
  })
})

describe('groundCamera (issue #214)', () => {
  afterAll(restoreMap)
  const ev = (code, mods = {}) => ({ code, key: code, shiftKey: false, ctrlKey: false, metaKey: false, altKey: false, ...mods })
  const range = { min: 8, max: 6500 }
  const dirOf = (cam, tgt) => {
    const dx = tgt.x - cam.x, dy = tgt.y - cam.y, dz = tgt.z - cam.z, l = Math.hypot(dx, dy, dz)
    return [dx / l, dy / l, dz / l]
  }

  test('flying forward over bumpy terrain and cliffs keeps camera height and view angle completely smooth', () => {
    const bumpy = (x, z) => 5 + 4 * Math.sin(z * .09) + (Math.floor(z / 30) % 2 === 0 ? 3 : 0)
    const keys = createKeys()
    keys.down(ev('KeyW'))
    const target = { x: 0, y: bumpy(0, 0), z: 0 }
    const camera = { x: 0, y: 40, z: 120 }
    const startY = camera.y
    const startDir = dirOf(camera, target)
    for (let i = 0; i < 180; i++) {
      keyStep(keys, camera, target, 1 / 60, null, range)
      groundCamera(camera, target, bumpy, 1 / 60, range)
      expect(camera.y).toBeCloseTo(startY, 9)
      const d = dirOf(camera, target)
      expect(d[0]).toBeCloseTo(startDir[0], 9)
      expect(d[1]).toBeCloseTo(startDir[1], 9)
      expect(d[2]).toBeCloseTo(startDir[2], 9)
    }
  })

  test('flying forward on the real map stays level with zero vertical bumps', () => {
    const { L, places } = mainMap()
    const groundAt = (x, z) => Math.max(0, L.height(x, z))
    const tj = places.labels.find(l => l[0] === 'Tjusterby')
    const keys = createKeys()
    keys.down(ev('KeyW'))
    const dist = 240, phi = 1.25, theta = -1.2
    const target = { x: tj[1], y: groundAt(tj[1], tj[2]), z: tj[2] }
    const camera = {
      x: target.x + dist * Math.sin(phi) * Math.sin(theta),
      y: target.y + dist * Math.cos(phi),
      z: target.z + dist * Math.sin(phi) * Math.cos(theta),
    }
    const startY = camera.y
    for (let i = 0; i < 180; i++) {
      keyStep(keys, camera, target, 1 / 60, null, range)
      groundCamera(camera, target, groundAt, 1 / 60, range)
      expect(camera.y).toBeCloseTo(startY, 9)
      const d = Math.hypot(camera.x - target.x, camera.y - target.y, camera.z - target.z)
      expect(d).toBeGreaterThanOrEqual(range.min - 1e-6)
      expect(d).toBeLessThanOrEqual(range.max + 1e-6)
    }
  })

  test('target glides along the view ray onto the sea so F can descend all the way to the water', () => {
    const sea = (_x, z) => z > 0 ? 15 : 0
    const target = { x: 0, y: 15, z: 50 }
    const camera = { x: 0, y: 45, z: 150 }
    const keys = createKeys()
    keys.down(ev('KeyW'))
    for (let i = 0; i < 120; i++) {
      keyStep(keys, camera, target, 1 / 60, null, range)
      groundCamera(camera, target, sea, 1 / 60, range)
    }
    expect(camera.y).toBeCloseTo(45, 9)
    expect(target.y).toBeCloseTo(0, 1)
    keys.up(ev('KeyW'))
    keys.down(ev('KeyF'))
    for (let i = 0; i < 180; i++) {
      keyStep(keys, camera, target, 1 / 60, null, range)
      groundCamera(camera, target, sea, 1 / 60, range)
    }
    const dist = Math.hypot(camera.x - target.x, camera.y - target.y, camera.z - target.z)
    expect(dist).toBeCloseTo(range.min, 1)
    expect(camera.y).toBeGreaterThanOrEqual(CAM_CLEARANCE)
  })

  test('flying very low into a tall hill lifts the camera smoothly to stay clear while preserving pitch', () => {
    const hill = (_x, z) => z < 0 ? 16 : z < 40 ? 16 * (1 - z / 40) : 0
    const keys = createKeys()
    keys.down(ev('KeyW'))
    const target = { x: 0, y: 0, z: 30 }
    const camera = { x: 0, y: 6, z: 70 }
    const startDir = dirOf(camera, target)
    for (let i = 0; i < 600; i++) {
      keyStep(keys, camera, target, 1 / 60, null, range)
      groundCamera(camera, target, hill, 1 / 60, range)
      expect(camera.y).toBeGreaterThanOrEqual(hill(camera.x, camera.z) + CAM_CLEARANCE - 1e-9)
      const d = dirOf(camera, target)
      expect(d[1]).toBeCloseTo(startDir[1], 6)
    }
    expect(camera.z).toBeLessThan(0)
    expect(camera.y).toBeGreaterThanOrEqual(16 + CAM_CLEARANCE - 1e-6)
  })

  test('orbiting around a grounded point on a steep slope keeps target and camera height fixed', () => {
    const slope = (x, _z) => Math.max(0, 10 + x * .4)
    const keys = createKeys()
    keys.down(ev('KeyE'))
    const target = { x: 0, y: slope(0, 0), z: 0 }
    const camera = { x: 0, y: slope(0, 0) + 30, z: 60 }
    const startY = camera.y
    for (let i = 0; i < 120; i++) {
      keyStep(keys, camera, target, 1 / 60, null, range)
      groundCamera(camera, target, slope, 1 / 60, range)
      expect(target.x).toBeCloseTo(0, 6)
      expect(target.z).toBeCloseTo(0, 6)
      expect(camera.y).toBeCloseTo(startY, 6)
    }
  })

  test('R climbs monotonically straight up over bumpy hills and steep cliffs do not oscillate at low fps', () => {
    const bumpy = (_x, z) => 5 + 4 * Math.sin(z * .1)
    const keys = createKeys()
    keys.down(ev('KeyR'))
    const target = { x: 0, y: bumpy(0, 0), z: 0 }
    const camera = { x: 0, y: bumpy(0, 0) + 30, z: 100 }
    let prevY = camera.y
    for (let i = 0; i < 90; i++) {
      keyStep(keys, camera, target, 1 / 60, null, range)
      groundCamera(camera, target, bumpy, 1 / 60, range)
      expect(camera.y).toBeGreaterThan(prevY)
      expect(camera.x).toBeCloseTo(0, 9)
      expect(camera.z).toBeCloseTo(100, 9)
      prevY = camera.y
    }
    // steep continuous slope at low fps (dt = 0.1): converges smoothly to the ground without oscillating
    const steep = (_x, z) => Math.max(0, Math.min(20, (40 - z) * 1.5))
    const c2 = { x: 0, y: 25, z: 120 }, t2 = { x: 0, y: 0, z: 0 }
    let prevErr = Math.abs(t2.y - steep(t2.x, t2.z))
    for (let i = 0; i < 15; i++) {
      groundCamera(c2, t2, steep, .1, range)
      const err = Math.abs(t2.y - steep(t2.x, t2.z))
      expect(err).toBeLessThanOrEqual(prevErr + .1)
      prevErr = err
    }
    expect(prevErr).toBeLessThan(.2)
    expect(c2.y).toBe(25)
    // vertical cliff face at z = 20: target settles onto the cliff face without moving the camera
    const cliff = (_x, z) => z < 20 ? 14 : 0
    const c3 = { x: 0, y: 25, z: 120 }, t3 = { x: 0, y: 0, z: 0 }
    for (let i = 0; i < 15; i++) groundCamera(c3, t3, cliff, .1, range)
    expect(Math.abs(t3.z - 20)).toBeLessThan(.2)
    expect(c3.y).toBe(25)
  })
})

describe('the sun\'s shadow camera', () => {
  // (the shadow camera's axes as three's lookAt makes them, looking back along dir with +y up)
  const axes = d => {
    const l = Math.hypot(d.z, d.x), r = { x: d.z / l, y: 0, z: -d.x / l }
    return { r, u: { x: d.y * r.z, y: d.z * r.x - d.x * r.z, z: -d.y * r.x } }
  }
  const dot = (a, b) => a.x * b.x + a.y * b.y + a.z * b.z
  test('it sits on its own texel grid, moved only across the light, by under a texel', () => {
    const n = Math.hypot(.45, .78, .44), dir = { x: .45 / n, y: .78 / n, z: .44 / n }, texel = 120 / 4096
    const { r, u } = axes(dir), out = { x: 0, y: 0, z: 0 }
    for (const t of [{ x: 12.345, y: 3.2, z: -77.7 }, { x: 1503.2, y: 18, z: 990.01 }, { x: -3, y: 0, z: 2 }]) {
      snapShadow(t, dir, texel, out)
      const d = { x: out.x - t.x, y: out.y - t.y, z: out.z - t.z }
      expect(Math.abs(dot(d, dir))).toBeLessThan(1e-9)
      expect(Math.hypot(d.x, d.y, d.z)).toBeLessThanOrEqual(texel * Math.SQRT1_2 + 1e-9)
      for (const ax of [r, u]) {
        const k = dot(out, ax) / texel
        expect(Math.abs(k - Math.round(k))).toBeLessThan(1e-6)
      }
    }
    // (straight down: no flat right to snap along, left as it is)
    expect(snapShadow({ x: 1.23, y: 0, z: 4.56 }, { x: 0, y: 1, z: 0 }, texel, out)).toEqual({ x: 1.23, y: 0, z: 4.56 })
  })
})
