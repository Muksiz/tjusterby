// Cloud shadows (cloudshade.js), tyre tracks in the snow (snowtracks.js) and the wet windscreen (wipers.js, windscreen.js)
import '../scripts/lib/canvas-stub.js'
import { describe, test, expect } from 'bun:test'
import * as THREE from 'three/webgpu'
import { cloudField, createCloudShade, shadeStrength, COVER, SIZE } from '../src/world/cloudshade.js'
import { fairClouds } from '../src/world/cloudswitch.js'
import { createSnowTracks, trackDepth, SEGMENTS, STEP, SHOWER } from '../src/world/snowtracks.js'
import { createWipers, stepWipers, sinceWipe, wiperAt, SWEEP } from '../src/world/wipers.js'
import { createWindscreen } from '../src/assets/vehicles/windscreen.js'
import { standardMat } from '../src/world/material.js'
import { sunAt } from '../src/world/sky.js'

function compile(object, webgpu, sun = new THREE.DirectionalLight()) {
  const cv = document.createElement('canvas')
  cv.width = 800; cv.height = 600; cv.style = {}
  const renderer = new THREE.WebGPURenderer({ canvas: cv, forceWebGL: !webgpu })
  renderer.backend = {
    isWebGPUBackend: webgpu, isWebGLBackend: !webgpu, compatibilityMode: false, parameters: { reversedDepthBuffer: true },
    coordinateSystem: webgpu ? THREE.WebGPUCoordinateSystem : THREE.WebGLCoordinateSystem,
    getMaxAnisotropy: () => 8, hasFeature: () => false, get: () => ({}),
    utils: { getCurrentColorSpace: () => THREE.SRGBColorSpace, getTextureSampleData: () => ({ primarySamples: 1, sampleType: 'float' }) },
  }
  renderer._initialized = true
  renderer._bindings = undefined
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera()
  scene.add(sun)
  const builder = new (webgpu ? THREE.WGSLNodeBuilder : THREE.GLSLNodeBuilder)(object, renderer)
  // (the renderer fills the lights in as it walks the scene: without them nothing here would be lit)
  Object.assign(builder, { camera, scene, lightsNode: renderer.lighting.getNode(scene, camera).setLights([sun]) })
  builder.build()
  return builder.fragmentShader
}

describe('cloud shadows', () => {
  const fair = { mode: 'auto', cloud: 0, mist: 0 }
  test('the field covers the share of the land it says, and tiles', () => {
    const f = cloudField()
    expect(f.filter(v => v / 255 > 1 - COVER).length / f.length).toBeCloseTo(COVER, 1)
    let seam = 0, inside = 0
    for (let j = 0; j < SIZE; j++) {
      seam = Math.max(seam, Math.abs(f[j * SIZE] - f[j * SIZE + SIZE - 1]))
      for (let i = 1; i < SIZE; i++) inside = Math.max(inside, Math.abs(f[j * SIZE + i] - f[j * SIZE + i - 1]))
    }
    expect(seam).toBeLessThanOrEqual(inside)
  })
  test('only under a fair sky with the sun up', () => {
    expect(shadeStrength(fair, .7)).toBe(1)
    for (const w of [{ ...fair, mode: 'clear' }, { ...fair, cloud: 1 }, { ...fair, mist: 1 }]) expect(shadeStrength(w, .7)).toBe(0)
    expect(shadeStrength(fair, .05)).toBe(0)
    fairClouds.on = false // (the player's setting)
    try { expect(shadeStrength(fair, .7)).toBe(0) } finally { fairClouds.on = true }
  })
  test("the sky's colour reaches the sun, the wind moves the clouds, and both backends compile it", () => {
    const sun = new THREE.DirectionalLight(0xffffff, 3), shade = createCloudShade(sun)
    sun.color.set(1, .5, 0); sun.intensity = 2
    shade.update(100, fair, .7)
    expect(shade.light.value.toArray()).toEqual([2, 1, 0])
    expect(shade.drift.value.x).toBeGreaterThan(0)
    for (const gpu of [true, false]) {
      const mesh = new THREE.Mesh(new THREE.BoxGeometry(), standardMat({}))
      expect(compile(mesh, gpu, sun).length).toBeGreaterThan(compile(mesh, gpu).length)
    }
  })
  test('they are at full strength for a good part of a summer day', () => {
    let full = 0
    for (let i = 0; i < 100; i++) if (shadeStrength(fair, sunAt(i / 100).dir[1]) > .95) full++
    expect(full).toBeGreaterThan(20)
  })
})

describe('tyre tracks in the snow', () => {
  const ground = kind => ({ wheel(x, z, top, contact) { if (contact) contact.surface = kind; return 1 } })
  const drive = (tracks, surface, { n = 20, winter = 1, road = null, step = 1, car = { kind: 'm5', x: 0, y: 1, z: 0, h: 0 } } = {}) => {
    let laid = 0
    for (let i = 0; i < n; i++) { car.x += step; laid += tracks.record(car, surface, winter, road) }
    return laid
  }
  test('snow lies on the ground and on unploughed roads only', () => {
    expect(trackDepth('ground', 0, 0, 1, 1, null)).toBe(1)
    expect(trackDepth('ground', 0, 0, 0, 1, null)).toBe(0)
    expect(trackDepth('ground', 0, 0, 1, 0, null)).toBe(0)
    expect(trackDepth('asphalt', 0, 0, 1, 1, { depthAt: () => .85 })).toBe(1)
    expect(trackDepth('asphalt', 0, 0, 1, 1, { depthAt: () => .12 })).toBe(0)
    expect(trackDepth('asphalt', 0, 0, 1, 1, null)).toBe(0)
  })
  test('both rear wheels lay joined pieces; none in summer, at rest or on a ploughed road', () => {
    const t = createSnowTracks(new THREE.Scene())
    expect(drive(t, ground('ground'), { winter: 0 })).toBe(0)
    expect(drive(t, ground('asphalt'), { road: { depthAt: () => .12 } })).toBe(0)
    expect(drive(t, ground('ground'), { step: 0 })).toBe(0)
    expect(t.mesh.visible).toBe(false)
    expect(drive(t, ground('ground'))).toBeGreaterThan(36)
    expect(t.mesh.visible).toBe(true)
    // (a wheel's next piece starts where its last one ended)
    const p = t.mesh.geometry.attributes.position, at = i => [p.getX(i), p.getY(i), p.getZ(i)]
    expect(at(2 * 4)).toEqual(at(2)); expect(at(2 * 4 + 1)).toEqual(at(3))
    expect(Math.abs(p.getZ(0) - p.getZ(4))).toBeGreaterThan(1)
  })
  test('a jump starts a new track, and the ring never outgrows its buffers', () => {
    const t = createSnowTracks(new THREE.Scene())
    drive(t, ground('ground'), { n: 3 })
    const n = t.count
    t.record({ kind: 'm5', x: 500, y: 1, z: 0, h: 0 }, ground('ground'), 1)
    expect(t.count).toBe(n)
    drive(t, ground('ground'), { n: SEGMENTS, step: STEP * 1.3 })
    expect(t.count).toBe(SEGMENTS)
    expect(t.mesh.geometry.drawRange.count).toBe(SEGMENTS * 6)
  })
  test('a heavy shower fills them, and they go with the winter', () => {
    const t = createSnowTracks(new THREE.Scene())
    drive(t, ground('ground'))
    for (let i = 0; i < 10 / SHOWER; i++) t.update(.1, 1, 1)
    expect(t.level).toBeGreaterThan(1)
    t.update(.1, 0, 0)
    expect(t.count).toBe(0)
    expect(t.mesh.visible).toBe(false)
  })
  test('both backends compile them', () => {
    const t = createSnowTracks(new THREE.Scene())
    for (const gpu of [true, false]) expect(compile(t.mesh, gpu).length).toBeGreaterThan(500)
  })
})

describe('the wet windscreen', () => {
  test('sinceWipe is the time since the blade was really there', () => {
    const c = .9 * SWEEP, gap = 3
    for (const q of [.1, .5, .9]) {
      for (const now of [.02, .3 * SWEEP, c, 2.5]) {
        const ago = sinceWipe(q, now, gap), then = now - ago
        expect(ago).toBeGreaterThanOrEqual(0)
        expect(wiperAt(then >= 0 ? then : then + gap)).toBeCloseTo(q, 5)
      }
    }
  })
  test('the wipers start with the rain, go faster in heavy rain, and rest once it is over', () => {
    const sweeps = (w, rain, s) => { let k = 0; for (let i = 0; i < s * 60; i++) { const n = w.n; stepWipers(w, 1 / 60, rain, 50); if (w.n !== n) k++ } return k }
    const w = createWipers()
    expect(sweeps(w, 0, 5)).toBe(0)
    const light = sweeps(w, .3, 20), heavy = sweeps(w, 1, 20)
    expect(light).toBeGreaterThan(3)
    expect(heavy).toBeGreaterThan(light * 2)
    sweeps(w, 0, 20)
    expect(w.water).toBe(0)
    expect(wiperAt(w.c)).toBe(0)
    expect(sweeps(w, 0, 10)).toBe(0)
  })
  for (const kind of ['m5', 'supra']) test(`${kind}: the glass hides again when dry, the blades stay on it, and both backends compile it`, () => {
    const s = createWindscreen(kind)
    for (let i = 0; i < 180; i++) s.update(1 / 60, 1, 60, 0)
    expect(s.group.visible).toBe(true)
    for (const gpu of [true, false]) expect(compile(s.glass, gpu).length).toBeGreaterThan(1000)
    s.glass.geometry.computeBoundingBox()
    const box = s.glass.geometry.boundingBox.clone().expandByScalar(.09)
    for (let i = 0; i < 80; i++) {
      s.update(1 / 60, 1, 60, 0)
      s.group.updateMatrixWorld(true)
      for (const b of s.blades) expect(box.containsBox(new THREE.Box3().setFromObject(b))).toBe(true)
    }
    for (let i = 0; i < 1200; i++) s.update(1 / 60, 0, 60, 0)
    expect(s.group.visible).toBe(false)
  })
})
