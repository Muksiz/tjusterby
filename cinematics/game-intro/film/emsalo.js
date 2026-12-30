// Evening at the cabin jetty for main.js. Leave the channel open between the wooded islands.
import { cameraPosition, max, mix as blend, normalize, positionWorld, smoothstep, texture, uniform, vec2, vec3 } from 'three/tsl'
import { noisePicture } from '../../../src/assets/oil/air.js'
import { HOUSE, WATER, JETTY } from '../../../src/world/cabin/cabinplan.js'
import { SKERRIES } from '../../../src/world/cabin/cabinvista.js'
import { sailboat } from '../../../src/assets/nature/sailboat.js'
import { gullFlock, wingPose } from '../../../src/assets/nature/gull.js'
import { ball, cyl, merge, mesh, part } from '../../../src/world/kit.js'
import { bevel, pipe, ring, soft } from '../../../src/assets/home/pieces.js'
import * as THREE from 'three/webgpu'
import { buildCabinWorld } from '../../../src/world/cabin/cabinworld.js'
import { landView, loadLand } from '../../../src/story/view.js'
import { autumn } from '../../../src/world/seasons.js'
import { daylight } from '../../../src/world/sky.js'
import { createWeather } from '../../../src/world/weather.js'
import { seed } from '../../lib/readback.js'

const EVENING = .689, WARM = 90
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
    skerries: SKERRIES.filter(k => k.h > 2),
    onExit() {}, onState() {}, onSound() {},
  })
  const sun = new THREE.Vector3(-.174, .128, -1).normalize()
  const cloudsHigh = sunset(world.scene.getObjectByName('sky').material, sun)
  const yacht = sailboat(0x1d394e), reflection = reflectedSail()
  const flock = gullFlock(3), bird = new THREE.Object3D()
  bird.scale.setScalar(.28)
  world.scene.add(yacht, reflection, flock.group, fishingGear(), new THREE.HemisphereLight(0xffdfc5, 0xf0af87, .56))
  world.scene.getObjectByName('moored-boat').add(outboard())
  // Aim the disc, shadows and water reflection together, in the map frame expected by the cabin.
  sun.applyAxisAngle(new THREE.Vector3(0, 1, 0), HOUSE.turn)
  const weather = createWeather(), light = daylight(EVENING)
  weather.setMode('partly')
  for (let i = 0; i < 300; i++) weather.update(.1, EVENING, 'autumn', false)
  const sky = { tod: EVENING, night: light.night, twilight: light.twilight, sun: sun.toArray(), winterK: 0, weather, snowFall: 0, autumn: 1, spring: 0, rare: null, lapse: null }
  const cam = new THREE.PerspectiveCamera(50, width / height, .05, 3900)
  // Out along the boards, with the boat coming up on the right.
  const pose = u => world.look(mix(1.75, 2.15, u), mix(-29.6, -33.4, u), mix(-.02, -.13, u), mix(-.03, -.07, u))
  let step = -WARM
  return {
    renderer,
    dispose() {
      cloudsHigh.noise.dispose()
      world.dispose()
      for (const map of [clouds, deck, moonMap]) map.dispose()
      renderer.dispose()
      autumn.value = season
    },
    // u through the shot, s seconds into it: the water and the boat's rocking go on in even steps, also from a still
    frame(u, s) {
      pose(u)
      cloudsHigh.time.value = s
      while (step < s * 30 - .01) { step++; world.update((step + WARM) / 30, 1 / 30, cam, sky) }
      yacht.position.set(16 + 2.4 * s, WATER + .05 * Math.sin(s * 2), -124)
      yacht.rotation.set(.09 + .025 * Math.sin(s * 1.7), -.12, .012 * Math.cos(s * 2))
      reflection.position.set(yacht.position.x, WATER, yacht.position.z)
      reflection.rotation.y = .035 * Math.sin(s * 2)
      for (let i = 0; i < 3; i++) {
        bird.position.set(32 + i * 5 - 6 * s, 14 + Math.cos(i * 4 + s), -90 - i * 6 + 5 * s)
        bird.rotation.set(.16 * Math.sin(s + i), -2.45, 0)
        bird.updateMatrix()
        flock.set(i, bird.matrix, wingPose(s, i * 2))
      }
      flock.done()
      renderer.render(world.scene, cam)
    },
  }
}

// A loosely hung handline, with turns of hemp round the piles and a coil on the boards.
function fishingGear() {
  const parts = [], hemp = 0xc3a475, iron = 0x424442, wood = 0xad7040
  const add = (geo, color, x, y, z) => parts.push(part(geo, color, { x, y, z }))
  const left = JETTY.x0 - .06, right = JETTY.x1 + .06
  for (const x of [left, right]) {
    for (const z of [-32.8, -35.4, -40.6]) {
      for (let i = 0; i < 4; i++) add(ring(.098, .017), hemp, x, .36 + i * .032, z)
      add(cyl(.092, .092, .046), iron, x, .49, z)
      add(cyl(.024, .024, .025, 6), iron, x, .55, z)
    }
    for (let i = 0; i < 58; i++) add(cyl(.009, .009, .004, 8), iron, x === left ? x + .26 : x - .26, -.018, -42 + (i + .5) * 18 / 124)
  }
  for (const [a, b] of [[-32.8, -35.4], [-35.4, -40.6]]) {
    add(pipe([[0, .4, a], [0, .16, (a + b) / 2], [0, .4, b]], .019), hemp, left, 0, 0)
  }
  for (let i = 0; i < 6; i++) add(ring(.085 + i * .023, .012, 40), hemp, 2.71, -.004, -39.56)
  add(pipe([[2.53, .01, -39.56], [2.62, .023, -39.23], [2.93, .02, -39.7], [right, .38, -40.6]], .011), hemp, 0, 0, 0)

  // Slatted fishing crate full of cork and painted net floats.
  const gear = mesh(merge(parts))
  parts.length = 0
  for (const x of [-.24, .24]) for (const z of [-.17, .17]) add(bevel(.04, .36, .04), wood, x, 0, z)
  for (let i = 0; i < 4; i++) for (const side of [-1, 1]) {
    const y = i * .092
    add(bevel(.56, .075, .021), i % 2 ? wood : 0x925332, 0, y, side * .2)
    add(bevel(.021, .075, .38), wood, side * .27, y, 0)
    for (const x of [-.24, .24]) add(ball(.008), iron, x, y + .04, .211)
  }
  for (let i = 0; i < 6; i++) {
    const x = (i % 3 - 1) * .156, z = i < 3 ? -.081 : .081, y = .29 + .05 * Math.sin(i * 4)
    add(ball(.079, 3).scale(1, 1.45, 1), [0xd8431c, 0xebe0c4, 0xc28b46][i % 3], x, y, z)
    add(ring(.078, .008), 0x343e43, x, y, z)
    add(cyl(.022, .028, .04), iron, x, y + .1, z)
  }
  const crate = mesh(merge(parts))
  crate.position.set(1.48, -.016, -37.65)
  crate.rotation.y = -.13
  gear.position.y = JETTY.y
  gear.add(crate)
  return gear
}

// The stern fills the right of the frame. Mount the hardware on the rocking hull.
function outboard() {
  const parts = [], steel = 0x979b98, navy = 0x152637
  for (const side of [-1, 1]) {
    const x = side * .31
    parts.push(part(bevel(.065, .42, .025), steel, { x, y: .18, z: 2.3 }))
    for (const y of [.23, .54]) parts.push(part(cyl(.019, .019, .016, 6), navy, { x, y, z: 2.324, rx: Math.PI / 2 }))
    parts.push(part(bevel(.075, .26, .12), navy, { x: side * .085, y: .4, z: 2.3 }))
  }
  parts.push(part(bevel(1, .035, .063), 0x724728, { y: .711, z: 2.28 }),
    part(soft(.265, .053, .325, .024), 0xdb5427, { y: .74, z: 2.36 }),
    part(soft(.263, .018, .323, .008), 0xeee9d9, { y: .8, z: 2.36 }),
    part(soft(.17, .06, .12, .02), navy, { y: .85, z: 2.48 }))
  for (let i = 0; i < 3; i++) parts.push(part(bevel(.115, .009, .01), steel, { y: .858 + i * .017, z: 2.54 }))
  return mesh(merge(parts))
}

// Broken silhouette below the waterline, painted after the translucent sea.
// The hull makes a dark stripe, the sails taper and break up with distance.
function reflectedSail() {
  const strips = []
  for (let i = 0; i < 54; i++) {
    const depth = i * .19, width = (8 - depth * .69) * (.84 + .23 * Math.cos(i * 35))
    strips.push(part(new THREE.PlaneGeometry(width, i < 5 ? .17 : .08), 0x482536,
      { x: .6 + Math.sin(i * 14) * (.22 + depth * .19), y: -depth - .09, z: 0 }))
  }
  const mirror = mesh(merge(strips), new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: .31, depthWrite: false }), { shadow: false, receive: false })
  mirror.renderOrder = 2
  return mirror
}

// High ice streaks and a lower broken cloud sheet. Project along the view ray
// so the clouds compress towards the horizon and stay put as the camera turns.
function sunset(material, sun) {
  const noise = noisePicture(512), time = uniform(0)
  const ray = normalize(positionWorld.sub(cameraPosition)), h = max(ray.y, .001)
  const plane = ray.xz.div(h.add(.09)), drift = time.mul(.0008)
  const p = plane.mul(vec2(.39, .57)).add(vec2(drift, 0))
  const warp = texture(noise, p.mul(.47)).xy.sub(.5)
  const q = p.add(warp.mul(.19))
  const veil = texture(noise, q.mul(vec2(1.13, 3.8)).add(drift)).a
  const wisps = texture(noise, q.mul(vec2(4.7, 14))).r
  const streaks = smoothstep(.44, .75, veil.mul(.63).add(wisps.mul(.37)))
  const density = at => texture(noise, at).r.mul(.57).add(texture(noise, at.mul(2.7)).a.mul(.26))
    .add(texture(noise, at.mul(6.1)).g.mul(.12)).add(texture(noise, at.mul(3)).b.mul(.05))
  const cloud = density(q), shade = density(q.add(vec2(-.007, .019)))
  const opening = smoothstep(.04, .31, ray.xy.sub(vec2(.32, .25)).length())
  const depth = smoothstep(.505, .628, cloud).mul(opening)
  const light = smoothstep(.448, .61, blend(cloud, shade, .85))
  const gap = smoothstep(.03, .15, ray.xy.sub(vec2(sun.x, sun.y)).length()).mul(smoothstep(.02, .105, h))
  const blue = smoothstep(.12, .41, h)
  const sky = blend(material.colorNode, vec3(.09, .16, .37), blue.mul(.87))
  const ice = blend(sky, vec3(1.36, .58, .34), streaks.mul(gap).mul(.27))
  const color = blend(vec3(2.05, .73, .29), vec3(.21, .105, .205), light)
  material.colorNode = blend(ice, color, depth.mul(gap).mul(.93))
  return { noise, time }
}
