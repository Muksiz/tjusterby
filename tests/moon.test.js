import { describe, test, expect } from 'bun:test'
import * as THREE from 'three/webgpu'
import { moonAt, sunAt, buildSky, MOON_LOW, MOON_RISE } from '../src/world/sky.js'
import { createBloodMoon, BLOOD_CHANCE, BLOOD_EASE, CYCLE, DAY_T, NIGHT_T } from '../src/world/daytime.js'
import { rng } from '../src/world/geo.js'
import './canvas-stub.js'

describe('the moon\'s path', () => {
  test('rises in the east, stands highest in the south at midnight, sets in the west', () => {
    const rise = moonAt(.7), top = moonAt(.85), set = moonAt(.9999)
    expect(rise[0]).toBeGreaterThan(0)
    expect(set[0]).toBeLessThan(0)
    expect(top[0]).toBeCloseTo(0)
    expect(top[2]).toBeGreaterThan(0) // (north is -Z)
    expect(top[1]).toBeCloseTo(MOON_LOW + MOON_RISE)
    expect(rise[1]).toBeCloseTo(MOON_LOW)
  })

  test('a unit vector low enough for the map camera, across from the setting sun', () => {
    for (let t = 0; t < 1; t += .01) {
      const m = moonAt(t)
      expect(Math.hypot(...m)).toBeCloseTo(1)
      expect(m[1]).toBeGreaterThanOrEqual(MOON_LOW - 1e-9)
      expect(m[1]).toBeLessThanOrEqual(MOON_LOW + MOON_RISE + 1e-9)
    }
    expect(moonAt(.71)[0] * sunAt(.69).dir[0]).toBeLessThan(0)
  })
})

describe('the blood moon', () => {
  // runs the clock for seconds at one darkness, returning the last redness
  const run = (moon, seconds, night, dt = .5) => { let a = 0; for (let t = 0; t < seconds; t += dt) a = moon(dt, night); return a }

  test('rolls as a night begins and eases to red', () => {
    let rolls = 0
    const moon = createBloodMoon(() => { rolls++; return 0 })
    expect(run(moon, 60, 0)).toBe(0)
    expect(rolls).toBe(0)
    expect(moon(1, 1)).toBeCloseTo(1 / BLOOD_EASE)
    expect(run(moon, BLOOD_EASE, 1)).toBe(1)
    expect(rolls).toBe(1)
  })

  test('switching the time back and forth does not roll again', () => {
    let rolls = 0
    const moon = createBloodMoon(() => { rolls++; return .99 })
    for (let i = 0; i < 20; i++) { run(moon, 5, 1); run(moon, 5, 0) }
    expect(rolls).toBe(1)
  })

  test('rolls again the next night, and once a cycle while a night is held', () => {
    let rolls = 0
    const moon = createBloodMoon(() => { rolls++; return .99 })
    for (let i = 0; i < 3; i++) { run(moon, CYCLE * .4, 1); run(moon, CYCLE * .6, 0) }
    expect(rolls).toBe(3)
    run(moon, CYCLE * 3 - 1, 1)
    expect(rolls).toBe(6)
  })

  test('is rare', () => {
    const moon = createBloodMoon(rng(5))
    let red = 0
    const nights = 1200
    for (let i = 0; i < nights; i++) {
      if (run(moon, CYCLE * .4, 1, 4) === 1) red++
      run(moon, CYCLE * .6, 0, 4)
    }
    expect(red / nights).toBeGreaterThan(BLOOD_CHANCE * .7)
    expect(red / nights).toBeLessThan(BLOOD_CHANCE * 1.3)
  })

  test('can be forced on', () => {
    const moon = createBloodMoon(() => .99, true)
    expect(moon(.1, 0)).toBe(1)
    expect(run(moon, CYCLE * 2, 1)).toBe(1)
  })
})

describe('the night sky', () => {
  function build() {
    const scene = new THREE.Scene(), bg = new THREE.Color()
    const hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight()
    scene.fog = new THREE.Fog(bg, 1, 2)
    const sky = buildSky(scene, null, { hemi, sun, bg })
    const at = new THREE.Vector3(), eye = new THREE.Vector3(0, 100, 100)
    return { sky, bg, hemi, apply: (tod, o) => sky.apply(tod, { at, eye, ...o }) }
  }

  test('the moonlight and the water\'s glint come from the moon at night, from the sun by day', () => {
    const { sky, apply } = build()
    const night = apply(NIGHT_T), m = moonAt(NIGHT_T)
    expect(night.disc.toArray()).toEqual(m)
    expect(night.glow.b).toBeGreaterThan(night.glow.r)
    expect(sky.moon.position.z - sky.moon.target.position.z).toBeCloseTo(m[2] * 650)
    const day = apply(DAY_T)
    expect(day.disc).toBe(sky.disc)
    expect(day.glow).toBe(sky.glow)
  })

  test('a blood moon paints the sky, the light and the glint red, and only by night', () => {
    const { sky, bg, hemi, apply } = build()
    apply(NIGHT_T)
    expect(bg.b).toBeGreaterThan(bg.r)
    const { glow } = apply(NIGHT_T, { blood: 1 })
    for (const c of [bg, hemi.color, hemi.groundColor, sky.moon.color, glow]) expect(c.r).toBeGreaterThan(c.b * 2)
    apply(DAY_T)
    const usual = [bg.getHex(), hemi.color.getHex()]
    apply(DAY_T, { blood: 1 })
    expect([bg.getHex(), hemi.color.getHex()]).toEqual(usual)
  })
})
