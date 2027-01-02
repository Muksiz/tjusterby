import { describe, test, expect } from 'bun:test'
import { Mesh, PerspectiveCamera, Scene, Vector3 } from 'three/webgpu'
import { CYCLE, stepTod } from '../src/world/daytime.js'
import { rng } from '../src/world/geo.js'
import { WEATHER_MODES, WEATHER_PACE, createWeather, mistBanks, MIST_DRIFT } from '../src/world/weather.js'
import { buildWinter } from '../src/world/winter.js'
import { standardMat } from '../src/world/material.js'
import { rainField, mistField } from '../src/world/precipitation.js'

describe('summer weather', () => {
  test('a front arrives before the drops and the surface dries after they stop', () => {
    const w = createWeather(() => 0)
    w.update(95 * WEATHER_PACE, .34, 'summer')
    expect(w.cloud).toBeGreaterThan(.5)
    expect(w.rain).toBe(0)
    w.update(19 * WEATHER_PACE, .34, 'summer')
    expect(w.rain).toBe(1)
    expect(w.wet).toBe(1)
    w.update(32 * WEATHER_PACE, .34, 'summer')
    expect(w.rain).toBe(0)
    expect(w.wet).toBeGreaterThan(.9)
    w.update(48 * WEATHER_PACE, .34, 'summer')
    expect(w.wet).toBe(0)
    expect(w.cloud).toBe(0)
  })

  test('thunder is uncommon, counted once and independent of frame rate', () => {
    function run(dt) {
      const w = createWeather(rng(943))
      let showers = 0, raining = false, dryThunder = false
      for (let i = 0; i < 36000 / dt; i++) {
        const last = w.thunder
        w.update(dt, .34, 'summer')
        if (w.rain > 0 && !raining) showers++
        raining = w.rain > 0
        if (last !== w.thunder && !raining) dryThunder = true
      }
      expect(dryThunder).toBe(false)
      expect(w.thunder / showers).toBeGreaterThan(.1)
      expect(w.thunder / showers).toBeLessThan(.4)
      return [showers, w.thunder]
    }
    expect(run(.1)).toEqual(run(.025))
  })

  test('reduced motion silences the flash, leaving the rumble. Leaving summer clears the shower', () => {
    for (const reduce of [false, true]) {
      const w = createWeather(() => 0)
      w.update(100 * WEATHER_PACE, .34, 'summer', reduce)
      w.update(12.6 * WEATHER_PACE + .05, .34, 'summer', reduce)
      expect(w.thunder).toBe(1)
      expect(w.flash > 0).toBe(!reduce)
      w.update(.1, .34, 'winter', reduce)
      expect(w.flash + w.rain + w.cloud + w.wet).toBe(0)
      w.update(.1, .34, 'summer', reduce)
      expect(w.rain).toBe(0)
    }
  })

  test('one fog decision per morning, burning off before midday, never in autumn or winter', () => {
    const w = createWeather(() => .15)
    for (const t of [.01, .05, .09]) {
      w.update(.1, t, 'summer')
      expect(w.morning).toBe(1)
      expect(w.mist).toBeGreaterThan(0)
    }
    for (const t of [.18, .4, .69, .93]) {
      w.update(.1, t, 'summer')
      expect(w.mist).toBe(0)
    }
    w.update(.1, .05, 'winter')
    expect(w.mist).toBe(0)
    const clear = createWeather(() => .88)
    clear.update(.1, .05, 'summer')
    expect(clear.mist).toBe(0)
  })
})

const rect = { x0: 0, x1: 3000, z0: 0, z1: 2000 }
const at = new Vector3(900, 2, 850), eye = new Vector3(900, 45, 995)
test('mist is local to low ground, repeatable within a morning and moves between mornings', () => {
  const height = x => x < 1000 ? 0 : x > 2000 ? 12 : 2
  const banks = mistBanks(rect, height, 1)
  expect(banks.length).toBeGreaterThan(0)
  expect(banks.every(b => b.x > 900 && b.x < 2100 && b.y < 7)).toBe(true)
  expect(mistBanks(rect, height, 1)).toEqual(banks)
  expect(mistBanks(rect, height, 2)).not.toEqual(banks)
  const fog = mistField(rect, height, 1)
  // A flat camera-facing sheet collapses along one axis. Each wisp needs a
  // fixed footprint and vertical extent, even when viewed straight down.
  const geo = fog.mesh.geometry
  geo.computeBoundingBox()
  const size = geo.boundingBox.getSize(new Vector3())
  expect(Math.min(size.x, size.y, size.z)).toBeGreaterThan(0)
  fog.update(1, .5, true)
  expect(fog.mesh.geometry.instanceCount).toBeLessThan(banks.length)
})

test('the mist keeps off the places it is told to, and the rest of it stays as it was', () => {
  const flat = () => 2, all = mistBanks(rect, flat, 1)
  const hit = all[Math.floor(all.length / 2)], clear = [{ x: hit.x, z: hit.z, r: 30 }]
  const banks = mistBanks(rect, flat, 1, clear)
  expect(banks.length).toBeLessThan(all.length)
  expect(banks.length).toBeGreaterThan(all.length / 2)
  expect(all).toEqual(expect.arrayContaining(banks))
  // (how thick a wisp is over a point, as precipitation.js draws it, wherever the breeze has it)
  const thick = (b, x, z) => Math.max(0, 1 - ((x - b.x) / (b.width / 2)) ** 2 - ((z - b.z) / (b.height * 2)) ** 2) ** 4
  for (const b of banks) for (const k of [-1, 0, 1]) for (let i = 0; i < 24; i++) {
    const a = i / 24 * Math.PI * 2, moved = { ...b, x: b.x + k * MIST_DRIFT[0], z: b.z + k * MIST_DRIFT[1] }
    expect(thick(moved, hit.x + Math.cos(a) * 30, hit.z + Math.sin(a) * 30)).toBeLessThan(.02)
  }
})

test('drops follow the surface and replant only on landing', () => {
  const field = rainField()
  let samples = 0
  const surface = (x, z) => { samples++; return x * .01 - z * .002 }
  const step = low => field.update(.02, eye, at, 150, surface, 1, 0, low)
  step(false)
  const { attributes, instanceCount } = field.drops.geometry
  const pts = attributes.origin
  expect(field).not.toHaveProperty('rings')
  expect(samples).toBe(instanceCount)
  for (let i = 0; i < instanceCount; i += 83) {
    expect(pts.getY(i)).toBeCloseTo(surface(pts.getX(i), pts.getZ(i)) + .075, 4)
  }
  samples = 0
  step(false)
  expect(samples).toBeLessThan(instanceCount / 20)
  step(true)
  expect(field.drops.geometry.instanceCount).toBeLessThan(instanceCount)
})

test('the weather changes slowly: showers and the dry between them last minutes, clouds gather gradually', () => {
  for (const [season, least] of [['summer', 110], ['autumn', 160]]) {
    const w = createWeather(rng(77)), wet = [], dry = []
    let raining = false, since = 0, jump = 0
    for (let s = 0; s < 20000; s++) {
      const cloud = w.cloud
      w.update(1, .34, season)
      jump = Math.max(jump, Math.abs(w.cloud - cloud))
      // (an autumn flurry is a short one and brings no rain: it only makes the dry spell longer)
      if (w.rain > 0 !== raining) { (raining ? wet : dry).push(s - since); since = s; raining = !raining }
    }
    expect(wet.length).toBeGreaterThan(10)
    expect(Math.min(...wet)).toBeGreaterThan(least)
    expect(Math.min(...dry.slice(1))).toBeGreaterThan(170)
    expect(jump).toBeLessThan(.04)
  }
})

describe('weather controls', () => {
  test('every mode can be set and an unknown one leaves the last alone', () => {
    const w = createWeather(() => .5)
    expect(w.mode).toBe('auto')
    for (const mode of WEATHER_MODES) {
      w.setMode(mode)
      w.setMode('invalid')
      expect(w.mode).toBe(mode)
    }
    expect(w.mode).toBe('auto')
  })

  test('manual weather works in any season, including at night, without mixing precipitation', () => {
    const w = createWeather(() => .5)
    for (const season of ['summer', 'autumn', 'winter', 'spring']) for (const mode of WEATHER_MODES) {
      w.setMode(mode)
      w.update(.1, .85, season)
      const rain = mode === 'rain' || mode === 'storm'
      expect(w.rain).toBe(+rain)
      expect(w.wet).toBe(+rain)
      expect(w.cloud > 0).toBe(rain || mode === 'overcast' || mode === 'snow')
      expect(w.mist).toBe(+(mode === 'mist'))
      expect(w.snow).toBe(mode === 'auto' ? null : +(mode === 'snow'))
    }
  })

  test('a pinned storm repeats with pauses and stops when cleared', () => {
    const w = createWeather(() => .5)
    w.setMode('storm')
    w.update(1.05, .34, 'winter')
    expect(w.flash).toBeGreaterThan(0)
    expect(w.thunder).toBe(1)
    for (let i = 0; i < 240; i++) w.update(.1, .34, 'winter', true)
    expect(w.thunder).toBe(2)
    expect(w.flash).toBe(0)
    w.setMode('clear')
    w.update(30, .34, 'summer')
    expect(w.thunder).toBe(2)
    expect(w.flash + w.rain + w.cloud).toBe(0)
  })

  test('auto resumes the paused shower', () => {
    const w = createWeather(() => 0)
    w.update(110 * WEATHER_PACE, .34, 'summer')
    expect(w.rain).toBe(1)
    w.setMode('clear')
    w.update(500, .34, 'summer')
    expect(w.rain).toBe(0)
    w.setMode('auto')
    w.update(.1, .34, 'summer')
    expect(w.rain).toBe(1)
  })

  test('summer snow is visual only, winter snowfall controls the winter shower cap', () => {
    const scene = new Scene(), camera = new PerspectiveCamera()
    const winter = buildWinter(scene, { water: new Mesh(undefined, standardMat()), boats: [], quality: 'low' })
    const step = snow => winter.update(.1, camera, 100, 1, 0, snow)
    expect(step(1)).toBe(0)
    expect(scene.children[0].visible).toBe(true)
    expect(winter.fall).toBe(0)
    winter.set(true, true)
    expect(step(0)).toBe(1)
    expect(scene.children[0].visible).toBe(false)
    expect(winter.fall).toBe(0)
    step(1)
    expect(winter.fall).toBe(1)
    step(null)
    expect(scene.children[0].visible).toBe(true)
  })
})

test('spring has the most mist, autumn has the most rain and only light occasional snow', () => {
  function sample(season) {
    const w = createWeather(rng(931))
    let rain = 0, snow = 0, mist = 0, peak = 0, mixed = false
    let tod = 0
    for (let t = 0; t < 100 * CYCLE; t++) {
      tod = stepTod(tod, 'cycle', 1, { season }).tod
      w.update(1, tod, season)
      if (w.rain > 0) rain++
      if (w.mist > 0) mist++
      if (w.snow > 0) {
        snow++
        peak = Math.max(peak, w.snow)
        if (w.wet || w.rain) mixed = true
      }
    }
    expect(mixed).toBe(false)
    return { rain, snow, mist, peak }
  }
  const spring = sample('spring'), summer = sample('summer'), autumn = sample('autumn'), winter = sample('winter')
  expect(spring.mist).toBeGreaterThan(summer.mist)
  expect(summer.mist).toBeGreaterThan(0)
  expect(autumn.mist + winter.mist + winter.rain).toBe(0)
  expect(autumn.rain).toBeGreaterThan(1.5 * Math.max(spring.rain, summer.rain))
  expect(spring.snow + summer.snow).toBe(0)
  expect(autumn.snow).toBeGreaterThan(0)
  expect(autumn.snow).toBeLessThan(100 * CYCLE * .03)
  expect(autumn.peak).toBeLessThan(.4)
})

test('automatic winter has frequent heavy snow and fully clear breaks', () => {
  const scene = new Scene(), camera = new PerspectiveCamera()
  const winter = buildWinter(scene, { water: new Mesh(undefined, standardMat()), boats: [], quality: 'low' })
  winter.set(true, true)
  let heavy = 0, clear = 0
  for (let i = 0; i < 1200 * WEATHER_PACE; i++) {
    winter.update(1, camera, 100, 1, 0)
    if (!scene.children[0].visible) clear++
    else if (winter.fall > .8) heavy++
  }
  expect(heavy).toBeGreaterThan(400 * WEATHER_PACE)
  expect(clear).toBeGreaterThan(120 * WEATHER_PACE)
})
