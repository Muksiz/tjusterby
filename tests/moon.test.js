import { describe, test, expect } from 'bun:test'
import * as THREE from 'three/webgpu'
import { moonAt, sunAt, buildSky, MOON_LOW, MOON_RISE } from '../src/world/sky.js'
import { DAY_T, NIGHT_T, nightExposure } from '../src/world/daytime.js'
import '../scripts/lib/canvas-stub.js'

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

  // On Låg there is no environment: without the fill, whatever the moon didn't reach was black on the map.
  test('on low quality the shade is lit at night too, not by day, and the light only grows towards the morning', () => {
    const hemi = new THREE.HemisphereLight(), sun = new THREE.DirectionalLight(), at = new THREE.Vector3()
    const sky = buildSky(new THREE.Scene(), null, { hemi, sun, bg: new THREE.Color(), quality: 'low', nightFill: true })
    const lum = c => .2126 * c.r + .7152 * c.g + .0722 * c.b
    // what falls on the ground, and on what faces away from the sun and the moon, as it is shown
    const lit = tod => {
      const { night, dir } = sky.apply(tod, { at }), k = nightExposure(night), shade = (lum(hemi.color) * hemi.intensity + lum(sky.fill.color) * sky.fill.intensity) * k
      return { shade, ground: shade + (lum(sky.moon.color) * sky.moon.intensity * .7 + lum(sun.color) * sun.intensity * dir[1]) * k }
    }
    const midnight = lit(NIGHT_T), day = lit(DAY_T)
    expect(sky.fill.visible).toBe(true)
    expect(sky.fill.intensity).toBe(0)
    expect(midnight.shade).toBeGreaterThan(midnight.ground * .5)
    expect(midnight.ground).toBeLessThan(day.ground * .5)
    // (1 %: the fill, the moon and the exposure don't change at quite the same pace)
    for (let t = NIGHT_T, most = midnight.ground; t < 1.2; t += .005) {
      const { ground } = lit(t % 1)
      expect(ground).toBeGreaterThan(most * .99); most = Math.max(most, ground)
    }
    for (let t = .5; t < NIGHT_T; t += .005) expect(lit(t).ground).toBeGreaterThan(midnight.ground * .99)
    sky.setQuality('high')
    expect(sky.fill.visible).toBe(false)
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

// (packed into a channel of the fair clouds' picture, lossy WebP leaked their outlines into the overcast as cracks)
test('the overcast layer has a texture of its own, repeating round the sky', () => {
  const clouds = new THREE.Texture(), deck = new THREE.Texture()
  const scene = new THREE.Scene()
  const sky = buildSky(scene, null, { hemi: new THREE.HemisphereLight(), sun: new THREE.DirectionalLight(), bg: new THREE.Color(), clouds, deck })
  const sampled = new Set()
  sky.dome.material.colorNode.traverse(n => { if (n.isTextureNode) sampled.add(n.value) })
  expect(sampled.has(deck)).toBe(true)
  expect(deck.wrapS).toBe(THREE.RepeatWrapping)
})
