// Out from Emsalö by night, seen from the bow: the cabin with its lamps lit and the Family on the jetty, who came too late. The place, the
// boat and the robes are the game's (src/world/cabin/, src/assets/people/robe.js).
import * as THREE from 'three/webgpu'
import { workerParts } from '../../../src/assets/people/worker.js'
import { robeGeometry } from '../../../src/assets/people/robe.js'
import { buildCabinWorld } from '../../../src/world/cabin/cabinworld.js'
import { JETTY, WATER } from '../../../src/world/cabin/cabinplan.js'
import { CABIN_BOAT } from '../../../src/world/cabin/cabinanim.js'
import { LIT } from '../../../src/world/cabin/cabinclues.js'
import { freshEmsalo, promptAt } from '../../../src/story/emsalo.js'
import { landView, loadLand } from '../../../src/story/view.js'
import { autumn } from '../../../src/world/seasons.js'
import { MAT, merge, mesh } from '../../../src/world/kit.js'
import { standardMat } from '../../../src/world/material.js'
import { daylight } from '../../../src/world/sky.js'
import { createWeather } from '../../../src/world/weather.js'
import { STEP, clockwork, gameRenderer } from '../guest.js'
import { ease, hash, mix } from '../art.js'

const NIGHT = .86
// the refinery's kind of geometry (src/assets/oil/geometry.js) as a plain one with its colours
function plain(from) {
  const { position, nrm, col } = from.attributes, n = position.count, N = new Float32Array(n * 3), C = new Float32Array(n * 3), g = new THREE.BufferGeometry()
  for (let i = 0; i < n * 3; i++) { const q = Math.floor(i / 3) * 4 + i % 3; N[i] = nrm.array[q] / 127; C[i] = (col.array[q] / 255) ** 2 * 1.5 }
  g.setAttribute('position', position); g.setAttribute('normal', new THREE.BufferAttribute(N, 3)); g.setAttribute('color', new THREE.BufferAttribute(C, 3)); g.setIndex(from.index)
  return g
}
export async function init({ width, height }) {
  const renderer = await gameRenderer({ width, height }, 29), season = autumn.value
  autumn.value = 1
  const load = file => new THREE.TextureLoader().loadAsync('/' + file)
  const [clouds, deck, moonMap, land] = await Promise.all([load('clouds.webp'), load('clouds-deck.webp'), load('moon.webp'), loadLand()])
  moonMap.colorSpace = THREE.SRGBColorSpace
  // everything found, and the right lamps lit on the shore
  const M = { ...freshEmsalo(), begun: true, motor: 2, bensin: 2, karta: true, varm: true, lyktor: [...LIT] }
  const world = await buildCabinWorld({
    el: renderer.domElement, keys: { held: new Set() }, renderer, skyMaps: { clouds, deck, moonMap }, surroundings: landView(land),
    escape: { M, promptAt, use: () => null, away() {} }, onExit() {}, onState() {}, onSound() {},
  })
  const boat = world.scene.getObjectByName('moored-boat')
  const pilot = mesh(merge(workerParts(3, 'work')), MAT.vc)
  pilot.scale.setScalar(1.2); pilot.position.set(.12, -.12, 1.25); pilot.rotation.y = Math.PI
  boat.add(pilot)
  const fill = new THREE.PointLight(0xa9c2ff, 2.2, 7, 1.6); fill.position.set(.6, 1.9, -1.2); boat.add(fill)
  // the Family, coming out along the boards with their lanterns
  const robe = plain(robeGeometry({ fine: 1.3 })), first = plain(robeGeometry({ leader: true, fine: 1.3 })), cloth = standardMat({ vertexColors: true, roughness: .92, side: THREE.DoubleSide })
  const flame = new THREE.MeshBasicMaterial({ color: new THREE.Color(4, 2.3, .8) }), iron = standardMat({ color: 0x14161a, roughness: .6 })
  const family = Array.from({ length: 9 }, (_, i) => {
    const g = new THREE.Group(), m = new THREE.Mesh(i ? robe : first, cloth); m.castShadow = true; g.add(m); g.rotation.y = Math.PI
    if (i % 2 === 0) {
      const lamp = new THREE.Group(); lamp.position.set(.36, .82, .3)
      lamp.add(new THREE.Mesh(new THREE.SphereGeometry(.055, 12, 8), flame), new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .03, 12).translate(0, .13, 0), iron), new THREE.Mesh(new THREE.CylinderGeometry(.1, .1, .03, 12).translate(0, -.11, 0), iron))
      if (i < 6) { const l = new THREE.PointLight(0xffa445, 2.6, 9, 1.5); l.position.set(0, .1, .25); lamp.add(l) }
      g.add(lamp)
    }
    world.scene.add(g)
    return g
  })
  const weather = createWeather(), light = daylight(NIGHT)
  weather.setMode('clear')
  for (let i = 0; i < 200; i++) weather.update(.1, NIGHT, 'autumn', false)
  const sky = { tod: NIGHT, night: light.night, twilight: light.twilight, sun: light.dir, winterK: 0, weather, snowFall: 0, autumn: 1, spring: 0, rare: null, lapse: null }
  renderer.toneMappingExposure = 1.4
  const own = new THREE.PerspectiveCamera(50, width / height, .05, 3900), cam = new THREE.PerspectiveCamera(50, width / height, .05, 3900), WARM = 2
  const eye = new THREE.Vector3(), target = new THREE.Vector3()
  const run = clockwork(() => {}, t => { world.look((JETTY.x0 + JETTY.x1) / 2, -38, 0, 0); world.update(t, STEP, own, sky) })
  const ahead = new THREE.Vector3()
  return {
    renderer,
    dispose() { world.dispose(); for (const m of [clouds, deck, moonMap]) m.dispose(); renderer.dispose(); autumn.value = season },
    async frame(_u, s) {
      await run(s + WARM)
      // off from the jetty, straight out and then a little to the east
      const turn = -.42 * ease(s, .2, 3.2), go = .7 + .42 * s * s * (1 - .03 * s), a = CABIN_BOAT.ry + turn
      boat.visible = true
      boat.position.set(CABIN_BOAT.x + .5 * ease(s, 0, 1.6) - Math.sin(a) * go, WATER + .045 * Math.sin(s * 2.1), CABIN_BOAT.z - Math.cos(a) * go)
      boat.rotation.set(.02 + .035 * ease(s, .4, 2) + .018 * Math.sin(s * 2.7), a, .03 * Math.sin(s * 1.9), 'YXZ')
      family.forEach((g, i) => {
        const t = Math.max(0, s - .1 * i), z = mix(-25.5 + i * 1.05, -40.9 + i * 1.15, ease(t, -2.5, 5.2)), walking = 1 - ease(t, 4, 5.2)
        g.position.set(mix(JETTY.x0 + .42, JETTY.x1 - .42, i % 2 ? .12 : .88) + .05 * Math.sin(i), JETTY.y + .025 * Math.abs(Math.sin(t * 4.4 + i)) * walking, z)
        g.rotation.z = .025 * Math.sin(t * 4.4 + i) * walking; g.rotation.y = Math.PI - .2 * ease(s, 2, 6) + .1 * (hash(i) - .5)
      })
      boat.updateMatrixWorld()
      eye.set(-.42, 1.28, -1.75).applyMatrix4(boat.matrixWorld)
      target.set(-.25, 1, 3.2).applyMatrix4(boat.matrixWorld)
      ahead.set(2, .2, -30)
      target.lerp(ahead, .1)
      cam.position.copy(eye); cam.lookAt(target); cam.rotateZ(.02 * Math.sin(s * 1.9)); cam.fov = mix(52, 46, ease(s, 1, 7)); cam.updateProjectionMatrix(); cam.updateMatrixWorld()
      renderer.render(world.scene, cam)
    },
  }
}
