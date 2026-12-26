// How the cars outside the windows drive (src/world/drivepast.js), and those that pass the player's house (homevista.js homeRoutes)
import { beforeAll, describe, expect, test } from 'bun:test'
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { homeView, townView } from '../src/story/view.js'
import { unpack } from '../src/story/pack.js'
import { createDriving, joinWays } from '../src/world/drivepast.js'
import { rng } from '../src/world/geo.js'
import { createHomeVista, homeRoads, homeRoutes, skylineOf } from '../src/world/home/homevista.js'

const DT = 1 / 30, flat = () => 0
const turned = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)))

test('two roads joined are one line without a corner, driven slowly where they meet', () => {
  const { line, w, pace } = joinWays([{ line: [[0, 0], [100, 0]], w: 6 }, { line: [[100, 0], [100, 40], [100, 100]], w: 10 }])
  expect(line[0]).toEqual([0, 0]); expect(line.at(-1)[0]).toBeCloseTo(100, 6); expect(line.at(-1)[1]).toBeCloseTo(100, 6)
  for (let i = 2; i < line.length; i++) {
    const [a, b, c] = line.slice(i - 2, i + 1), t = turned(Math.atan2(b[1] - a[1], b[0] - a[0]), Math.atan2(c[1] - b[1], c[0] - b[0]))
    if (t > .25) throw new Error(`a corner of ${t} at ${b}`)
  }
  expect(w[0]).toBe(6); expect(w.at(-1)).toBe(10); expect(pace[0]).toBe(1); expect(Math.min(...pace)).toBeLessThan(.5)
})

test('cars without a route start again from the other end of their street', () => {
  const { cars, step } = createDriving([{ line: [[0, 0], [100, 0]], w: 8 }], { N: 2, r: rng(1), yAt: flat }), ends = [0, 0]
  for (let t = 0, was = [NaN, NaN]; t < 60; t += DT) { step(DT); cars.forEach((q, i) => { if (Math.abs(q.x - was[i]) > 50) ends[i]++; was[i] = q.x }) }
  for (const n of ends) expect(n).toBeGreaterThan(2)
  // (each on its own right-hand side)
  for (const q of cars) expect(Math.sign(q.z)).toBe(Math.sign(q.v))
})

test('a car keeps behind a slower one before it', () => {
  const { cars, step } = createDriving([{ line: [[0, 0], [2000, 0]], w: 8, cars: 1, rest: [5, 5] }, { line: [[0, 0], [2000, 0]], w: 8, cars: 1, rest: [5, 5] }], { r: rng(2), yAt: flat })
  Object.assign(cars[0], { s: 100, v: 12 }); Object.assign(cars[1], { s: 130, v: 8 })
  for (let t = 0; t < 60; t += DT) { step(DT); if (cars[1].x - cars[0].x < 5) throw new Error(`${cars[1].x - cars[0].x} m apart after ${t} s`) }
  expect(cars[0].x).toBeGreaterThan(400)
})

describe("past the player's house", () => {
  let vista, clears
  beforeAll(() => {
    const packed = name => unpack(new Uint8Array(inflateSync(readFileSync(new URL(`../public/story/${name}`, import.meta.url)))))
    vista = createHomeVista({ ...homeView(packed('home.bin'), () => null), far: townView(packed('land.bin')) }); clears = skylineOf(vista)
  }, 60000)

  test('a car comes by every few minutes, and drives on along Kungsvägen until nobody sees it', () => {
    const on = homeRoads(vista).find(q => q.name === 'Kungsvägen').line, toKungs = q => Math.min(...on.map(p => Math.hypot(p[0] - q.x, p[1] - q.z)))
    for (const low of [false, true]) {
      const { cars, step } = createDriving(homeRoutes(vista, { low }), { r: rng(745), yAt: vista.y }), was = cars.map(() => null), HOURS = 2
      let passed = 0, turnedOut = 0
      for (let t = 0; t < HOURS * 3600; t += DT) {
        step(DT)
        cars.forEach((q, i) => {
          const o = was[i], there = q.size > 0
          if (there !== !!o?.there && o) { const p = there ? q : o; if (clears(p.x, p.z, p.y + 1.5)) throw new Error(`it ${there ? 'appears' : 'disappears'} in sight at ${p.x}, ${p.z}`) }
          if (there && o?.there) {
            if (Math.hypot(q.x - o.x, q.z - o.z) > .8) throw new Error(`it jumps at ${q.x}, ${q.z}`)
            if (turned(q.a, o.a) > .1 && clears(q.x, q.z, q.y + 1.5)) throw new Error(`it snaps round at ${q.x}, ${q.z}`)
          }
          // (by the house: where the road is nearest to it)
          const by = there && Math.hypot(q.x, q.z) < 45, onto = there && toKungs(q) < 5
          if (by && !o?.by) passed++
          if (onto && o && !o.onto && o.there) turnedOut++
          was[i] = { x: q.x, y: q.y, z: q.z, a: q.a, there, by, onto }
        })
      }
      const every = HOURS * 3600 / passed
      expect(every).toBeGreaterThan(120); expect(every).toBeLessThan(300)
      expect(turnedOut).toBeGreaterThan(passed / 3)
    }
  }, 60000)

  test('without those roads nothing drives', () => { expect(homeRoutes(createHomeVista({ ...vista.map, far: { ...vista.far, roads: [] } }))).toEqual([]) })
})
