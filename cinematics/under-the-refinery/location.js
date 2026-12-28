// Location photography for main.js, drawn by the game's own worlds: the hall under the control building
// (src/story/cultworld.js) and Borgå simhall (src/world/bath/bathworld.js). The game's renderer draws them, and
// arkivet-lib/reel.js puts the lettering on top.
import * as T from 'three/webgpu'
import { createAir } from '../../src/assets/oil/air.js'
import { bakeModel } from '../../src/assets/oil/geometry.js'
import { robeGeometry } from '../../src/assets/people/robe.js'
import { buildCult } from '../../src/story/cultworld.js'
import { loadTown } from '../../src/story/view.js'
import { buildBathWorld } from '../../src/world/bath/bathworld.js'
import { cultSite, HALL, PLACES } from '../../src/world/oil/oilcult.js'
import { createSite } from '../../src/world/oil/oilkit.js'
import { lightSteps } from '../../src/world/oil/oillight.js'
import { daylight } from '../../src/world/sky.js'
import { seed } from '../lib/readback.js'
import { lens } from '../nightfall/light.js'
import { actor } from '../arkivet-lib/actors.js'
import { batch } from '../arkivet-lib/model.js'
import { ease, mix } from '../arkivet-lib/reel.js'

// The builder in the geometry the hall's cloth is drawn with. The archive's figures are lists of parts until batched.
function builder() {
  const { g } = actor(new T.Group(), 0, 0, 1, 'office')
  const parts = []
  g.traverse(o => { if (o.userData.batch) parts.push(o) })
  for (const o of parts) for (const [geometry, list] of o.userData.batch) for (const [m, color] of list) {
    const mesh = new T.Mesh(geometry, new T.MeshStandardMaterial({ color }))
    mesh.position.copy(m.position)
    mesh.rotation.copy(m.rotation)
    mesh.scale.copy(m.scale)
    o.add(mesh)
  }
  return bakeModel(g, { gloss: .15 })
}

function cultHall(renderer, height) {
  const scene = new T.Scene(), site = createSite()
  cultSite(site)
  const box = { x0: HALL.x - 14, x1: HALL.x + 14, y0: HALL.y - 2, y1: HALL.y + 14, z0: HALL.z - 14, z1: HALL.z + 14 }
  const steps = lightSteps([], box)
  let baked = steps.next()
  while (!baked.done) baked = steps.next()
  const air = createAir({ light: baked.value, flares: [{ x: 0, y: 0, z: 9e3 }, { x: 0, y: 0, z: 9e3 }], renderer })
  const figures = PLACES.map(p => ({ ...p }))
  const cult = buildCult({ scene, air, site, reduce: false }, { figures, power: 1, lit: 0, bow: 0, open: true, dark: false })
  // The game's robes, cut finer for the close shots.
  const plain = robeGeometry({ fine: 1.6 })
  cult.people.forEach((m, i) => { m.geometry = i ? plain : robeGeometry({ leader: true, fine: 1.8 }) })
  const guest = new T.Mesh(builder(), cult.cloth)
  guest.position.set(HALL.x, HALL.y, HALL.z + 4.7)
  scene.add(guest)
  const at = ([x, y, z]) => [HALL.x + x, HALL.y + y, HALL.z + z]
  return (cam, name, t, p) => {
    const close = name === 'hood'
    guest.visible = !close
    guest.rotation.x = .1 * ease((p - .4) * 4) - .1 * ease((p - .66) * 4)
    const eye = at(close ? mix([0, 2.35, -7.4], [0, 2.03, 5.75], ease(p * 1.04)) : mix([-3.7, 1.75, -2.6], [-2.1, 1.55, .5], ease(p)))
    const target = at(close ? mix([0, 3.1, 6.4], [0, 2.08, 6.4], ease(p * 1.3)) : mix([.5, 2.9, 9], [.2, 2.4, 8], ease(p)))
    cam.fov = close ? 58 - 18 * ease(p) : 60 - 8 * ease(p)
    cam.position.set(...eye)
    cam.lookAt(...target)
    cam.updateProjectionMatrix()
    cam.updateMatrixWorld()
    air.u.time.value = t
    air.u.px.value = 2 * Math.tan(cam.fov * Math.PI / 360) / height
    // No time passes for the eye in the drop: it stays shut until it opens in the hollow.
    cult.update(0, t, cam.position, cam, true)
    return { scene, shot: { name, eye, target, iris: close ? .7 : .3, daylight: .4, exposure: close ? 1.3 : 1.42 } }
  }
}

// Where the simhall is seen from: eye and look (yaw, pitch) at the shot's start and end. tod: the hour.
const ROOMS = {
  hall: { from: [-11, 7.3, -4.6], to: [-12.4, 2.5, -14.6], yaw: [-.28, .2], pitch: [-.15, -.04], fov: 62, tod: .42 },
  dom: { from: [-57.6, 1.6, -45], to: [-60, 1.75, -45], yaw: [1.57, 1.5], pitch: [.13, .2], fov: 66, tod: .47 },
  jungle: { from: [-107.4, 1.6, -67.6], to: [-107, 1.8, -69.4], yaw: [-.12, -.05], pitch: [.06, .08], fov: 62, tod: .45 },
  jelly: { from: [54, 1.7, 13.4], to: [55.8, 1.9, 12.2], yaw: [-1.3, -1.15], pitch: [.1, .13], fov: 66, tod: .4 },
  pink: { from: [20, 1.55, 27], to: [20, 1.55, 23.6], yaw: [0, 0], pitch: [0, 0], fov: 60, tod: .5 },
}
const MONTAGE = ['dom', 'jungle', 'jelly', 'pink']

async function simhall(renderer) {
  const eyes = { at: [17, 6.4, 25], yaw: 0, pitch: 0 }
  let me
  // The bath's missions may take the eyes over. This one is the camera operator.
  const mission = {
    start(set) { me = set.me },
    blocked: () => false, spot: () => null, takes: () => false, used() {}, driving: true, roll: 0,
    conditions: c => c, light() {}, dispose() {},
    drive(_dt, _input, at) { at.set(...eyes.at); me.yaw = eyes.yaw; me.pitch = eyes.pitch; return true },
    tick() {},
  }
  const land = await loadTown()
  const world = await buildBathWorld({ el: renderer.domElement, keys: { held: new Set() }, renderer, mission,
    surroundings: land && { ...land, season: 'summer' } })
  // He shows off his building from the edge of the lagoon.
  const owner = actor(new T.Group(), 0, 0, 1, 'office')
  owner.g.position.set(-12, 0, -19.6)
  owner.g.rotation.y = -.12
  // (the hall's light is baked into its tiles: he gets his own)
  const key = new T.PointLight(0xfff0d8, 60, 9, 1.6)
  key.position.set(-10.4, 3.4, -15.6)
  const crowd = new T.Group()
  crowd.add(owner.g, key)
  batch(crowd)
  world.scene.add(crowd)
  let last = 0, place = null
  return (cam, name, t, p, u, span) => {
    const each = span / MONTAGE.length, n = Math.min(MONTAGE.length - 1, Math.floor(u / each))
    const id = name === 'hall' ? 'hall' : MONTAGE[n], q = name === 'hall' ? ease(p) : u / each - n
    const v = ROOMS[id]
    eyes.at = mix(v.from, v.to, q)
    eyes.yaw = v.yaw[0] + (v.yaw[1] - v.yaw[0]) * q
    eyes.pitch = v.pitch[0] + (v.pitch[1] - v.pitch[0]) * q
    crowd.visible = id === 'hall'
    for (const [i, arm] of owner.arms.entries()) arm.rotation.z = (i * 2 - 1) * (.3 + 1.05 * ease(p * 2.2))
    cam.fov = v.fov
    const day = daylight(v.tod), hour = { tod: v.tod, sun: day.dir, night: day.night, twilight: day.twilight }
    // The room's reflections and the eye's adaptation settle before the cut.
    if (id !== place) {
      place = id
      for (let i = 0; i < 24; i++) world.update(t - (24 - i) / 30, 1 / 30, cam, hour)
      last = t
    }
    while (last + 1 / 30 < t - .0001) { last += 1 / 30; world.update(last, 1 / 30, cam, hour) }
    world.update(t, Math.max(0, t - last), cam, hour)
    last = t
    const d = 12, [x, y, z] = eyes.at
    return { scene: world.scene, shot: { name, iris: 0, daylight: 0, exposure: .84,
      target: [x - Math.sin(eyes.yaw) * d, y, z - Math.cos(eyes.yaw) * d] } }
  }
}

// spans: how long each of these shots is
export async function location({ width, height }, spans) {
  seed(17)
  const renderer = new T.WebGPURenderer({ forceWebGL: true, antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(width, height)
  renderer.toneMapping = T.ACESFilmicToneMapping
  await renderer.init()
  const under = cultHall(renderer, height), bath = await simhall(renderer)
  const draw = lens(renderer, width, height)
  // A camera each: the bath's sees layers of its own.
  const lenses = [0, 1].map(() => new T.PerspectiveCamera(50, width / height, .08, 9000))
  return {
    canvas: renderer.domElement,
    draw(name, t, p, u) {
      const cult = name === 'hood' || name === 'chosen'
      if (!cult && name !== 'hall' && name !== 'rooms') return false
      const cam = lenses[cult ? 0 : 1]
      if (cult) renderer.toneMappingExposure = 1
      const { scene, shot } = cult ? under(cam, name, t, p) : bath(cam, name, t, p, u, spans[name])
      draw(scene, cam, t, { visibility: 1, ...shot })
      return true
    },
  }
}
