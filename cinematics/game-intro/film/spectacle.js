// Three brand-new Tjusterby Tycoon spectacle scenes for the opening montage:
// - `airliner`: Hindhår International Airport takeoff ("Första flyget till Tel Aviv")
// - `raid`: Finnish Police "Maija" vans roaring in formation at night with flashing blue strobes
// - `boxschakt`: Golden-hour quarry with tipping IFK dump truck, cascading gravel & tower crane
import { T, PI, node, form, slab, rod, finish, lit, mist, motes, instances, light, shot, type, range, mix, sin, cos } from '../../trailer/art/workshop.js'
import { filmGeometry } from '../../trailer/art/convoy.js'
import { spruceGeometry, conifer } from '../../trailer/art/trees.js'
import { birch } from '../../trailer/art/trees.js'
import { contact } from './shadow.js'
import * as planeMain from '../../../src/assets/vehicles/airliner-main.js'
import * as planeGear from '../../../src/assets/vehicles/airliner-gear.js'
import { JOINTS as PLANE_JOINTS } from '../../../src/assets/vehicles/airliner-joints.js'
import * as polis from '../../../src/assets/vehicles/polis.js'
import * as dumperIfk from '../../../src/assets/vehicles/dumper-ifk.js'
import * as dumperBed from '../../../src/assets/vehicles/dumper-ifk-bed.js'
import * as dumperJok from '../../../src/assets/vehicles/dumper-jokerit.js'
import * as dumperJokBed from '../../../src/assets/vehicles/dumper-jokerit-bed.js'

const ease = x => {
  const c = Math.max(0, Math.min(1, x))
  return c * c * (3 - 2 * c)
}

const vcolMat = (rough = .36, metal = .22) => finish(0xffffff, rough, metal, { vertexColors: true })

// ---------- 1. Hindhår International Airport: First Flight to Tel Aviv ----------
export function airliner(scene, { random, key, sky, rim }) {
  scene.background = new T.Color(0x161c38)
  scene.fog = new T.FogExp2(0x282746, .0052)
  key.color.setHex(0xffa772)
  key.intensity = 1.65
  key.position.set(42, 16, -24)
  rim.color.setHex(0x7cb8ff)
  rim.intensity = 2.1
  rim.position.set(-22, 18, 20)
  sky.intensity = .85

  // Dusk horizon glow dome behind the runway.
  const glowBand = mist(scene, 0xff7b4d, 95, 10, -85, 220, 62, .52)
  glowBand.material.fog = false

  // Tarmac runway (+X) with painted threshold bars, centre dashes and twin edge light rows.
  slab(scene, finish(0x1d2332, .85), 0, -.32, 0, 560, .5, 280)
  slab(scene, finish(0x292d3a, .55, .14), 10, -.04, 0, 480, .08, 26)
  for (const s of [-1, 1]) {
    slab(scene, 0xe8ecf2, 10, .01, s * 11.4, 480, .015, .36)
    instances(scene, new T.BoxGeometry(.34, .28, .34), lit(0x64b8ff, 2.8), 44, (o, i) => {
      o.position.set(i * 10 - 140, .14, s * 12.6)
    })
  }
  instances(scene, new T.BoxGeometry(6.5, .015, .42), 0xf4f6fa, 28, (o, i) => {
    o.position.set(i * 14 - 120, .012, 0)
  })
  // Runway threshold piano keys & "09" marking.
  for (let i = -3; i <= 3; i++) {
    if (i === 0) continue
    slab(scene, 0xf2f4f8, -48, .014, i * 2.4, 12, .01, 1.1)
  }
  // Pulsing amber approach lights ahead of the threshold.
  const strobes = range(6, i => {
    const m = mist(scene, 0xffe49c, -70 - i * 11, .7, 0, 3.2, 2.2, .7)
    m.material.blending = T.AdditiveBlending
    return m
  })

  // Hindhår International terminal & control tower across the apron (-Z).
  const tower = node(scene, 14, 0, -34)
  slab(tower, finish(0x252d40, .7), 0, 6.5, 0, 4.6, 13, 4.6)
  slab(tower, finish(0x2e374e, .6), 0, 14.5, 0, 7.6, 3.2, 7.6)
  slab(tower, lit(0x8be4ff, 1.8), 0, 14.5, 0, 7.8, 1.6, 7.8)
  slab(tower, 0x202636, 0, 16.4, 0, 8.6, .6, 8.6)
  const beacon = mist(tower, 0xff4228, 0, 18.2, 0, 4.2, 4.2, .9)
  beacon.material.blending = T.AdditiveBlending
  slab(tower, finish(0x2b3448, .7), -24, 3.5, -2, 34, 7, 12)
  slab(tower, lit(0xffd28a, 1.5), -24, 3.4, 4.1, 30, 3.2, .12)
  const board = type(tower, 'HINDHÅR INTL  ·  TEL AVIV', 22, 2.4, -24, 8.4, 3.8, '#fff7dc', '#143868')
  board.material.emissiveMap = board.material.map
  board.material.emissive.setHex(0x8ec8ff)

  // Nordic spruce forest framing the runway edge.
  const fir = spruceGeometry(4)
  instances(scene, fir, conifer, 180, o => {
    const side = random() < .65 ? -1 : 1
    o.position.set(random() * 340 - 110, -.4, side * (28 + random() * 48))
    o.scale.setScalar(7 + random() * 13)
    o.rotation.y = random() * 6
  })

  // The game's Tinkercad airliner + foldable landing gear.
  const jet = node(scene)
  const body = vcolMat(.32, .25)
  form(jet, filmGeometry(planeMain.rest)[0].g, body)
  const pin = PLANE_JOINTS['gear|main'] ?? [4.5, 1.2, 0]
  const gearPivot = node(jet, pin[0], pin[1], pin[2])
  const gearGeo = filmGeometry(planeGear.rest)[0].g
  gearGeo.translate(-pin[0], -pin[1], -pin[2])
  form(gearPivot, gearGeo, body)
  // Wingtip nav lights, landing lights and roaring warm jet exhaust plumes!
  const landingL = mist(jet, 0xe8f6ff, 5.2, 1.55, -2.1, 3.6, 2.8, .85)
  const landingR = mist(jet, 0xe8f6ff, 5.2, 1.55, 2.1, 3.6, 2.8, .85)
  const navPort = mist(jet, 0xff2820, -.4, 2.3, -10.8, 2.2, 2.2, .95)
  const navStbd = mist(jet, 0x28ff64, -.4, 2.3, 10.8, 2.2, 2.2, .95)
  const exhaust = [-2.6, 2.6].map(z => {
    const e = mist(jet, 0xff9442, 1.2, 1.35, z, 4.4, 1.6, .75)
    e.material.blending = T.AdditiveBlending
    return e
  })
  for (const m of [landingL, landingR, navPort, navStbd]) m.material.blending = T.AdditiveBlending
  const jetLight = light(jet, 0xffd7aa, 18, 6, 1.6, 0)
  const shadow = contact(scene, 0, .025, 0, 22, 19)

  const airDust = motes(scene, 0xbad6ff, .07, 420, (i, t) => [
    ((i * 11.7 + 200 - t * 38) % 90) - 45, (i * 2.3) % 18, ((i * 7.1) % 36) - 18,
  ])

  return (cam, _id, u, t) => {
    airDust(t)
    beacon.material.opacity = .2 + .8 * Math.max(0, sin(t * 7)) ** 4
    strobes.forEach((m, i) => { m.material.opacity = .15 + .85 * Math.max(0, sin(t * 14 - i * .9)) ** 6 })

    // Accelerate down runway from x = -46 to +66; rotate at u = 0.34, lift off and climb over the camera!
    const x = mix(-46, 66, u ** 1.18)
    const lift = ease((u - .34) / .66)
    const y = 16.5 * lift ** 1.85
    const pitch = .27 * ease((u - .28) / .38)
    const bank = -.14 * ease((u - .58) / .42)
    jet.position.set(x, y, 0)
    jet.rotation.set(bank, 0, pitch, 'YXZ')
    // Retract landing gear cleanly after liftoff.
    const stow = ease((u - .54) / .36)
    gearPivot.rotation.z = stow * 1.45
    gearPivot.scale.setScalar(1 - stow * .45)
    jetLight.intensity = 18 * (1 - lift * .6)
    for (const e of exhaust) e.scale.set(4.2 + 1.4 * sin(t * 28), 1.5, 1)
    shadow.position.set(x, .025, 0)
    shadow.material.opacity = Math.max(0, .55 * (1 - y / 14))

    // Low runway camera: starts facing the oncoming jet's blazing lights, then tilts skyward as it roars overhead!
    const camX = mix(10, 14, u), camY = mix(1.15, 2.4, u), camZ = mix(9.5, 11.5, u)
    shot(cam, [camX, camY, camZ], [x + 2, y + 2.2, 0], mix(44, 52, lift), mix(-.03, .06, lift))
  }
}

// ---------- 2. Polisen kommer! — Two Finnish Police "Maija" Vans at Night ----------
export function raid(scene, { random, key, sky, rim }) {
  scene.background = new T.Color(0x070d1c)
  scene.fog = new T.FogExp2(0x0b152b, .018)
  key.color.setHex(0x88b0e6)
  key.intensity = .35
  rim.color.setHex(0x3a7bff)
  rim.intensity = 1.6
  sky.intensity = .32

  const road = node(scene)
  // Wet midnight asphalt reflecting the flashing blue strobes.
  slab(road, finish(0x161b26, .18, .48), 0, -.05, 0, 420, .1, 8.6)
  slab(road, finish(0x151e22, .92), 0, -.14, 0, 420, .1, 180)
  for (const s of [-1, 1]) slab(road, 0xcad2dc, 0, .01, s * 3.7, 420, .01, .14)
  instances(road, new T.BoxGeometry(3.2, .01, .14), 0xd8dee6, 52, (o, i) => o.position.set(i * 8 - 200, .012, 0))
  for (let i = -14; i <= 14; i++) {
    for (const s of [-1, 1]) birch(road, i * 11 + random() * 3, s * (7.5 + random() * 6), 8 + random() * 4)
  }
  const fir = spruceGeometry(4)
  instances(road, fir, conifer, 140, o => {
    const s = random() < .5 ? 1 : -1
    o.position.set(random() * 280 - 140, -.3, s * (12 + random() * 28))
    o.scale.setScalar(6 + random() * 10)
    o.rotation.y = random() * 6
  })

  // Build two real Tinkercad POLIS "Maija" vans from src/assets/vehicles/polis.js!
  const bodyGeo = filmGeometry(polis.rest)[0].g
  const headGeo = filmGeometry(polis.front)[0].g
  const tailGeo = filmGeometry(polis.rear)[0].g
  const drlGeo = filmGeometry(polis.drl)[0].g
  const bodyMat = vcolMat(.3, .22)

  const vans = [0, 1].map(i => {
    const v = node(scene)
    form(v, bodyGeo, bodyMat)
    form(v, headGeo, lit(0xfff4da, 3.2))
    form(v, tailGeo, lit(0xff281c, 2.4))
    form(v, drlGeo, lit(0xffffff, 2.6))
    contact(v, 0, .02, 0, 5.6, 2.6)
    for (const s of [-1, 1]) {
      const h = mist(v, 0xffe8be, 2.38, .92, s * .68, 1.5, .95, .65)
      h.material.blending = T.AdditiveBlending
    }
    const blueL = mist(v, 0x2a7bff, .66, 2.22, -.66, 3.6, 2.6, .9)
    const blueR = mist(v, 0x2a7bff, .66, 2.22, .66, 3.6, 2.6, .9)
    blueL.material.blending = blueR.material.blending = T.AdditiveBlending
    const strobe = light(v, 0x2d7dff, 42, .66, 2.6, 0)
    const beam = light(v, 0xffecc8, 12, 4.4, .9, 0)
    return { v, blueL, blueR, strobe, beam, offset: i }
  })

  const rain = motes(scene, 0xa8ccff, .048, 1400, (i, t) => [
    ((i * 5.31 + 200 - t * 32) % 44) - 22, ((i * 1.17 + 16 - t * 14) % 9), ((i * 4.73) % 20) - 10,
  ])

  return (cam, _id, u, t) => {
    const d = 26 * u
    road.position.x = -d
    rain(t)
    vans.forEach(({ v, blueL, blueR, strobe }, i) => {
      // Finnish right-hand traffic: lead Maija in right lane (+1.6), second Maija echeloned behind-left (-1.2).
      const vx = i === 0 ? 1.4 * u : -6.6 + 2.2 * u
      const vz = i === 0 ? 1.55 : -1.25
      v.position.set(vx, .012 + .012 * sin(t * 24 + i), vz)
      v.rotation.z = .008 * sin(t * 17 + i)
      const leftOn = sin(t * 16 + i * 1.8) > 0
      blueL.material.opacity = leftOn ? .95 : .14
      blueR.material.opacity = leftOn ? .14 : .95
      strobe.position.z = leftOn ? -.66 : .66
      strobe.intensity = 44 + 18 * Math.abs(sin(t * 16 + i * 1.8))
    })
    // Dramatic low tracking shot showing both Maija vans in echelon formation and the POLIS flank!
    shot(cam, [10.4 - 2.6 * u, 1.05 + .3 * u, 5.4 - 1.4 * u], [-1.8, 1.35, .15], 39, .03 - .05 * u)
  }
}

// ---------- 3. Box Schakt — Golden-Hour Quarry & Tipping IFK Dump Truck ----------
export function boxschakt(scene, { key, sky, rim }) {
  scene.background = new T.Color(0x2d1e32)
  scene.fog = new T.FogExp2(0xd88856, .011)
  key.color.setHex(0xffb870)
  key.intensity = 2.6
  key.position.set(-28, 16, -24)
  rim.color.setHex(0xff8042)
  rim.intensity = 2.1
  rim.position.set(18, 12, 18)
  sky.intensity = 1.05

  // Blazing golden-orange sunset disc low behind the quarry ridge.
  const sun = mist(scene, 0xffb858, -58, 16, -78, 72, 72, .68)
  sun.material.fog = false
  slab(scene, finish(0x7c5d41, .92), 0, -.25, 0, 260, .5, 220)
  // Gravel quarry mounds & tiered earth banks.
  for (let i = 0; i < 16; i++) {
    const a = -PI * .85 + i * .16, r = 24 + (i % 3) * 9
    const m = form(scene, new T.IcosahedronGeometry(1, 1), finish(i % 2 ? 0x6b5139 : 0x564334, .95), cos(a) * r, -1.2, sin(a) * r)
    m.scale.set(9 + (i % 4) * 3, 4 + (i % 3) * 2.5, 8)
  }
  // Towering backlit construction crane silhouette behind the quarry.
  const crane = node(scene, -14, 0, -22)
  const craneSteel = finish(0x2c2a34, .7, .4)
  slab(crane, craneSteel, 0, 14, 0, 1.4, 28, 1.4)
  const jib = node(crane, 0, 27.2, 0)
  slab(jib, craneSteel, 12, 0, 0, 38, 1.2, 1.2)
  slab(jib, 0x3b3844, -9, .2, 0, 6, 2, 2.2)
  rod(jib, craneSteel, .08, [0, 4.5, 0], [26, .4, 0])
  rod(jib, craneSteel, .08, [0, 4.5, 0], [-10, .4, 0])
  const craneLamp = mist(crane, 0xff4628, 0, 31.8, 0, 3.6, 3.6, .9)
  craneLamp.material.blending = T.AdditiveBlending

  // BOX SCHAKT site board.
  for (const x of [-11.4, -5.6]) slab(scene, 0x3b3740, x, 2.2, -9.5, .18, 4.4, .18)
  type(scene, 'BOX SCHAKT', 7.2, 1.85, -8.5, 4.1, -9.38, '#fff7dc', '#184b8c')

  // Hero IFK Dump Truck (with hinging bed about dumperIfk.HINGE!) + background Jokerit Dump Truck.
  const truck = node(scene, 1.5, 0, 1.2)
  truck.rotation.y = .48
  const vcol = vcolMat(.35, .2)
  form(truck, filmGeometry(dumperIfk.rest)[0].g, vcol)
  form(truck, filmGeometry(dumperIfk.paint)[0].g, finish(0x1f52a8, .3, .28))
  form(truck, filmGeometry(dumperIfk.front)[0].g, lit(0xffefc2, 2.8))
  form(truck, filmGeometry(dumperIfk.blink)[0].g, lit(0xff9820, 2.2))
  contact(truck, 0, .02, 0, 10.5, 3.6)

  const [hx, hy, hz] = dumperIfk.HINGE
  const bedPivot = node(truck, hx, hy, hz)
  const bedGeo = filmGeometry(dumperBed.rest)[0].g
  bedGeo.translate(-hx, -hy, -hz)
  form(bedPivot, bedGeo, vcol)
  const beacon1 = mist(truck, 0xff9b24, 2.97, 3.85, 0, 2.6, 2.6, .85)
  beacon1.material.blending = T.AdditiveBlending

  // Jokerit dump truck parked nearby in the pit.
  const jok = node(scene, -11.5, 0, -4.5)
  jok.rotation.y = -.62
  form(jok, filmGeometry(dumperJok.rest)[0].g, vcol)
  if (dumperJok.paint) form(jok, filmGeometry(dumperJok.paint)[0].g, finish(0x961c22, .32, .25))
  form(jok, filmGeometry(dumperJokBed.rest)[0].g, vcol)
  form(jok, filmGeometry(dumperJok.front)[0].g, lit(0xffe8b4, 2.4))
  contact(jok, 0, .02, 0, 10.5, 3.6)

  // Tumbling gravel rocks cascading out the back of the tipping IFK bed!
  const rocks = range(38, i => {
    const r = form(truck, new T.IcosahedronGeometry(.18 + (i % 4) * .06, 0), finish(i % 2 ? 0x5c4c3d : 0x453b34, .95))
    return { r, seed: i * 1.73, phase: (i / 38) }
  })
  const heap = form(truck, new T.ConeGeometry(2.6, 1.5, 11), finish(0x5b4a3a, .96), -5.6, .55, 0)
  const dust = motes(scene, 0xffcf94, .22, 220, (i, t) => [
    ((i * 3.9 + t * 2.5) % 28) - 14, .4 + ((i * 1.7 + t * 1.2) % 8), ((i * 5.1) % 22) - 11,
  ])

  return (cam, _id, u, t) => {
    dust(t)
    jib.rotation.y = .35 + .45 * u
    beacon1.material.opacity = .25 + .75 * Math.max(0, sin(t * 11)) ** 4
    craneLamp.material.opacity = .3 + .7 * Math.max(0, sin(t * 6)) ** 4
    // Hydraulic bed tips smoothly skyward (+Z rotation lifts front of bed up about rear hinge at x = -3.789).
    const tip = .14 + .52 * ease(u)
    bedPivot.rotation.z = tip
    heap.scale.setScalar(.65 + .5 * u)
    rocks.forEach(({ r, seed, phase }) => {
      const f = (phase + u * 1.9) % 1
      r.position.set(-4.3 - f * 1.8 + .35 * sin(seed * 4), 1.45 - 1.35 * f * f, .85 * sin(seed * 7))
      r.rotation.set(f * 6 + seed, seed, f * 4)
      r.visible = u > .08
    })
    shot(cam, [12.5 - 5.5 * u, 2.2 + 2.8 * u, 11.5 - 2.4 * u], [-1.2, 2.8 + .6 * u, -1.2], 42, -.04 + .06 * u)
  }
}
