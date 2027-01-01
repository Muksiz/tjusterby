// Coffee before the quarry reveal in trailer2/slam/teaser.py and the alternate dashboard shot.
import { T, PI, sin, cos, shot, form, slab, finish, hoop, lit, walnut } from '../../trailer/art/workshop.js'
import { cup, folder, pencil } from '../../trailer/art/props.js'
import { setupInteriorCinema } from '../../game-intro/film/setkit.js'
import { s1000rrDisplay, s1000rrTrim, s1000rrHandlebars, S1000RR_COLUMN } from '../../../src/assets/vehicles/s1000rrcabin.js'
import { rpmAt, S1000RR } from '../../../src/world/m5drive.js'
import { KMH } from '../../../src/world/walk.js'
import { contact, ease, mix } from '../art.js'

// Ride up to the shift light in first gear. Pull out to the road on the upshift.
export function varv(scene, ctx) {
  const cabin = setupInteriorCinema(scene, ctx, { middle: new T.Vector3(.35, 1.15, 0) })
  scene.background = new T.Color(0x362b36)
  ctx.key.position.set(1, 2, -3)
  ctx.key.color.set(0xffc48a)
  ctx.rim.position.set(-1, .32, 1)
  ctx.rim.color.set(0x71a1ff)
  const paint = finish(0xb1bdc8, .35, .55, { vertexColors: true })
  form(scene, s1000rrTrim(), paint)
  form(scene, s1000rrHandlebars(), paint, ...S1000RR_COLUMN.at).rotation.z = S1000RR_COLUMN.tilt
  const { screen, paint: update } = s1000rrDisplay()
  screen.material = new T.MeshBasicMaterial({ map: screen.material.map, toneMapped: false })
  scene.add(screen)
  const box = { rpm: 0, gear: 1, dsc: 1 }
  const car = { box, v: 0, surface: 'asphalt', grip: 1 }
  ctx.sky.intensity = .22
  cabin.bakeEnv()
  return (cam, u, t) => {
    ctx.rim.intensity = .8 + 4 * Math.max(0, sin(t * 9)) ** 6
    box.rpm = mix(6500, 14100, u)
    car.v = box.rpm / rpmAt(1, 1, S1000RR) / KMH
    car.lean = .18 * (1 - u)
    update(car, true)
    const v = ease(u, -.2, 1.2), shake = .0013 * sin(61 * t) * u
    shot(cam, [.15 + .18 * v, 1.26 - .14 * v + shake, -.12 + .14 * v], [.568, .982, 0], 26, -.19 + .23 * v)
  }
}

// A passing tremor from the pit sends two trains of capillary waves across the foreman's coffee.
// The last ring and the mouth of the worm share the centre of the frame.
export function fikat(scene, ctx) {
  const room = setupInteriorCinema(scene, ctx, { middle: new T.Vector3(0, .15, 0) })
  scene.background = new T.Color(0x291e17)
  ctx.key.position.set(-2, 3, -3)
  ctx.key.color.set(0xffb05a)
  ctx.rim.position.set(2, 2, -1)
  ctx.rim.color.set(0x86b9ff)
  ctx.sky.intensity = .45
  slab(scene, walnut, 0, -.02, 0, 1.5, .04, 1.65)
  folder(scene, -.173, 0, .056, .15, 0x254556, 'BOX SCHAKT')
  const pen = pencil(scene, -.18, .011, .046, .42)
  const mug = cup(scene, 0, 0, 0, -.28)
  contact(scene, .008, .001, .01, .21, .22)
  hoop(mug, 0xfff0d7, 0, .121, 0, .049, .0022, 'y')
  const surface = new T.PlaneGeometry(.094, .094, 96, 96).rotateX(-PI / 2)
  const pos = surface.attributes.position
  form(mug, surface, finish(0x481707, .16, .22), 0, .1215, 0)
  // Fit the grid to the round cup without a ragged edge.
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i)
    const k = .047 / Math.max(.047, Math.hypot(x, z))
    pos.setXYZ(i, x * k, 0, z * k)
  }
  // The windows are visible in reflection.
  for (let j = -2; j <= 2; j++) slab(scene, lit(0xffd798, 6), j * .18, .8, -.53, .161, 1.1, .01)
  room.bakeEnv()
  return (cam, u, t) => {
    const beat = u * 8, push = ease(beat, 1, 8)
    const strength = ease(beat, .85, 1.25) * (.44 + .56 * ease(beat, 3.8, 4.3))
    for (let i = 0; i < pos.count; i++) {
      const r = Math.hypot(pos.getX(i), pos.getZ(i)) / .047
      const phase = beat - 1 - r * 2.2
      const pulse = ease(phase, 0, .6) * (.78 + .22 * cos(phase * PI / 2))
      pos.setY(i, .0012 * strength * pulse * sin(phase * 11) * (1 - ease(r, .87, 1)))
    }
    pos.needsUpdate = true
    surface.computeVertexNormals()
    const jitter = strength * .0016 * sin(t * 43)
    mug.position.x = jitter
    pen.rotation.y = .42 + .08 * push
    pen.position.y = .015 + Math.abs(jitter)
    shot(cam, [-.095 + .095 * push, .32 + .023 * push, .31 - .29 * push],
      [-.056 * (1 - push), .095 + .026 * push, 0], 39 - 12 * push, -.05)
  }
}
