// The film in which night falls, for the renderer (cinematics/render.js): the game's own map (src/world/index.js) by the hole
// in the refinery's fence, as src/story/outside.js has it, with the player's car parked there. The world's frames are not the
// browser's here but made one at a time on the film's clock. plan.js has the cameras, the hour and the fox; sound.js the sound.
import * as THREE from 'three/webgpu'
import { createWorld } from '../../src/world/index.js'
import { atHole } from '../../src/story/outside.js'
import { HOLE, isDark } from '../../src/story/drive.js'
import { CAR } from '../../src/story/cars.js'
import { PINNED } from '../../src/climate.js'
import { readback, seed, sleep } from '../lib/readback.js'
import { FOX, PARKED, SHOTS, fadeAt, filmAt, filmTod, foxAt } from './plan.js'
import { fox } from './fox.js'
import { renderSound } from './sound.js'

// how long the world goes before the film begins (s: the traffic out on the roads, smoke in the air), and before a still
const BEFORE = 12, SETTLE = 1.5
const FOV = 50

export async function init({ width, height }) {
  seed(1)
  // the frames the world asks for, held until step below runs them. While it is built it has the browser's
  const real = requestAnimationFrame.bind(window)
  let held = false, asked = [], now = performance.now()
  window.requestAnimationFrame = f => held ? asked.push(f) : real(f)
  // (no frame budget: every pixel and shadow, however long it takes)
  const url = new URL(location.href); url.searchParams.set('nobudget', ''); history.replaceState(null, '', url)
  const box = document.createElement('div')
  box.style.cssText = `position:fixed;left:0;top:0;width:${width}px;height:${height}px`
  document.body.style.margin = '0'
  document.body.append(box)
  const world = await createWorld(box, {}, { ...PINNED, fenceHoles: [HOLE], quality: 'high', forceWebGL: true, dynamicRes: false, autoFollow: false })
  const { renderer, scene, camera, controls, forest } = world.debug
  world.setCars({ [CAR]: { ...PARKED, board: 'main' } })
  // (the picture as wide as the lens is here, and nothing else moving the camera: the film's comes before it)
  world.lookFrom({ x: PARKED.x, z: PARKED.z, up: 5, yaw: 0, pitch: 0, fov: FOV })

  let t = 0, men, den, ground
  const cam = { eye: new THREE.Vector3(), target: new THREE.Vector3() }, car = { ...PARKED }
  world.host(at => {
    ground = at.ground
    car.y = ground(car.x, car.z)
    men = atHole(at)
    den = fox(); den.scale.setScalar(1.15); den.position.set(FOX.x, ground(FOX.x, FOX.z), FOX.z); den.rotation.y = -.9; scene.add(den)
    return {
      get tod() { return filmTod(t) },
      cam, solids: () => [], placeAt: () => null, you: () => null,
      update(dt) {
        pose()
        men.show(!isDark(filmTod(t)))
        men.turn(dt, car)
        den.visible = t >= SHOTS.fox && t < SHOTS.village
        if (den.visible) { const f = foxAt(t); den.userData.pose(f.down, f.eyes) }
      },
    }
  })
  function pose() {
    const q = filmAt(t, car, ground)
    cam.eye.set(...q.eye); cam.target.set(...q.target)
    // (never through a hill)
    cam.eye.y = Math.max(cam.eye.y, ground(cam.eye.x, cam.eye.z) + .7)
  }
  // (the stars turn as they do when night is asked for)
  world.setTime('night')

  held = true
  // (the frame the browser was still asked for comes into the queue)
  await new Promise(r => real(() => real(r)))
  // a frame of the world dt seconds on
  function run(dt, draw) {
    world.noRender = !draw
    now += dt * 1000
    const all = asked; asked = []
    for (const f of all) f(now)
  }
  run(0, false)
  const { px, grab, fade, renderer: shown } = readback(renderer, width, height)
  // what is not built yet of the ground and the trees round the camera
  const waiting = () => world.info.waiting + (+forest.update(controls.target, camera.position.distanceTo(controls.target), camera) || 0)
  async function built() {
    for (let n = 0, still = 0; n < 600 && still < 3; n++) { still = waiting() ? 0 : still + 1; await sleep(still ? 0 : 10); run(0, false) }
  }
  // the world gone through undrawn, the clock of the film at `at` or running up to it
  async function warm(secs) { for (let i = 0; i < secs * 30; i++) { run(1 / 30, false); if (i % 15 === 0) await sleep(0) } }

  const q = new URLSearchParams(location.search), fps = q.has('stills') || q.has('review') ? 0 : Number(q.get('fps'))
  let last = null
  return {
    renderer: shown, cam: camera,
    async frame(at) {
      seed(Math.round(at * 6000) + 7)
      if (last == null) await warm(BEFORE)
      if (last == null && fps && at > 0) {
        // (a video's part: all before it gone through first)
        for (let i = 0; i < Math.round(at * fps); i++) { t = i / fps; run(1 / fps, false); if (i % 15 === 0) await sleep(0) }
      }
      const follows = fps && (last == null || at > last)
      t = at
      if (!follows) await warm(SETTLE)
      run(follows ? 1 / fps : 0, false)
      last = at
      const k = 1 - fadeAt(at)
      if (k >= 1) { px.fill(0); return }
      await built()
      run(0, true)
      grab(); fade(k)
    },
    audio: () => renderSound({
      hear(at) { t = at; pose(); camera.position.copy(cam.eye); controls.target.copy(cam.target); camera.lookAt(cam.target); camera.updateMatrixWorld(); return { ...world.hear(0), eye: cam.eye } },
    }),
  }
}
