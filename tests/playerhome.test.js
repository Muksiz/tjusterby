// The player's starting house in Tjusterby (issue #416):
// - Main map placement (world/playerhome.js): pushed back from Tjusterbyvägen, enlarged A-frame, level plot,
//   separate open garage, big fenced yard, greenhouse, swing, entry/exit triggers.
// - Detailed 1:1 metre interior & backyard simulation (world/homeplan.js): walkable doorways/garage/greenhouse/sauna,
//   interactive multi-person backyard swing & sunlit hammock physics, aimless fenced backyard dog AI.
// - 3D builders & Supra oil painting asset verification.
import './canvas-stub.js'
import { rng } from '../src/world/geo.js'
import { buildSurroundings } from '../src/assets/home/surroundings.js'
import { HOME_SCALE } from '../src/world/homeview.js'
import { homeClimate, shelterHeight } from '../src/world/homeclimate.js'
import { createWeather } from '../src/world/weather.js'
import { afterAll, describe, expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import * as THREE from 'three/webgpu'
import {
  PLAYER_HOME, PLAYER_HOME_FROM, homeLocalToWorld, homeWorldToLocal,
  playerHomeHouse, playerHomePads, paintPlayerHome, playerHomeSolids,
  homeEntryAt, playerHomeExitPose,
} from '../src/world/playerhome.js'
import {
  HOME_LAYOUT, HOME_SPAWN, HOME_INTERACTABLES, DOG_ZONE,
  createHomeEnv, homeFloorAt, nearestHomeInteractable, stepHomeWalk,
  createSwingState, stepSwing, createHammockState, stepHammock,
  createDogState, stepDog,
} from '../src/world/homeplan.js'
import { buildPlayerHomeExterior } from '../src/assets/buildings/playerHomeExterior.js'
import { buildHomeArchitecture } from '../src/assets/home/architecture.js'
import { buildHomeInterior } from '../src/assets/home/interior.js'
import { buildHomeBackyard } from '../src/assets/home/backyard.js'
import { mainMap, mainTown, restoreMap } from './mainmap.js'

afterAll(restoreMap)

describe('player starting house on the main map', () => {
  test('only the Tjusterby A-frame moves and enlarges, preserving style and paints', () => {
    const orig = { kind: 'house', style: 'aframe', x: PLAYER_HOME_FROM[0], z: PLAYER_HOME_FROM[1], w: 6.13, d: 5.26, h: 1, a: 2.05, wall: 0x3c4042, roof: 0x5d3a2e }
    const moved = playerHomeHouse(orig)
    expect(moved.playerHome).toBe(true)
    expect(moved.style).toBe('aframe')
    expect(moved.w).toBeGreaterThan(orig.w)
    expect(moved.d).toBeGreaterThan(orig.d)
    expect(moved.x).toBe(PLAYER_HOME.house.x)
    expect(moved.z).toBe(PLAYER_HOME.house.z)
    const other = { ...orig, x: orig.x + 10 }
    expect(playerHomeHouse(other)).toBe(other)
  })

  test('local/world coordinate transforms round-trip accurately', () => {
    for (const [u, v] of [[0, 0], [-6.5, -10.2], [7.2, 4.1]]) {
      const [wx, wz] = homeLocalToWorld(u, v)
      const [ru, rv] = homeWorldToLocal(wx, wz)
      expect(ru).toBeCloseTo(u, 5)
      expect(rv).toBeCloseTo(v, 5)
    }
  })

  test('entry trigger activates at front door and exit spawn stays clear of immediate re-entry', () => {
    const [dx, dz] = homeLocalToWorld(PLAYER_HOME.door.u, PLAYER_HOME.door.v + 0.5)
    const atDoor = homeEntryAt(dx, dz)
    expect(atDoor.near).toBe(true)
    expect(atDoor.enter).toBe(true)

    const exit = playerHomeExitPose()
    const atExit = homeEntryAt(exit.x, exit.z)
    expect(atExit.enter).toBe(false)
  })

  test('separate open garage solids leave the front opening walkable', () => {
    const solids = playerHomeSolids()
    // 3 garage walls (back, left, right) + greenhouse + swing + 5 fence runs = 10 solids
    expect(solids.length).toBe(10)
    const [gx, gz] = homeLocalToWorld(PLAYER_HOME.garage.u, PLAYER_HOME.garage.v + PLAYER_HOME.garage.d / 2)
    // Nothing centered on the garage's open front edge
    expect(solids.some(s => Math.hypot(s.x - gx, s.z - gz) < 0.8)).toBe(false)
  })

  test('paintPlayerHome paints lawn meadow and gravel driveway cleanly', () => {
    const G = { x0: 880, z0: 480, w: 70, h: 70 }, idx = new Uint8Array(G.w * G.h)
    paintPlayerHome(idx, G, { meadow: 3, gravel: 7 })
    const at = (u, v) => {
      const [x, z] = homeLocalToWorld(u, v)
      return idx[Math.floor(z - G.z0) * G.w + Math.floor(x - G.x0)]
    }
    expect(at(0, -8)).toBe(3) // backyard lawn
    expect(at(3.5, 9.5)).toBe(7) // gravel driveway
  })

  test('real main map keeps plot level, pushed back from roads, and clear of neighbours', () => {
    const M = mainMap(), T = mainTown(M)
    const home = T.houses.find(h => h.playerHome)
    expect(home).toBeTruthy()
    const map = { ...T, height: M.L.height, roads: M.L.roads, lanes: [], G: M.meta.ground,
      cv: document.createElement('canvas'), idx: new Uint8Array(0), plant: () => [], free: () => false }
    const view = buildSurroundings(map, false)
    const here = view.group.localToWorld(new THREE.Vector3(home.x, map.height(home.x, home.z), home.z))
    expect(here.length()).toBeLessThan(.001)
    const farm = T.houses.find(h => h.style === 'parstuga' && Math.hypot(h.x - home.x, h.z - home.z) < 70)
    const [u, v] = homeWorldToLocal(farm.x, farm.z)
    const there = view.group.localToWorld(new THREE.Vector3(farm.x, map.height(farm.x, farm.z), farm.z))
    expect(there.x).toBeCloseTo(u * HOME_SCALE)
    expect(there.z).toBeCloseTo(v * HOME_SCALE)
    expect(there.y).toBeGreaterThan(1)
    expect(view.group.children.length).toBeGreaterThan(3)
    view.dispose()
    // Pushed further back from Tjusterbyvägen than original 5.23 roadD
    expect(M.L.roadD(home.x, home.z)).toBeGreaterThan(10)
    // No random auto-garage spawned beside the player's home
    expect(T.garages.filter(g => !g.hall && Math.hypot(g.x - home.x, g.z - home.z) < 12)).toEqual([])
    // Plot pads all share one key and level the ground evenly
    const pads = playerHomePads(M.N, 0)
    expect(new Set(pads.map(p => p.key)).size).toBe(1)
    const ys = []
    for (let u = -8; u <= 8; u += 2) for (let v = -12; v <= 5; v += 2) {
      const [wx, wz] = homeLocalToWorld(u, v)
      expect(M.L.roadD(wx, wz)).toBeGreaterThan(2.5)
      ys.push(M.natural(wx, wz))
    }
    expect(Math.max(...ys) - Math.min(...ys)).toBeLessThan(0.45)
  })
})

describe('detailed house interior & backyard simulation (homeplan.js)', () => {
  const env = createHomeEnv()

  test('spawn, doorways, open garage, greenhouse, bathroom, and sauna are all unobstructed', () => {
    expect(env.solids.hit(HOME_SPAWN.x, HOME_SPAWN.z, 0.26)).toBe(false)
    expect(homeFloorAt(HOME_SPAWN.x, HOME_SPAWN.z)).toBeCloseTo(HOME_LAYOUT.house.floorY, 3)

    // Key walkable doorways & interior spots must be collision-free
    const clearSpots = [
      [-1.5, 5.8], // front doorway
      [0, -5.8], // back double patio doors
      [0, -7.2], // back patio deck
      [-1.35, -2.25], // bathroom doorway
      [-1.95, -3.6], // sauna glass doorway
      [-2.1, -4.1], // standing inside sauna
      [9.2, 6.0], // open garage front entrance (no gate!)
      [9.2, 2.4], // inside open garage bay
      [-6.6, -13.2], // greenhouse open door
      [-9.0, -13.2], // inside greenhouse aisle
      [-1.5, 9.6], // front garden gate
    ]
    for (const [x, z] of clearSpots) {
      expect(env.solids.hit(x, z, 0.26)).toBe(false)
    }

    // Perimeter fence & solid exterior wall must block walking through
    expect(env.solids.hit(-13.0, -10.0, 0.26)).toBe(true)
    expect(env.solids.hit(4.8, 0, 0.26)).toBe(true)
  })

  test('walking out through the front gate triggers exit back to Tjusterby', () => {
    const me = { x: -1.5, z: 9.2, y: 0, yaw: Math.PI } // yaw=PI walks toward +Z
    let exited = false
    for (let i = 0; i < 40 && !exited; i++) {
      exited = stepHomeWalk(me, { f: 1, s: 0, run: false }, 0.05, env)
    }
    expect(exited).toBe(true)
    expect(me.z).toBeGreaterThanOrEqual(HOME_LAYOUT.exitZ)
  })

  test('interactive hotspots include backyard swing, indoor hammock, sauna stove, and front exit', () => {
    const ids = HOME_INTERACTABLES.map(i => i.id)
    expect(ids).toEqual(['swing', 'hammock', 'sauna', 'exit'])
    expect(nearestHomeInteractable(HOME_LAYOUT.swing.x, HOME_LAYOUT.swing.z)?.id).toBe('swing')
    expect(nearestHomeInteractable(HOME_LAYOUT.hammock.x, HOME_LAYOUT.hammock.z)?.id).toBe('hammock')
    expect(nearestHomeInteractable(HOME_LAYOUT.sauna.kiuas.x + 0.5, HOME_LAYOUT.sauna.kiuas.z)?.id).toBe('sauna')
  })

  test('multi-person backyard porch swing pumps up with input and damps gently when empty', () => {
    const sw = createSwingState()
    sw.seated = true
    let maxA = 0
    for (let i = 0; i < 60; i++) {
      const pose = stepSwing(sw, { f: i < 20 ? 1 : 0, pump: true }, 0.05, i * 0.05)
      maxA = Math.max(maxA, Math.abs(pose.angle))
      expect(pose.eye.y).toBeGreaterThan(0.8)
    }
    expect(maxA).toBeGreaterThan(0.25)

    sw.seated = false
    for (let i = 0; i < 120; i++) stepSwing(sw, { f: 0, pump: false }, 0.05, i * 0.05)
    expect(Math.abs(sw.angle)).toBeLessThan(0.12)
  })

  test('indoor hammock sways smoothly under the skylights', () => {
    const hm = createHammockState()
    hm.seated = true
    let maxA = 0
    for (let i = 0; i < 40; i++) {
      const pose = stepHammock(hm, { s: 1 }, 0.05, i * 0.05)
      maxA = Math.max(maxA, Math.abs(pose.angle))
    }
    expect(maxA).toBeGreaterThan(0.08)
  })

  test('dog visits both stations, stays asleep all night and walks back out at dawn', () => {
    const dog = createDogState(), random = rng(54), modes = new Set()
    function advance(night) {
      stepDog(dog, .05, env.solids, null, random, night)
      expect(env.solids.hit(dog.x, dog.z, .29)).toBe(false)
      if (Math.abs(dog.z + 5.8) < .3) expect(Math.abs(dog.x)).toBeLessThan(.2)
      if (dog.mode === 'drink') expect(dog.x + .52).toBeCloseTo(HOME_LAYOUT.bowl.x)
      modes.add(dog.mode)
    }
    for (let i = 0; i < 2400; i++) advance(0)
    expect(modes.has('drink') && modes.has('sleep')).toBe(true)
    for (let i = 0; i < 900; i++) {
      advance(1)
      expect(dog.mode).toBe('sleep')
      expect(dog.rest).toBe(1)
      expect(dog.x).toBe(HOME_LAYOUT.dogBed.x)
      expect(dog.z).toBe(HOME_LAYOUT.dogBed.z)
    }
    for (let i = 0; i < 300; i++) advance(0)
    expect(dog.route).toBeNull()
  })

  test('backyard dog runs aimlessly around the fenced backyard and never escapes', () => {
    const dog = createDogState()
    let seed = 1337
    const rnd = () => { seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0; return seed / 4294967296 }
    const modes = new Set()
    let minX = Infinity, maxX = -Infinity, minZ = Infinity, maxZ = -Infinity
    for (let i = 0; i < 900; i++) {
      stepDog(dog, 0.05, env.solids, { x: 0, z: -9.5 }, rnd)
      if (dog.route) continue
      modes.add(dog.mode)
      expect(dog.x).toBeGreaterThanOrEqual(DOG_ZONE.x0 - 0.01)
      expect(dog.x).toBeLessThanOrEqual(DOG_ZONE.x1 + 0.01)
      expect(dog.z).toBeGreaterThanOrEqual(DOG_ZONE.z0 - 0.01)
      expect(dog.z).toBeLessThanOrEqual(DOG_ZONE.z1 + 0.01)
      minX = Math.min(minX, dog.x); maxX = Math.max(maxX, dog.x)
      minZ = Math.min(minZ, dog.z); maxZ = Math.max(maxZ, dog.z)
    }
    expect(maxX - minX).toBeGreaterThan(4)
    expect(maxZ - minZ).toBeGreaterThan(2)
    expect(modes.size).toBeGreaterThanOrEqual(2)
  })
})

describe('3D assets and Supra oil painting file', () => {
  test('Toyota Supra oil painting asset exists in public/art/bluesupra.jpg', () => {
    expect(existsSync('public/art/bluesupra.jpg')).toBe(true)
  })

  test('exterior, architecture, interior, and backyard 3D scenes build with valid geometry and dispose cleanly', () => {
    const sc = new THREE.Scene()
    const ext = buildPlayerHomeExterior(sc, () => 3.5)
    expect(ext.pickables.length).toBeGreaterThan(0)
    const flag = ext.group.getObjectByName('vimpel').geometry.attributes.position
    expect(flag.getY(14)).toBeLessThan(flag.getY(0) - .5)
    const tip = flag.getZ(14)
    ext.update(1, .05, null, true)
    expect(flag.getZ(14)).toBe(tip)
    ext.update(1.5, 0.05, { x: PLAYER_HOME.house.x, z: PLAYER_HOME.house.z }, false)

    expect(flag.getZ(14)).not.toBe(tip)
    const yardDog = ext.group.getObjectByName('yardDog')
    ext.update(2, .05, null, true, 1, 1)
    expect(yardDog.visible).toBe(false)
    ext.update(3, .05, null, true, 1, 0)
    expect(yardDog.visible).toBe(true)
    const arch = buildHomeArchitecture()
    const interior = buildHomeInterior()
    const backyard = buildHomeBackyard()
    const climate = homeClimate({}, { sun: [0, .8, .6] })
    arch.update(1.2, climate, false)
    expect(arch.sunbeams.visible).toBe(true)
    climate.direct = 0
    arch.update(1.3, climate, false)
    expect(arch.sunbeams.visible).toBe(false)
    interior.triggerLoyly()
    interior.update(1.0, 0.05, 0.2)
    climate.snow = 1
    backyard.update(1.5, climate, { x: 0, y: 1.8, z: -9 })
    expect(backyard.flagpole).toBeTruthy()
    // Flagpole base is registered as a collision solid
    expect(createHomeEnv().solids.hit(HOME_LAYOUT.flagpole.x, HOME_LAYOUT.flagpole.z, 0.26)).toBe(true)

    for (const root of [ext.group, arch.group, interior.group, backyard.group]) {
      let meshCount = 0
      root.traverse(o => {
        if (!o.isMesh || !o.geometry) return
        meshCount++
        const pos = o.geometry.attributes?.position
        if (pos) {
          for (let i = 0; i < Math.min(pos.count, 30); i++) {
            expect(Number.isFinite(pos.getX(i))).toBe(true)
            expect(Number.isFinite(pos.getY(i))).toBe(true)
            expect(Number.isFinite(pos.getZ(i))).toBe(true)
          }
        }
      })
      expect(meshCount).toBeGreaterThan(0)
    }

    arch.dispose()
    interior.dispose()
    backyard.dispose()
  })
})

describe('the climate at home', () => {
  test('the skylights face the same sun as the house on the map', () => {
    const { x, y, z } = homeClimate({}, { sun: [.6, .8, 0] })
    const [east, south] = homeLocalToWorld(x, z)
    expect(east - PLAYER_HOME.house.x).toBeCloseTo(.6)
    expect(south - PLAYER_HOME.house.z).toBeCloseTo(0)
    expect(y).toBe(.8)
  })

  test('manual weather overrides winter showers, and lamps take over under cloud and at night', () => {
    const weather = createWeather(() => .5)
    const inputs = { weather, snowFall: .65 }
    expect(homeClimate({}, inputs).snow).toBe(.65)
    const read = mode => {
      weather.setMode(mode)
      weather.update(.1, .34, 'winter')
      return homeClimate({}, inputs)
    }
    const clear = read('clear')
    expect(clear.snow).toBe(0)
    expect(read('partly').mode).toBe('partly')
    expect(read('overcast').direct).toBe(0)
    expect(read('mist').mist).toBe(1)
    expect(read('rain').wet).toBe(1)
    expect(read('storm').lamps).toBeGreaterThan(clear.lamps)
    weather.flash = .7
    expect(homeClimate({}, inputs, true).flash).toBe(0)
    expect(read('snow').snow).toBe(1)
    expect(homeClimate({}, { night: 1 }).direct).toBe(0)
  })

  test('rain and snow clear the sloped skylights and the other shelters', () => {
    expect(shelterHeight(0, 0)).toBeGreaterThan(HOME_LAYOUT.house.ridgeY)
    expect(shelterHeight(-2.5, -1)).toBeGreaterThan(4.2)
    expect(shelterHeight(2.5, 2)).toBeLessThan(shelterHeight(0, 0))
    expect(shelterHeight(9, 3)).toBeGreaterThan(HOME_LAYOUT.garage.h)
    expect(shelterHeight(-9, -13)).toBeGreaterThan(3)
    expect(shelterHeight(6.4, -12.8)).toBeGreaterThan(HOME_LAYOUT.swing.pivotY)
    expect(shelterHeight(0, -10)).toBe(0)
  })
})
