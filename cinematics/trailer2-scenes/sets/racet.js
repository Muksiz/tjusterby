// The race on the E18 for the chase in trailer2/slam: the green light, the M5 against the Supra, the police's speed camera,
// and the motorcycle through the middle. They travel along +X on the motorway of wheelie.js, in the same last light.
import { T, PI, node, drum, slab, finish, light, lit, mist, shot, bitmap } from '../../trailer/art/workshop.js'
import { supraCar } from '../../../src/assets/vehicles/supra.js'
import { playerCar } from '../../../src/assets/vehicles/m5.js'
import { contact, ease, gameCar, hash, puffs } from '../art.js'
import { dressedBike } from '../rider.js'
import { e18 } from './wheelie.js'

const LANES = [1.86, -1.86]
function cars(scene) {
  return [supraCar, playerCar].map((make, i) => {
    const car = gameCar(scene, make)
    car.position.z = LANES[i]
    car.userData.damageMeshes[4].material = lit(0xf0faff, 3)
    car.userData.damageMeshes[2].material = lit(0xff1c0c, 1.1)
    // (on the road, not on the car: it lies still when the body squats and shakes)
    car.userData.shade = contact(scene, 0, .018, LANES[i], 6.4, 3)
    return car
  })
}
const drive = (car, x, shake = 0) => {
  car.position.x = x + shake
  car.userData.shade.position.x = x
  for (const wheel of car.userData.wheels) wheel.userData.spin.rotation.z = -x / car.userData.wheelRadius
}

// From behind the two at the line, up at the light beside the road. They are gone the moment it turns green.
export function signalen(scene, ctx) {
  const road = e18(scene, ctx), pair = cars(scene)
  const dark = finish(0x20242c, .5, .5)
  // (on its own post beyond the rail, facing them)
  drum(scene, dark, .5, 1.5, 5.15, .09, 3)
  drum(scene, dark, .5, .06, 5.15, .2, .12)
  slab(scene, finish(0xc9c6bf, .75), -1.6, .008, 0, .45, .012, 7.3)
  const head = node(scene, .36, 3.75, 5.15)
  head.rotation.y = -PI / 2 - .2
  head.scale.setScalar(1.45)
  slab(head, 0x0c0e13, 0, 0, -.03, .8, 1.74, .04, .015)
  slab(head, 0x131320, 0, 0, .08, .54, 1.48, .24, .06)
  const bulbs = [0xff250d, 0xffae0a, 0x1aff93].map((c, i) => {
    const y = .46 * (1 - i)
    drum(head, 0x050509, 0, y, .18, .213, .1, 'z')
    const lens = drum(head, lit(c), 0, y, .25, .182, .02, 'z')
    const halo = mist(head, c, 0, y, .37, 1.6, 1.6, .5)
    halo.material.blending = T.AdditiveBlending
    return { lens, halo, c }
  })
  const START = 1.125
  const smoke = puffs(scene, 260, 0xd8ccc4, (i, t) => {
    const spot = i % 4, born = START - .28 + hash(i) * .6, age = t - born
    if (age < 0) return null
    const z = LANES[spot >> 1] + (spot % 2 ? .78 : -.78)
    return [-8 - age * 2.2 * hash(i, 1), .3 + age * (.5 + .9 * hash(i, 2)), z + (hash(i, 3) - .5) * (.3 + age * 2), .45 + age * 1.9, .1 * Math.max(0, 1 - age)]
  })
  return (cam, u, t) => {
    const beat = 4 * u, go = Math.max(0, t - START)
    bulbs.forEach(({ lens, halo, c }, i) => {
      const on = i === 0 ? beat < 3 : i === 1 ? beat >= 2 && beat < 3 : beat >= 3
      lens.material.color.setHex(c).multiplyScalar(on ? 3 : .045)
      halo.material.opacity = on ? .85 : 0
    })
    pair.forEach((car, i) => {
      // (held on the brakes with the back wheels already spinning)
      drive(car, -6.7 + 11 * go * go * (i ? 1.1 : 1), .008 * Math.sin(t * 70 + i))
      car.rotation.z = .012 * ease(t, .7, START) + .02 * ease(go, 0, .15)
      car.userData.damageMeshes[2].material.color.setHex(0xff1c0c).multiplyScalar(go ? .7 : 3.2)
    })
    smoke(t)
    road.follow(-4)
    shot(cam, [-15.2 + 1.3 * u + 4 * go * go, .66 + .1 * u, -.1], [0, 1.95 - .15 * u, 1.05], 36, -.03 + .04 * u)
    road.update(cam, t)
  }
}

function race(scene, ctx) {
  const road = e18(scene, ctx), pair = cars(scene)
  // (some 80 km/h: quick enough beside the camera, slow enough to watch)
  return (u, t) => {
    const x = 66 * u - 33, gain = ease(u, .1, .95)
    pair.forEach((car, i) => drive(car, x + (i ? 1 : -1) * (5 * gain - 2.5)))
    road.follow(x)
    return { x, gain, update: cam => road.update(cam, t) }
  }
}

export function duellen(scene, ctx) {
  const run = race(scene, ctx)
  return (cam, u, t) => {
    const { x, gain, update } = run(u, t), shake = .012 * Math.sin(t * 41)
    shot(cam, [x + 11 - 1.5 * u, .48 + .85 * gain + shake, 3.9 - 7.4 * u], [x, .72 + shake, 0], 32, -.05 + .1 * u)
    update(cam)
  }
}

// The box by the road sees them come, flashes on the second beat, and from the third we see what it got.
export function fartkamera(scene, ctx) {
  const road = e18(scene, ctx), pair = cars(scene), SPEED = 26, FLASH = .375, PHOTO = .75
  const pose = x => pair.forEach((car, i) => drive(car, x + (i ? 1.3 : -1.3)))

  const post = node(scene, 0, 0, 4.95)
  const grey = finish(0xaeb6bb, .42, .35), dark = finish(0x171b21, .5, .4), blue = finish(0x12408f, .45, .1)
  drum(post, grey, 0, 1.05, 0, .085, 2.2)
  drum(post, dark, 0, .04, 0, .2, .08)
  const box = node(post, 0, 2.5, 0)
  // (its face along +z, turned towards the cars and in over the road)
  box.rotation.y = -PI / 2 - .45
  slab(box, grey, 0, 0, 0, .66, .96, .52, .05)
  slab(box, grey, 0, .5, .05, .76, .05, .68, .02)
  slab(box, blue, 0, -.36, .255, .664, .15, .02, .004)
  slab(box, dark, 0, .2, .255, .54, .3, .03, .02)
  slab(box, dark, 0, -.13, .255, .54, .24, .03, .02)
  // the lens in its rings, and the flash under it
  for (const [r, h, m] of [[.125, .07, grey], [.105, .085, dark]]) drum(box, m, -.11, .2, .28, r, h, 'z')
  drum(box, finish(0x1b2a55, .06, .6), -.11, .2, .324, .078, .012, 'z')
  drum(box, lit(0x9db8ff, .9), -.135, .228, .332, .014, .004, 'z')
  drum(box, lit(0xff2a14, 2.4), .17, .27, .275, .017, .02, 'z')
  const bulb = slab(box, lit(0xffffff), 0, -.13, .273, .47, .17, .012, .005)
  for (let i = 0; i < 9; i++) slab(box, grey, -.2 + i * .05, -.13, .282, .004, .17, .008)
  const halo = mist(box, 0xe6efff, 0, -.08, .5, 7, 7, 1)
  halo.material.blending = T.AdditiveBlending
  const lamp = light(scene, 0xe6efff, 0, -1.4, 2.4, 3.8)

  // What the camera got: the same road drawn once from the box, in black and white, with the speed and the time on it.
  const eye = new T.PerspectiveCamera(25, 16 / 9, .1, 650)
  const size = ctx.renderer.getDrawingBufferSize(new T.Vector2())
  const film = new T.WebGLRenderTarget(size.x, size.y, { type: T.HalfFloatType, samples: 4 })
  ctx.onDrop(() => film.dispose())
  shot(eye, [-.6, 2.7, 4.5], [-11.2, .5, -.5], 30)
  post.visible = halo.visible = false
  pose(-11); road.follow(-9); road.update(eye, FLASH)
  lamp.intensity = 340
  eye.updateMatrixWorld()
  const before = ctx.renderer.getRenderTarget()
  ctx.renderer.setRenderTarget(film); ctx.renderer.render(scene, eye); ctx.renderer.setRenderTarget(before)
  post.visible = halo.visible = true

  const print = new T.MeshBasicMaterial({ map: film.texture, fog: false, depthTest: false, transparent: true })
  print.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `#include <map_fragment>
      vec2 q = vMapUv - .5;
      float grey = dot(diffuseColor.rgb, vec3(.3, .59, .11)) * (1.25 - 1.5 * dot(q, q));
      grey += (fract(sin(dot(floor(vMapUv * vec2(960., 540.)), vec2(12.99, 78.23))) * 43758.5) - .5) * .05 * (.3 + grey);
      diffuseColor.rgb = grey * vec3(.94, 1., 1.04);`)
  }
  const words = bitmap(1920, 1080, g => {
    g.textBaseline = 'middle'; g.textAlign = 'right'
    g.shadowColor = 'rgba(0,0,0,.9)'; g.shadowBlur = 26
    g.fillStyle = '#f2f5f8'; g.font = '800 76px Rubik'; g.fillText('21:03', 1850, 84)
    g.fillStyle = '#ffc62e'; g.font = '800 150px Rubik'; g.fillText('240 km/h', 1850, 975)
    // corners round each of them
    g.strokeStyle = '#ffc62e'; g.lineWidth = 7
    for (const car of pair) {
      const to = [], { halfLen, roofY } = car.userData
      for (const x of [-halfLen, halfLen]) for (const y of [0, roofY]) for (const z of [-1, 1]) {
        const v = new T.Vector3(x, y, z).multiply(car.scale).add(car.position).project(eye)
        to.push([(v.x + 1) * 960, (1 - v.y) * 540])
      }
      const xs = to.map(p => p[0]), ys = to.map(p => p[1])
      const [a, b, c, d] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], n = 52
      for (const [x, y, sx, sy] of [[a, b, 1, 1], [c, b, -1, 1], [a, d, 1, -1], [c, d, -1, -1]]) {
        g.beginPath(); g.moveTo(x + sx * n, y); g.lineTo(x, y); g.lineTo(x, y + sy * n); g.stroke()
      }
    }
  })
  const photo = node(scene)
  const sheet = (m, order) => { const o = new T.Mesh(new T.PlaneGeometry(16 / 9, 1), m); o.renderOrder = order; o.frustumCulled = false; photo.add(o); return o }
  sheet(print, 900)
  sheet(new T.MeshBasicMaterial({ map: words, fog: false, depthTest: false, transparent: true, toneMapped: false }), 901)
  const white = sheet(new T.MeshBasicMaterial({ color: 0xffffff, fog: false, depthTest: false, transparent: true, toneMapped: false }), 902)

  return (cam, u, t) => {
    const taken = t >= PHOTO, pop = t < FLASH ? 0 : Math.exp(-(t - FLASH) * 11)
    photo.visible = taken
    pose(-.5 + SPEED * (t - FLASH))
    bulb.material.color.setScalar(.25 + 14 * pop)
    halo.material.opacity = .75 * pop
    lamp.intensity = 150 * pop
    road.follow(-4)
    const k = ease(t, 0, PHOTO)
    shot(cam, [-6.3 + .7 * k, 1.35 + .1 * k, 3.5], [0, 1.95, 3.75 - .2 * k], 33, -.06 + .05 * k)
    if (taken) {
      // (a little larger than the picture, and still growing)
      photo.position.copy(cam.position).addScaledVector(cam.getWorldDirection(new T.Vector3()), 1)
      photo.quaternion.copy(cam.quaternion)
      photo.scale.setScalar(2 * Math.tan(cam.fov * PI / 360) * (1 + .035 * (t - PHOTO)))
      white.material.opacity = .9 * Math.exp(-(t - PHOTO) * 16)
    }
    road.update(cam, t)
  }
}

// Two beats to close the gap. The camera swings out of the way as the bike clears the cars.
export function omkorning(scene, ctx) {
  const run = race(scene, ctx)
  const bike = dressedBike(scene), rider = bike.userData
  rider.sits(true)
  rider.damageMeshes[3].material = lit(0xf2f8ff, 3)
  const shade = contact(scene, 0, .016, 0, 2.5, 1, .8)
  let last = 0
  return (cam, u, t) => {
    const { x, update } = run(u, t)
    const b = u * 8 - 2, pull = ease(b, .6, 5.2), up = .84 * ease(b, 0, 1.9) - .14 * ease(b, 2, 4)
    const at = x + b * 3.4
    bike.position.x = at
    rider.tilt({ lean: .04 * Math.sin(b), tip: 0, up })
    rider.roll(at - last, 0, 0, at - last)
    last = at
    shade.position.x = at - up * .45
    shot(cam, [at + 5.2 - 6.4 * pull - Math.min(0, b) * 3, .39 + .55 * pull, .5 + 3.55 * pull],
      [at + .15, .81 + .36 * up, 0], 38 + 2 * pull + 4 * Math.sin(pull * PI), -.115 * Math.sin(pull * PI))
    update(cam)
  }
}
