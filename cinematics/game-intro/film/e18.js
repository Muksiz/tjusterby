// The Supra on the E18. +X is down the road, +Z is right (Finnish right-hand traffic).
// Two lanes per carriageway separated by a wide snowy median, with the oncoming
// carriageway further away on -Z. The E18 Borgå/Lovisa gantry faces -X (oncoming drivers).
import { T, node, lit, slab, mist, shot, instances, range, type, light, bitmap, form, motes } from '../../trailer/art/workshop.js'
import { spruceGeometry, conifer } from '../../trailer/art/trees.js'
import { oldCar } from '../../trailer/art/oldcars.js'
import { forFilm } from '../../trailer/art/gameModel.js'
import { supraCar } from '../../../src/assets/vehicles/supra.js'
import { contact } from './shadow.js'
import { cameraRun, titleSign, SUPRA_SPEED } from './finale.js'
import { cuts } from './edit.js'

const OPP_Z = -19.2 // Centre of the oncoming (-X) two-lane carriageway across the median.
const TITLES = cuts.find(c => c.name === 'titles').start

export function e18(scene, { random, key, sky, rim }) {
  scene.background.setHex(0x1e2b4a)
  scene.fog = new T.FogExp2(0x374463, .0095)
  key.color.setHex(0xffc7aa)
  key.intensity = .24
  sky.intensity = .5
  rim.color.setHex(0x5caaff)
  rim.intensity = 1.3
  const road = node(scene)
  const asphalt = bitmap(512, 512, (g, w, h) => {
    const tex = g.createImageData(w, h)
    for (let i = 0; i < tex.data.length; i += 4) {
      const q = random() * 37 + 47
      tex.data.set([q, q + 3, q + 9, 255], i)
    }
    g.putImageData(tex, 0, 0)
  })
  asphalt.wrapS = asphalt.wrapT = T.RepeatWrapping
  asphalt.repeat.set(92, 2)
  const asphaltMat = new T.MeshStandardMaterial({ map: asphalt, roughness: .69 })
  const snow = 0xc3d6f1
  slab(road, snow, 60, -.34, -9.5, 620, .55, 290)

  // Two separate 2-lane carriageways: ours (+X) centred at z = 0, oncoming (-X) at z = OPP_Z.
  for (const cz of [0, OPP_Z]) {
    form(road, new T.PlaneGeometry(580, 8.6), asphaltMat, 60, 0, cz).rotation.x = -Math.PI / 2
    for (const s of [-1, 1]) {
      const gz = cz + s * 4.55
      slab(road, 0x657489, 60, .48, gz, 580, .26, .15)
      slab(road, snow, 60, .63, gz, 580, .056, .19)
      slab(road, snow, 60, .085, gz, 580, .17, .82)
      instances(road, new T.BoxGeometry(.11, .53, .11), 0x586884, 145, (o, i) => o.position.set(i * 4 - 230, .26, gz))
      slab(road, 0xcacdd8, 60, .008, cz + s * 3.72, 580, .015, .13)
    }
    // Single dashed lane divider: two lanes in each direction.
    instances(road, new T.BoxGeometry(3, .01, .14), 0xeeeeec, 64, (o, i) => o.position.set(i * 9 - 228, .01, cz))
  }
  instances(road, new T.BoxGeometry(.23, .08, .045), lit(0xffc97e), 140, (o, i) => {
    o.position.set(Math.floor(i / 2) * 8 - 220, .57, i % 2 ? -4.35 : 4.35)
  })
  // Wide snowy median snowbanks and sparse shrubs between the carriageways.
  instances(road, new T.IcosahedronGeometry(1, 1), snow, 140, (o, i) => {
    const edge = i % 2 ? -5.8 : -13.4
    o.position.set(i * 4 - 220, -.16, edge + (random() - .5) * 1.3)
    o.scale.set(3.4, .4 + .38 * random(), 1.25)
  })

  // Ploughed outer shoulders give way to snowfields, cut rock and spruce forest.
  for (const [side, edge] of [[1, 6.2], [-1, 25.4]]) {
    instances(road, new T.IcosahedronGeometry(1, 1), snow, 165, (o, i) => {
      o.position.set(i * 3.4 - 220, -.15, side * (edge + random() * 1.8))
      o.scale.set(3.8, .52 + .52 * random(), 1.58)
    })
    for (let i = 0; i < 20; i++) {
      const x = i * 24 - 160, h = 2 + 5 * Math.sin(i * .58) ** 2
      const z = side * (edge + 12 + random() * 13)
      form(road, new T.IcosahedronGeometry(1, 1), 0x485267, x, -.8, z).scale.set(16, h, 10)
      form(road, new T.IcosahedronGeometry(1, 1), snow, x, -.5, z).scale.set(16.2, h, 10)
    }
    const fir = spruceGeometry(4)
    const { color } = fir.attributes
    for (let i = 0; i < color.count; i++) {
      const b = color.getY(i) * 5
      color.setXYZ(i, b * .7, b * .84, b)
    }
    instances(road, fir, conifer, 320, o => {
      o.position.set(random() * 480 - 160, -.4, side * (edge + 9 + random() * 45))
      o.scale.setScalar(6 + random() * 15)
      o.rotation.y = random() * 6
    })
  }
  const away = [0, -60, 0]
  const flakes = motes(scene, 0xbcd6ff, .043, 1700, (i, t) => t === null ? away : [
    (i * 3.173 + 300 - t * 52) % 46 - 30, (i * .71 + 12 - t) % 8, i * 5.812 % 26 - 15,
  ])
  // Warm lamps every 56 m on the right verge.
  const color = 0xffae65, z = 4.8, arm = 1.8, row = node(road), roadside = node(road)
  for (let i = -7; i <= 11; i++) {
    const x = 28 * i
    if (i % 2 === 0) {
      slab(row, 0x838690, x, 4.2, z, .13, 8.4, .13)
      slab(row, 0x838690, x, 8.4, (z + arm) / 2, .15, .12, z - arm)
      slab(row, lit(color, 3), x, 8.33, arm, 1.2, .14, .46)
      mist(row, color, x, 8.22, arm, 6, 4, .76)
    }
    // Distant lamp row along the oncoming carriageway so the far highway reads at night.
    const oz = OPP_Z + 4.8
    slab(row, 0x737782, x + 14, 4.2, oz, .12, 8.4, .12)
    slab(row, lit(0xffb46e, 2.5), x + 14, 8.33, OPP_Z + 1.8, 1.1, .14, .44)
    mist(row, 0xffb46e, x + 14, 8.22, OPP_Z + 1.8, 5.5, 3.6, .62)
  }
  // Only the closest lamp needs to illuminate the paint.
  const lamp = light(scene, color, 88, 0, 6.2, arm)
  // Roadside green E18 sign on the right verge (+Z), facing -X toward approaching +X traffic.
  {
    const x = 186, sz = 6.2
    for (const dz of [-.95, .95]) slab(roadside, 0x9197a2, x, 1.9, sz + dz, .14, 3.8, .14)
    const sign = node(roadside, x, 3.35, sz)
    sign.rotation.y = -Math.PI / 2 // Front (+Z local) faces -X (toward approaching +X traffic).
    const board = type(sign, 'E18', 2.8, 1.65, 0, 0, .1, '#fff', '#00694d')
    board.material.emissiveMap = board.material.map
    board.material.emissive.setHex(0xabffef)
  }
  const traffic = range(8, i => {
    const c = oldCar(scene, i % 2 ? 'golf' : 'volvo', i % 3 ? 0x526074 : 0xb92314, true)
    if (i % 2) {
      // Extra headlight glow so oncoming traffic reads clearly across the wide median.
      for (const s of [-1, 1]) {
        const g = mist(c, 0xffe4b8, 2.35, .62, s * .65, 1.5, .95, .7)
        g.material.blending = T.AdditiveBlending
      }
    }
    return c
  })
  const car = supraCar()
  const { exterior, wheels, flare, damageMeshes, wheelRadius } = car.userData
  for (const sprite of flare) sprite.removeFromParent()
  scene.add(forFilm(exterior))
  const headlamp = damageMeshes[4].material = lit(0xe4fbff, 3)
  const dipped = headlamp.color.clone()
  const paint = damageMeshes[0].material
  paint.roughness = .24
  paint.metalness = .47
  contact(exterior, 0, .025, 0, 6.3, 2.9)
  for (const s of [-1, 1]) {
    const halo = mist(exterior, 0x69daff, 2.16, .6, s * .68, 1.04, .56, .42)
    halo.material.blending = T.AdditiveBlending
    light(exterior, 0x84daff, 1.65, 4.6, .76, s * .68)
    // Warm tail-lamp glow so the Supra's rear reads vividly as it blasts under the gantry.
    const tail = mist(exterior, 0xff2b20, -2.18, .72, s * .64, .92, .48, .55)
    tail.material.blending = T.AdditiveBlending
  }
  // High beams: bloom at each lamp, a pool on the asphalt and a spot that catches the car ahead.
  const blooms = [-1, 1].map(s => {
    const bloom = mist(exterior, 0xdff6ff, 2.25, .62, s * .68, 2.1, 1.2, 0)
    bloom.material.blending = T.AdditiveBlending
    return bloom
  })
  const spill = bitmap(256, 128, (g, w, h) => {
    const px = g.createImageData(w, h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const k = x / w, across = (y / h - .5) / (.12 + .34 * k)
      px.data.set([255, 255, 255, 255 * Math.min(1, k * 4) * (1 - k) ** 1.4 * Math.exp(-across * across * 2.2) * (1 - (2 * y / h - 1) ** 4)], 4 * (y * w + x))
    }
    g.putImageData(px, 0, 0)
  })
  const pool = form(exterior, new T.PlaneGeometry(24, 9), new T.MeshBasicMaterial({
    map: spill, color: 0xcfeaff, transparent: true, depthWrite: false, blending: T.AdditiveBlending,
  }), 14, .03, .5)
  pool.rotation.x = -Math.PI / 2
  const beam = new T.SpotLight(0xe6f6ff, 0, 60, .62, .7)
  beam.position.set(2.3, .7, 0)
  beam.target.position.set(18, .9, 3.4)
  exterior.add(beam, beam.target)
  // Two quick flashes while closing on the red Volvo, before drawing level with it at t = 2.47.
  const flash = t => Math.max(...[1.95, 2.24].map(at => Math.min(1, Math.max(0, (.065 - Math.abs(t - at)) / .025))))
  // The end: the Supra pulls away towards the dark sign, drives beneath it as it lights up, and the camera falls back.
  const FROM = 16, SIGN = FROM + 92 // (where the snowbanks are low)
  let title
  const lerp = T.MathUtils.lerp, smooth = k => T.MathUtils.smoothstep(k, 0, 1)
  const storm = motes(scene, 0xcfe0ff, .1, 2600, (i, [s, run] = []) => s === undefined ? away : [
    ((i * 7.133 - run) % 74 + 74) % 74 - 8, ((i * 1.317 - s * 1.7) % 19 + 19) % 19, (i * 3.77 + 1.2 * Math.sin(s + i)) % 56 - 28,
  ])
  storm()
  function finale(cam, s) {
    title ??= titleSign(scene, road, SIGN)
    const run = cameraRun(s), d = FROM + run, sign = SIGN - d
    scene.background.setHex(0x0a1029)
    scene.fog.color.setHex(0x111a38)
    scene.fog.density = .0105
    key.intensity = .1
    rim.intensity = .55
    sky.intensity = .34
    lamp.intensity = 0
    row.visible = roadside.visible = false
    road.position.x = -d
    flakes(null)
    storm([s, run])
    beam.intensity = 0
    pool.visible = false
    title.update(s)
    const x = SUPRA_SPEED * s - run
    for (const wheel of wheels) wheel.userData.spin.rotation.z = -SUPRA_SPEED * s / wheelRadius
    exterior.position.set(x, .012, -1.85 + .16 * Math.sin(s * 2.4))
    exterior.rotation.y = -.01 * Math.cos(s * 2.4)
    traffic.forEach((other, i) => {
      const n = Math.floor(i / 2), opposite = i % 2
      other.position.set(opposite ? 90 + 62 * n - 30 * s - run : 58 + 40 * n + 25 * s - run, .012, opposite ? (i % 4 === 1 ? OPP_Z + 1.85 : OPP_Z - 1.85) : 1.85)
      other.rotation.y = opposite ? Math.PI : 0
      other.userData.roll?.(25 * s)
    })
    const back = smooth(s / 2.3), shake = (1 - back) * (.012 * Math.sin(17 * s) + .006 * Math.cos(37 * s))
    shot(cam, [-7.4, lerp(1.25, 3.1, back) + shake, lerp(.5, -1.1, back)], [sign, lerp(3.2, 7.4, back), lerp(-1.4, -1.6, back)], lerp(46, 42, back), .02 * (1 - back))
  }
  return (cam, id, u, now) => {
    if (id === 'titles') return finale(cam, now - TITLES)
    const side = id === 'running'
    const t = (side ? 0 : 1.84) + 1.82 * u
    const d = 43 * t + 2.5 * t * t
    road.position.x = -d
    flakes(t)
    lamp.position.x = 56 * Math.round(d / 56) - d
    const high = flash(t)
    headlamp.color.copy(dipped).multiplyScalar(1 + high)
    for (const bloom of blooms) bloom.material.opacity = .6 * high
    pool.material.opacity = .2 * high
    pool.visible = high > 0
    beam.intensity = 520 * high
    for (const wheel of wheels) wheel.userData.spin.rotation.z = -d / wheelRadius
    // Supra overtakes in the left (+X passing) lane at z = -1.85.
    const sz = -1.85 + .18 * Math.sin(t * 2)
    exterior.position.set(0, .009 + .004 * Math.sin(d * .48), sz)
    exterior.rotation.y = -.01 * Math.cos(t * 2)
    traffic.forEach((other, i) => {
      const opposite = i % 2
      const x = opposite
        ? 115 - d - 34 * t + Math.floor(i / 2) * 74
        : 62 - d + 24 * t + Math.floor(i / 2) * 48
      // Right-hand traffic: same-direction slower cars in right lane (+1.85), oncoming across median (-17.35 / -21.05).
      const z = opposite ? (i % 4 === 1 ? OPP_Z + 1.85 : OPP_Z - 1.85) : 1.85
      other.position.set(x, .012, z)
      other.rotation.y = opposite ? Math.PI : 0
      other.userData.roll?.(25 * t)
    })
    const bump = .014 * Math.sin(17 * t) + .007 * Math.cos(37 * t)
    if (side) {
      // Front-right tracking angle looking across the Supra toward the snowy median & oncoming carriageway on -Z.
      shot(cam, [7.9 - 3.6 * u, .68 + bump, 1.85 - .35 * u], [.1, .72, sz], 38, .035 - .045 * u)
    } else {
      // Past the tracking car: low chase from right-rear looking forward (+X) as the Supra blasts under the E18 gantry.
      shot(cam, [-2.4 - 7.4 * u, .95 + .48 * u + bump, 1.4 - .9 * u], [18 - 4 * u, 2.35 + 1.25 * u, -1.65], 36 + 4 * u, -.018 * Math.sin(4 * u))
    }
  }
}
