// One set at a time for the camera beyond the sign. Poses are absolute, so a
// storyboard, a single shot and a render of the whole roll use the same cameras.
import { T, rng } from '../../trailer/art/workshop.js'
import { release } from '../../lib/picture.js'
import { motorway } from './motorway.js'
import { townHall, frontPage } from './council.js'
import { crossings, archipelago, servers } from './projects.js'

const sets = new Map()
function register(make, names) {
  for (const id of names.split(' ')) sets.set(id, make)
}
register(motorway, 'tailLights sprockets negative chase cruise escape home')
register(townHall, 'gift fleet dinner envelope approved')
register(frontPage, 'paper')
register(crossings, 'depot blockade jump express')
register(servers, 'server')
register(archipelago, 'island radio')

export function createReel(width, height) {
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(width, height, false)
  const camera = new T.PerspectiveCamera(39, width / height, .012, 550)
  let current, scene, pose
  function draw(name, u, t) {
    const make = sets.get(name)
    if (!make) throw Error('Missing set for ' + name)
    if (make !== current) {
      if (scene) release(scene)
      current = make
      scene = new T.Scene()
      scene.background = new T.Color(0x0b1632)
      const key = new T.DirectionalLight(0xffdfaa, 2.45)
      key.position.set(6, 8, 4)
      const rim = new T.DirectionalLight(0xa6eaff, 2.7)
      rim.position.set(-5, 3, -6)
      const sky = new T.HemisphereLight(0xc3deff, 0x80544f, 1.65)
      scene.add(key, rim, sky)
      pose = make(scene, { key, rim, sky, random: rng(745) })
    }
    pose(camera, name, u, t)
    renderer.render(scene, camera)
    return renderer.domElement
  }
  return { draw }
}
