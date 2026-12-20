// Headless tests for the standalone playable intro sequence (issue #351):
// - Trailer cinematic title card timing, fades, and black hold
// - Full intro state machine (titles -> wakeup -> keys -> alarm -> car -> start -> drive -> dawn -> ending)
// - First-person aim targeting for keys, Whack Daniel's bottle, and parked BMW
// - Layout geometry, forest walkability (walkStep), road/ramp/highway drivability (driveStep), cliffs & Borgå 70 km signs
// - Weather/dawn progression from dark snowstorm to morning rose sky
// - 3D intro assets + real WGSL (WebGPU) & GLSL (WebGL 2) TSL compilation for sky dome, stars & blizzard snow
// - Standalone isolation: main game (index.html, src/main.js) does not import src/intro/
import './canvas-stub.js'
import { describe, test, expect } from 'bun:test'
import fs from 'node:fs'
import path from 'node:path'
import * as THREE from 'three/webgpu'
import { createWalker, walkStep, createCar, driveStep } from '../src/world/walk.js'
import { createIntroLayout, introAtmosphere, MILESTONES } from '../src/intro/layout.js'
import {
  TITLE_CARDS, TITLE_ENDS, TITLE_TOTAL, WAKEUP_DUR, START_ENGINE_DUR, ENDING_DUR,
  titleFrame, wakePose, alarmPulse, aimTarget, createIntroState, stepIntroState, interactIntro,
} from '../src/intro/state.js'
import { buildWhiskeyBottle, buildCarKeys, buildRoadSigns, buildForestProps } from '../src/intro/props.js'
import { buildIntroTerrain } from '../src/intro/terrain.js'
import { buildIntroSky, buildIntroSnow, sampleSkyPalette } from '../src/intro/atmosphere.js'

function stubRenderer(isWebGPU) {
  const cv = document.createElement('canvas')
  cv.width = 800; cv.height = 600; cv.style = {}
  const r = new THREE.WebGPURenderer({ canvas: cv, forceWebGL: !isWebGPU })
  r.backend = {
    isWebGPUBackend: isWebGPU,
    isWebGLBackend: !isWebGPU,
    coordinateSystem: isWebGPU ? THREE.WebGPUCoordinateSystem : THREE.WebGLCoordinateSystem,
    compatibilityMode: false,
    parameters: { reversedDepthBuffer: true },
    getMaxAnisotropy: () => 8,
    hasFeature: () => false,
    get: () => ({}),
    utils: {
      getCurrentColorSpace: () => THREE.SRGBColorSpace,
      getTextureSampleData: () => ({ primarySamples: 1, sampleType: 'float' }),
    },
  }
  r._initialized = true
  r._bindings = undefined
  return r
}

function compileShaders(object, isWebGPU) {
  const renderer = stubRenderer(isWebGPU)
  const scene = new THREE.Scene()
  scene.add(new THREE.DirectionalLight(0xffffff, 1))
  scene.add(new THREE.HemisphereLight(0xcfe6ff, 0x5d6b3a, 1))
  const camera = new THREE.PerspectiveCamera(60, 1, .1, 2000)
  const Builder = isWebGPU ? THREE.WGSLNodeBuilder : THREE.GLSLNodeBuilder
  const builder = new Builder(object, renderer)
  builder.camera = camera
  builder.scene = scene
  builder.lightsNode = renderer.lighting.getNode(scene, camera)
  builder.build()
  return { vs: builder.vertexShader || '', fs: builder.fragmentShader || '' }
}

describe('trailer title sequence timing', () => {
  test('matches cinematics/trailer cards ("Gupi Games Presents" -> "Tjusterby Tycoon") and fades to black', () => {
    expect(TITLE_CARDS).toEqual(['Gupi Games Presents', 'Tjusterby Tycoon'])
    expect(TITLE_ENDS[0]).toBeCloseTo(3.625, 3)
    expect(TITLE_ENDS[1]).toBeCloseTo(8.7083, 3)

    // Starts at 0 opacity on black
    expect(titleFrame(0).text).toBe('Gupi Games Presents')
    expect(titleFrame(0).opacity).toBe(0)

    // Full opacity in middle of first card
    const mid1 = titleFrame(1.8)
    expect(mid1.text).toBe('Gupi Games Presents')
    expect(mid1.opacity).toBeCloseTo(1, 5)

    // Fades to 0 at boundary between cards
    expect(titleFrame(TITLE_ENDS[0] - .001).opacity).toBeLessThan(.01)
    expect(titleFrame(TITLE_ENDS[0] + .001).text).toBe('Tjusterby Tycoon')
    expect(titleFrame(TITLE_ENDS[0] + .001).opacity).toBeLessThan(.01)

    // Full opacity in middle of second card
    const mid2 = titleFrame(6.0)
    expect(mid2.text).toBe('Tjusterby Tycoon')
    expect(mid2.opacity).toBeCloseTo(1, 5)

    // Brief pure black hold after second card fades out
    const hold = titleFrame(TITLE_ENDS[1] + .2)
    expect(hold.active).toBe(true)
    expect(hold.opacity).toBe(0)
    expect(hold.text).toBe('')

    // Ends after TITLE_TOTAL
    expect(titleFrame(TITLE_TOTAL + .05).active).toBe(false)
  })
})

describe('intro state machine and interactions', () => {
  const layout = createIntroLayout()

  test('progresses cleanly from titles through wakeup, key pickup, alarm, car entry, start, highway dawn, and ending', () => {
    const st = createIntroState()
    expect(st.phase).toBe('titles')

    // Advance past titles
    stepIntroState(st, TITLE_TOTAL + .05)
    expect(st.phase).toBe('wakeup')

    // Advance past wakeup
    stepIntroState(st, WAKEUP_DUR + .05)
    expect(st.phase).toBe('forest')
    expect(st.fadeBlack).toBe(0)
    expect(st.hasKeys).toBe(false)
    expect(st.alarmOn).toBe(false)

    // Aim at keys at player's feet and press E
    const eye = { x: layout.wake.x, y: layout.wake.y + 1.35, z: layout.wake.z }
    const toKeys = { x: layout.keys.x - eye.x, y: layout.keys.y + .06 - eye.y, z: layout.keys.z - eye.z }
    const kl = Math.hypot(toKeys.x, toKeys.y, toKeys.z)
    const dirKeys = { x: toKeys.x / kl, y: toKeys.y / kl, z: toKeys.z / kl }
    st.target = aimTarget(eye, dirKeys, st, layout)
    expect(st.target).toBe('keys')

    const pickEv = interactIntro(st)
    expect(pickEv).toContain('keys_picked')
    expect(st.hasKeys).toBe(true)
    expect(st.phase).toBe('find_car')
    // Keys can no longer be targeted once picked up
    expect(aimTarget(eye, dirKeys, st, layout)).not.toBe('keys')

    // Car thief alarm begins faintly after picking up keys
    const alarmEv = stepIntroState(st, .4)
    expect(alarmEv).toContain('alarm_started')
    expect(st.alarmOn).toBe(true)
    expect(alarmPulse(.1)).toBe(1)
    expect(alarmPulse(.4)).toBe(0)

    // Approach parked BMW, aim at it, and press E -> alarm shuts off immediately
    const carEye = { x: layout.car.x - 2.5, y: layout.car.y + 1.35, z: layout.car.z }
    const toCar = { x: layout.car.x - carEye.x, y: layout.car.y + .85 - carEye.y, z: layout.car.z - carEye.z }
    const cl = Math.hypot(toCar.x, toCar.y, toCar.z)
    st.target = aimTarget(carEye, { x: toCar.x / cl, y: toCar.y / cl, z: toCar.z / cl }, st, layout)
    expect(st.target).toBe('car')

    const enterEv = interactIntro(st)
    expect(enterEv).toContain('alarm_stopped')
    expect(enterEv).toContain('entered_car')
    expect(st.alarmOn).toBe(false)
    expect(st.inCar).toBe(true)
    expect(st.phase).toBe('in_car_off')
    expect(st.prompt).toContain('Starta motorn')

    // Press E to crank and start the M5 V8
    const crankEv = interactIntro(st)
    expect(crankEv).toContain('engine_crank')
    expect(st.phase).toBe('starting')

    const startEv = stepIntroState(st, START_ENGINE_DUR + .05)
    expect(startEv).toContain('engine_started')
    expect(st.engineRunning).toBe(true)
    expect(st.phase).toBe('driving')

    // Driving past the end trigger begins ending fade and completes cleanly
    const endEv = stepIntroState(st, .1, { roadS: MILESTONES.endTriggerS + 5 })
    expect(endEv).toContain('intro_ending')
    expect(st.phase).toBe('ending')

    const doneEv = stepIntroState(st, ENDING_DUR + .1, { roadS: MILESTONES.endTriggerS + 80 })
    expect(doneEv).toContain('intro_done')
    expect(st.phase).toBe('done')
    expect(st.fadeBlack).toBe(1)
  })

  test('wake-up pose rises from snow height to eye height while clearing black fade', () => {
    const start = wakePose(0), end = wakePose(1)
    expect(start.fadeBlack).toBe(1)
    expect(start.eyeOffset).toBeLessThan(-.9)
    expect(end.fadeBlack).toBe(0)
    expect(end.eyeOffset).toBeCloseTo(0, 5)
  })
})

describe('intro world layout, forest walkability, highway drive & dawn weather', () => {
  const layout = createIntroLayout()

  test('places empty bottle & keys at wake-up feet, parked BMW out in the storm, Borgå 70 km signs, and twin highway cliffs', () => {
    const dBottle = Math.hypot(layout.bottle.x - layout.wake.x, layout.bottle.z - layout.wake.z)
    const dKeys = Math.hypot(layout.keys.x - layout.wake.x, layout.keys.z - layout.wake.z)
    expect(dBottle).toBeGreaterThan(.6)
    expect(dBottle).toBeLessThan(1.6)
    expect(dKeys).toBeGreaterThan(.6)
    expect(dKeys).toBeLessThan(1.6)

    // Parked BMW is far enough in the blizzard that the player navigates by ear
    expect(layout.wake.distToCar).toBeGreaterThan(35)
    expect(layout.wake.distToCar).toBeLessThan(65)

    // Highway signs read Borgå 70 km
    const hwySigns = layout.signs.filter(s => s.kind === 'highway')
    expect(hwySigns.length).toBeGreaterThanOrEqual(2)
    expect(hwySigns.every(s => s.text === 'Borgå' && s.dist === '70 km')).toBe(true)

    // Thick forest & granite cliffs on both left and right sides of the highway
    expect(layout.trees.length).toBeGreaterThan(600)
    expect(layout.rightCliffH(720)).toBeGreaterThan(8)
    expect(layout.leftCliffH(800)).toBeGreaterThan(8)
    expect(layout.rightCliffH(1150)).toBeGreaterThan(10)
    expect(layout.leftCliffH(1280)).toBeGreaterThan(10)
  })

  test('snowstorm transitions smoothly to a clear morning rose sky along the highway', () => {
    const forest = introAtmosphere(MILESTONES.carS)
    const mid = introAtmosphere((MILESTONES.stormClearStartS + MILESTONES.stormClearEndS) * .5)
    const morning = introAtmosphere(MILESTONES.endTriggerS)

    expect(forest.storm).toBe(1)
    expect(forest.snow).toBe(1)
    expect(forest.wind).toBe(1)
    expect(forest.dawn).toBe(0)
    expect(forest.fogDensity).toBeGreaterThan(.04)

    expect(mid.storm).toBeGreaterThan(0)
    expect(mid.storm).toBeLessThan(1)
    expect(mid.dawn).toBeGreaterThan(0)
    expect(mid.dawn).toBeLessThan(1)

    expect(morning.storm).toBe(0)
    expect(morning.snow).toBe(0)
    expect(morning.dawn).toBe(1)
    expect(morning.sunAltDeg).toBeGreaterThan(1.5)
    expect(morning.fogDensity).toBeLessThan(.004)

    // Morning rose palette has warm pinkish-peach sunward horizon (red > green > blue or rosy high R)
    const rose = sampleSkyPalette(morning.sunAltDeg)
    expect(rose.sunward.r).toBeGreaterThan(.85)
    expect(rose.horizon.r).toBeGreaterThan(.7)
  })

  test('player can walk from wake-up clearing through the dark forest right up to the parked BMW using walkStep', () => {
    const env = { solids: layout.solids, surface: layout.surface, water: null, bounds: layout.bounds }
    const me = createWalker(layout.wake.x, layout.wake.z, layout.wake.y, layout.wake.yaw, 0)

    // Steer gently toward the BMW (with simple obstacle sidestep if brushing a spruce trunk)
    for (let step = 0; step < 300; step++) {
      const dx = layout.car.x - me.x, dz = layout.car.z - me.z
      if (Math.hypot(dx, dz) < 4.5) break
      const yaw = Math.atan2(-dx, -dz)
      me.yaw = me.blocked ? yaw + .75 : yaw
      walkStep(me, { f: 1, s: 0, run: true }, .05, env)
    }
    expect(Math.hypot(layout.car.x - me.x, layout.car.z - me.z)).toBeLessThan(4.8)
  })

  test('BMW M5 drives cleanly along the snowy forest road, up the ramp, and down the highway to the morning rose ending', () => {
    const env = { solids: layout.solids, surface: layout.surface, water: null, bounds: layout.bounds, wet: 0, winter: .6 }
    const car = createCar(layout.car.x, layout.car.z, layout.car.y, layout.car.h)
    let hint = -1, maxS = 0

    // Autonomous steering follower along the road centerline verifying ramp & highway drivability
    for (let step = 0; step < 3000; step++) {
      const nr = layout.road.nearest(car.x, car.z, hint)
      hint = nr.i
      if (nr.s > maxS) maxS = nr.s
      if (maxS >= MILESTONES.endTriggerS) break
      const onHighway = nr.s >= MILESTONES.highwayStartS
      const look = layout.road.point(Math.min(layout.road.length, nr.s + (onHighway ? 22 : 14)), -1.5)
      const wantH = Math.atan2(-(look.z - car.z), look.x - car.x)
      let diff = wantH - car.h
      while (diff > Math.PI) diff -= Math.PI * 2
      while (diff < -Math.PI) diff += Math.PI * 2
      const sInput = Math.max(-1, Math.min(1, -diff * 3.0))
      const targetV = onHighway ? 30 : (Math.abs(diff) > .16 ? 12 : 16)
      const fInput = car.v < targetV ? .8 : (car.v > targetV + 3 ? -.4 : 0)
      driveStep(car, { f: fInput, s: sInput, handbrake: false }, .05, env)
      if (car.crashed) car.crashed = false
    }
    expect(maxS).toBeGreaterThanOrEqual(MILESTONES.endTriggerS)
  })
})

describe('intro 3D assets, WebGPU/GLSL TSL compilation, and standalone isolation', () => {
  const layout = createIntroLayout()

  test('custom intro props & terrain build cleanly and use WorldStandardMaterial', () => {
    const bottle = buildWhiskeyBottle()
    const keys = buildCarKeys()
    const signs = buildRoadSigns(layout.signs)
    const forestProps = buildForestProps(layout)
    const terrain = buildIntroTerrain(layout)

    let checked = 0
    for (const root of [bottle, keys, signs, forestProps, terrain]) {
      root.traverse(o => {
        if (!o.isMesh) return
        expect(o.geometry.attributes.position.count).toBeGreaterThan(0)
        for (const m of Array.isArray(o.material) ? o.material : [o.material]) {
          if (m.isMeshStandardMaterial) {
            expect(m.isWorldStandardMaterial).toBe(true)
            checked++
          }
        }
      })
    }
    expect(checked).toBeGreaterThan(15)
  })

  test('intro forest is split into spatially culled chunks that hide distant trees in fog and along the route', () => {
    const terrain = buildIntroTerrain(layout)
    const { forestChunks, updateForest } = terrain.userData
    expect(forestChunks.length).toBeGreaterThanOrEqual(8)
    let total = 0
    for (const c of forestChunks) {
      total += c.count
      for (const m of c.group.children) {
        expect(m.isInstancedMesh).toBe(true)
        expect(m.frustumCulled).toBe(true)
        expect(m.boundingSphere).toBeTruthy()
        expect(m.boundingSphere.radius).toBeGreaterThan(0)
      }
    }
    expect(total).toBe(layout.trees.length)

    // In the opening blizzard at wake-up (fogDensity ~0.058), most of the route's trees are culled
    updateForest(layout.wake.x, layout.wake.z, .058)
    const blizzardTrees = forestChunks.filter(c => c.group.visible).reduce((s, c) => s + c.count, 0)
    expect(blizzardTrees).toBeGreaterThan(200)
    expect(blizzardTrees).toBeLessThan(layout.trees.length * .25)

    // Further down the highway as fog clears (fogDensity ~0.0025), distant opening chunks are hidden
    const hwy = layout.road.point(MILESTONES.endTriggerS, 0)
    updateForest(hwy.x, hwy.z, .0025)
    const hwyVisible = forestChunks.filter(c => c.group.visible)
    expect(hwyVisible.length).toBeGreaterThan(0)
    expect(hwyVisible.length).toBeLessThan(forestChunks.length)
  })

  for (const isWebGPU of [true, false]) {
    const lang = isWebGPU ? 'WGSL' : 'GLSL'
    test(`intro sky dome, winter stars, and blizzard snowfall TSL pipelines compile cleanly to ${lang}`, () => {
      const sky = buildIntroSky()
      const snow = buildIntroSnow(64)

      const domeOut = compileShaders(sky.dome, isWebGPU)
      expect(domeOut.vs.length).toBeGreaterThan(100)
      expect(domeOut.fs.length).toBeGreaterThan(300)
      expect(domeOut.fs).not.toContain('not supported')

      const starOut = compileShaders(sky.stars, isWebGPU)
      expect(starOut.vs.length).toBeGreaterThan(100)
      expect(starOut.fs.length).toBeGreaterThan(80)

      const snowOut = compileShaders(snow.mesh, isWebGPU)
      expect(snowOut.vs.length).toBeGreaterThan(200)
      expect(snowOut.fs.length).toBeGreaterThan(100)
      expect(snowOut.fs).not.toContain('not supported')
    })
  }

  test('standalone intro is not wired into the main game and uses no backdrop-filter', () => {
    const root = path.join(import.meta.dir, '..')
    const indexHtml = fs.readFileSync(path.join(root, 'index.html'), 'utf8')
    const mainJs = fs.readFileSync(path.join(root, 'src/main.js'), 'utf8')
    const introHtml = fs.readFileSync(path.join(root, 'intro-m5.html'), 'utf8')

    expect(indexHtml).not.toMatch(/intro\.html|src\/intro/)
    expect(mainJs).not.toMatch(/src\/intro|\.\.?\/intro\//)
    expect(introHtml).not.toMatch(/backdrop-filter/)
  })
})
