// The jetty of the story's cabin on Emsalö at sunset, for main.js: the game's own place (src/world/cabin/), with its jetty,
// moored boat, skerries and Sköldvik across the strait. Only the light and the camera are the film's.
import * as THREE from 'three/webgpu'
import { buildCabinWorld } from '../../../src/world/cabin/cabinworld.js'
import { landView, loadLand } from '../../../src/story/view.js'
import { autumn } from '../../../src/world/seasons.js'
import { daylight } from '../../../src/world/sky.js'
import { createWeather } from '../../../src/world/weather.js'
import { seed } from '../../lib/readback.js'

const EVENING = .687, WARM = 90
const mix = (a, b, k) => a + (b - a) * k

export async function init({ width, height }) {
  seed(29)
  const season = autumn.value
  autumn.value = 1
  const renderer = new THREE.WebGPURenderer({ forceWebGL: true, antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(width, height)
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  await renderer.init()
  // (loaded before the first frame: the game lets them come when they come)
  const load = file => new THREE.TextureLoader().loadAsync('/' + file)
  const [clouds, deck, moonMap, land] = await Promise.all([load('clouds.webp'), load('clouds-deck.webp'), load('moon.webp'), loadLand()])
  moonMap.colorSpace = THREE.SRGBColorSpace
  const world = await buildCabinWorld({
    el: renderer.domElement, keys: { held: new Set() }, renderer, skyMaps: { clouds, deck, moonMap }, surroundings: landView(land),
    onExit() {}, onState() {}, onSound() {},
  })
  const weather = createWeather(), light = daylight(EVENING)
  weather.setMode('partly')
  for (let i = 0; i < 300; i++) weather.update(.1, EVENING, 'autumn', false)
  const sky = { tod: EVENING, night: light.night, twilight: light.twilight, sun: light.dir, winterK: 0, weather, snowFall: 0, autumn: 1, spring: 0, rare: null, lapse: null }
  const cam = new THREE.PerspectiveCamera(50, width / height, .05, 3900)
  // Out along the boards, with the boat coming up on the right.
  const pose = u => world.look(mix(1.75, 2.15, u), mix(-29.6, -33.4, u), mix(-.02, -.13, u), mix(-.03, -.07, u))
  let step = -WARM
  return {
    renderer,
    dispose() {
      world.dispose()
      for (const map of [clouds, deck, moonMap]) map.dispose()
      renderer.dispose()
      autumn.value = season
    },
    // u through the shot, s seconds into it: the water and the boat's rocking go on in even steps, also from a still
    frame(u, s) {
      pose(u)
      while (step < s * 30 - .01) { step++; world.update((step + WARM) / 30, 1 / 30, cam, sky) }
      renderer.render(world.scene, cam)
    },
  }
}
