// One set at a time for the camera beyond the sign. Poses are absolute, so a
// storyboard, a single shot and a render of the whole roll use the same cameras.
import { e18 } from './e18.js'
import { summerSign } from './finale.js'
import { platform } from './platform.js'
import { sequence } from '../../trailer/reels/index.js'
import { bensa, winner, auditorium, abyss, congregation } from './cast.js'
import { T, rng } from '../../trailer/art/workshop.js'
import { release } from '../../lib/picture.js'
import { claudeHill } from './claude.js'
import { airliner } from './spectacle.js'
import { quarry } from './quarry.js'
import { snowplough, hax, snigel } from './scenes_road.js'
import { cockpitHarbour } from './scenes_gta.js'
import { kervoPrison } from './scenes_gta2.js'
import { townHall } from './council.js'
import { crossings, archipelago } from './projects.js'
import { aulan } from '../../trailer2/sets/aulan.js'
import { ringen } from '../../trailer2/sets/ringen.js'

const sets = new Map()
function register(make, names) {
  for (const id of names.split(' ')) sets.set(id, make)
}
register(claudeHill, 'claudeHill')
register(airliner, 'airliner')
register(quarry, 'quarry')
register(snowplough, 'snowplough')
register(hax, 'hax')
register(snigel, 'snigel')
register(cockpitHarbour, 'cockpitHarbour')
register(kervoPrison, 'kervoPrison')
register(townHall, 'council offer dinner')
register(crossings, 'depot edvin jump express ville')
register(e18, 'running rush')
register(bensa, 'console')
register(winner, 'winner')
register(abyss, 'abyss')
register(archipelago, 'island coast radio')

// Reuse the trailer's complete sets, including the sky, dressing and wildlife.
// Note: keep `rush` for e18.js above; trailer's `rush` traffic scene is addressed as `traffic`.
const trailerAliases = { player: 'googol', traffic: 'rush', eagle: 'eagleSkoldvik' }
const locations = new Set([
  'player', 'traffic', 'eagle', 'googol', 'diorama', 'styrelse', 'carpark',
  'reef', 'homestead', 'snowbound',
  'drift', 'station', 'simhall', 'spiral', 'feast',
  // (the closing title's own, built from the same village: finale.js)
  'titles',
])

// Reuse Trailer 2's detailed interior/night sets with self-bounced environment light.
const trailer2Sets = {
  ringen: [ringen, 9],
  // Down the aisle only: cut before the camera swings round to face the crowd.
  aulan: [() => aulan(congregation, auditorium), 6.75, 0, 3.3],
}

function bounceEnv(renderer, set, dur) {
  const pmrem = new T.PMREMGenerator(renderer)
  const hidden = []
  set.scene.traverse(o => {
    if ((o.isReflector || o.isPoints || o.isSprite || o.userData.unshaded) && o.visible) {
      o.visible = false
      hidden.push(o)
    }
  })
  const probe = new T.PerspectiveCamera()
  set.pose(probe, .15, .15 * dur)
  set.scene.environmentIntensity = set.ambient ?? 1
  const rt = pmrem.fromScene(set.scene, 0, .05, 600, { size: 128, position: set.middle })
  set.scene.environment = rt.texture
  for (const o of hidden) o.visible = true
  pmrem.dispose()
  return rt
}

export function createReel(width, height) {
  const renderer = new T.WebGLRenderer({ antialias: true, preserveDrawingBuffer: true })
  // Oversample railings, foliage and moving vehicle trim before the final 2D composite.
  renderer.setSize(Math.round(width * 1.25), Math.round(height * 1.25), false)
  const camera = new T.PerspectiveCamera(39, width / height, .012, 550)
  let village, current, scene, pose, location, t2, t2Env
  const cleanups = []
  function drop() {
    while (cleanups.length) cleanups.pop()()
    if (scene) release(scene)
    t2Env?.dispose()
    t2Env = null
    location = null
    t2 = null
    renderer.toneMappingExposure = 1
  }
  // Keep the outgoing camera moving while the map wipes across the village.
  function drawVillage(u, t) {
    village ??= sequence({ id: 'homestead' })
    return drawLocation(village, u, t)
  }
  function drawLocation(set, u, t) {
    camera.far = set.far ?? 460
    renderer.shadowMap.enabled = true
    renderer.shadowMap.type = T.PCFShadowMap
    renderer.toneMapping = T.ACESFilmicToneMapping
    set.animate(camera, u, t, t * 2)
    for (const tick of set.tick) tick(t, camera, u)
    renderer.render(set.scene, camera)
    return renderer.domElement
  }
  function draw(name, u, t) {
    if (village && name !== 'diorama') {
      release(village.scene)
      village = null
    }
    // At Sköldvik the hull is metres away. Preserve enough depth precision for
    // the 3 cm aircraft markings on the stacks across the harbour.
    camera.near = name === 'eagle' ? 1 : .012
    if (trailer2Sets[name]) {
      const [build, dur, start = 0, end = dur] = trailer2Sets[name]
      if (current !== 't2:' + name) {
        drop()
        current = 't2:' + name
        renderer.shadowMap.enabled = true
        renderer.shadowMap.type = T.PCFShadowMap
        renderer.toneMapping = T.ACESFilmicToneMapping
        camera.far = 700
        t2 = build()
        scene = t2.scene
        t2Env = bounceEnv(renderer, t2, dur)
      }
      renderer.toneMappingExposure = t2.exposure ?? 1
      const seconds = start + (end - start) * u
      t2.pose(camera, seconds / dur, seconds)
      renderer.render(scene, camera)
      return renderer.domElement
    }
    if (locations.has(name)) {
      const id = trailerAliases[name] ?? name
      if (current !== 'tr:' + id) {
        drop()
        current = 'tr:' + id
        location = id === 'titles' ? summerSign() : sequence({ id })
        scene = location.scene
        if (id === 'station') platform(scene)
      }
      return drawLocation(location, u, t)
    }
    const make = sets.get(name)
    if (!make) throw Error('Missing set for ' + name)
    if (make !== current) {
      drop()
      renderer.shadowMap.enabled = false
      renderer.toneMapping = T.NoToneMapping
      camera.far = 550
      current = make
      scene = new T.Scene()
      scene.background = new T.Color(0x0b1632)
      const key = new T.DirectionalLight(0xffdfaa, 2.45)
      key.position.set(6, 8, 4)
      const rim = new T.DirectionalLight(0xa6eaff, 2.7)
      rim.position.set(-5, 3, -6)
      const sky = new T.HemisphereLight(0xc3deff, 0x80544f, 1.65)
      scene.add(key, rim, sky)
      pose = make(scene, {
        key, rim, sky, random: rng(745), renderer, camera,
        onDrop: fn => cleanups.push(fn),
      })
    }
    pose(camera, name, u, t)
    renderer.render(scene, camera)
    return renderer.domElement
  }
  return { draw, drawVillage }
}
