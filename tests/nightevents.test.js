import { describe, test, expect } from 'bun:test'
import * as THREE from 'three/webgpu'
import { createNightEvents, fireballLight, NIGHT_EVENTS, EVENT_CHANCES, EVENT_EASE, FIREBALL_EVERY, FIREBALL_TIME } from '../src/world/nightevents.js'
import { CYCLE, DAY_T, NIGHT_T } from '../src/world/daytime.js'
import { buildSky } from '../src/world/sky.js'
import { rng } from '../src/world/geo.js'
import '../scripts/lib/canvas-stub.js'

// runs the clock for seconds at one darkness, returning the last amounts
const run = (events, seconds, night, dt = .5) => { let a; for (let t = 0; t < seconds; t += dt) a = events(dt, night); return a }
const none = { blood: 0, aurora: 0, meteors: 0 }

describe('the rare nights', () => {
  for (const [i, name] of NIGHT_EVENTS.entries()) {
    const before = NIGHT_EVENTS.slice(0, i).reduce((s, k) => s + EVENT_CHANCES[k], 0)
    test(`${name} comes on as a night begins, alone`, () => {
      const events = createNightEvents(() => before + EVENT_CHANCES[name] / 2)
      expect(run(events, 60, 0)).toEqual(none)
      expect(events(1, 1)[name]).toBeCloseTo(1 / EVENT_EASE)
      expect(run(events, EVENT_EASE, 1)).toEqual({ ...none, [name]: 1 })
    })
  }

  test('most nights have nothing', () => {
    const events = createNightEvents(() => Object.values(EVENT_CHANCES).reduce((s, v) => s + v) + .001)
    expect(run(events, 60, 1)).toEqual(none)
  })

  test('each has its share of the nights, the blood moon the smallest', () => {
    const events = createNightEvents(rng(5)), seen = { ...none }, nights = 3000
    for (let i = 0; i < nights; i++) {
      const a = run(events, CYCLE * .4, 1, 4)
      for (const k of NIGHT_EVENTS) seen[k] += a[k] === 1
      expect(a.blood + a.aurora + a.meteors).toBeLessThanOrEqual(1)
      run(events, CYCLE * .6, 0, 4)
    }
    for (const k of NIGHT_EVENTS) {
      expect(seen[k] / nights).toBeGreaterThan(EVENT_CHANCES[k] * .8)
      expect(seen[k] / nights).toBeLessThan(EVENT_CHANCES[k] * 1.2)
    }
    expect(Math.min(seen.aurora, seen.meteors)).toBeGreaterThan(seen.blood)
  })

  test('switching the time back and forth does not roll again', () => {
    let rolls = 0
    const events = createNightEvents(() => { rolls++; return .99 })
    for (let i = 0; i < 20; i++) { run(events, 5, 1); run(events, 5, 0) }
    expect(rolls).toBe(1)
  })

  test('rolls again the next night, and once a cycle while a night is held', () => {
    let rolls = 0
    const events = createNightEvents(() => { rolls++; return .99 })
    for (let i = 0; i < 3; i++) { run(events, CYCLE * .4, 1); run(events, CYCLE * .6, 0) }
    expect(rolls).toBe(3)
    run(events, CYCLE * 3 - 1, 1)
    expect(rolls).toBe(6)
  })

  test('can be forced on', () => {
    const events = createNightEvents(() => 0, ['aurora', 'meteors'])
    expect(events(.1, 0)).toEqual({ blood: 0, aurora: 1, meteors: 1 })
    expect(run(events, CYCLE * 2, 1)).toEqual({ blood: 0, aurora: 1, meteors: 1 })
  })

  test('the fireball flares once a beat and is dark between', () => {
    expect(fireballLight(0)).toBe(0)
    expect(fireballLight(FIREBALL_TIME * .55)).toBeCloseTo(1)
    expect(fireballLight(FIREBALL_EVERY * 3 + FIREBALL_TIME * .55)).toBeCloseTo(1)
    expect(fireballLight(FIREBALL_TIME + 1)).toBe(0)
  })
})

describe('the rare skies', () => {
  function build() {
    const scene = new THREE.Scene(), bg = new THREE.Color()
    const hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight()
    scene.fog = new THREE.Fog(bg, 1, 2)
    const sky = buildSky(scene, null, { hemi, sun, bg })
    const at = new THREE.Vector3(), eye = new THREE.Vector3(0, 100, 100)
    const find = name => sky.dome.getObjectByName(name)
    return { bg, hemi, aurora: find('aurora'), meteors: find('meteors'), apply: (tod, o) => sky.apply(tod, { at, eye, clock: 30, ...o }) }
  }

  test('neither is drawn on an ordinary night, nor by day', () => {
    const { apply, aurora, meteors } = build()
    apply(NIGHT_T)
    expect([aurora.visible, meteors.visible]).toEqual([false, false])
    apply(DAY_T, { aurora: 1, meteors: 1 })
    expect([aurora.visible, meteors.visible]).toEqual([false, false])
  })

  test('the northern lights turn the sky and the map green, unless it is overcast', () => {
    const { apply, aurora, bg, hemi } = build()
    apply(NIGHT_T)
    const plain = [bg.g, hemi.color.g, hemi.intensity]
    apply(NIGHT_T, { aurora: 1 })
    expect(aurora.visible).toBe(true)
    expect(bg.g).toBeGreaterThan(plain[0])
    expect(hemi.color.g).toBeGreaterThan(plain[1])
    expect(hemi.intensity).toBeGreaterThan(plain[2])
    apply(NIGHT_T, { aurora: 1, weather: { rain: 1, cloud: 1, flash: 0 } })
    expect(aurora.visible).toBe(false)
  })

  test('the shower flies, its fireball lights the map, and it rests with reduced motion', () => {
    const { apply, meteors, hemi } = build()
    apply(NIGHT_T, { meteors: 1, clock: FIREBALL_EVERY + FIREBALL_TIME + 1 })
    expect(meteors.visible).toBe(true)
    const dark = hemi.intensity
    apply(NIGHT_T, { meteors: 1, clock: FIREBALL_EVERY + FIREBALL_TIME * .55 })
    expect(hemi.intensity).toBeGreaterThan(dark * 1.3)
    apply(NIGHT_T, { meteors: 1, clock: 0 })
    expect(meteors.visible).toBe(false)
  })
})
