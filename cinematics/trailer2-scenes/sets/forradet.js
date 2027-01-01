// Where removed things go: a store without an end, with what has been taken out of the game in crates, stencilled with the day it
// went (git log). In one of them a golden bale still shines.
import { T, PI, form, node, lit, mist, motes, shot, slab, drum, rod, finish, light, instances, surfaceMat } from '../../trailer/art/workshop.js'
import { setupInteriorCinema, concreteMat } from '../../game-intro/film/setkit.js'
import { baleGeo } from '../../../src/assets/nature/bale.js'
import { clamp, contact, ease, face, gloss, hash, lettered, mix } from '../art.js'

const GONE = [
  ['GAMLA KARTAN', '11.12'], ['EMOJI', '13.12'], ['GULDBALAR', '26.12'], ['NATURSPALTEN', '27.12'], ['NATTSKIFTETS KAFFE', '27.12'],
  ['SLÄCK FACKLAN', '27.12'], ['SIMHALLENS KARTOR', '30.12'], ['SIMUPPDRAG', '31.12'], ['33 TIDSLOPP', '31.12'], ['FÖRRÅD 7', '31.12'],
]
const BAY = 3.1, LEVELS = [.35, 2.15, 3.95, 5.75], AISLE = 2.15, BALE = 9
export function forradet(scene, ctx) {
  const { key, rim, sky } = ctx
  const room = setupInteriorCinema(scene, ctx, { exposure: 1.12, envIntensity: .35, middle: new T.Vector3(0, 2, -12), far: 220 })
  scene.background = new T.Color(0x05070a)
  scene.fog = new T.FogExp2(0x0a0f15, .019)
  const long = 190
  gloss(scene, ctx, 2 * AISLE + 3, long, concreteMat({ color: 0x5b5f63, rx: 2, ry: 60, roughness: .5, seed: 5 }), { z: -long / 2 + 10, color: 0x6a7078 }).material.opacity = .8
  const post = finish(0x23405c, .5, .45), beam = finish(0xc4561f, .5, .35), wood = surfaceMat(0xa9804f, 'oak', 1, .85, .008), lathe = surfaceMat(0x7d5c38, 'oak', 1, .9, .01)
  const bays = Math.floor(long / BAY)
  const posts = [], beams = [], crates = []
  for (const s of [-1, 1]) for (let i = 0; i < bays; i++) {
    const z = 6 - i * BAY
    posts.push([s * AISLE, z], [s * (AISLE + 1.5), z])
    for (const [l, y] of LEVELS.entries()) {
      beams.push([s * AISLE, y - .09, z - BAY / 2])
      for (const q of [0, 1]) {
        const id = i * 40 + l * 4 + q + (s > 0 ? 2000 : 0)
        if (s > 0 && i === BALE && l === 1) continue
        if (hash(id) > .88) continue
        crates.push({ x: s * (AISLE + .78), y, z: z - .84 - q * 1.45, w: 1.1 + .22 * hash(id, 1), h: .9 + .5 * hash(id, 2), turn: (hash(id, 3) - .5) * .12, s, what: Math.floor(hash(id, 4) * GONE.length), id })
      }
    }
  }
  const unit = new T.BoxGeometry()
  instances(scene, unit, post, posts.length, (o, i) => { o.position.set(posts[i][0], 3.8, posts[i][1]); o.scale.set(.1, 7.6, .1) })
  instances(scene, unit, beam, beams.length, (o, i) => { o.position.set(...beams[i]); o.scale.set(.07, .14, BAY) })
  instances(scene, unit, lathe, beams.length, (o, i) => { const [x, y, z] = beams[i]; o.position.set(x + Math.sign(x) * .75, y + .05, z); o.scale.set(1.5, .05, BAY - .1) })
  const tint = (o, i, c, k = 1) => new T.Color().setScalar((.62 + .5 * hash(c.id, 6)) * k)
  instances(scene, unit, wood, crates.length, (o, i) => { const c = crates[i]; o.position.set(c.x, c.y + c.h / 2, c.z); o.scale.set(1.2, c.h, c.w); o.rotation.y = c.turn; return tint(o, i, c) })
  // (the frame of boards round each crate's front)
  const edges = crates.flatMap(c => [[0, .05, 1, .1], [0, .95, 1, .1], [-.46, .5, .09, 1], [.46, .5, .09, 1]].map(e => [c, e]))
  instances(scene, unit, lathe, edges.length, (o, i) => { const [c, [u, v, w, h]] = edges[i]; o.position.set(c.x - c.s * .62, c.y + v * c.h * .98 + .01, c.z + u * c.w); o.scale.set(.05, h * c.h, w * c.w); o.rotation.y = c.turn; return tint(o, i, c, .9) })
  GONE.forEach(([words, date], k) => {
    const own = crates.filter(c => c.what === k)
    const map = lettered(640, 400, [[words, 86, '#1b1712', '"Alfa Slab One"'], [`BORTTAGET ${date}`, 50, '#8e1f14', 'Rubik', 800]], { bg: '#b58a58', pad: .06, paint: (g, w, h) => { g.globalAlpha = .18; g.fillStyle = '#5d4023'; for (let y = 0; y < h; y += 66) g.fillRect(0, y, w, 3); for (let i = 0; i < 300; i++) g.fillRect(hash(i) * w, hash(i, 1) * h, 50 * hash(i, 2), 1.5); g.globalAlpha = 1 } })
    instances(scene, new T.PlaneGeometry(1, 1), finish(0xffffff, .85, 0, { map }), own.length, (o, i) => { const c = own[i]; o.position.set(c.x - c.s * .606, c.y + c.h * .5, c.z); o.scale.set(c.w * .84, c.h * .8, 1); o.rotation.y = -c.s * PI / 2 + c.turn; return tint(o, i, c, 1.15) }).castShadow = false
  })

  // the crate that is not shut: straw, and the golden bale in it
  const bz = 6 - BALE * BAY - BAY / 2, g = node(scene, AISLE + .2, LEVELS[1], bz)
  slab(g, wood, .75, .05, 0, 1.5, .1, 2.5); slab(g, wood, 1.45, .8, 0, .08, 1.6, 2.5)
  for (const s of [-1, 1]) slab(g, wood, .75, .45, s * 1.23, 1.5, .9, .08)
  for (const y of [.18, .44]) slab(g, lathe, .02, y, 0, .06, .2, 2.5)
  // (the front board, off and leaning against the post below)
  const off = face(scene, lettered(900, 300, [['GULDBALAR', 130, '#1b1712', '"Alfa Slab One"'], ['BORTTAGNA 26.12', 62, '#8e1f14', 'Rubik', 800]], { bg: '#b58a58' }), AISLE - .33, .46, bz, 2.4, .8); off.rotation.set(0, -PI / 2, 0); off.rotateX(-.22)
  const gold = finish(0xffbe3a, .24, .85); gold.emissive.set(0xff9a12); gold.emissiveIntensity = .55
  const bale = form(g, baleGeo(), gold, .78, .72, 0); bale.scale.setScalar(.43); bale.rotation.y = PI / 2
  for (const dz of [-.22, .22]) { const band = form(g, new T.TorusGeometry(.65, .02, 8, 48), finish(0xfff0b0, .3, .7), .78 + dz, .72, 0); band.rotation.y = PI / 2 }
  instances(g, new T.BoxGeometry(.012, .012, .34), finish(0xe2b350, .9), 420, (o, i) => { o.position.set(.1 + 1.3 * hash(i, 1), .12 + .16 * hash(i, 2), (hash(i, 3) - .5) * 2.3); o.rotation.set(hash(i, 4) - .5, hash(i, 5) * 6, 0) })
  const shine = light(g, 0xffb43c, 0, -.5, .9, 0), halo = mist(g, 0xffb02e, -.05, .8, 0, 4.4, 3.6, .5); halo.material.blending = T.AdditiveBlending

  // lamps down the aisle, each with its cone; they wake as the camera comes
  const shade = finish(0x1e3a36, .45, .5), lamps = []
  for (let i = 0; i < 20; i++) {
    const z = 3 - i * 8, bulb = lit(0xffe2b0, 1)
    rod(scene, shade, .015, [0, 9, z], [0, 7.1, z]); const hat = form(scene, new T.ConeGeometry(.5, .35, 24, 1, true), shade, 0, 7, z); hat.material.side = T.DoubleSide
    drum(scene, bulb, 0, 6.9, z, .17, .1)
    const fog = mist(scene, 0xffd9a0, 0, 6.5, z, 4.5, 3, .4); fog.material.blending = T.AdditiveBlending
    const pool = contact(scene, 0, .03, z, 5, 7, 0); pool.visible = false
    lamps.push({ z, bulb, fog })
  }
  const real = [0, 1, 2, 3].map(() => light(scene, 0xffdba6, 60, 0, 6.4, 0))
  key.intensity = 0; key.castShadow = false
  rim.color.set(0x4f78a8); rim.position.set(0, 4, -30); rim.intensity = .35
  sky.color.set(0x8fa9c4); sky.groundColor.set(0x3a3026); sky.intensity = .3
  for (const [j, l] of real.entries()) l.position.z = -j * 8
  shine.intensity = 20
  room.bakeEnv()
  const dust = motes(scene, 0xffe6bd, .018, 900, (i, t) => [(hash(i, 1) - .5) * 4, (hash(i, 2) * 6 + 60 - t * .05) % 6, 6 - hash(i, 3) * 60 + .2 * Math.sin(t * .5 + i)])
  return (cam, _u, t) => {
    const go = ease(t, -.8, 4.6), z = mix(8.5, bz + 3.1, go), look = ease(t, 2.5, 4.9)
    const near = Math.round((3 - z) / 8)
    for (const [j, l] of real.entries()) { const i = near - 1 + j; l.position.z = 3 - i * 8; const on = clamp((t - .2 - i * .28) * 6); l.intensity = i < 0 ? 0 : 62 * on }
    lamps.forEach((l, i) => { const s = t - .2 - i * .28, on = s < 0 ? 0 : s < .06 ? 1 : s < .1 ? .2 : 1; l.bulb.color.setHex(0xffe2b0).multiplyScalar(.05 + 2.4 * on); l.fog.material.opacity = .38 * on })
    const wake = ease(t, 2.9, 4.4), pulse = 1 + .08 * Math.sin(t * 3)
    gold.emissiveIntensity = mix(.05, .2, wake) * pulse; shine.intensity = mix(2, 11, wake) * pulse; halo.material.opacity = mix(.04, .24, wake) * pulse
    dust(t)
    const push = ease(t, 4.3, 7.2)
    shot(cam, [mix(-.5, -1.1, look) + .5 * push, mix(1.55, 2.5, look), z - .9 * push], [mix(0, AISLE + .9, look), mix(2.6, LEVELS[1] + .62, look), mix(z - 14, bz, look)], mix(52, 42, look) - 5 * push, .012 * Math.sin(t))
  }
}
