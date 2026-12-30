// Morning at home for main.js: the player's own game home (src/world/home/), with its real light-baked interior,
// sleeping fur dog in its bed, the Red Book on the desk, hammock, and golden morning sun pouring in from outside.
import * as THREE from 'three/webgpu'
import { buildHomeWorld } from '../../../src/world/home/homeworld.js'
import { landView, loadLand } from '../../../src/story/view.js'
import { daylight } from '../../../src/world/sky.js'
import { createWeather } from '../../../src/world/weather.js'
import { seed } from '../../lib/readback.js'

// Golden early-morning sunrise streaming into the Nordic living room and garden.
const MORNING = .238, WARM = 45
const mix = (a, b, k) => a + (b - a) * k
const ease = k => k * k * (3 - 2 * k)

export async function init({ width, height }) {
  seed(37)
  const renderer = new THREE.WebGPURenderer({ forceWebGL: true, antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(width, height)
  renderer.shadowMap.type = THREE.PCFShadowMap
  renderer.toneMapping = THREE.ACESFilmicToneMapping
  renderer.toneMappingExposure = 1.05
  await renderer.init()
  const load = file => new THREE.TextureLoader().loadAsync('/' + file)
  const [clouds, deck, moonMap, land] = await Promise.all([
    load('clouds.webp'), load('clouds-deck.webp'), load('moon.webp'), loadLand(),
  ])
  moonMap.colorSpace = THREE.SRGBColorSpace
  const world = await buildHomeWorld({
    el: renderer.domElement,
    keys: { held: new Set() },
    renderer,
    skyMaps: { clouds, deck, moonMap },
    surroundings: landView(land),
    quality: 'high',
    dogSleep: true,
    book: { onOpen() {} },
    car: { kind: 'supra', home: true },
    onExit() {}, onDrive() {}, onRecall() {}, onFleet() {}, onCatalog() {}, onState() {}, onSound() {},
  })
  const weather = createWeather(), light = daylight(MORNING)
  weather.setMode('partly')
  for (let i = 0; i < 200; i++) weather.update(.1, MORNING, 'summer', false)
  const sky = {
    tod: MORNING, night: light.night, twilight: light.twilight, sun: light.dir,
    winterK: 0, weather, snowFall: 0, autumn: 0, spring: 0, rare: null, lapse: null,
  }
  const cam = new THREE.PerspectiveCamera(56, width / height, .06, 3600)
  // Gentle dawn glide from beside the sleeping dog in its teddy-fleece bed across the sunlit living room,
  // framing the dog, the desk with the Red Book, the painting over the bed, and the golden morning garden outside.
  const pose = u => {
    const k = ease(u)
    world.look(
      mix(2.65, 1.45, k),
      mix(-0.2, -1.55, k),
      mix(0.32, 0.48, k),
      mix(-0.30, -0.11, k),
      0.22,
    )
  }
  let step = -WARM
  return {
    renderer,
    dispose() {
      world.dispose()
      for (const map of [clouds, deck, moonMap]) map.dispose()
      renderer.dispose()
    },
    frame(u, s) {
      pose(u)
      while (step < s * 30 - .01) { step++; world.update((step + WARM) / 30, 1 / 30, cam, sky) }
      cam.position.y = mix(1.16, 1.46, ease(u))
      renderer.render(world.scene, cam)
    },
  }
}
