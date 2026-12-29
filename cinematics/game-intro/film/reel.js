// One set at a time for the camera beyond the sign. Poses are absolute, so a
// storyboard, a single shot and a render of the whole roll use the same cameras.
import { e18 } from './e18.js'
import { sequence } from '../../trailer/reels/index.js'
import { bensa, winner, abyss } from './cast.js'
import { T, rng } from '../../trailer/art/workshop.js'
import { release } from '../../lib/picture.js'
import { motorway } from './motorway.js'
import { claudeHill } from './claude.js'
import { airliner } from './spectacle.js'
import { snowplough, hax, snigel } from './scenes_road.js'
import { homeDawn, sunkenSupra } from './scenes_world.js'
import { redRefinery, cockpitHarbour, lighthouse } from './scenes_gta.js'
import { jettyDeal, phoneNeon, kervoPrison } from './scenes_gta2.js'
import { townHall, frontPage } from './council.js'
import { crossings, archipelago, servers, refinery } from './projects.js'
import { stugan } from '../../trailer2/sets/stugan.js'
import { kontrollrummet } from '../../trailer2/sets/kontrollrummet.js'
import { aulan } from '../../trailer2/sets/aulan.js'
import { bryggan } from '../../trailer2/sets/bryggan.js'
import { ringen } from '../../trailer2/sets/ringen.js'

const sets = new Map()
function register(make, names) {
  for (const id of names.split(' ')) sets.set(id, make)
}
register(motorway, 'tailLights sprockets negative chase cruise escape home')
register(claudeHill, 'claudeHill')
register(airliner, 'airliner')
register(snowplough, 'snowplough')
register(hax, 'hax')
register(snigel, 'snigel')
register(homeDawn, 'homeDawn')
register(sunkenSupra, 'sunkenSupra')
register(redRefinery, 'redRefinery')
register(cockpitHarbour, 'cockpitHarbour')
register(lighthouse, 'lighthouse')
register(jettyDeal, 'jettyDeal')
register(phoneNeon, 'phoneNeon')
register(kervoPrison, 'kervoPrison')
register(townHall, 'council offer gift dinner')
register(frontPage, 'paper')
register(crossings, 'depot edvin blockade jump express ville')
register(e18, 'running rush')
register(bensa, 'bensa console')
register(winner, 'winner')
register(abyss, 'abyss')
register(refinery, 'refinery')
register(servers, 'server')
register(archipelago, 'island coast radio')

// Reuse the trailer's complete sets, including the sky, dressing and wildlife.
// Note: keep `rush` for e18.js above; trailer's `rush` traffic scene is addressed as `traffic`.
const trailerAliases = { player: 'googol', traffic: 'rush' }
const locations = new Set([
  'player', 'traffic', 'googol', 'diorama', 'eagle', 'styrelse', 'carpark', 'skerries',
  'reef', 'aurora', 'homestead', 'spring', 'summer', 'autumn', 'snowbound',
  'drift', 'station', 'simhall', 'fishladder', 'spiral', 'feast',
])

// Reuse Trailer 2's detailed interior/night sets with self-bounced environment light.
// Start on the wall of gauges so the alarm follows the paw.
const trailer2Sets = {
  stugan: [stugan, 9.5],
  ringen: [ringen, 9],
  kontrollrummet: [kontrollrummet, 6.5, 3.8, 5.8],
  aulan: [aulan, 6.75],
  bryggan: [bryggan, 8.5, 1.5, 4.7],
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
  renderer.setSize(width, height, false)
  const camera = new T.PerspectiveCamera(39, width / height, .012, 550)
  let current, scene, pose, location, t2, t2Env
  function drop() {
    if (scene) release(scene)
    t2Env?.dispose()
    t2Env = null
    location = null
    t2 = null
    renderer.toneMappingExposure = 1
  }
  function draw(name, u, t) {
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
        location = sequence({ id })
        scene = location.scene
        camera.far = location.far ?? 460
        renderer.shadowMap.enabled = true
        renderer.shadowMap.type = T.PCFShadowMap
        renderer.toneMapping = T.ACESFilmicToneMapping
      }
      location.animate(camera, u, t, t * 2)
      for (const tick of location.tick) tick(t, camera, u)
      renderer.render(scene, camera)
      return renderer.domElement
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
      pose = make(scene, { key, rim, sky, random: rng(745) })
    }
    pose(camera, name, u, t)
    renderer.render(scene, camera)
    return renderer.domElement
  }
  return { draw }
}
