// The player's starting house in Tjusterby (issue #416):
// - Main map placement (world/playerhome.js): pushed back from Tjusterbyvägen, enlarged A-frame, level plot,
//   separate open garage, big fenced yard, greenhouse, swing, entry/exit triggers.
// - Detailed 1:1 metre interior & backyard simulation (world/home/homeplan.js): walkable doorways/garage/greenhouse/sauna,
//   interactive multi-person backyard swing & sunlit hammock physics, aimless fenced backyard dog AI.
//   doors and blinds to shut, the stair and the loft, the jacuzzi, the clock, what is jumped up on, pushed and sat on.
// - What hangs on the walls (world/home/homeart.js), 3D builders.
import '../scripts/lib/canvas-stub.js'
import { rng } from '../src/world/geo.js'
import { createHomeVista, toHere } from '../src/world/home/homevista.js'
import { HOME_SCALE } from '../src/world/home/homelayout.js'
import { homeClimate, shelterHeight } from '../src/world/home/homeclimate.js'
import { createWeather } from '../src/world/weather.js'
import { afterAll, describe, expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import * as THREE from 'three/webgpu'
import {
  PLAYER_HOME, PLAYER_HOME_FROM, homeLocalToWorld, homeWorldToLocal,
  playerHomeHouse, playerHomePads, paintPlayerHome, playerHomeSolids,
  homeEntryAt, playerHomeExitPose, playerHomeDrive, withPlayerHomeDrive,
} from '../src/world/playerhome.js'
import {
  HOME_LAYOUT, HOME_SPAWN, HOME_WALKER, HOME_INTERACTABLES, DOG_ZONE,
  createHomeEnv, homeFloorAt, nearestHomeInteractable, stepHomeWalk, createHomeEdge,
  createSwingState, stepSwing, createHammockState, stepHammock, hammockSide, besideHammock,
  BED_EYE, BED_RISE_TIME, bedLie, bedLieTime, bedRise, besideBed,
  BEANBAG_SIT_TIME, BEANBAG_RISE_TIME, beanbagSit, beanbagRise,
  JACUZZI_FACE, JACUZZI_PITCH, JACUZZI_SPLASH_T, JACUZZI_SIT_TIME, JACUZZI_RISE_TIME, jacuzziSit, jacuzziRise,
  LOUNGER_SIT_TIME, LOUNGER_RISE_TIME, loungerSit, loungerRise,
  SWING_FACE, SWING_PITCH, SWING_SIT_TIME, SWING_RISE_TIME, swingSit, swingRise,
  createDogState, stepDog, pushSwing, seatOf, homeCeilingAt, homeClockHour, spaOpen, spaSeat, BARREL,
} from '../src/world/home/homeplan.js'
import { vimpel } from '../src/assets/buildings/vimpel.js'
import { buildPlayerHomeExterior } from '../src/assets/buildings/playerHomeExterior.js'
import { buildHomeArchitecture } from '../src/assets/home/architecture.js'
import { roofOver } from '../src/assets/home/pieces.js'
import { buildHomeInterior } from '../src/assets/home/interior.js'
import { buildHomeBackyard } from '../src/assets/home/backyard.js'
import { PAINTINGS, PRINTS, PRINT_SPOTS, homeArt, togglePrint } from '../src/world/home/homeart.js'
import { KIND } from '../src/world/lanes.js'
import { MORNING_T, DAY_T, EVENING_T, NIGHT_T } from '../src/world/daytime.js'
import { mainMap, mainTown, restoreMap } from '../scripts/lib/mainmap.js'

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
    // 3 garage walls (back, left, right) + greenhouse + jacuzzi + swing + 5 fence runs = 11 solids
    expect(solids.length).toBe(11)
    const [gx, gz] = homeLocalToWorld(PLAYER_HOME.garage.u, PLAYER_HOME.garage.v + PLAYER_HOME.garage.d / 2)
    // Nothing centered on the garage's open front edge
    expect(solids.some(s => Math.hypot(s.x - gx, s.z - gz) < 0.8)).toBe(false)
  })

  test('the house on the map is the one at home: what is in the way out there is in the way in the garden too', () => {
    const env = createHomeEnv(), at = (x, z) => { const [u, v] = homeWorldToLocal(x, z); return [u * HOME_SCALE, v * HOME_SCALE] }
    for (const s of playerHomeSolids()) {
      // (the greenhouse and the swing can be walked into at home: their middles are open there)
      const [x, z] = at(s.x, s.z), { greenhouse: g, swing } = HOME_LAYOUT
      if (x > g.x0 && x < g.x1 && z > g.z0 && z < g.z1 || Math.hypot(x - swing.x, z - swing.z) < .1) continue
      expect(env.solids.hit(x, z, .1)).toBe(true)
    }
    const [gx, gz] = at(...homeLocalToWorld(PLAYER_HOME.gate.u, PLAYER_HOME.gate.v)), { house, fence } = HOME_LAYOUT
    expect(gx).toBeCloseTo((fence.gateX0 + fence.gateX1) / 2); expect(gz).toBeCloseTo(fence.z1)
    expect(PLAYER_HOME.house.w * HOME_SCALE).toBeCloseTo(house.x1 - house.x0); expect(PLAYER_HOME.house.d * HOME_SCALE).toBeCloseTo(house.z1 - house.z0)
  })

  test('paintPlayerHome paints lawn meadow and gravel driveway cleanly', () => {
    const G = { x0: 880, z0: 480, w: 70, h: 70 }, idx = new Uint8Array(G.w * G.h)
    paintPlayerHome(idx, G, { meadow: 3, gravel: 7 })
    const at = (u, v) => {
      const [x, z] = homeLocalToWorld(u, v)
      return idx[Math.floor(z - G.z0) * G.w + Math.floor(x - G.x0)]
    }
    expect(at(0, -8)).toBe(3) // backyard lawn
    expect(at(6.8, 7)).toBe(7) // gravel in front of the garage
    expect(at(0, 11)).toBe(0) // the field between the house and the road is left alone
  })

  test('real main map keeps plot level, pushed back from roads, and clear of neighbours', () => {
    const M = mainMap(), T = mainTown(M)
    const home = T.houses.find(h => h.playerHome)
    expect(home).toBeTruthy()
    const farm = T.houses.find(h => h.style === 'parstuga' && Math.hypot(h.x - home.x, h.z - home.z) < 70)
    const [u, v] = homeWorldToLocal(farm.x, farm.z), there = toHere(farm.x, farm.z)
    expect(there[0]).toBeCloseTo(u * HOME_SCALE); expect(there[1]).toBeCloseTo(v * HOME_SCALE)
    // (the farm stands higher than the garden, as on the map)
    const vista = createHomeVista({ ...T, height: M.L.height, roads: M.L.roads, lanes: [], G: M.meta.ground, idx: new Uint8Array(0), plant: () => [] })
    expect(vista.y(...there)).toBeGreaterThan(1)
    // Pushed further back from Tjusterbyvägen than original 5.23 roadD, and turned a little from it
    expect(M.L.roadD(home.x, home.z)).toBeGreaterThan(14)
    expect(Math.abs(home.a - 2.05)).toBeGreaterThan(.1)
    // The dirt road: from the garage's front out to the road's edge, dry and clear of the fence, the only lane here
    const drive = playerHomeDrive(M.N), [gu, gv] = homeWorldToLocal(...drive.pts[0]), end = drive.pts.at(-1)
    expect(drive.kind).toBe(KIND.grus)
    expect(Math.abs(gu - PLAYER_HOME.garage.u)).toBeLessThan(.5)
    expect(gv).toBeGreaterThan(PLAYER_HOME.garage.v + PLAYER_HOME.garage.d / 2 - .2)
    expect(M.L.roadD(...end)).toBeLessThan(.4)
    for (const [x, z] of drive.pts.slice(0, -4)) expect(M.L.roadD(x, z)).toBeGreaterThan(1)
    expect(M.L.laneD(...drive.pts[7])).toBeLessThan(.5)
    const stub = { kind: KIND.infart, w: 1.5, pts: [[925.3, 509.3], [927.7, 508]] }, other = { kind: KIND.infart, w: 1.5, pts: [[925.3, 509.3], [960, 508]] }
    expect(withPlayerHomeDrive([stub, other], M.N)).toEqual([other, drive])
    // It stays where it is when the player has bulldozed the road there, or all of it
    const segs = Object.entries(M.N.segs), near = p => Math.hypot(p[0] - end[0], p[1] - end[1]) < 6
    for (const gone of [s => s.street === 'Tjusterbyvägen' && s.pts.some(near), s => s.street === 'Tjusterbyvägen']) {
      const left = segs.filter(([, s]) => !gone(s))
      expect(left.length).toBeLessThan(segs.length)
      expect(playerHomeDrive({ ...M.N, segs: Object.fromEntries(left) })).toEqual(drive)
    }
    // No random auto-garage spawned beside the player's home
    expect(T.garages.filter(g => !g.hall && Math.hypot(g.x - home.x, g.z - home.z) < 12)).toEqual([])
    // Plot pads all share one key and level the ground evenly
    const pads = playerHomePads(M.N, 0)
    expect(new Set(pads.map(p => p.key)).size).toBe(1)
    const ys = []
    for (let u = -8; u <= 8; u += 2) for (let v = -17; v <= 5; v += 2) {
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
      [-2.1, -4.05], // standing inside sauna
      [9.2, 6.1], // open garage front entrance (no gate!), between the two cars
      [10.5, 2.4], // inside open garage bay, beside the car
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

  test('walking out through the front gate and on down the road triggers exit back to Tjusterby', () => {
    const me = { x: -1.5, z: 9.2, y: 0, yaw: Math.PI } // yaw=PI walks toward +Z
    let exited = false
    for (let i = 0; i < 80 && !exited; i++) {
      exited = stepHomeWalk(me, { f: 1, s: 0, run: false }, 0.05, env)
    }
    expect(exited).toBe(true)
    expect(me.z).toBeGreaterThan(HOME_LAYOUT.fence.z1 + HOME_LAYOUT.roam)
  })

  test('the step off the edge is not taken but asked about: once, until one sets off again, and never on the way back', () => {
    const me = { x: -1.5, z: 9.2, y: 0, yaw: Math.PI }, edge = createHomeEdge(), end = HOME_LAYOUT.fence.z1 + HOME_LAYOUT.roam
    let asked = 0
    const go = (f, n, s = 0) => { for (let i = 0; i < n; i++) { const { x, z } = me, input = { f, s }; if (edge.step(stepHomeWalk(me, input, .05, env), me, x, z, input)) asked++; expect(me.z).toBeLessThanOrEqual(end) } }
    go(1, 80); expect(asked).toBe(1); expect(me.z).toBeGreaterThan(end - .3)
    // (Nej, the key still down: at home, without another question)
    go(1, 80); expect(asked).toBe(1)
    go(0, 1); go(-1, 20); expect(asked).toBe(1); expect(me.z).toBeLessThan(end - 2)
    go(0, 1); go(1, 80); expect(asked).toBe(2)
  })

  test('one can walk all the way round outside the fence, a few metres off, but not through it', () => {
    const { fence: f } = HOME_LAYOUT, me = { x: -1.5, z: 8.4, y: 0, yaw: Math.PI }, off = 3
    for (const [x, z] of [[-1.5, f.z1 + off], [f.x0 - off, f.z1 + off], [f.x0 - off, f.z0 - off], [f.x1 + off, f.z0 - off], [f.x1 + off, f.z1 + off]]) {
      let near = false
      for (let i = 0; i < 900 && !near; i++) {
        me.yaw = Math.atan2(me.x - x, me.z - z)
        expect(stepHomeWalk(me, { f: 1, s: 0 }, .05, env)).toBe(false)
        near = Math.hypot(me.x - x, me.z - z) < .3
      }
      expect(near).toBe(true)
    }
    // back in towards the garden from each side: the fence is in the way
    for (const [x, z, yaw] of [[f.x0 - 2, -10, -Math.PI / 2], [f.x1 + 2, -10, Math.PI / 2], [3, f.z0 - 2, Math.PI]]) {
      const you = { x, z, y: 0, yaw }
      for (let i = 0; i < 80; i++) stepHomeWalk(you, { f: 1, s: 0, jump: i % 3 === 0 }, .05, env)
      expect(you.x < f.x0 || you.x > f.x1 || you.z < f.z0).toBe(true)
    }
    // and out on every side the map takes over in the end
    for (const [x, z, yaw] of [[f.x0 - 2, -10, Math.PI / 2], [f.x1 + 2, -10, -Math.PI / 2], [3, f.z0 - 2, 0]]) {
      const you = { x, z, y: 0, yaw }; let gone = false
      for (let i = 0; i < 80 && !gone; i++) gone = stepHomeWalk(you, { f: 1, s: 0 }, .05, env)
      expect(gone).toBe(true)
    }
  })

  test('outside the fence one walks on the land as it lies, and along the water rather than into it', () => {
    const x0 = HOME_LAYOUT.fence.x1, world = createHomeEnv({ land: x => Math.max(0, x - x0 - 1) * .1, wet: x => x > x0 + 3 })
    const me = { x: x0 + 1, z: -10, y: 0, yaw: -Math.PI / 4 }
    for (let i = 0; i < 60; i++) expect(stepHomeWalk(me, { f: 1, s: 0 }, .05, world)).toBe(false)
    expect(me.x).toBeLessThanOrEqual(x0 + 3); expect(me.x).toBeGreaterThan(x0 + 2.5)
    expect(me.y).toBeCloseTo((me.x - x0 - 1) * .1, 1)
    expect(me.z).toBeLessThan(-14) // (on along it)
  })

  test('interactive hotspots include backyard swing, indoor hammock, sauna stove, and what one sits on', () => {
    const ids = new Set(HOME_INTERACTABLES.map(i => i.id))
    for (const id of ['swing', 'hammock', 'sauna', 'frontdoor', 'saunadoor', 'blinds', 'catalog', 'jacuzzi', 'beanbag', 'stool', 'bench', 'lounger']) expect(ids.has(id)).toBe(true)
    expect(ids.has('exit')).toBe(false) // (one just walks out)
    expect(nearestHomeInteractable(HOME_LAYOUT.swing.x, HOME_LAYOUT.swing.z)?.id).toBe('swing')
    expect(nearestHomeInteractable(HOME_LAYOUT.hammock.x, HOME_LAYOUT.hammock.z)?.id).toBe('hammock')
    expect(nearestHomeInteractable(HOME_LAYOUT.sauna.kiuas.x + 0.5, HOME_LAYOUT.sauna.kiuas.z)?.id).toBe('sauna')
  })

  const NORTH = 0, SOUTH = Math.PI
  const go = (me, input, secs, world = env) => { for (let t = 0; t < secs; t += .02) stepHomeWalk(me, { f: 0, s: 0, ...input }, .02, world); return me }

  test('doors, blinds and the catalogue are used when looked at; the beanbags only from the loft; the jacuzzi when open', () => {
    const at = (x, z, yaw, y = .22, not = null) => nearestHomeInteractable(x, z, { yaw, y, not })?.id
    expect(at(-1.5, 4.4, SOUTH)).toBe('frontdoor')
    expect(at(-1.5, 4.4, NORTH)).not.toBe('frontdoor')
    expect(at(-1.95, -2.7, NORTH)).toBe('saunadoor')
    expect(at(1.85, 4.9, SOUTH)).toBe('blinds')
    expect(at(3.77, -4.6, 0)).toBe('catalog')
    // (the red book beside the keyboard: looked at itself. From the chair's place it is the computer)
    const { book, desk } = HOME_LAYOUT, look = (x, z, to) => Math.atan2(x - to.x, z - to.z)
    expect(at(-.35, book.z, look(-.35, book.z, book))).toBe('book'); expect(at(.1, desk.z, look(.1, desk.z, desk))).toBe('computer'); expect(at(.1, desk.z, look(.1, desk.z, desk), .22, i => i.id === 'book')).toBe('computer')
    expect(at(-1.0, 4.2, SOUTH, 3.16)).toBe('beanbag')
    expect(at(-1.0, 4.2, SOUTH)).not.toBe('beanbag')
    expect(at(.3, -17.9, NORTH)).toBe('jacuzzi')
    expect(at(.3, -17.9, NORTH, 0, i => i.id === 'jacuzzi')).toBeUndefined()
    for (const i of HOME_INTERACTABLES) if (Array.isArray(i.label)) expect(i.label.length).toBe(2)
  })

  test('the open front door is in the way out on the deck, but not in the doorway', () => {
    const world = createHomeEnv(), { front } = HOME_LAYOUT.doors
    world.doors.front.open = true
    const along = go({ x: -3.2, z: front.z + .7, y: F, yaw: EAST }, { f: 1 }, 1, world), out = go({ x: -1.5, z: 4.6, y: F, yaw: SOUTH }, { f: 1 }, .8, world)
    expect(along.x).toBeLessThan(front.x0)
    expect(out.z).toBeGreaterThan(front.z + 1); expect(out.x).toBeCloseTo(-1.5, 3)
  })

  test('a shut door stops the walker, an open one lets them through', () => {
    const world = createHomeEnv()
    const out = () => go({ x: -1.5, z: 4.6, y: .22, yaw: SOUTH }, { f: 1 }, 1.5, world).z, steam = () => go({ x: -1.97, z: -2.9, y: .22, yaw: NORTH }, { f: 1 }, 1, world).z
    // (the front door is shut to begin with, the sauna's open)
    expect(out()).toBeLessThan(HOME_LAYOUT.doors.front.z - .25)
    expect(steam()).toBeLessThan(-3.9)
    world.doors.front.open = true; world.doors.sauna.open = false
    expect(out()).toBeGreaterThan(6.2)
    expect(steam()).toBeGreaterThan(-3.6)
  })

  test("nobody walks through the shower's glass", () => {
    const me = go({ x: -3.8, z: -3.2, y: .22, yaw: SOUTH }, { f: 1 }, 1.5)
    expect(me.z).toBeLessThan(HOME_LAYOUT.screen.z)
    expect(env.solids.hit(-2.8, -2.76, .26)).toBe(false) // (round its end)
  })

  test("the sauna's benches are climbed by jumping, not by walking", () => {
    const [low, high] = HOME_LAYOUT.benches, me = { x: -2.8, z: -4.0, y: .22, yaw: NORTH }
    go(me, { f: 1 }, 1)
    expect(me.y).toBeCloseTo(.22, 1)
    expect(me.z).toBeGreaterThan(low.z1)
    go(me, { f: 1, jump: true }, .5); go(me, {}, .8)
    expect(me.y).toBeGreaterThan(low.top - .02)
    for (let i = 0; i < 3 && me.y < high.top - .02; i++) { go(me, { f: 1, jump: true }, .5); go(me, {}, .8) }
    expect(me.y).toBeCloseTo(high.top, 1)
    // (the eyes stay under the ceiling) and down again
    expect(me.y + 1.7 + me.lift).toBeLessThanOrEqual(homeCeilingAt(me.x, me.z, me.y) + 1.7)
    me.yaw = SOUTH
    go(me, { f: 1 }, 1)
    expect(me.y).toBeCloseTo(.22, 1)
  })

  // from (x, z) on `y`, jumping forward along yaw: how high up one then stands
  const { bed, desk, beds, supra } = HOME_LAYOUT, F = HOME_LAYOUT.house.floorY, EAST = -Math.PI / 2, WEST = Math.PI / 2
  const leap = (x, z, y, yaw, { crouch = false, jump = true, secs = .35, dt = 1 / 60 } = {}, world = env) => {
    const me = { x, z, y, yaw }
    for (let t = 0; t < secs; t += dt) stepHomeWalk(me, { f: 1, s: 0, jump: jump && t < .1, crouch }, dt, world)
    for (let t = 0; t < 1; t += dt) stepHomeWalk(me, { f: 0, s: 0 }, dt, world)
    return me
  }
  const PLAIN = [
    ['kitchen table', -2.1, 2.7, F, NORTH, F + .75], ['stool', -3.35, 1.5, F, EAST, F + .47], ['sofa', 2.15, 3.25, F, WEST, F + .47], ['coffee table', 2.7, 4.2, F, NORTH, F + .43],
    ['bed', bed.x, bed.z + bed.d / 2 + .4, F, NORTH, F + .5], ['desk', desk.x, desk.z + desk.w / 2 + .4, F, NORTH, F + desk.top],
    ['toilet', -2.2, -2.7, F, SOUTH, F + .45], ['basin from the toilet', -2.3, -2.05, F + .45, WEST, F + .8],
    ['garden table', -3.1, -6.2, F, NORTH, F + .71], ['garden chair', -1.6, -7.05, F, WEST, F + .5], ['bench before the house', 2.2, 7.3, F, NORTH, F + .47, .25],
    ['raised bed', beds[0].x, beds[0].z + 1, 0, NORTH, .36], ['rain barrel', BARREL.x, BARREL.z - .85, 0, SOUTH, BARREL.top],
    ['lounger', 2.675, -18.35, .18, NORTH, .54], ['the other lounger', 3.825, -18.35, .18, NORTH, .54],
  ]
  const CROUCHED = [['kitchen sink', -3.4, 1.32, F, WEST, F + .92], ['greenhouse box, back', -9, -13.6, 0, NORTH, .95], ['greenhouse box, front', -9, -13, 0, SOUTH, .95]]
  test('furniture and boxes are jumped up on, some only with the knees tucked up, and none is walked up on or through', () => {
    for (const dt of [1 / 30, 1 / 60, 1 / 144]) {
      for (const [name, x, z, y, yaw, top, secs] of PLAIN) {
        expect([name, +leap(x, z, y, yaw, { dt, secs }).y.toFixed(2)]).toEqual([name, +top.toFixed(2)])
        expect(leap(x, z, y, yaw, { dt, jump: false }).y).toBeLessThan(y + .01)
      }
      for (const [name, x, z, y, yaw, top] of CROUCHED) {
        expect([name, +leap(x, z, y, yaw, { dt }).y.toFixed(2)]).toEqual([name, +y.toFixed(2)])
        expect([name, +leap(x, z, y, yaw, { dt, crouch: true }).y.toFixed(2)]).toEqual([name, +top.toFixed(2)])
      }
    }
  })

  test("the back deck's railing stops the walker, and its steps are open", () => {
    const { railing } = HOME_LAYOUT, env = createHomeEnv(), out = (x, z, yaw) => { const me = { x, z, y: homeFloorAt(x, z), yaw, pitch: 0 }; for (let i = 0; i < 120; i++) stepHomeWalk(me, { f: 1, s: 0 }, 1 / 60, env); return me.z }
    for (const x of [-4.4, -2, 2.2, 2.9, 3.4]) {
      expect(out(x, -7.75, 0)).toBeGreaterThan(railing.z)
      expect(out(x, -9.2, Math.PI)).toBeLessThan(railing.z)
    }
    expect(out(0, -7.6, 0)).toBeLessThan(railing.z - 1)
  })

  test('the lawn mower by the garage wall is in the way, and leaves room to walk past it', () => {
    const { mower: m, garage: g } = HOME_LAYOUT
    expect(env.solids.hit(m.x, m.z, .2)).toBe(true); expect(env.solids.hit((g.x0 + g.x1) / 2, m.z, .26)).toBe(false)
    expect(m.x - m.w / 2).toBeGreaterThan(g.x0 + .24); expect(m.z + m.d / 2).toBeLessThan(g.z1)
  })

  test('the car is climbed over its bonnet and up its windscreen to the roof', () => {
    const me = leap(supra.x, supra.z + supra.d / 2 + .5, supra.y, NORTH, { secs: .4 })
    expect(me.y).toBeGreaterThan(supra.y + .65); expect(me.y).toBeLessThan(supra.y + .95)
    let top = 0; for (let i = 0; i < 60; i++) { go(me, { f: 1 }, .02); top = Math.max(top, me.y) }
    expect(top).toBeGreaterThan(supra.y + 1.2)
    // (away on a drive it holds nobody up)
    const gone = createHomeEnv({ cars: { supra: false } })
    expect(gone.floorAt(supra.x, supra.z, 1.3)).toBeLessThan(.1)
  })

  test('off an edge one falls, a little each frame, and lands on the floor', () => {
    const me = { x: -2.1, z: 1.2, y: F + .75, yaw: NORTH }
    stepHomeWalk(me, { f: 0, s: 0 }, 1 / 60, env)
    let last = me.y + 1.62 + me.lift, low = last
    for (let i = 0; i < 120; i++) {
      stepHomeWalk(me, { f: i < 25 ? 1 : 0, s: 0 }, 1 / 60, env)
      const eye = me.y + 1.62 + me.lift
      expect(Math.abs(eye - last)).toBeLessThan(.1); last = eye; low = Math.min(low, eye)
    }
    expect(me.y).toBeCloseTo(F, 2); expect(low).toBeGreaterThan(F + 1.55)
  })

  test('jumping about, nobody gets through a wall, up through the loft or stuck in anything', () => {
    const { house, stair } = HOME_LAYOUT, r = rng(41), walls = createHomeEnv()
    for (const [x, z, y] of [[-3.3, 3.6, F], [1.6, 3.2, F + .47], [2.6, -2.9, F], [-2.0, -2.6, F], [-9, -13.3, 0], [supra.x, supra.z + supra.d / 2 + .6, 0]]) {
      const me = { x, z, y, yaw: 0 }, indoors = Math.abs(x) < 4.8 && Math.abs(z) < 5.8; let input = {}
      walls.doors.front.open = false
      for (let i = 0; i < 6000; i++) {
        if (i % 20 === 0) { me.yaw = r() * 6.28; input = { f: 1, s: 0, run: r() < .5, jump: r() < .6, crouch: r() < .5 } }
        const px = me.x, pz = me.z
        if (stepHomeWalk(me, input, 1 / 60, walls)) { Object.assign(me, { x, z, y }); continue }
        expect(Math.hypot(me.x - px, me.z - pz)).toBeLessThan(.5)
        // (the only ways out of the house are its doors, the only way up the stair)
        if (indoors && (Math.abs(me.x) > house.x1 || me.z > house.z1)) expect(Math.abs(px) < 4 && pz < -5.5 || Math.abs(px) > 4.8 || Math.abs(pz) > 5.7).toBe(true)
        if (me.y > 2.4) { expect(me.x > stair.x0 - .3 && me.x < stair.x1 + .3 || me.z > HOME_LAYOUT.loft.z0).toBe(true); expect(pz).toBeGreaterThan(stair.z0) }
        expect(Number.isFinite(me.x + me.z + me.y + me.lift)).toBe(true)
      }
    }
  })

  test('nobody jumps into the wall over a doorway, and everybody walks in under it', () => {
    const { bathroom, sauna, house, greenhouse: g } = HOME_LAYOUT, world = createHomeEnv()
    world.doors.front.open = true
    // [name, from x, z, yaw, the wall's underside, its sides (across the way one walks)]
    const ways = [
      ['into the bath', -.5, -2.25, WEST, F + 2.1, 'x', bathroom.x1 - .14, bathroom.x1], ['out of the bath', -1.95, -2.55, EAST, F + 2.1, 'x', bathroom.x1 - .14, bathroom.x1],
      ['into the sauna', -1.95, -2.9, NORTH, F + 2.15, 'z', sauna.z1 - .12, sauna.z1],
      ['out at the back', 0, -4.6, NORTH, 2.55, 'z', house.z0 - .11, house.z0 + .11], ['in at the back', 0, -7, SOUTH, 2.55, 'z', house.z0 - .11, house.z0 + .11],
      ['out at the front', -1.5, 4.6, SOUTH, 2.35, 'z', house.z1 - .11, house.z1 + .11], ['in at the front', -1.5, 6.9, NORTH, 2.35, 'z', house.z1 - .11, house.z1 + .11],
      ['into the greenhouse', -5.2, -13.2, WEST, 2.19, 'x', g.x1 - .18, g.x1], ['out of the greenhouse', -8.1, -13.2, EAST, 2.19, 'x', g.x1 - .18, g.x1],
    ]
    for (const [name, x, z, yaw, under, axis, a, b] of ways) for (const dt of [1 / 30, 1 / 60, 1 / 144]) {
      const past = me => (axis === 'x' ? Math.sign(x - a) * (me.x - (x > a ? a : b)) : Math.sign(z - a) * (me.z - (z > a ? a : b))) < 0
      const y = homeFloorAt(x, z), walk = go({ x, z, y, yaw }, { f: 1 }, .9, world)
      expect([name, past(walk), +(walk.lift).toFixed(2)]).toEqual([name, true, 0])
      for (const run of [false, true]) for (const crouch of [false, true]) for (let wait = 0; wait < .6; wait += .07) {
        const me = { x, z, y, yaw }
        let last = null
        for (let t = 0; t < 2.5; t += dt) {
          stepHomeWalk(me, { f: 1, s: 0, run, crouch: crouch && t > wait, jump: t > wait && t < wait + 1 }, dt, world)
          const eye = me.y + 1.62 + me.lift, at = axis === 'x' ? me.x : me.z
          // the eyes: never in the wall over the door, nor right up against it
          if (at > a - .1 && at < b + .1 && eye > under - .1) throw new Error(`${name}: eyes at ${eye.toFixed(2)} in the wall over ${under.toFixed(2)}`)
          // (and they don't leap when the wall is passed; tucking the knees up in the air lifts them quickly anywhere)
          if (!crouch && last !== null && Math.abs(eye - last) > 4.6 * dt + .16) throw new Error(`${name}: eyes leapt ${(eye - last).toFixed(2)}`)
          last = eye
          if (past(me)) break
        }
      }
    }
  })

  test('the firewood is not walked through, but there is room between it and the house', () => {
    const w = HOME_LAYOUT.woodpile, me = go({ x: 5.4, z: 1.9, y: 0, yaw: EAST }, { f: 1 }, 1)
    expect(me.x).toBeLessThan(w.x0)
    for (const [z, yaw] of [[5, NORTH], [-1, SOUTH]]) {
      const you = go({ x: 5.3, z, y: 0, yaw }, { f: 1 }, 1.8)
      expect(Math.abs(you.z - z)).toBeGreaterThan(5)
    }
  })

  test('the garden swing is shoved before whoever walks into it, from either side, and never lets them through', () => {
    const { x, z, ry } = HOME_LAYOUT.swing, c = Math.cos(ry), s = Math.sin(ry)
    for (const side of [-1, 1]) for (const run of [false, true]) for (const dt of [1 / 144, 1 / 60, .05]) {
      const sw = createSwingState(), me = { x: x + s * side * 2, z: z + c * side * 2, y: 0, yaw: Math.atan2(s * side, c * side) }
      let most = 0
      for (let t = 0; t < 4; t += dt) {
        stepSwing(sw, {}, dt, 0); stepHomeWalk(me, { f: 1, s: 0, run }, dt, env); pushSwing(sw, me, dt)
        most = Math.max(most, -side * sw.angle)
        expect(((me.x - x) * s + (me.z - z) * c) * side).toBeGreaterThan(-.4)
      }
      expect(most).toBeGreaterThan(.3); expect(most).toBeLessThan(.9)
      // (and hangs still again when left alone)
      Object.assign(me, { x: 0, z: -10 })
      for (let t = 0; t < 12; t += dt) { stepSwing(sw, {}, dt, 0); pushSwing(sw, me, dt) }
      expect(Math.abs(sw.angle)).toBeLessThan(.05)
    }
  })

  test('sitting and lying down: on the sauna bench one stands by, at the table, by the jacuzzi', () => {
    const at = (x, z, yaw, y) => nearestHomeInteractable(x, z, { yaw, y }), [low, high] = HOME_LAYOUT.benches
    const bench = at(-2.4, -4.0, NORTH, F)
    expect(bench.id).toBe('bench'); expect(at(-2.6, -4.0, WEST, F).id).toBe('sauna')
    expect(seatOf(bench, { x: -2.4, y: F }).y).toBeCloseTo(low.top + .76); expect(seatOf(bench, { x: -2.4, y: F }).x).toBe(-2.4)
    expect(seatOf(bench, { x: -2.4, y: low.top }).y).toBeCloseTo(high.top + .76)
    const stool = at(-3.35, 1.5, EAST, F), lounger = at(2.675, -18.4, NORTH, .18)
    expect(stool.id).toBe('stool'); expect(lounger.id).toBe('lounger'); expect(lounger.label).toBe('Ligg ner')
    for (const [it, x, z] of [[bench, -2.4, -4.0], [stool, -3.35, 1.5], [lounger, 2.675, -18.4]]) { const e = seatOf(it, { x, y: F }); expect(Math.hypot(e.x - x, e.z - z)).toBeLessThan(2); expect(e.y).toBeLessThan(homeCeilingAt(e.x, e.z, F)) }
    // the sofa: on the cushion one stands by, facing the television; the toilet, not through the kitchen's wall behind it
    const sofa = at(2.1, 2.7, WEST, F), toilet = at(-2.2, -2.75, SOUTH, F)
    expect(sofa.id).toBe('sofa'); expect(toilet.id).toBe('toilet'); expect(at(-2.2, -1.25, NORTH, F)?.id).not.toBe('toilet')
    expect(seatOf(sofa, { x: 2.1, y: F, z: 2.7 })).toMatchObject({ z: 2.7, yaw: EAST }); expect(seatOf(sofa, { x: 1, y: F, z: 5 }).z).toBeLessThan(4)
    expect(Math.abs(seatOf(toilet, { x: -2.2, y: F, z: -2.75 }).yaw)).toBe(0)
    // (the bench in the sauna, not through its glass)
    expect(at(-2.9, -3.5, NORTH, F)?.id).not.toBe('bench')
    for (const id of ['swing', 'beanbag', 'stool', 'bench', 'sofa', 'toilet', 'deckchair', 'computer']) expect(HOME_INTERACTABLES.find(i => i.id === id).label).toBe('Sätt dig')
  })

  test('the stair leads up to the loft and down again, and nobody falls off either', () => {
    const { loft, stair } = HOME_LAYOUT, mid = (stair.x0 + stair.x1) / 2, me = { x: mid, z: 1.4, y: .22, yaw: SOUTH }
    go(me, { f: 1 }, 5)
    expect(me.y).toBeCloseTo(loft.y, 1)
    expect(me.z).toBeGreaterThan(loft.z0)
    // all about the loft, into every rail and wall
    const r = rng(5)
    for (let i = 0; i < 120; i++) {
      me.yaw = r() * 6.28
      if (Math.abs(me.x - mid) < .6 && Math.cos(me.yaw) > 0) continue // (not back down the stair)
      go(me, { f: 1, run: true, jump: i % 3 === 0 }, .4)
      if (me.z < loft.z0) { me.x = mid; me.z = 4.2; me.y = loft.y }
      expect(Math.abs(me.x)).toBeLessThan(loft.x)
      expect(me.y).toBeGreaterThan(2.3)
      expect(me.z).toBeLessThan(loft.z1)
    }
    Object.assign(me, { x: mid, z: 4.0, y: loft.y, yaw: NORTH })
    for (let i = 0; i < 60 && me.z > 1.5; i++) go(me, { f: 1 }, .1)
    go(me, {}, .5)
    expect(me.y).toBeCloseTo(.22, 2)
    // under the loft the floor is the floor; the stair can't be walked into from its sides or from behind
    expect(homeFloorAt(1.5, 4.6, .22)).toBe(.22)
    expect(homeFloorAt(mid, 3.4, .22)).toBe(.22)
    for (const [x, z, yaw] of [[-.7, 2.6, -Math.PI / 2], [mid, 4.4, NORTH]]) expect(go({ x, z, y: .22, yaw }, { f: 1 }, 1.5).y).toBeCloseTo(.22, 2)
  })

  test('the jacuzzi is open in summer only, and its bather sits over the water', () => {
    expect(spaOpen({})).toBe(true)
    for (const k of ['winter', 'spring', 'autumn']) expect(spaOpen({ [k]: 1 })).toBe(false)
    const { tub, y } = HOME_LAYOUT.spa, seat = spaSeat(3)
    expect(seat.y).toBeGreaterThan(tub.water + .2)
    expect(Math.abs(seat.x - tub.x)).toBeLessThan(tub.half)
    expect(Math.abs(seat.z - tub.z)).toBeLessThan(tub.half)
    expect(homeFloorAt(tub.x, tub.z + 1.6)).toBe(y)
    expect(env.solids.hit(tub.x, tub.z, .26)).toBe(true)
    expect(env.solids.hit(0, -17, .26)).toBe(false)
  })

  test('the rain barrel stands clear of the house', () => {
    expect(BARREL.z + BARREL.r).toBeLessThan(HOME_LAYOUT.house.z0 - .3)
    expect(BARREL.x + BARREL.r).toBeLessThan(HOME_LAYOUT.backDeck.x0)
  })

  test('the clock shows one hour for each part of the day', () => {
    const hours = [MORNING_T, DAY_T, EVENING_T, NIGHT_T].map(homeClockHour)
    expect(new Set(hours).size).toBe(4)
    expect([...hours].sort((a, b) => a - b)).toEqual(hours)
    expect(homeClockHour(DAY_T + .04)).toBe(hours[1])
    expect(homeClockHour(.999)).toBe(hours[0]) // (just before morning, round the year's end of the cycle)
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

  describe('the hammock', () => {
    test('one gets up on the side one looks towards, where there is free floor', () => {
      const { x, z, ry } = HOME_LAYOUT.hammock, env = createHomeEnv()
      for (const off of [0, 1.4, -1.4, 1.8, Math.PI, -1.8]) {
        const yaw = ry + off, at = besideHammock(hammockSide(yaw)), me = { ...at, y: HOME_LAYOUT.house.floorY, yaw, pitch: 0 }
        expect(-Math.sin(yaw) * (at.x - x) - Math.cos(yaw) * (at.z - z)).toBeGreaterThan(0)
        // (a step on the spot: nothing pushes one aside)
        stepHomeWalk(me, { f: 1, s: 0 }, 1e-5, env)
        expect(Math.hypot(me.x - at.x, me.z - at.z)).toBeLessThan(.001)
        expect(me.y).toBeCloseTo(HOME_LAYOUT.house.floorY, 3)
      }
    })

    // rocks for secs with press(hm, t) → the A/D held (-1, 0, 1); the angles it went through
    const rock = (press, { secs = 30, dt = 1 / 60, yaw = null, hm = Object.assign(createHammockState(), { seated: true }) } = {}) => {
      const angles = []
      for (let t = 0; t < secs; t += dt) { stepHammock(hm, { s: press(hm, t) }, dt, t, yaw); angles.push(hm.angle) }
      return { hm, angles, max: Math.max(...angles), min: Math.min(...angles) }
    }
    const crossings = angles => angles.filter((a, i) => i && a * angles[i - 1] < 0).length

    test('a held key rocks it, and cannot hold it out to the side', () => {
      for (const s of [1, -1]) for (const dt of [1 / 144, 1 / 60, .05]) {
        const { angles, max, min } = rock(() => s, { dt })
        expect(s * (s > 0 ? max : min)).toBeGreaterThan(.12)
        // back over the middle twice a swing, and as far as it hangs the mean is near it
        expect(crossings(angles)).toBeGreaterThan(20)
        expect(Math.abs(angles.reduce((a, b) => a + b) / angles.length)).toBeLessThan(.05)
      }
    })
    test('no way of pressing tips it over or pins it', () => {
      const ways = [hm => Math.sign(hm.vel) || 1, (_, t) => t % .1 < .05 ? 1 : 0, (_, t) => t % .1 < .05 ? 1 : -1, (_, t) => t % 2.3 < 1.15 ? 1 : -1]
      for (const way of ways) for (const dt of [1 / 60, .05]) {
        const { max, min, angles } = rock(way, { secs: 90, dt })
        expect(Math.max(max, -min)).toBeLessThan(.5)
        expect(Math.abs(angles.reduce((a, b) => a + b) / angles.length)).toBeLessThan(.06)
      }
    })
    test('it comes to rest once the keys are let go, seated or not', () => {
      for (const seated of [true, false]) {
        const { hm } = rock(() => 1, { secs: 10 })
        hm.seated = seated
        rock(() => 0, { hm })
        expect(Math.abs(hm.angle)).toBeLessThan(.03)
      }
    })
    test('D goes to the right of whoever lies in it, whichever way they look', () => {
      const { ry } = HOME_LAYOUT.hammock
      for (const yaw of [ry + .8, ry + 2, ry - .8, ry - Math.PI / 2]) {
        const hm = Object.assign(createHammockState(), { seated: true }), from = stepHammock(hm, {}, 0).eye
        let to
        for (let i = 0; i < 20; i++) to = stepHammock(hm, { s: 1 }, 1 / 60, 0, yaw).eye
        expect((to.x - from.x) * Math.cos(yaw) - (to.z - from.z) * Math.sin(yaw)).toBeGreaterThan(0)
      }
    })
  })

  describe('getting out of bed', () => {
    test('one stands on clear floor on the sheepskin beside the bed', () => {
      const at = besideBed(), me = { ...at, y: HOME_LAYOUT.house.floorY, yaw: Math.PI / 2, pitch: 0 }
      stepHomeWalk(me, { f: 1, s: 0 }, 1e-5, env)
      expect(Math.hypot(me.x - at.x, me.z - at.z)).toBeLessThan(.001)
      expect(me.y).toBeCloseTo(HOME_LAYOUT.house.floorY, 3)
    })

    test('bedRise lifts off the pillow, sits up, swings legs over the edge and stands facing the room', () => {
      const to = besideBed(), floorY = HOME_LAYOUT.house.floorY
      for (const yaw of [BED_EYE.yaw, .2, -1.2, Math.PI / 2]) {
        const from = { yaw, pitch: BED_EYE.pitch }
        const start = bedRise(0, from), end = bedRise(BED_RISE_TIME, from)
        expect(start.x).toBeCloseTo(BED_EYE.x, 5)
        expect(start.y).toBeCloseTo(BED_EYE.y, 5)
        expect(start.z).toBeCloseTo(BED_EYE.z, 5)
        expect(start.yaw).toBeCloseTo(yaw, 5)
        expect(start.pitch).toBeCloseTo(from.pitch, 5)
        expect(start.roll).toBeCloseTo(0, 5)

        expect(end.x).toBeCloseTo(to.x, 5)
        expect(end.y).toBeCloseTo(floorY + HOME_WALKER.eye, 5)
        expect(end.z).toBeCloseTo(to.z, 5)
        expect(Math.atan2(Math.sin(end.yaw - Math.PI / 2), Math.cos(end.yaw - Math.PI / 2))).toBeCloseTo(0, 5)
        expect(end.roll).toBeCloseTo(0, 5)
        // takes the shortest turn to face -x
        expect(Math.abs(end.yaw - yaw)).toBeLessThanOrEqual(Math.PI + 1e-6)
      }

      const sat = bedRise(.9, BED_EYE), edge = bedRise(1.4, BED_EYE)
      expect(sat.y).toBeGreaterThan(BED_EYE.y + .4)
      expect(edge.pitch).toBeLessThan(-.4)
      for (let t = 0; t <= BED_RISE_TIME; t += .05) {
        const p = bedRise(t, BED_EYE)
        expect(p.y).toBeGreaterThan(floorY + .7)
        expect(p.y).toBeLessThan(homeCeilingAt(p.x, p.z, floorY))
      }
    })
  })

  describe('getting into bed', () => {
    const { bed, house: { floorY } } = HOME_LAYOUT, side = bed.x - bed.w / 2
    // (beside it on the room's side, at the foot end, by the wall, and up on the bed)
    const stands = [[1.1, -4.2], [1.1, -5.3], [2.4, -3.1], [3.3, -3.0], [3.75, -4.5], [2.9, -4.4, .5]]
    const fromAt = ([x, z, up = 0], yaw = -Math.PI / 2) => ({ x, y: floorY + up + HOME_WALKER.eye, z, yaw, pitch: -.3 })

    test('from wherever one can ask for it, one ends with the head on the pillow, and never through the floor or the roof', () => {
      for (const at of stands) for (const yaw of [-Math.PI / 2, 0, 2.8, 7]) {
        const from = fromAt(at, yaw), time = bedLieTime(from), end = bedLie(time, from)
        expect(bedLie(0, from)).toMatchObject({ x: from.x, y: from.y, z: from.z, yaw, pitch: from.pitch, roll: 0 })
        for (const k of ['x', 'y', 'z', 'pitch']) expect(end[k]).toBeCloseTo(BED_EYE[k], 5)
        expect(Math.cos(end.yaw - BED_EYE.yaw)).toBeCloseTo(1, 5); expect(end.roll).toBeCloseTo(0, 5)
        let was = from
        for (let t = 0; t <= time; t += .02) {
          const p = bedLie(t, from)
          expect(p.y).toBeGreaterThan(floorY + .7); expect(p.y).toBeLessThan(homeCeilingAt(p.x, p.z, floorY))
          // (no jolts: nowhere faster than a run)
          expect(Math.hypot(p.x - was.x, p.y - was.y, p.z - was.z)).toBeLessThan(HOME_WALKER.run * .02)
          was = { ...p }
        }
      }
    })

    test('one sits on the edge first, looking down, then lifts the legs up and lies back', () => {
      const from = fromAt(stands[0]), sat = bedLie(1, from), legs = bedLie(1.75, from)
      expect(sat.x).toBeCloseTo(side, 5); expect(sat.y).toBeLessThan(from.y - .4); expect(sat.y).toBeGreaterThan(BED_EYE.y + .3)
      expect(sat.pitch).toBeLessThan(-.4)
      expect(legs.y).toBeGreaterThan(BED_EYE.y + .3); expect(legs.x).toBeGreaterThan(side + .1)
    })

    test('it takes longer from round the corner than from right beside it, and one sits on the side one comes from', () => {
      const long = fromAt(stands[3]), wall = fromAt(stands[4], Math.PI / 2)
      expect(bedLieTime(long)).toBeGreaterThan(bedLieTime(fromAt(stands[0])) + .5)
      expect(bedLie(bedLieTime(long) - bedLieTime(fromAt(stands[0])) + 1, long).x).toBeCloseTo(side, 5)
      expect(bedLie(1, wall).x).toBeCloseTo(bed.x + bed.w / 2, 5)
    })
  })

  describe('embodied sit-down and stand-up animations (beanbag, jacuzzi, lounger, swing)', () => {
    const wrapDiff = (a, b) => Math.atan2(Math.sin(a - b), Math.cos(a - b))

    test('loft beanbag: sit down dips and rebounds into seatOf, stand up leans low with side roll and stays under roof', () => {
      const loftY = HOME_LAYOUT.loft.y, bags = HOME_INTERACTABLES.filter(i => i.id === 'beanbag')
      expect(bags.length).toBe(HOME_LAYOUT.beanbags.length)
      for (const it of bags) {
        const stand = { x: it.x * .65, z: Math.max(HOME_LAYOUT.loft.z0 + .4, it.z - .65) }
        const target = seatOf(it, { x: stand.x, y: loftY, z: stand.z })
        for (const yaw of [0, 2.6, -2.4, it.bag.face]) {
          const from = { x: stand.x, y: loftY + HOME_WALKER.eye, z: stand.z, yaw, pitch: -.05 }
          const start = beanbagSit(0, from, target), end = beanbagSit(BEANBAG_SIT_TIME, from, target)
          expect(start).toMatchObject({ x: from.x, y: from.y, z: from.z, yaw, pitch: from.pitch, roll: 0 })
          expect(end.x).toBeCloseTo(target.x, 5); expect(end.y).toBeCloseTo(target.y, 5); expect(end.z).toBeCloseTo(target.z, 5)
          expect(end.pitch).toBeCloseTo(target.pitch, 5); expect(end.roll).toBeCloseTo(0, 5)
          expect(wrapDiff(end.yaw, target.yaw)).toBeCloseTo(0, 5)
          expect(Math.abs(end.yaw - yaw)).toBeLessThanOrEqual(Math.PI + 1e-6)
        }
        // cushion dip-and-rebound overshoot and ceiling clearance
        const from = { x: stand.x, y: loftY + HOME_WALKER.eye, z: stand.z, yaw: Math.PI, pitch: -.05 }
        const dip = beanbagSit(.56, from, target), rebound = beanbagSit(.72, from, target)
        expect(dip.y).toBeLessThan(target.y - .05)
        expect(rebound.y).toBeGreaterThan(target.y + .01)
        expect(Math.abs(dip.roll)).toBeGreaterThan(.015)
        for (let t = 0; t <= BEANBAG_SIT_TIME; t += .04) {
          const p = beanbagSit(t, from, target)
          expect(p.y).toBeGreaterThan(loftY + .65)
          expect(p.y).toBeLessThan(homeCeilingAt(p.x, p.z, loftY))
        }
        // stand up: awkward low lean, side roll shifting across hands/feet, ends standing at savedPos
        const seated = { x: target.x, y: target.y, z: target.z, yaw: target.yaw + .4, pitch: target.pitch }
        const to = { x: stand.x, y: loftY + HOME_WALKER.eye, z: stand.z }
        const rStart = beanbagRise(0, seated, to), rEnd = beanbagRise(BEANBAG_RISE_TIME, seated, to)
        expect(rStart).toMatchObject({ x: seated.x, y: seated.y, z: seated.z, yaw: seated.yaw, pitch: seated.pitch, roll: 0 })
        expect(rEnd.x).toBeCloseTo(to.x, 5); expect(rEnd.y).toBeCloseTo(to.y, 5); expect(rEnd.z).toBeCloseTo(to.z, 5)
        expect(rEnd.yaw).toBeCloseTo(seated.yaw, 5); expect(rEnd.roll).toBeCloseTo(0, 5)
        const lean = beanbagRise(.28, seated, to), heave = beanbagRise(.62, seated, to)
        expect(lean.y).toBeLessThan(seated.y + .05)
        expect(heave.pitch).toBeLessThan(-.25)
        expect(lean.roll * heave.roll).toBeLessThan(0) // weight shift reverses side roll
        for (let t = 0; t <= BEANBAG_RISE_TIME; t += .04) {
          const p = beanbagRise(t, seated, to)
          expect(p.y).toBeGreaterThan(loftY + .65)
          expect(p.y).toBeLessThan(homeCeilingAt(p.x, p.z, loftY))
        }
      }
    })

    test('jacuzzi: steps up over the rim with downward glance before dipping into spaSeat, and steps back out to spa deck', () => {
      const { spa } = HOME_LAYOUT, standY = spa.y + HOME_WALKER.eye, target = spaSeat(2)
      const spots = [[.3, -17.9], [-1.3, -19.7], [1.9, -19.7]]
      for (const [sx, sz] of spots) {
        expect(env.solids.hit(sx, sz, HOME_WALKER.r)).toBe(false)
        for (const yaw of [0, -1.2, 2.4, Math.PI]) {
          const from = { x: sx, y: standY, z: sz, yaw, pitch: -.05 }
          const start = jacuzziSit(0, from, target), end = jacuzziSit(JACUZZI_SIT_TIME, from, target)
          expect(start).toMatchObject({ x: sx, y: standY, z: sz, yaw, pitch: from.pitch, roll: 0 })
          expect(end.x).toBeCloseTo(target.x, 5); expect(end.y).toBeCloseTo(target.y, 5); expect(end.z).toBeCloseTo(target.z, 5)
          expect(end.pitch).toBeCloseTo(JACUZZI_PITCH, 5); expect(end.roll).toBeCloseTo(0, 5)
          expect(wrapDiff(end.yaw, JACUZZI_FACE)).toBeCloseTo(0, 5)
          expect(Math.abs(end.yaw - yaw)).toBeLessThanOrEqual(Math.PI + 1e-6)
        }
        // stepping up over rim rises above standing height with brief downward glance & roll, splash comes after rim
        const from = { x: sx, y: standY, z: sz, yaw: 0, pitch: 0 }
        const overRim = jacuzziSit(.34, from, target)
        expect(overRim.y).toBeGreaterThan(standY + .08)
        expect(overRim.pitch).toBeLessThan(-.25)
        expect(Math.abs(overRim.roll)).toBeGreaterThan(.02)
        expect(JACUZZI_SPLASH_T).toBeGreaterThan(.34)
        expect(JACUZZI_SPLASH_T).toBeLessThan(JACUZZI_SIT_TIME)
        expect(jacuzziSit(JACUZZI_SPLASH_T, from, target).y).toBeLessThan(standY)
        for (let t = 0; t <= JACUZZI_SIT_TIME; t += .05) {
          const p = jacuzziSit(t, from, target)
          expect(p.y).toBeGreaterThan(spa.tub.water + .3)
        }
        // getting out: heaves from water, steps up over rim, lands standing on spa deck facing outward via shortest arc
        for (const yaw of [Math.PI, .3, -2.1]) {
          const seated = { x: target.x, y: target.y, z: target.z, yaw, pitch: JACUZZI_PITCH }
          const to = { x: sx, y: standY, z: sz }
          const rStart = jacuzziRise(0, seated, to), rEnd = jacuzziRise(JACUZZI_RISE_TIME, seated, to)
          expect(rStart).toMatchObject({ x: target.x, y: target.y, z: target.z, yaw, pitch: JACUZZI_PITCH, roll: 0 })
          expect(rEnd.x).toBeCloseTo(sx, 5); expect(rEnd.y).toBeCloseTo(standY, 5); expect(rEnd.z).toBeCloseTo(sz, 5)
          expect(rEnd.roll).toBeCloseTo(0, 5)
          expect(Math.abs(rEnd.yaw - yaw)).toBeLessThanOrEqual(Math.PI + 1e-6)
        }
        const seated = { x: target.x, y: target.y, z: target.z, yaw: Math.PI, pitch: JACUZZI_PITCH }
        const rimOut = jacuzziRise(.64, seated, { x: sx, y: standY, z: sz })
        expect(rimOut.y).toBeGreaterThan(standY + .08)
        expect(rimOut.pitch).toBeLessThan(-.25)
        expect(Math.abs(rimOut.roll)).toBeGreaterThan(.02)
      }
    })

    test('sun lounger: sits on side, swings legs up and leans back to headrest; stand up sits up, swings legs over side and stands', () => {
      const { spa } = HOME_LAYOUT, standY = spa.y + HOME_WALKER.eye
      const it = HOME_INTERACTABLES.find(i => i.id === 'lounger')
      const target = seatOf(it, { x: 1.9, y: spa.y, z: -19.6 })
      for (const [sx, sz] of [[1.9, -19.6], [2.675, -18.35], [3.25, -18.35]]) {
        expect(env.solids.hit(sx, sz, HOME_WALKER.r)).toBe(false)
        for (const yaw of [0, 1.5, -2.2, Math.PI]) {
          const from = { x: sx, y: standY, z: sz, yaw, pitch: -.05 }
          const start = loungerSit(0, from, target), end = loungerSit(LOUNGER_SIT_TIME, from, target)
          expect(start).toMatchObject({ x: sx, y: standY, z: sz, yaw, pitch: from.pitch, roll: 0 })
          expect(end.x).toBeCloseTo(target.x, 5); expect(end.y).toBeCloseTo(target.y, 5); expect(end.z).toBeCloseTo(target.z, 5)
          expect(end.pitch).toBeCloseTo(target.pitch, 5); expect(end.roll).toBeCloseTo(0, 5)
          expect(wrapDiff(end.yaw, target.yaw)).toBeCloseTo(0, 5)
          expect(Math.abs(end.yaw - yaw)).toBeLessThanOrEqual(Math.PI + 1e-6)
        }
        // sit on side -> swing legs up -> lean back onto headrest
        const from = { x: sx, y: standY, z: sz, yaw: 0, pitch: -.05 }
        const sideSit = loungerSit(.36, from, target), legsUp = loungerSit(.66, from, target)
        expect(sideSit.y).toBeGreaterThan(target.y + .2); expect(sideSit.y).toBeLessThan(standY - .2)
        expect(sideSit.z).toBeGreaterThan(target.z + .25) // sits on middle before leaning back to headrest
        expect(Math.abs(legsUp.roll)).toBeGreaterThan(.03)
        // stand up: lift head -> sit up -> swing legs over side & glance down -> stand
        for (const yaw of [Math.PI, .4, -1.7]) {
          const lying = { x: target.x, y: target.y, z: target.z, yaw, pitch: target.pitch }
          const to = { x: sx, y: standY, z: sz }
          const rStart = loungerRise(0, lying, to), rEnd = loungerRise(LOUNGER_RISE_TIME, lying, to)
          expect(rStart).toMatchObject({ x: target.x, y: target.y, z: target.z, yaw, pitch: target.pitch, roll: 0 })
          expect(rEnd.x).toBeCloseTo(sx, 5); expect(rEnd.y).toBeCloseTo(standY, 5); expect(rEnd.z).toBeCloseTo(sz, 5)
          expect(rEnd.roll).toBeCloseTo(0, 5)
          expect(Math.abs(rEnd.yaw - yaw)).toBeLessThanOrEqual(Math.PI + 1e-6)
        }
        const lying = { x: target.x, y: target.y, z: target.z, yaw: Math.PI, pitch: target.pitch }
        const to = { x: sx, y: standY, z: sz }
        const satUp = loungerRise(.58, lying, to), edge = loungerRise(.88, lying, to)
        expect(satUp.y).toBeGreaterThan(lying.y + .35)
        expect(edge.pitch).toBeLessThan(-.35)
        expect(satUp.roll * edge.roll).toBeLessThan(0)
        for (let t = 0; t <= LOUNGER_RISE_TIME; t += .05) expect(loungerRise(t, lying, to).y).toBeGreaterThan(spa.y + .7)
      }
    })

    test('backyard swing: sit down turns to garden and kicks swing.vel once seated; stand up brakes swing and steps onto clear ground', () => {
      const { x, z, ry } = HOME_LAYOUT.swing, stand = { x: x + Math.sin(ry) * 1.4, z: z + Math.cos(ry) * 1.4 }
      expect(env.solids.hit(stand.x, stand.z, HOME_WALKER.r)).toBe(false)
      const standY = homeFloorAt(stand.x, stand.z) + HOME_WALKER.eye
      // sit-down start/end, shortest-arc yaw, and delayed backward weight-shift kick
      for (const yaw of [0, 1.4, -1.8, SWING_FACE]) {
        const sw = createSwingState(), from = { x: stand.x, y: standY, z: stand.z, yaw, pitch: -.05 }
        const eye0 = stepSwing(sw, {}, 0, 0).eye
        const start = swingSit(sw, 0, from, eye0)
        expect(start).toMatchObject({ x: stand.x, y: standY, z: stand.z, yaw, pitch: from.pitch, roll: 0 })
        expect(sw.seated).toBe(false); expect(sw.vel).toBe(0)
        let dipY = Infinity, maxRoll = 0, last
        for (let t = .02; t <= SWING_SIT_TIME + 1e-6; t += .02) {
          const pose = stepSwing(sw, {}, .02, t)
          if (t < .48) { expect(sw.seated).toBe(false); expect(Math.abs(sw.vel)).toBeLessThan(.1) }
          last = swingSit(sw, t, from, pose.eye)
          dipY = Math.min(dipY, last.y); maxRoll = Math.max(maxRoll, Math.abs(last.roll))
          expect(last.y).toBeGreaterThan(1)
        }
        expect(sw.seated).toBe(true)
        expect(sw.vel).toBeLessThan(-.25) // backward weight shift kicked the swing once seated
        expect(dipY).toBeLessThan(standY - .06)
        expect(maxRoll).toBeGreaterThan(.015)
        const finalEye = stepSwing(sw, {}, 0, SWING_SIT_TIME).eye
        const end = swingSit(sw, SWING_SIT_TIME, from, finalEye)
        expect(end.x).toBeCloseTo(finalEye.x, 5); expect(end.y).toBeCloseTo(finalEye.y, 5); expect(end.z).toBeCloseTo(finalEye.z, 5)
        expect(end.pitch).toBeCloseTo(SWING_PITCH, 5); expect(end.roll).toBeCloseTo(0, 5)
        expect(wrapDiff(end.yaw, SWING_FACE)).toBeCloseTo(0, 5)
        expect(Math.abs(end.yaw - yaw)).toBeLessThanOrEqual(Math.PI + 1e-6)
      }
      // stand-up brakes an active swing, keeps full head-look yaw, leans forward and lands at savedPos
      const sw = Object.assign(createSwingState(), { seated: true, angle: .25, vel: .85 })
      const from = { yaw: SWING_FACE + .7, pitch: .1 }, to = { x: stand.x, y: standY, z: stand.z }
      const eye0 = stepSwing(sw, {}, 0, 0).eye
      const rStart = swingRise(sw, 0, 0, from, eye0, to)
      expect(rStart).toMatchObject({ x: eye0.x, y: eye0.y, z: eye0.z, yaw: from.yaw, pitch: from.pitch, roll: 0 })
      let minPitch = Infinity, minY = Infinity, speedAtRelease = null
      for (let t = .02; t <= SWING_RISE_TIME + 1e-6; t += .02) {
        const pose = stepSwing(sw, {}, .02, t)
        const wasSeated = sw.seated
        const p = swingRise(sw, t, .02, from, pose.eye, to)
        if (wasSeated && !sw.seated) speedAtRelease = Math.abs(sw.vel)
        expect(p.yaw).toBeCloseTo(from.yaw, 5) // keeps full head-look control
        minPitch = Math.min(minPitch, p.pitch); minY = Math.min(minY, p.y)
        expect(p.y).toBeGreaterThan(1)
      }
      expect(sw.seated).toBe(false)
      expect(speedAtRelease).not.toBeNull()
      expect(speedAtRelease).toBeLessThan(.25) // damped/braked from 0.85 before stepping off
      expect(minPitch).toBeLessThan(-.15)
      expect(minY).toBeLessThan(standY - .04)
      const rEnd = swingRise(sw, SWING_RISE_TIME, .02, from, stepSwing(sw, {}, 0, SWING_RISE_TIME).eye, to)
      expect(rEnd.x).toBeCloseTo(to.x, 5); expect(rEnd.y).toBeCloseTo(to.y, 5); expect(rEnd.z).toBeCloseTo(to.z, 5)
      expect(rEnd.roll).toBeCloseTo(0, 5)
    })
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

describe('the art on the walls, and the 3D assets', () => {
  test('every painting and picture in the catalogue has its files, and the small ones a place of their own', () => {
    const all = [...PAINTINGS, ...PRINTS]
    expect(new Set(all.map(p => p.id)).size).toBe(all.length)
    for (const p of all) for (const f of [p.file, p.small]) expect(existsSync('public/' + f)).toBe(true)
    const spots = PRINTS.map(p => ({ ...PRINT_SPOTS[p.id], w: PRINT_SPOTS[p.id].h * p.aspect }))
    for (const [i, a] of spots.entries()) {
      // on the wall between its corner and the bathroom's door, and clear of the others
      expect(a.z - a.w / 2).toBeGreaterThan(HOME_LAYOUT.house.z0 + .24)
      expect(a.z + a.w / 2).toBeLessThan(-3.45)
      // and over the computer's screen
      expect(a.y - a.h / 2 - .022).toBeGreaterThan(HOME_LAYOUT.desk.screen.y + HOME_LAYOUT.desk.screen.h / 2)
      for (const b of spots.slice(i + 1)) expect(Math.abs(a.y - b.y) > (a.h + b.h) / 2 || Math.abs(a.z - b.z) > (a.w + b.w) / 2).toBe(true)
    }
  })

  test('a kept choice of art is made whole, and small pictures go up and down', () => {
    expect(homeArt()).toEqual({ bed: 'gamlaborga', prints: [] })
    // a save may have a painting that has been taken out of the catalogue
    expect(homeArt({ bed: 'supra', prints: ['world', 'gone', 'kcola'] })).toEqual({ bed: 'gamlaborga', prints: ['kcola', 'world'] })
    const one = togglePrint(homeArt({ bed: 'aurora' }), 'world')
    expect(one).toEqual({ bed: 'aurora', prints: ['world'] })
    expect(togglePrint(one, 'world').prints).toEqual([])
  })

  test('the pictures, the fire, the doors and the jacuzzi follow what is chosen, used and the season', () => {
    const interior = buildHomeInterior(), arch = buildHomeArchitecture(), yard = buildHomeBackyard(), seen = (g, n) => g.getObjectByName(n).visible
    interior.setArt({ bed: 'aurora', prints: ['world'] })
    expect(PRINTS.map(p => seen(interior.group, 'print-' + p.id))).toEqual(PRINTS.map(p => p.id === 'world'))
    for (const season of [{}, { spring: 1 }, { autumn: 1 }, { winterK: 1 }]) {
      const climate = homeClimate({}, { ...season, weather: { rain: season.spring ?? 0 } })
      interior.update(1, .05, .2, climate, .4)
      expect(seen(interior.group, 'stove-fire')).toBe(!!season.winterK)
      yard.update(1, climate)
      expect(seen(yard.group, 'spa-cover')).toBe(Object.keys(season).length > 0)
      expect(seen(yard.group, 'spa-water')).toBe(!Object.keys(season).length)
      expect(seen(yard.group, 'barrel-stream')).toBe(!!season.spring)
    }
    const leaf = arch.group.getObjectByName('home-door-front'), slats = arch.group.getObjectByName('home-blinds'), up = slats.scale.y
    expect(leaf.rotation.y).toBeCloseTo(0)
    arch.shut('front', true); arch.shut('blinds', true)
    while (arch.step(.05)) { /* on its way */ }
    expect(Math.abs(leaf.rotation.y)).toBeCloseTo(Math.PI / 2)
    expect(slats.scale.y).toBeGreaterThan(up * 5)
    // the leaf fills its doorway
    arch.group.updateMatrixWorld(true)
    const box = new THREE.Box3().setFromObject(leaf), { x0, x1, z } = HOME_LAYOUT.doors.front
    expect(box.min.x).toBeLessThan(x0 + .1); expect(box.max.x).toBeGreaterThan(x1 - .1)
    expect(Math.abs((box.min.z + box.max.z) / 2 - z)).toBeLessThan(.12)
    interior.dispose(); arch.dispose(); yard.dispose()
  })

  test('the pennant hangs along its pole and barely stirs', () => {
    const { cloth, wave } = vimpel(9.5), P = cloth.geometry.attributes.position, n = 41, tip = t => { wave(t); return [P.getX(n * 2 - 1), P.getY(n * 2 - 1), P.getZ(n * 2 - 1)] }
    let most = 0
    const [x0, y0, z0] = tip(0)
    for (let t = 0; t < 20; t += .5) { const [x, y, z] = tip(t); most = Math.max(most, Math.hypot(x - x0, y - y0, z - z0)); expect(-y).toBeGreaterThan(Math.abs(x) * 2) }
    expect(most).toBeGreaterThan(.05)
    expect(most).toBeLessThan(1.2)
  })

  test('the pennant never touches its pole or its halyard, whatever the wind does', () => {
    for (const [h, small, pole] of [[HOME_LAYOUT.flagpole.h, false, .108], [PLAYER_HOME.flagpole.h, true, .07]]) {
      const { cloth, wave } = vimpel(h, small), P = cloth.geometry.attributes.position
      for (let t = 0; t < 60; t += .7) { wave(t); for (let i = 0; i < P.count; i++) expect(cloth.position.x + P.getX(i)).toBeGreaterThan(pole) }
    }
  })

  test('the front door opens out over the deck, clear of its casing and of what stands there', () => {
    const arch = buildHomeArchitecture(), yard = buildHomeBackyard(), { x0, x1, z } = HOME_LAYOUT.doors.front, { floorY: F, z1 } = HOME_LAYOUT.house, leaf = arch.group.getObjectByName('home-door-front'), v = new THREE.Vector3()
    arch.shut('front', true, true); arch.shut('front', false)
    // (never into the hall, all the way from shut to open)
    do {
      arch.group.updateMatrixWorld(true)
      expect(new THREE.Box3().setFromObject(leaf, true).min.z).toBeGreaterThan(z1 - .01)
    } while (arch.step(.05))
    arch.group.updateMatrixWorld(true); yard.group.updateMatrixWorld(true)
    const open = new THREE.Box3().setFromObject(leaf, true)
    expect(open.max.z).toBeGreaterThan(z + 1.3); expect(open.max.z).toBeLessThan(HOME_LAYOUT.frontDeck.z1)
    expect(open.max.x).toBeLessThan(x0 + .2)
    // nothing on the deck stands where it sweeps
    let near = 9
    yard.group.traverse(o => {
      const P = o.isMesh && !o.geometry.isInstancedBufferGeometry && o.geometry.attributes.position
      if (P) for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); if (v.y > F + .03 && v.y < F + 2.2 && v.x > x0 && v.x < x1 + .5 && v.z > z + .1) near = Math.min(near, Math.hypot(v.x - x0, v.z - z)) }
    })
    expect(near).toBeGreaterThan(x1 - x0)
    arch.dispose(); yard.dispose()
  })

  test('no leaf of the plants on the floors goes into a wall', () => {
    const { house, bathroom } = HOME_LAYOUT, interior = buildHomeInterior(), v = new THREE.Vector3(), bad = []
    interior.group.updateMatrixWorld(true)
    // (the bath's two walls as they are drawn, 1 to 2 cm inside the lines of the plan)
    const x1 = bathroom.x1 - .02, z1 = bathroom.z1 - .01
    interior.group.getObjectByName('home-plants').traverse(o => {
      if (!o.isMesh) return
      const P = o.geometry.attributes.position
      for (let i = 0; i < P.count; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld)
        if (v.y > house.floorY + 2.6) continue
        if (v.z > house.z1 - .11 || v.x < x1 && v.z < z1 && v.z > z1 - .1 || v.z < z1 && v.x < x1 && v.x > x1 - .1) bad.push(v.toArray().map(n => +n.toFixed(2)).join())
      }
    })
    expect(bad).toEqual([])
    interior.dispose()
  })

  test('nothing outside shows round the shut front door, from anywhere in the hall or on the deck', () => {
    const a = buildHomeArchitecture(), { x0, x1, z } = HOME_LAYOUT.doors.front, F = HOME_LAYOUT.house.floorY, ray = new THREE.Raycaster(), seen = []
    a.shut('front', true, true)
    a.group.updateMatrixWorld(true)
    // (only what stands by the door: the whole house is slow to look through)
    const near = [], p = [0, 1, 2].map(() => new THREE.Vector3())
    for (const n of ['home-shell', 'home-door-front']) a.group.getObjectByName(n).traverse(o => {
      const P = o.isMesh && o.geometry.attributes.position
      if (P) for (let i = 0; i < P.count; i += 3) if (p.map((v, k) => v.fromBufferAttribute(P, i + k).applyMatrix4(o.matrixWorld)).some(v => v.y < 3.2 && v.x > x0 - .4 && v.x < x1 + .4 && Math.abs(v.z - z) < .4)) for (const v of p) near.push(v.x, v.y, v.z)
    })
    const solid = [new THREE.Mesh(new THREE.BufferGeometry().setAttribute('position', new THREE.Float32BufferAttribute(near, 3)), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }))], from = new THREE.Vector3(), to = new THREE.Vector3()
    for (const side of [-1, 1]) for (const ex of [-3.4, -2.6, -2.2, -1.5, -.8, -.3, .6]) for (const ey of [.9, 1.62, 2.3]) for (const far of [.35, 1, 2.4]) {
      // (along the door's two sides and its top, a few millimetres apart)
      const edge = []
      for (let k = 0; k < 24; k++) { const d = -.005 + k * .0043; edge.push([x0 + d, F + 1.1], [x1 - d, F + 1.1], [-1.5, 2.42 - d]) }
      for (const [x, y] of edge) {
        from.set(ex, F + ey, z + side * far); to.set(x, y, z).sub(from).normalize()
        ray.set(from, to); ray.far = 9
        const hit = ray.intersectObjects(solid, true).find(h => side * (h.point.z - z) > -.3)
        if (!hit) seen.push(`${side} ${[ex, ey, far, x, y].map(n => n.toFixed(3))}`)
      }
    }
    expect(seen).toEqual([])
  })

  test("nothing of the sauna's glass front sticks out through the roof", () => {
    const a = buildHomeArchitecture(); let seen = 0
    a.group.updateMatrixWorld(true)
    a.group.traverse(o => {
      if (!o.isMesh || !o.material.transparent || Math.abs(o.material.opacity - .3) > 1e-6) return
      const P = o.geometry.attributes.position, v = new THREE.Vector3()
      for (let i = 0; i < P.count; i++) { v.fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld); seen++; expect(v.y).toBeLessThan(roofOver(v.x)) }
    })
    expect(seen).toBeGreaterThan(30)
    a.dispose()
  })

  test("the lounge's rug and its fringe lie clear of the stair", () => {
    const { rug, stair } = HOME_LAYOUT
    expect(rug.x - rug.w / 2 - rug.fringe).toBeGreaterThan(stair.x1 + .0225)
  })

  test('no pane of glass lies across the greenhouse under its roof', () => {
    const yard = buildHomeBackyard(), { greenhouse: g } = HOME_LAYOUT, [a, b, c, n] = Array.from({ length: 4 }, () => new THREE.Vector3())
    let panes = 0
    for (const o of yard.group.children) {
      const P = o.geometry?.attributes.finish && o.material.transparent && o.geometry.attributes.position
      if (!P) continue
      for (let i = 0; i < P.count; i += 3) {
        a.fromBufferAttribute(P, i); b.fromBufferAttribute(P, i + 1); c.fromBufferAttribute(P, i + 2)
        if (a.x < g.x0 || a.x > g.x1 || a.z < g.z0 || a.z > g.z1) continue
        n.subVectors(b, a).cross(c.sub(a))
        if (n.length() > .1) { panes++; expect(Math.abs(n.y) / n.length()).toBeLessThan(.95) }
      }
    }
    expect(panes).toBeGreaterThan(8)
    yard.dispose()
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
