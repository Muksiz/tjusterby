// The Supra on the E18. +X is down the road. Move the road past the car so
// the two tracking cameras and their shutter samples stay in car coordinates.
import { T, node, lit, slab, mist, shot, instances, range, type, light, bitmap, form, motes } from '../../trailer/art/workshop.js'
import { spruceGeometry, conifer } from '../../trailer/art/trees.js'
import { oldCar } from '../../trailer/art/oldcars.js'
import { forFilm } from '../../trailer/art/gameModel.js'
import { supraCar } from '../../../src/assets/vehicles/supra.js'
import { contact } from './shadow.js'

export function e18(scene, { random, key, sky, rim }) {
  scene.background.setHex(0x1e2b4a)
  scene.fog = new T.FogExp2(0x374463, .011)
  key.color.setHex(0xffc7aa)
  key.intensity = .22
  sky.intensity = .49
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
  asphalt.repeat.set(78, 4)
  form(road, new T.PlaneGeometry(460, 24), new T.MeshStandardMaterial({ map: asphalt, roughness: .69 }), 14, 0, 2).rotation.x = -Math.PI / 2
  const snow = 0xc3d6f1
  slab(road, snow, 14, -.34, 0, 490, .55, 260)
  for (const z of [-3.6, 6, 13]) {
    slab(road, 0x657489, 14, .48, z, 460, .26, .15)
    slab(road, snow, 14, .63, z, 460, .056, .19)
    slab(road, snow, 14, .085, z, 460, .17, .85)
    instances(road, new T.BoxGeometry(.11, .53, .11), 0x586884, 115, (o, i) => o.position.set(i * 4 - 214, .26, z))
    slab(road, 0xcacdd8, 14, .008, z - Math.sign(z) * .68, 460, .015, .13)
  }
  instances(road, new T.BoxGeometry(3, .01, .14), 0xeeeeec, 48, (o, i) => o.position.set(i * 9 - 213, .01, 1.8))
  instances(road, new T.BoxGeometry(.23, .08, .045), lit(0xffc97e), 110, (o, i) => {
    o.position.set(Math.floor(i / 2) * 8 - 200, .57, i % 2 ? -3.4 : 5.8)
  })
  // Ploughed shoulders give way to snowfields, cut rock and spruce forest.
  for (const side of [-1, 1]) {
    const edge = side === 1 ? 14 : 4
    instances(road, new T.IcosahedronGeometry(1, 1), snow, 150, (o, i) => {
      o.position.set(i * 3 - 211, -.15, side * (edge + random() * 1.6))
      o.scale.set(3.8, .52 + .52 * random(), 1.58)
    })
    for (let i = 0; i < 18; i++) {
      const x = i * 22 - 148, h = 2 + 5 * Math.sin(i * .58) ** 2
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
    instances(road, fir, conifer, 315, o => {
      o.position.set(random() * 390 - 148, -.4, side * (edge + 9 + random() * 45))
      o.scale.setScalar(6 + random() * 15)
      o.rotation.y = random() * 6
    })
  }
  const flakes = motes(scene, 0xbcd6ff, .043, 1700, (i, t) => [
    (i * 3.173 + 300 - t * 52) % 46 - 30, (i * .71 + 12 - t) % 8, i * 5.812 % 22 - 11,
  ])
  const lamps = []
  for (let i = -7; i <= 7; i++) {
    const x = 28 * i, z = i % 2 ? 5.9 : -3.55
    slab(road, 0x838690, x, 4.2, z, .13, 8.4, .13)
    slab(road, 0x838690, x, 8.4, z * .68, .15, .12, Math.abs(z) * .7)
    const color = i % 2 ? 0xffae65 : 0x96ceff
    slab(road, lit(color, 3), x, 8.33, z * .36, 1.2, .14, .46)
    mist(road, color, x, 8.22, z * .36, 6, 4, .76)
    // Only the closest lights of either colour need to illuminate the paint.
    if (i === 0 || i === 1) lamps.push(light(scene, color, 88, x, 6.2, z * .36))
  }
  // The single gantry passes between the tracking angles.
  {
    const x = 81
    for (const z of [-3.6, 6]) slab(road, 0x9197a2, x, 3, z, .24, 6, .24)
    slab(road, 0x878d98, x, 6, 1.2, .3, .32, 10)
    const sign = node(road, x, 5.9, 1)
    sign.rotation.y = Math.PI / 2
    for (const [label, dx, w] of [['E18', -3.4, 1.6], ['BORGÅ  /  LOVISA', .95, 6.85]]) {
      const board = type(sign, label, w, 1.65, dx, 0, .23, '#fff', '#00694d')
      board.material.emissiveMap = board.material.map
      board.material.emissive.setHex(0xabffef)
    }
  }
  const traffic = range(6, i => oldCar(scene, i % 2 ? 'golf' : 'volvo', i % 3 ? 0x526074 : 0xb92314, true))
  const car = supraCar()
  const { exterior, wheels, flare, damageMeshes, wheelRadius } = car.userData
  for (const sprite of flare) sprite.removeFromParent()
  scene.add(forFilm(exterior))
  damageMeshes[4].material = lit(0xe4fbff, 3)
  const paint = damageMeshes[0].material
  paint.roughness = .24
  paint.metalness = .47
  contact(exterior, 0, .025, 0, 6.3, 2.9)
  for (const s of [-1, 1]) {
    const halo = mist(exterior, 0x69daff, 2.16, .6, s * .68, 1.04, .56, .42)
    halo.material.blending = T.AdditiveBlending
    light(exterior, 0x84daff, 1.65, 4.6, .76, s * .68)
  }
  return (cam, id, u) => {
    const side = id === 'running'
    const t = (side ? 0 : 1.84) + 1.82 * u
    const d = 43 * t + 2.5 * t * t
    road.position.x = -d
    flakes(t)
    lamps.forEach((lamp, i) => { lamp.position.x = i * 28 - d + 56 * Math.round((d - i * 28) / 56) })
    for (const wheel of wheels) wheel.userData.spin.rotation.z = -d / wheelRadius
    exterior.position.set(0, .009 + .004 * Math.sin(d * .48), .24 * Math.sin(t * 2))
    exterior.rotation.y = -.012 * Math.cos(t * 2)
    traffic.forEach((other, i) => {
      const opposite = i % 2
      const x = opposite ? 260 - d - 30 * t - i * 49 : 68 - d + 24 * t - i * 22
      other.position.set(x, .012, opposite ? 8.6 : 3.65)
      other.rotation.y = opposite ? Math.PI : 0
      other.userData.roll?.(25 * t)
    })
    const bump = .016 * Math.sin(17 * t) + .008 * Math.cos(37 * t)
    if (side) shot(cam, [8 - 3.8 * u, .59 + bump, -3 + .24 * u], [.12, .68, 0], 38, -.038 + .05 * u)
    else shot(cam, [16 - 12 * u, 1.65 - .9 * u + bump, 1.1 - 1.6 * u], [0, .91 - .22 * u, -.45], 30 + 7 * u, .023 * Math.sin(5 * u))
  }
}
