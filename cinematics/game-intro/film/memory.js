// Gemini's credit for main.js: *Tjusterby, ur minnet*, the village as GEM-1 remembers it on floor -3 of the game's
// data center (src/world/datacenter/), with its misspelled sign and a sky of ceiling tiles. The place is the game's own. Only
// the camera and the lamps that fail as GEM-1 becomes Gemini (optics.js) are the film's.
import * as THREE from 'three/webgpu'
import { buildDatacenterWorld } from '../../../src/world/datacenter/datacenterworld.js'
import { ROOMS } from '../../../src/world/datacenter/dcrooms.js'
import { GEMINI_AT } from './edit.js'
import { seed } from '../../lib/readback.js'

const mix = (a, b, k) => a + (b - a) * k
const ease = k => k * k * (3 - 2 * k)
const RAD = Math.PI / 180

export async function init({ width, height }) {
  seed(41)
  const renderer = new THREE.WebGPURenderer({ forceWebGL: true, antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(width, height)
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  await renderer.init()
  const world = await buildDatacenterWorld({
    el: renderer.domElement, keys: { held: new Set() }, renderer, quality: 'high', artScale: 3,
    onExit() {}, onState() {}, onNote() {}, onSound() {},
  })
  const cam = new THREE.PerspectiveCamera(50, width / height, .05, 260), floor = ROOMS.by.y
  return {
    renderer,
    dispose() {
      world.dispose()
      renderer.dispose()
    },
    // From the sign at the village's edge, up over the roofs until the ceiling shows.
    frame(u, s) {
      const k = ease(Math.min(1, Math.max(0, (u - .17) / .83))), x = mix(18.9, 20.4, k), z = mix(3.5, 1.4, k), yaw = -mix(103, 84, k) * RAD
      world.look(x, z, yaw, 0, floor)
      world.update(s, 1 / 30, cam)
      const a = s - GEMINI_AT
      world.plan.rooms.by.light.power.v = a > -.07 && a < 0 || a > .07 && a < .13 ? .3 : 1
      cam.position.set(x, floor + mix(2.05, 9.4, k), z)
      cam.rotation.set(mix(-9, .5, k) * RAD + .03 * u, yaw, 0, 'YXZ')
      cam.fov = mix(46, 60, k)
      cam.updateProjectionMatrix()
      cam.updateMatrixWorld()
      renderer.render(world.scene, cam)
    },
  }
}
