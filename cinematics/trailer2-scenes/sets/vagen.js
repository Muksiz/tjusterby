// The road here: one drive past pictures of the game as it looked on its way (history/ holds the old versions' own
// pictures, taken from their commits; the later ones are the game's loading pictures). The land the road goes through is as far
// along as the picture beside it: cut out of card, then cones and boxes, then as the films have it now. So is the car.
import { T, PI, node, form, slab, drum, oval, finish, bitmap, instances, shot, lit } from '../../trailer/art/workshop.js'
import { spruceGeometry, conifer, birch, ground } from '../../trailer/art/trees.js'
import { tufts, blooms, stones } from '../../trailer/art/kit.js'
import { house } from '../../trailer/art/village.js'
import { oldCar } from '../../trailer/art/oldcars.js'
import { setupCinema, asphaltMat, flock } from '../../game-intro/film/setkit.js'
import { SLAB, clamp, contact, ease, face, hash, lettered, mix, photo } from '../art.js'

// where the land changes, in metres along the road
const MODEL = 47, FILM = 118
const STOPS = [
  ['cinematics/trailer2-scenes/history/2026-12-06.jpg', '6.12.2026', 'En karta i 2D. På engelska.'],
  ['cinematics/trailer2-scenes/history/2026-12-07.jpg', '7.12', 'Kartan blir en modell'],
  ['cinematics/trailer2-scenes/history/2026-12-08.jpg', '8.12', 'Riktiga vägar'],
  ['cinematics/trailer2-scenes/history/2026-12-11.jpg', '11.12', 'Hela trakten, skala 1:6'],
  ['entry/supra-vinter.webp', '23.12', 'Kör själv'],
  ['entry/raffinaderi.webp', '23.12', 'Välkommen till familjen'],
  ['entry/simhall-kupol.webp', '25.12', 'Ut och gå'],
]
const FIRST = 21, STEP = 33
const MAROON = 0x7c2a27
const rise = (x, z) => {
  const k = ease(x, MODEL - 6, FILM + 20), out = clamp((Math.abs(z) - 8) / 40)
  return k * out * (3.4 + 2.6 * Math.sin(x * .031 + z * .05) + 1.3 * Math.cos(x * .071 - z * .037))
}

export async function vagen(scene, ctx) {
  const cinema = setupCinema(scene, ctx, {
    sunAlt: 17, sunDir: [-.62, .55, -.66], clouds: .42, crisp: .6, fogDensity: .0034, exposure: 1.02, envIntensity: .62, envGround: 0x6d7c48,
    shadowSpan: 46, keyColor: 0xffecd0, keyIntensity: 3, skyIntensity: 1.15, skyGround: 0x6e7f4c,
  })
  ctx.key.shadow.mapSize.set(4096, 4096)
  const maps = await Promise.all(STOPS.map(s => photo('/' + s[0])))

  // ---------- the land, in its three ages ----------
  const strip = (x0, x1, mat) => {
    const long = x1 - x0, geo = new T.PlaneGeometry(long, 260, Math.round(long / 2.5), 90).rotateX(-PI / 2), p = geo.attributes.position
    for (let i = 0; i < p.count; i++) p.setY(i, rise(p.getX(i) + (x0 + x1) / 2, p.getZ(i)) - .03)
    geo.computeVertexNormals()
    form(scene, geo, mat, (x0 + x1) / 2).castShadow = false
  }
  strip(-120, MODEL, finish(0xa5c76c, .95))
  strip(MODEL, FILM, finish(0xb4cf7e, .95, 0, { flatShading: true }))
  strip(FILM, 420, ground(0x4c6a2a, 0x7d8d3e, 0xa79a57))
  const lane = (x0, x1, m, w = 7.4, y = 0) => { const o = form(scene, new T.PlaneGeometry(x1 - x0, w), m, (x0 + x1) / 2, y); o.rotation.x = -PI / 2; o.castShadow = false }
  lane(-120, MODEL, finish(0xf3efe2, .9), 9.2)
  lane(-120, MODEL, finish(0xe2a33c, .9), 7.4, .006)
  lane(MODEL, FILM, finish(0x777b80, .9), 7.4)
  lane(FILM, 420, finish(0x9a8a6c, 1), 9.6, -.012)
  lane(FILM, 420, asphaltMat({ rx: 40, ry: 1, wet: .12 }))
  const white = finish(0xf0ede2, .8)
  for (const s of [-1, 1]) { const o = slab(scene, white, (MODEL + 420) / 2, .008, s * 3.35, 420 - MODEL, .01, .14); o.castShadow = false }
  instances(scene, new T.BoxGeometry(2.4, .012, .15), white, 62, (o, i) => o.position.set(MODEL + 3 + i * 6, .009, 0)).castShadow = false

  // (1) cut out of card, on little feet, a pale edge round each
  const paper = draw => { const m = finish(0xffffff, .95, 0, { map: bitmap(256, 256, draw), alphaTest: .5, side: T.DoubleSide }); return m }
  const blob = (g, x, y, r) => { g.beginPath(); g.arc(x, y, r, 0, 7); g.fill() }
  const cardTree = paper(g => {
    for (const [grow, c] of [[9, '#f7f3e6'], [0, '#2f6b3d']]) { g.fillStyle = c; blob(g, 128, 84, 66 + grow); blob(g, 78, 122, 50 + grow); blob(g, 178, 122, 50 + grow); g.fillRect(116 - grow, 130, 24 + 2 * grow, 126) }
    g.fillStyle = '#4b8a50'; blob(g, 110, 72, 34); g.fillStyle = '#5d4330'; g.fillRect(118, 168, 20, 88)
  })
  const cardHouse = paper(g => {
    for (const [grow, wall, roof] of [[9, '#f7f3e6', '#f7f3e6'], [0, '#b43a2b', '#3c3533']]) {
      g.fillStyle = wall; g.fillRect(44 - grow, 120, 168 + 2 * grow, 136)
      g.fillStyle = roof; g.beginPath(); g.moveTo(128, 40 - 1.4 * grow); g.lineTo(236 + grow, 130 + grow); g.lineTo(20 - grow, 130 + grow); g.fill()
    }
    g.fillStyle = '#f2dfa0'; for (const x of [66, 158]) g.fillRect(x, 158, 34, 36); g.fillStyle = '#f7f3e6'; g.fillRect(114, 176, 30, 80)
  })
  const upright = new T.PlaneGeometry(1, 1).translate(0, .5, 0)
  const cards = (mat, list) => { const m = instances(scene, upright, mat, list.length, (o, i) => { const [x, z, s, a = 0] = list[i]; o.position.set(x, -.03, z); o.scale.setScalar(s); o.rotation.y = -PI / 2 + .55 + a }); m.customDepthMaterial = new T.MeshDepthMaterial({ depthPacking: T.RGBADepthPacking, map: mat.map, alphaTest: .5 }) }
  const spots = (n, x0, x1, near, far, k = 0) => Array.from({ length: n }, (_, i) => { const s = hash(i, k + 3) < .5 ? -1 : 1; return [mix(x0, x1, hash(i, k)), s * mix(near, far, hash(i, k + 1) ** 1.4), .7 + .6 * hash(i, k + 2), hash(i, k + 5) * .7 - .35] })
  const clear = ([x, z]) => !(z > 0 && z < 17 && STOPS.some((_, i) => x > FIRST + i * STEP - 22 && x < FIRST + i * STEP + 4))
  cards(cardTree, spots(190, -60, MODEL - 2, 9, 95).filter(clear).map(([x, z, s, a]) => [x, z, s * 6, a]))
  cards(cardHouse, [[9, -14, 6], [27, -22, 7], [38, -13, 6], [14, 27, 7], [44, 26, 7], [33, 40, 8]])

  // (2) the first model: cones, balls and boxes
  const cone = new T.ConeGeometry(.5, 1, 7).translate(0, .62, 0), ball = new T.IcosahedronGeometry(.5, 1).translate(0, .75, 0), stick = new T.CylinderGeometry(.06, .08, .4, 5).translate(0, .16, 0)
  const flat = c => finish(c, .9, 0, { flatShading: true }), model = spots(330, MODEL + 2, FILM + 4, 9, 100, 20).filter(clear)
  const stand = (o, [x, z, s, a]) => { o.position.set(x, rise(x, z) - .1, z); o.scale.setScalar(s * 6.4); o.rotation.y = a * 9 }
  const split = [model.filter((_, i) => i % 3), model.filter((_, i) => !(i % 3))]
  instances(scene, cone, flat(0xffffff), split[0].length, (o, i) => { stand(o, split[0][i]); return new T.Color([0x3f8a4c, 0x2f7342, 0x57a05a][i % 3]) })
  instances(scene, ball, flat(0xffffff), split[1].length, (o, i) => { stand(o, split[1][i]); return new T.Color([0x9cc765, 0x86b657][i % 2]) })
  instances(scene, stick, flat(0x6b4a33), model.length, (o, i) => stand(o, model[i]))
  const gable = new T.CylinderGeometry(.58, .58, 1, 3).rotateX(PI / 2).rotateY(PI / 2)
  for (const [x, z, c] of [[58, -15, 0xb5402f], [67, -23, 0xe9dfc6], [80, -14, 0xb5402f], [93, -19, 0xd8a24a], [106, -14, 0xb5402f], [72, 27, 0xe9dfc6], [99, 30, 0xb5402f]]) {
    const h = node(scene, x, rise(x, z), z); h.rotation.y = hash(x) * .8
    slab(h, flat(c), 0, 1.5, 0, 6, 3.2, 4.6)
    const r = form(h, gable, flat(0x4a4442), 0, 3.6, 0); r.scale.set(6.5, 1.9, 4.9 / 1.0)
    for (const s of [-1, 1]) slab(h, flat(0xf6ecd0), s * 1.5, 1.7, 2.32, 1, 1.1, .05)
  }

  // (3) as the films have it now
  const wood = spots(560, FILM + 4, 400, 14, 120, 40).filter(clear)
  for (const seed of [4, 9]) { const some = wood.filter((_, i) => i % 2 === seed % 2); instances(scene, spruceGeometry(seed), conifer, some.length, (o, i) => { const [x, z, s, a] = some[i]; o.position.set(x, rise(x, z) - .3, z); o.scale.setScalar(s * 13); o.rotation.y = a * 9; return new T.Color().setScalar(.8 + .5 * hash(i, 60)) }) }
  for (let i = 0; i < 13; i++) { const x = FILM + 8 + i * 15, z = i % 2 ? -10.5 - hash(i) * 5 : 19 + hash(i) * 6; birch(node(scene, 0, rise(x, z) - .1, 0), x, z, 8 + 4 * hash(i, 2)) }
  for (const [i, [x, z]] of [[133, -19], [156, -23], [184, -18], [212, -24], [168, 30], [205, 33], [236, -20]].entries()) { const y = rise(x, z); const at = node(scene, x, y, z); at.rotation.y = .3 * Math.sin(i * 3); house(at, 0, 0, i, false) }
  for (const s of [-1, 1]) {
    tufts(scene, s < 0 ? [FILM, 330, -9.5, -5] : [FILM, 330, 5, 9.5], 2600, { h: .42 })
    blooms(scene, s < 0 ? [FILM, 320, -10, -5.4] : [FILM, 320, 5.4, 10], 500)
    stones(scene, s < 0 ? [FILM, 330, -5.4, -4.3] : [FILM, 330, 4.3, 5.4], 700)
  }

  // ---------- the pictures ----------
  const wood1 = finish(0x6d5138, .8), frame = finish(0x23302b, .5, .2), steelPost = finish(0x8b9296, .4, .6)
  STOPS.forEach(([, date, words], i) => {
    const b = node(scene, FIRST + i * STEP, 0, 10.6), now = i > 3
    b.rotation.y = Math.atan2(-.78, -.63)
    for (const s of [-1, 1]) slab(b, now ? steelPost : wood1, s * 3.6, 2.2, -.24, .24, 5, .24)
    slab(b, frame, 0, 4.9, -.1, 9.3, 5.35, .16)
    face(b, maps[i], 0, 4.9, .0, 9, 9 * 9 / 16, .16)
    slab(b, frame, 0, 1.58, -.1, 9.3, 1.16, .16)
    face(b, lettered(1600, 180, [[`${date}   ${words}`, 104, '#f7efdc', SLAB]], { bg: '#23302b', pad: .03 }), 0, 1.58, .0, 9.1, 9.1 * 180 / 1600, .25)
    if (now) for (const s of [-2.6, 0, 2.6]) { slab(b, steelPost, s, 7.75, .55, .05, .05, 1.3); slab(b, lit(0xfff0cf, 1.6), s, 7.68, 1.15, .7, .07, .2) }
  })

  // ---------- where it leads: the sign at the village ----------
  const end = FIRST + STOPS.length * STEP + 7, sign = node(scene, end, 0, 8.4)
  sign.rotation.y = Math.atan2(-.9, -.44)
  for (const s of [-1, 1]) drum(sign, steelPost, s * 1.9, 1.7, -.08, .06, 3.4)
  slab(sign, steelPost, 0, 2.75, -.05, 5.1, 2, .07)
  face(sign, lettered(1000, 380, [['Tjusterby', 150, '#fff'], ['Tyysteri', 120, '#fff']], { bg: '#1f3f86', border: '#fff' }), 0, 2.75, 0, 5, 1.9, .12)

  // ---------- the car: card, then boxes, then the real one ----------
  const car = node(scene), side = bitmap(512, 192, g => {
    for (const [grow, c] of [[7, '#f7f3e6'], [0, '#7c2a27']]) { g.fillStyle = c; g.beginPath(); g.roundRect(14 - grow, 84 - grow, 484 + 2 * grow, 66 + 2 * grow, 12); g.fill(); g.beginPath(); g.moveTo(26 - grow, 90); g.lineTo(46 - grow, 24 - grow); g.lineTo(290 + grow, 24 - grow); g.lineTo(356 + grow, 90); g.fill() }
    g.fillStyle = '#bcd6df'; for (const [a, b] of [[58, 132], [142, 212], [222, 284]]) g.fillRect(a, 36, b - a, 44)
    for (const x of [114, 398]) { g.fillStyle = '#f7f3e6'; blob(g, x, 150, 42); g.fillStyle = '#22252a'; blob(g, x, 150, 35); g.fillStyle = '#c9ced1'; blob(g, x, 150, 16) }
  })
  const first = node(car), sheet = finish(0xffffff, .9, 0, { map: side, alphaTest: .5, side: T.DoubleSide })
  for (const z of [-.05, .05]) form(first, new T.PlaneGeometry(4.8, 1.8), sheet, 0, .88, z)
  slab(first, finish(0xf7f3e6, .9), -1.3, .03, 0, .5, .05, 1.3); slab(first, finish(0xf7f3e6, .9), 1.4, .03, 0, .5, .05, 1.3)
  const second = node(car), red = flat(0xa33a31), dark = flat(0x2b3036)
  slab(second, red, 0, .68, 0, 4.7, .7, 1.75); slab(second, flat(0x9fc0cc), -.55, 1.25, 0, 2.9, .5, 1.6); slab(second, red, -.55, 1.53, 0, 3, .1, 1.66)
  for (const x of [-1.35, 1.4]) for (const z of [-.8, .8]) drum(second, dark, x, .34, z, .34, .25, 'z')
  slab(second, lit(0xff3a28, 1.3), -2.36, .78, 0, .04, .2, 1.5)
  const third = oldCar(car, 'volvo', MAROON)
  contact(third, 0, .02, 0, 6, 2.9)
  const birds = flock(scene, { center: [235, 24, -34], count: 9, scale: .8 })
  const drop = oval(car, lit(0xffffff), 0, 0, 0, .001)

  // he passes a board every 1.5 s, easing off at the sign
  const V = 23.5
  return (cam, u, t) => {
    cinema.update(cam, t)
    birds(t)
    const x = -16 + V * t - 1.55 * Math.max(0, t - 9.4) ** 2
    const at = x + 11.5, age = at < MODEL ? 0 : at < FILM ? 1 : 2
    const since = age ? (at - (age === 1 ? MODEL : FILM)) / V : 9
    car.position.set(at, 0, 1.75)
    ;[first, second, third].forEach((c, i) => { c.visible = i === age })
    // (each new car lands from a little hop)
    const hop = Math.max(0, Math.sin(Math.min(1, since / .34) * PI)) * .55
    car.position.y = (age === 0 ? .05 * Math.abs(Math.sin(t * 13)) : .012 * Math.sin(t * 21)) + hop
    car.rotation.set(age === 0 ? .05 * Math.sin(t * 13) : 0, 0, hop * .09)
    const squash = 1 - .13 * Math.exp(-since * 9) * Math.cos(since * 24)
    car.scale.set(1, squash, 1)
    third.userData.roll?.(at)
    drop.visible = false
    ctx.key.target.position.set(x + 24, 0, 2)
    ctx.key.position.copy(ctx.key.target.position).addScaledVector(cinema.sun, 120)
    const calm = ease(t, 9.6, 11.6)
    shot(cam, [x + 1, 2.55 + .03 * Math.sin(t * 9) * (1 - calm) + .5 * calm, mix(-3.1, -1.6, calm)], [x + 21, mix(2.9, 2.6, calm), mix(5.3, 6, calm)], mix(44, 36, calm), .008 * Math.sin(t * 1.3))
  }
}
