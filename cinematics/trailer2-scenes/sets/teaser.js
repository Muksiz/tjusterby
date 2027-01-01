// Coffee before the quarry reveal in trailer2/slam/teaser.py and the alternate dashboard shot.
import { T, PI, sin, cos, node, shot, form, slab, finish, hoop, lit, surfaceMat } from '../../trailer/art/workshop.js'
import { folder, pencil } from '../../trailer/art/props.js'
import { setupInteriorCinema } from '../../game-intro/film/setkit.js'
import { s1000rrDisplay, s1000rrTrim, s1000rrHandlebars, S1000RR_COLUMN } from '../../../src/assets/vehicles/s1000rrcabin.js'
import { rpmAt, S1000RR } from '../../../src/world/m5drive.js'
import { KMH } from '../../../src/world/walk.js'
import { contact, ease, hash, mix, puffs } from '../art.js'
import { limb, smooth } from '../shapes.js'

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

// The coffee's surface: the wall of a cup that trembles sends in rings which meet the ones going out again, so they stand and
// beat (a Bessel function), with six faint lobes from the table's own shaking, and die away between the two tremors.
const bessel = Float32Array.from({ length: 800 }, (_, i) => { let s = 0; for (let k = 0; k < 64; k++) s += cos(i / 10 * sin((k + .5) / 64 * PI)); return s / 64 })
const J0 = x => { const i = Math.min(798, Math.floor(x * 10)), f = x * 10 - i; return mix(bessel[i], bessel[i + 1], f) }
const TREMORS = [[1, .5], [5, 1]]
// how hard it shakes at a beat: at once, then ringing out
const shaking = beat => TREMORS.reduce((s, [at, hard]) => s + (beat < at ? 0 : hard * ease(beat - at, 0, .18) * (.16 + .84 * Math.exp(-(beat - at) * .8))), 0)
const CUP = .0482
function swell(r, a, beat, t) {
  let y = .0007 * Math.exp((r - CUP) / .0011)
  for (const [at, hard] of TREMORS) {
    const age = beat - at
    if (age < 0) continue
    // (the rings start at the wall and reach the middle a little later)
    const there = ease(age * .062 - (CUP - r), 0, .012), fade = Math.exp(-age * .33)
    y += hard * there * fade * (.00055 * J0(r * 2 * PI / .0094) * sin(t * 21) + .00036 * J0(r * 2 * PI / .0066 + .4) * sin(t * 33 + 1)
      + .00011 * cos(a * 6 + at) * (r / CUP) ** 3 * sin(t * 27 + at))
  }
  // and all of it leans a little from side to side
  return y + .02 * shaking(beat) * r * sin(a + .6) * sin(t * 17)
}

// A passing tremor from the pit goes through the foreman's coffee, twice. The cup chatters on its saucer and the spoon with it.
// The last ring and the mouth of the worm share the centre of the frame.
export function fikat(scene, ctx) {
  const room = setupInteriorCinema(scene, ctx, { middle: new T.Vector3(0, .15, 0) })
  scene.background = new T.Color(0x291e17)
  const { key } = ctx
  key.position.set(-1.5, 2.3, -2.1)
  key.color.set(0xffc07a)
  key.intensity = 2.6
  key.castShadow = true
  key.shadow.mapSize.set(2048, 2048)
  Object.assign(key.shadow.camera, { left: -.42, right: .42, top: .42, bottom: -.42, near: 1, far: 6 })
  key.shadow.bias = -.0004; key.shadow.normalBias = .0006; key.shadow.radius = 5
  key.shadow.camera.updateProjectionMatrix()
  ctx.rim.position.set(2, 2, -1)
  ctx.rim.color.set(0x86b9ff)
  ctx.sky.intensity = .45
  slab(scene, surfaceMat(0x593226, 'oak', 1, .42), 0, -.02, 0, 1.5, .04, 1.65)
  folder(scene, -.222, 0, .05, .15, 0x254556, 'BOX SCHAKT')
  const pen = pencil(scene, -.222, .0101, .046, .42)

  const china = new T.MeshPhysicalMaterial({ color: 0xece4d4, roughness: .32, clearcoat: .8, clearcoatRoughness: .12 })
  // turned on a wheel: the corners given, and the glaze round between them
  const turned = (p, rows, m = china) => form(p, new T.LatheGeometry(new T.CatmullRomCurve3(rows.map(([r, y]) => new T.Vector3(r, y, 0)), false, 'centripetal').getPoints(rows.length * 10).map(v => new T.Vector2(Math.max(0, v.x), v.y)), 160), m)
  // The saucer stands on its foot ring. Everything seen of it is well above the table, so the shadow under it never shows through.
  const saucer = node(scene)
  turned(saucer, [[0, .0022], [.03, .0022], [.0315, 0], [.036, 0], [.038, .0024], [.058, .0068], [.0795, .0146], [.0822, .0166], [.0812, .0178], [.0785, .0174], [.058, .0104], [.0425, .0068], [.0395, .0058], [.0375, .0052], [0, .0052]])
  const shade = contact(scene, .006, .0005, .006, .2, .2, .7)
  // the cup: a foot, a rounded belly, a thin lip
  const mug = node(scene)
  turned(mug, [[0, .0025], [.0285, .0025], [.03, 0], [.0335, 0], [.0355, .0026], [.0445, .0105], [.0495, .024], [.0512, .05], [.0522, .1], [.0528, .1165], [.0521, .1196], [.0506, .1202], [.0495, .1188], [.0488, .11], [.048, .09], [.046, .03], [.039, .013], [0, .0105]])
  const grip = new T.CatmullRomCurve3([[.0495, .0935], [.06, .0985], [.0765, .0955], [.085, .08], [.0825, .06], [.07, .0435], [.0565, .035], [.0485, .0335]].map(([x, y]) => new T.Vector3(x, y, 0)))
  const ear = form(mug, new T.TubeGeometry(grip, 90, .0052, 24), china)
  ear.scale.z = 1.35
  ear.parent.rotation.y = -.28
  // the spoon lies across the saucer, its bowl against the glaze
  const spoon = node(saucer), metal = new T.MeshStandardMaterial({ color: 0xc9cfd2, roughness: .2, metalness: .95, side: T.DoubleSide })
  const bowl = form(spoon, new T.SphereGeometry(1, 48, 24, 0, 2 * PI, PI / 2, PI / 2), metal, -.022, .0178, .0665)
  bowl.scale.set(.0165, .0046, .0108)
  const neck = form(spoon, smooth(limb(0xffffff, [[-.0065, .0176, .0665, .0022, .0011], [.01, .0194, .0665, .0019, .0013], [.045, .0222, .0665, .002, .0012], [.085, .0243, .0665, .0036, .001], [.1, .0247, .0665, .0042, .0009]], { around: 28 })), metal)
  neck.castShadow = true
  spoon.rotation.y = -.35

  // the surface in rings, close enough together to hold the smallest wave
  const RINGS = 110, ROUND = 120, LEVEL = .1075
  const surface = new T.RingGeometry(.00005, CUP + .0004, ROUND, RINGS).rotateX(-PI / 2), pos = surface.attributes.position
  const polar = Array.from({ length: pos.count }, (_, i) => [Math.hypot(pos.getX(i), pos.getZ(i)), Math.atan2(pos.getZ(i), pos.getX(i))])
  const coffee = form(mug, surface, new T.MeshPhysicalMaterial({ color: 0x1c0902, roughness: .09, envMapIntensity: .75, clearcoat: .5, clearcoatRoughness: .04 }), 0, LEVEL, 0)
  coffee.castShadow = false
  // a brown edge where it is thin against the glaze, and a few bubbles gathered there
  hoop(mug, finish(0x6a3514, .3), 0, LEVEL + .0006, 0, CUP + .0001, .00045, 'y')
  const froth = new T.MeshPhysicalMaterial({ color: 0x9a6232, roughness: .12, transparent: true, opacity: .75, clearcoat: 1 })
  const bubbles = Array.from({ length: 34 }, (_, i) => {
    const a = 2.1 + (hash(i) - .5) * 1.7 + (i % 5 ? 0 : 2.6), size = .0005 + .0012 * hash(i, 1) ** 2, r = CUP - size - .0035 * hash(i, 2) ** 2
    const o = form(mug, new T.SphereGeometry(size, 16, 10), froth)
    return { o, a, r }
  })
  const steam = puffs(scene, 26, 0xfff0dc, (i, t) => {
    const k = (t * .33 + hash(i)) % 1, a = hash(i, 1) * 2 * PI, r = .03 * Math.sqrt(hash(i, 2))
    return [cos(a) * r + .014 * sin(k * 5 + i), LEVEL + .012 + .13 * k, sin(a) * r + .01 * cos(k * 4 + i), .05 + .05 * k, .05 * sin(PI * k)]
  })

  // The coffee mirrors the windows, and from above the tubes in the ceiling: it is their lines the rings bend.
  for (let j = -2; j <= 2; j++) slab(scene, lit(0xffb870, 2.6), j * .2, .85, -.6, .13, 1, .01).castShadow = false
  for (const x of [-.17, .07, .31]) slab(scene, lit(0xffe2bd, 9), x, 1.25, .05, .05, .01, .9).castShadow = false
  room.bakeEnv()
  return (cam, u, t) => {
    const beat = u * 8, push = ease(beat, 1, 8), hard = shaking(beat)
    for (let i = 0; i < pos.count; i++) pos.setY(i, swell(...polar[i], beat, t))
    pos.needsUpdate = true
    surface.computeVertexNormals()
    for (const { o, a, r } of bubbles) o.position.set(cos(a) * r, LEVEL + swell(r, a, beat, t) + .0002, sin(a) * r)
    steam(t)
    // Each rocks on its own foot ring: it lifts by what it leans, so nothing sinks into what it stands on.
    const rock = (o, foot, lean, a, x, z, y = 0) => { o.rotation.x = lean * cos(a); o.rotation.z = lean * sin(a); o.position.set(x, y + Math.abs(lean) * foot, z) }
    const plate = hard * .0045 * sin(t * 31), tip = hard * .0085 * sin(t * 43 + 1)
    rock(saucer, .036, plate, t * 3, hard * .0004 * sin(t * 37), hard * .0003 * sin(t * 29))
    rock(mug, .0335, plate + tip, t * 3 + .8, saucer.position.x + hard * .0005 * sin(t * 41), saucer.position.z + hard * .0004 * sin(t * 47), saucer.position.y + .0053 + Math.abs(plate) * .036)
    mug.rotation.y = -.28 + hard * .006 * sin(t * 23)
    spoon.rotation.y = -.35 + .012 * ease(beat, 1, 2) + .02 * ease(beat, 5, 6) + hard * .01 * sin(t * 39)
    spoon.position.y = hard * .0005 * Math.abs(sin(t * 35))
    shade.position.set(.006 + saucer.position.x, .0005, .006 + saucer.position.z)
    // the pencil rolls a little way down the folder with each of them
    const roll = .004 * ease(beat, 1, 2.6) + .009 * ease(beat, 5, 7.4)
    pen.position.set(-.222 + roll * sin(.42), .0146 + hard * .0004 * Math.abs(sin(t * 43)), .046 + roll * cos(.42))
    pen.rotation.set(0, .42, 0); pen.rotateX(roll / .0045)
    const jolt = hard * .0011
    shot(cam, [-.095 + .095 * push + jolt * sin(t * 27), .32 + .018 * push + jolt * sin(t * 34 + 2), .31 - .285 * push],
      [-.056 * (1 - push), .095 + .012 * push, 0], 39 - 12 * push, -.05 + jolt * sin(t * 22))
  }
}
