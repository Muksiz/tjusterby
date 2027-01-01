// The film's last scene, for main.js: down over Tjusterby, in the game's own map, and on into the game. The camera's way is
// src/world/glide.js's, which the map itself goes on along under the film's last second. So everything here is as it is in a
// new game then: the same map with the same parts of it dark, the same morning, the player's car on the drive.
import * as THREE from 'three/webgpu'
import { createWorld } from '../../../src/world/index.js'
import { SHAPE, FILMED, glideAt } from '../../../src/world/glide.js'
import { RECT, darkness } from '../../../src/story/regions.js'
import { freshStory, openOf } from '../../../src/story/state.js'
import { carsOut } from '../../../src/story/cars.js'
import { seed } from '../../lib/readback.js'

const STEP = 1000 / 30
const pause = ms => new Promise(r => setTimeout(r, ms))

export async function init({ width, height }) {
  seed(41)
  const box = Object.assign(document.createElement('div'), { style: `position:fixed;left:-${2 * width}px;top:0;width:${width}px;height:${height}px` })
  document.body.append(box)
  const S = freshStory(), cars = carsOut(S)
  const world = await createWorld(box, { dark: darkness(openOf(S)) }, { capture: true, forceWebGL: true, quality: 'high', time: 'morning', season: 'summer', weather: 'clear' })
  await world.prepareCars(Object.keys(cars).filter(k => cars[k]))
  world.setCars(cars)
  const end = world.homePose({ w: SHAPE, h: 1 })
  let at = 0, now = 0
  world.cinematic(() => { const v = glideAt(at, end); return { target: [v.x, v.y, v.z], dist: v.dist, phi: v.phi, theta: v.theta } })
  world.scene.add(beyond())
  // a step of the world without a picture of it, ms on
  const step = ms => { world.noRender = true; world.captureFrame(now += ms); world.noRender = false }
  // the ground and the forest near the camera are built by workers: on until nothing is on its way
  async function settle(least) { for (let i = 0; i < 400 && (i < least || world.info.waiting || world.info.planting); i++) { await pause(6); step(.01) } }
  // (the whole way once before it is filmed, so that what is near it is there already)
  for (at = FILMED; at > 0; at -= .4) { step(STEP); await settle(6) }
  at = 0
  for (let i = 0; i < 20; i++) step(STEP)
  await settle(60)
  let drawn = 0
  return {
    renderer: world.renderer,
    dispose() { world.cinematic(null); world.renderer.dispose(); box.remove() },
    async frame(_u, s) {
      while (drawn < Math.round(s * 30)) { at = ++drawn / 30; step(STEP) }
      await settle(3)
      world.captureFrame(now += .01)
    },
  }
}
// The map ends somewhere, which the game never shows from this low: forest on from its edge, into the haze
function beyond() {
  const { x0, x1, z0, z1 } = RECT, far = 9000, shape = new THREE.Shape([[-far, -far], [far, -far], [far, far], [-far, far]].map(p => new THREE.Vector2(...p)))
  shape.holes.push(new THREE.Path([[x0, z0], [x1, z0], [x1, z1], [x0, z1]].map(p => new THREE.Vector2(...p))))
  const land = new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(Math.PI / 2), new THREE.MeshBasicNodeMaterial({ color: 0x648246, side: THREE.DoubleSide }))
  land.position.y = 9
  return land
}
