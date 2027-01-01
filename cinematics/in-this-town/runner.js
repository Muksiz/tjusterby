// The game that has to run under such a video, so that nobody stops looking: the cow, three lanes and GEM-1's idea of Tjusterby.
// It is drawn straight to the canvas, with none of the film's lens or light: it is meant to look like something else.
import { T, PI, sin, node, form, slab, finish } from '../trailer/art/workshop.js'
import { spruceGeometry } from '../trailer/art/trees.js'
import { cow } from '../trailer/art/cow.js'
import { hat } from './people.js'
import { COINS, CRASH, LANE, at, ride, rows } from './course.js'

export function runner() {
  const scene = new T.Scene(), cam = new T.PerspectiveCamera(58, 1.5, 0.1, 160)
  scene.background = new T.Color(0x6fc3ff)
  scene.fog = new T.Fog(0x9fd8ff, 45, 110)
  scene.add(new T.HemisphereLight(0xdff2ff, 0x5f9a4a, 2.6))
  const sun = new T.DirectionalLight(0xfff0d0, 3.2), long = at(CRASH) + 130
  sun.castShadow = true
  sun.shadow.mapSize.set(2048, 2048)
  Object.assign(sun.shadow.camera, { left: -14, right: 14, top: 26, bottom: -14, near: 1, far: 70 })
  scene.add(sun, sun.target)
  slab(scene, finish(0x4fb83c, 0.9), 0, -0.1, long / 2 - 20, 90, 0.16, long)
  for (const l of [-1, 0, 1]) slab(scene, finish(l ? 0x6a6e78 : 0x757a85, 0.9), l * LANE, -0.02, long / 2 - 20, LANE - 0.12, 0.08, long)
  const spruce = spruceGeometry(4), green = finish(0x2c8a3e, 0.9), walls = [0xffc83d, 0xff6b57, 0x53b9ff].map((c) => finish(c, 0.8)), roof = finish(0x3b3f4c, 0.7)
  for (let z = 0, i = 0; z < long - 30; z += 8, i++) for (const s of [-1, 1]) {
    if ((i + (s > 0)) % 2) {
      const tree = form(scene, spruce, green, s * 5.2, 0, z)
      tree.scale.setScalar(4.6)
    } else {
      slab(scene, walls[i % 3], s * 8, 1.7, z, 5, 3.4, 5)
      const top = form(scene, new T.CylinderGeometry(3.3, 3.3, 5.4, 3, 1).rotateX(PI / 2).rotateZ(PI), roof, s * 8, 4.2, z)
      top.scale.y = 0.75
      for (const w of [-1, 1]) slab(scene, finish(0xe8f7ff, 0.2), s * 5.48, 1.9, z + w * 1.1, 0.06, 1.1, 0.9)
    }
  }
  const rack = finish(0x1a1e24, 0.4, 0.3), led = [0x45ff8a, 0xffb02e].map((c) => new T.MeshBasicMaterial({ color: c })), stripe = [0xe23b2e, 0xf7f3ea].map((c) => finish(c, 0.6))
  for (const { z, lane, low } of rows) {
    const g = node(scene, lane * LANE, 0, z)
    if (low) for (let k = 0; k < 6; k++) slab(g, stripe[k % 2], (k - 2.5) * 0.27, 0.62, 0, 0.27, 0.42, 0.14)
    else {
      slab(g, rack, 0, 1.35, 0, 1.5, 2.7, 1.1, 0.03)
      for (let j = 0; j < 9; j++) for (let k = 0; k < 6; k++) slab(g, led[(j * k + j) % 2], -0.5 + k * 0.2, 0.35 + j * 0.26, -0.56, 0.1, 0.07, 0.03)
    }
  }
  const gold = finish(0xffc21a, 0.3, 0.35, { emissive: 0x8a5200 }), disc = new T.CylinderGeometry(0.34, 0.34, 0.09, 28).rotateX(PI / 2)
  const coins = COINS.map((c) => ({ ...c, o: form(scene, disc, gold, c.x, 1 + c.y, c.z) }))
  const beast = cow(node(scene), 1), body = beast.root.parent
  hat(beast.head, 0, 0, 0.07, -0.02).rotation.x = -0.5
  return {
    scene, cam,
    pose(t, aspect) {
      const [x, y, z] = ride(t), ahead = ride(t + 0.06)[0]
      beast.live(t)
      beast.head.rotation.x = 0.35 + 0.12 * sin(t * 21)
      body.position.set(x, y + 0.13 * Math.abs(sin(t * 10.5)), z)
      body.rotation.set(0.14 * sin(t * 21) - (y > 0 ? 0.15 : 0), (ahead - x) * 0.45, (x - ahead) * 0.3)
      for (const c of coins) { c.o.visible = c.t > t; c.o.rotation.y = t * 6 + c.z }
      sun.position.set(-12, 22, z - 6)
      sun.target.position.set(0, 0, z + 6)
      cam.aspect = aspect
      cam.position.set(x * 0.6, 4.1, z - 6.3)
      cam.lookAt(x * 0.75, 1.15, z + 4.5)
      cam.updateProjectionMatrix()
    },
  }
}
