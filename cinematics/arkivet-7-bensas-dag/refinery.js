// Location photography for Bensas dag. Nightfall's dressed story level shares the game's stairs and tank rim.
import * as T from 'three/webgpu'
import { buildOilWorld } from '../../src/world/oil/oilworld.js'
import { FILMS_AT } from '../../src/world/oil/oilside.js'
import { ground } from '../../src/world/oil/oilground.js'
import { lastbil } from '../../src/assets/vehicles/tanker.js'
import { SCALE } from '../../src/assets/oil/tankers.js'
import { seed } from '../lib/readback.js'
import { dress, surroundings } from '../nightfall/set.js'
import { light, lens } from '../nightfall/light.js'
import { flares } from '../nightfall/flare.js'
import { chain, superstructure } from '../nightfall/eagle.js'
import { ease, mix } from '../arkivet-lib/reel.js'
import { boundsPerShot } from './plan.js'
import { createBensa } from './bensa.js'

const { sin, cos, PI } = Math

export async function refinery({ width, height }) {
  seed(17)
  const renderer = new T.WebGPURenderer({ forceWebGL: true, antialias: true, preserveDrawingBuffer: true })
  renderer.setSize(width, height)
  renderer.toneMapping = T.ACESFilmicToneMapping
  await renderer.init()
  const cam = new T.PerspectiveCamera(45, width / height, .08, 9000)
  let shot, stairs, expose, air
  const mission = {
    models: { flares, anchor: chain },
    parked: [0, 3, 4, 7, 9, 11, 14, 17, 18, 20],
    start(set) { air = set.air },
    push() {}, off: () => true, breath: () => 1, update() {},
    dress(site, ship) {
      dress(site)
      superstructure(ship)
      const roof = FILMS_AT.find(f => f.n === 7)
      stairs = site.helixes.find(h => Math.hypot(h.x - roof.x, h.z - roof.z) < 1)
    },
    lighting(set) { expose = light(set) },
    control(dt, input, eyes) { eyes.set(...shot.eye); return true },
  }
  const world = await buildOilWorld({ el: renderer.domElement, keys: { held: new Set() }, mission, renderer, surroundings, fullDetail: true })
  const draw = lens(renderer, width, height)
  const cat = createBensa()
  const sun = new T.DirectionalLight(0xffdfae, 2.4)
  sun.position.set(3, 5, 2)
  const fill = new T.HemisphereLight(0xfff3db, 0x91857c, 1.65)
  const truck = lastbil(0)
  truck.rotation.y = PI
  truck.scale.setScalar(SCALE)
  truck.position.set(-219.8, .075, -8.1)
  world.scene.add(cat.root, sun, fill, truck)

  // Soft contact on the asphalt, insulated pipe and open grating.
  const pad = document.createElement('canvas')
  pad.width = pad.height = 64
  const ctx = pad.getContext('2d')
  const shade = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  shade.addColorStop(0, 'rgba(20,12,4,.65)')
  shade.addColorStop(1, 'rgba(20,12,4,0)')
  ctx.fillStyle = shade
  ctx.fillRect(0, 0, 64, 64)
  const contact = new T.Mesh(new T.PlaneGeometry(.96, .48),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(pad), transparent: true, depthWrite: false }))
  contact.rotation.x = -PI / 2
  contact.position.y = .008
  cat.root.add(contact)
  const { x, z, y0, y1, r0, r1, a0, turn } = stairs
  const steps = Math.round((y1 - y0) / .2)
  const polar = (a, r, y) => [x + cos(a) * r, y, z + sin(a) * r]
  let last = 0

  function frame(name, t, p, u) {
    const lapse = .61 * ease((t - 62) / 5.6)
    const daylight = 1 - ease(lapse / .56)
    sun.intensity = .55 + 1.85 * daylight
    fill.intensity = .68 + daylight
    cat.root.visible = true
    contact.visible = name === 'gate' || name === 'rack' || name === 'tank'
    contact.scale.y = name === 'rack' ? .42 : 1
    let eye, target, fov, iris = 0
    if (name === 'approach') {
      cat.root.visible = false
      eye = mix([-263, 65, 36], [-239, 54, 18], p)
      target = [-52, 18, -96]
      fov = 49
    } else if (name === 'gate') {
      const z = -7.1 + 2.2 * p
      cat.root.position.set(-232, .085, z)
      cat.root.rotation.y = -PI / 2
      cat.pose({ phase: u * 2.4, tailUp: .85, headYaw: -.45 * sin(p * PI), breath: t })
      eye = [-234 + .45 * p, .39, z + .86]
      target = [-232, .57, z]
      fov = 43
    } else if (name === 'pipeway') {
      cat.root.visible = false
      eye = mix([-88.8, 5, -72], [-88.8, 5.7, -86], p)
      target = [-88.8, 6.3, -102]
      fov = 62
    } else if (name === 'rack') {
      const z = -93.68 - 1.84 * p, x = -86.15, y = ground(x, z) + 2.737
      cat.root.position.set(x, y, z)
      cat.root.rotation.y = PI / 2
      cat.pose({ phase: u * 1.93, tailUp: .68, tailWag: t, headYaw: .38 * sin(u * 2), breath: t })
      eye = [x - 1.36 - p, y + .54, z - 1.56]
      target = [x - .35, y + .31, z]
      fov = 45
      iris = 1.3
    } else if (name === 't109' || name === 'climb' || name === 'ascent') {
      const close = name === 'ascent'
      // Cut from the first flight to the last six treads, looking back down.
      const first = close ? steps - boundsPerShot - 1 : name === 't109' ? 12 : 12 + boundsPerShot
      const step = first + p * boundsPerShot
      const a = a0 + turn * step / steps, r = (r0 + r1) / 2
      const rise = (y1 - y0) / steps, y = y0 + (step + .5) * rise
      cat.root.position.set(...polar(a, r, y))
      cat.root.rotation.y = -a - PI / 2
      cat.pose({ mode: 'climb', phase: step, rise, run: r * turn / steps, tailUp: .65, breath: t })
      if (name === 't109') {
        eye = polar(1.95 + .38 * p, r1 + 12, y0 + 4 + 8 * p)
        target = polar(1.78 + .45 * p, r0 - 2, y0 + 9)
        fov = 58
      } else {
        target = polar(a, r, y + .24)
        eye = close ? polar(a + 1.18 / r, r + .30, y + 2.15) : polar(a - 1.65 / r, r + .26, y + .57)
        fov = close ? 36 : 42
      }
    } else if (name === 'tank' || name === 'skyline') {
      const a = a0 + turn + .16, r = r0 - .68
      cat.root.position.set(...polar(a, r, y1))
      cat.root.rotation.y = -a - PI / 2 + .34
      const yawn = sin(ease((t - 62.3) / 2.9) * PI)
      cat.pose({ mode: 'yawn', yawn, leftEye: .7 - .55 * yawn, rightEye: .7 - .55 * yawn, earTrack: sin(t * 3), breath: t })
      if (name === 'tank') {
        eye = polar(a + (1.45 - p * .44) / r, r + .38, y1 + .46)
        target = polar(a, r, y1 + .18)
        fov = 37
        iris = 1.45
      } else {
        eye = mix([x - 22, y1 + 5, z - 8], [x - 4, y1 + 54, z - 37], p)
        target = [-85, 32, -130]
        fov = 44
      }
    } else return false
    shot = { name, eye, target, iris, lapse, daylight, visibility: 1, exposure: .77 + .26 * (1 - daylight) }
    cam.fov = fov
    while (last + 1 / 30 < t - .0001) { last += 1 / 30; world.update(last, 1 / 30, cam) }
    world.update(t, Math.max(0, t - last), cam)
    last = t
    cam.lookAt(...target)
    air.u.wet.value = .12
    expose(t, shot)
    draw(world.scene, cam, t, shot)
    return true
  }
  return { canvas: renderer.domElement, draw: frame }
}
