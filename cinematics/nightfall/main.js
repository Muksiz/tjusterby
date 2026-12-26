// Nightfall owns a fresh copy of the story refinery. The game's mission hooks let the lens travel freely
// and dress the set before the refinery bakes its lights, signs and geometry.
import * as THREE from 'three/webgpu'
import { buildOilWorld } from '../../src/world/oil/oilworld.js'
import { STORY_RACK } from '../../src/world/oil/oilstory.js'
import { seed } from '../lib/readback.js'
import { BEAT, DROP, filmAt } from './plan.js'
import { renderSound } from './sound.js'
import { light, lens } from './light.js'
import { displays } from './office.js'
import { dress, verge, surroundings } from './set.js'

export async function init({ width, height }) {
  seed(17)
  const renderer = new THREE.WebGPURenderer({ forceWebGL: true, antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(width, height)
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  await renderer.init()
  const cam = new THREE.PerspectiveCamera(45, width / height, .08, 5000)
  let shot, air, pose, kick, expose, panels
  const mission = {
    racks: [STORY_RACK], parked: [0, 3, 4, 7, 9, 11, 14, 17, 18, 20], push() {}, off: () => true,
    dress(site) { dress(site); panels = displays(site) },
    lighting(set) { expose = light(set) },
    start(set) { set.scene.add(...panels); air = set.air; pose = verge(set.scene, air) },
    control(dt, input, eyes) { eyes.set(...shot.eye); return true },
    breath: i => 1 + kick * (i ? .76 : .32),
    update() {},
  }
  const world = await buildOilWorld({ el: renderer.domElement, keys: { held: new Set() }, mission, renderer, surroundings, fullDetail: true })
  const draw = lens(renderer, width, height)
  let last = 0
  return {
    renderer, cam, audio: song => renderSound(song, world.hear),
    frame(t) {
      shot = filmAt(t)
      cam.fov = shot.fov
      kick = t < DROP ? 0 : Math.exp(-((t - DROP) % (2 * BEAT)) * 6)
      pose(t, shot)
      // Advance the trucks on the film clock, also for stills and partial renders.
      while (last + 1 / 30 < t - .0001) { last += 1 / 30; world.update(last, 1 / 30, cam) }
      world.update(t, Math.max(0, t - last), cam)
      last = t
      cam.lookAt(...shot.target)
      cam.rotateZ(shot.roll)
      air.u.wet.value = .98
      expose(t, shot)
      draw(world.scene, cam, t, shot)
    },
  }
}
