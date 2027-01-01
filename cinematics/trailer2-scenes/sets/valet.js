// The Family's money, the launch keys of the two routes through Tycoon and the price of Googol. See trailer2/slam/cut.py.
import { T, PI, sin, cos, node, range, drum, form, slab, finish, light, lit, mist, shot, instances, bitmap, hoop, walnut } from '../../trailer/art/workshop.js'
import { cup, pencil, folder } from '../../trailer/art/props.js'
import { receipt } from '../../game-intro/film/council.js'
import { setupInteriorCinema } from '../../game-intro/film/setkit.js'
import { ease, face, gloss, hash, lettered, mix, pop } from '../art.js'

function desk(scene, ctx) {
  const room = setupInteriorCinema(scene, ctx, { middle: new T.Vector3(0, .8, 0) })
  scene.background = new T.Color(0x231e21)
  ctx.key.position.set(-2, 4, -1)
  ctx.key.color.set(0xffdb9c)
  ctx.rim.position.set(1, 1, 2)
  ctx.rim.color.set(0x89bfff)
  slab(scene, walnut, 0, -.05, 0, 4, .1, 2.8)
  folder(scene, -1.29, 0, -.14, .2, 0x375146, 'BORGÅ STAD')
  pencil(scene, -.59, 0, .42, -.86)
  cup(scene, .74, 0, .46, -.1)
  light(scene, 0xffc575, 1.8, .26, .8, -.46)
  room.bakeEnv()
}

// Start on one note. On each beat a new ring of bundles rises around it.
export function sedlar(scene, ctx) {
  desk(scene, ctx)
  const note = bitmap(1536, 714, receipt)
  const stacks = range(91, i => {
    const x = i % 13 - 6, z = Math.floor(i / 13) - 3
    const pile = node(scene, x * .17, 0, z * .089)
    pile.rotation.y = (hash(i) - .5) * .1
    slab(pile, 0xb9c59e, 0, .5, 0, .154, 1, .072)
    face(pile, note, 0, 1.002, 0, .154, .072).rotation.x = -PI / 2
    for (const dir of [-1, 1]) slab(pile, 0xf2c578, dir * .051, .501, 0, .012, 1.01, .073)
    const delay = Math.abs(x) + Math.abs(z) * .6
    return { pile, delay, height: .03 + hash(i, 1) * .135 }
  })
  return (cam, u) => {
    const pan = ease(u, 0, 1)
    for (const { pile, delay, height } of stacks) {
      const beat = 8 * u - Math.ceil(delay * .76)
      pile.visible = beat >= 0
      pile.scale.y = .001 + height * pop(beat, 0, .76)
    }
    shot(cam, [.5 * pan, .315 + 1.24 * pan, .105 + 1.48 * pan], [0, .02 + .075 * ease(u, 0, .07), 0], 32 + 5 * u, -.09 + .16 * u)
  }
}

// A launch console in a dark bunker. A key turns over each route's name, the guard over its button is already up, the
// count runs out and the button goes down by itself. The same console appears twice: the second time it is the other side.
export function valet(scene, ctx) {
  const room = setupInteriorCinema(scene, ctx, { middle: new T.Vector3(0, .6, 0), exposure: 1.08, envIntensity: .5 })
  scene.background = new T.Color(0x05070a)
  scene.fog = new T.FogExp2(0x070a0e, .28)
  ctx.key.position.set(-1.6, 3.2, 1.2); ctx.key.color.set(0xcfe0ee); ctx.key.intensity = 1.15
  ctx.rim.position.set(1.5, 1.4, -2.4); ctx.rim.color.set(0xff3a20); ctx.rim.intensity = 1.6
  ctx.sky.intensity = .22
  const olive = finish(0x3b4438, .58, .35), dark = finish(0x12151a, .5, .4), steel = finish(0xb9c1ca, .28, .85), brass = finish(0xc79b4a, .3, .85)
  const hazard = bitmap(1024, 128, (g, w, h) => {
    g.fillStyle = '#e9b316'; g.fillRect(0, 0, w, h)
    g.fillStyle = '#14161a'
    for (let x = -h; x < w + h; x += 128) { g.beginPath(); g.moveTo(x, h); g.lineTo(x + 64, h); g.lineTo(x + 64 + h, 0); g.lineTo(x + h, 0); g.fill() }
    // worn by sleeves
    for (let i = 0; i < 900; i++) { g.fillStyle = `rgba(90,92,88,${.5 * hash(i, 3)})`; g.fillRect(hash(i) * w, hash(i, 1) * h, 2 + hash(i, 2) * 26, 1 + 2 * hash(i, 4)) }
  })
  const plate = bitmap(2048, 1024, (g, w, h) => {
    g.fillStyle = '#56604f'; g.fillRect(0, 0, w, h)
    for (let i = 0; i < 5200; i++) { g.fillStyle = `rgba(${i % 2 ? '255,255,240' : '0,0,0'},${.02 + .05 * hash(i)})`; g.fillRect(hash(i, 1) * w, hash(i, 2) * h, 2 + hash(i, 3) * 50, 1 + 2 * hash(i, 4)) }
    // chips down to the metal along the edges
    for (let i = 0; i < 420; i++) { const e = hash(i, 5) < .5; g.fillStyle = `rgba(190,198,200,${.2 + .5 * hash(i, 6)})`; g.fillRect(e ? hash(i, 7) * w : (hash(i, 8) < .5 ? 0 : w - 9) + hash(i, 9) * 8, e ? (hash(i, 8) < .5 ? 0 : h - 9) + hash(i, 9) * 8 : hash(i, 7) * h, 2 + 7 * hash(i, 10), 2 + 5 * hash(i, 11)) }
  })
  const desk = node(scene, 0, 0, 0)
  // the panel leans towards us, with a rack of lamps standing behind it
  desk.rotation.x = .2
  slab(desk, olive, 0, -.06, 0, 1.5, .12, .84, .02)
  face(desk, plate, 0, .0006, 0, 1.47, .81, 0, .55).rotation.x = -PI / 2
  slab(desk, dark, 0, -.3, .1, 1.44, .4, .7)
  for (const x of [-.71, .71]) for (const z of [-.37, 0, .37]) { drum(desk, steel, x, .002, z, .012, .008); slab(desk, dark, x, .0065, z, .017, .002, .003).rotation.y = hash(x, z) * 3 }
  const wall = node(desk, 0, .2, -.5); wall.rotation.x = -.34
  slab(wall, olive, 0, 0, 0, 1.5, .46, .12, .015)
  const red = new T.Color(0xff2412)
  const tiles = range(24, i => {
    const x = (i % 8 - 3.5) * .17, y = .14 - Math.floor(i / 8) * .075
    slab(wall, dark, x, y, .062, .152, .062, .012, .004)
    return { m: slab(wall, lit(0xff2412), x, y, .069, .138, .048, .006, .003).material, at: .4 + 1.3 * hash(i, 2) }
  })

  const units = ['ÖSTBANAN', 'GOOGOL'].map((name, i) => {
    const u = node(desk, i ? .39 : -.39, 0, 0)
    face(u, lettered(1000, 176, [[name, 138, '#f3efe2', 'Rubik', 800]], { bg: '#1a1d22', border: '#f3efe2' }), 0, .003, .378, .33, .058, .5).rotation.x = -PI / 2
    // the button in its striped square, its red guard thrown back
    face(u, hazard, 0, .002, -.2, .42, .05).rotation.x = -PI / 2
    face(u, hazard, 0, .002, .12, .42, .05).rotation.x = -PI / 2
    for (const s of [-1, 1]) { const o = face(u, hazard, s * .185, .0024, -.04, .27, .05); o.rotation.set(-PI / 2, 0, PI / 2) }
    drum(u, dark, 0, .012, -.04, .118, .03); hoop(u, steel, 0, .028, -.04, .108, .009, 'y')
    const m = new T.MeshPhysicalMaterial({ color: 0xc4150b, roughness: .22, clearcoat: 1, emissive: 0xff1a08, emissiveIntensity: 0 })
    const cap = node(u, 0, .05, -.04)
    drum(cap, m, 0, -.01, 0, .085, .05)
    form(cap, new T.SphereGeometry(.0875, 64, 20, 0, 2 * PI, 0, PI / 2), m, 0, .014, 0).scale.y = .32
    const guard = node(u, 0, .03, -.165); guard.rotation.x = -1.95
    const pane = new T.MeshPhysicalMaterial({ color: 0xd81e10, roughness: .12, transparent: true, opacity: .55, clearcoat: 1, side: T.DoubleSide })
    slab(guard, pane, 0, .07, .125, .25, .008, .25, .003)
    for (const s of [-1, 1]) slab(guard, pane, s * .123, .035, .125, .006, .07, .25)
    slab(guard, pane, 0, .035, .25, .25, .07, .006)
    drum(u, steel, 0, .03, -.165, .009, .27, 'x')
    const lamp = light(u, 0xff2a14, 0, 0, .2, 0)

    // the key switch: a bezel with its two marks, the barrel that turns, and the key with its tag
    const z = .27
    drum(u, dark, 0, .008, z, .072, .02); hoop(u, steel, 0, .018, z, .062, .007, 'y')
    for (const [a, c] of [[0, 0x35e07c], [-PI / 2, 0xff2a14]]) {
      const o = slab(u, lit(c, 1.6), sin(a) * -.088, .004, z - cos(a) * .088, .008, .006, .022); o.rotation.y = a
    }
    const barrel = node(u, 0, .02, z)
    drum(barrel, brass, 0, .006, 0, .036, .022); slab(barrel, dark, 0, .0175, 0, .006, .002, .05)
    slab(barrel, steel, 0, .05, 0, .0065, .07, .03, .002)
    const bow = new T.Shape()
    bow.absellipse(0, 0, .046, .034, 0, 2 * PI)
    bow.holes.push(new T.Path().absellipse(0, .012, .016, .009, 0, 2 * PI))
    const grip = form(barrel, new T.ExtrudeGeometry(bow, { depth: .007, bevelSize: .002, bevelThickness: .002, bevelSegments: 4, curveSegments: 40 }), steel, -.0035, .112, 0)
    grip.rotation.y = PI / 2
    hoop(barrel, brass, 0, .126, .0, .013, .0018, 'x')
    const pilot = { m: drum(u, lit(0x35e07c), .15, .012, z, .017, .016).material }
    hoop(u, steel, .15, .008, z, .021, .004, 'y')
    return { cap, m, lamp, barrel, pilot }
  })

  // the count between them: red figures behind smoked glass
  slab(desk, dark, 0, .012, -.24, .27, .05, .17, .01)
  const figures = ['03', '02', '01', '00'].map(n => face(desk, bitmap(512, 300, g => {
    g.fillStyle = '#0a0304'; g.fillRect(0, 0, 512, 300)
    g.fillStyle = '#ff2b16'; g.shadowColor = '#ff2b16'; g.shadowBlur = 22
    // seven bars for each figure: top, upper left and right, middle, lower left and right, bottom
    const on = { 0: '1110111', 1: '0010010', 2: '1011101', 3: '1011011' }
    const bars = [[30, 0, 110, 24], [0, 24, 26, 90], [144, 24, 26, 90], [30, 114, 110, 24], [0, 138, 26, 90], [144, 138, 26, 90], [30, 228, 110, 24]]
    ;[...n].forEach((d, k) => bars.forEach(([x, y, w, h], j) => { if (on[d][j] === '1') g.fillRect(66 + k * 210 + x, 24 + y, w, h) }))
  }), 0, .0385, -.24, .235, .138, 2.2))
  for (const o of figures) o.rotation.x = -PI / 2
  for (let i = 0; i < 3; i++) for (const s of [-1, 1]) {
    drum(desk, steel, s * .05, .005, -.05 + i * .11, .016, .012)
    const stick = drum(desk, steel, s * .05, .03, -.05 + i * .11, .0055, .05); stick.rotation.x = (i + s) % 2 ? .4 : -.4
  }
  // the beacon that sweeps the room, and its glow in the dust
  const beacon = new T.SpotLight(0xff1e0c, 26, 7, .62, .7, 1.2)
  beacon.position.set(.0, 1.5, -.7); scene.add(beacon, beacon.target)
  const haze = mist(scene, 0xff2410, 0, .62, -1.1, 3.2, 1.5, .4); haze.material.blending = T.AdditiveBlending
  room.bakeEnv()
  return (cam, u) => {
    const beat = 8 * u, half = beat < 4 ? 0 : 1, b = beat - 4 * half
    units.forEach((n, i) => {
      // (the left one stays turned when the right one's time comes)
      const mine = i === half, turned = mine ? ease(b, .55, .98) : i < half ? 1 : 0, press = mine ? ease(b, 1.62, 2) - ease(b, 3.7, 4) * .8 : i < half ? .2 : 0
      n.barrel.rotation.y = -PI / 2 * turned + (mine ? .06 * Math.exp(-Math.max(0, b - .98) * 9) * sin(Math.max(0, b - .98) * 40) : 0)
      n.cap.position.y = .05 - .024 * press
      const armed = turned > .9 ? (mine && b < 1.9 ? .55 + .45 * (Math.floor(b * 4) % 2) : 1) : 0
      n.m.emissiveIntensity = .03 + .5 * armed + 1.5 * press
      n.lamp.intensity = .1 * armed + .75 * press
      n.pilot.m.color.setHex(turned > .9 ? 0xff2a14 : 0x35e07c).multiplyScalar(turned > .9 ? 2.4 : 1.3)
    })
    const count = b < .5 ? 0 : b < 1.25 ? 1 : b < 2 ? 2 : 3
    figures.forEach((o, i) => o.visible = i === count)
    tiles.forEach(({ m, at }, i) => {
      const on = half || b > at, flash = b > 2 ? (Math.floor(b * 4 + i % 2) % 2 ? 1.9 : .5) : .9
      m.color.copy(red).multiplyScalar(on ? flash : .05)
    })
    const sweep = beat * PI * .9
    beacon.target.position.set(sin(sweep) * 1.5, 0, .1 + cos(sweep) * .7)
    haze.material.opacity = .22 + .2 * Math.max(0, cos(sweep))
    // over the key as it turns, then up to the button and the lamps as they go
    const x = half ? .39 : -.39, k = ease(b, .9, 1.9), shake = b > 2 ? .006 * Math.exp(-(b - 2) * 1.8) : 0
    shot(cam, [x * mix(.62, .5, k) + shake * sin(b * 47), mix(.62, .74, k), mix(.92, .98, k) + shake * cos(b * 39)], [x * mix(.94, .8, k), mix(.0, .03, k), mix(.1, -.1, k)], mix(33, 42, k), (half ? -1 : 1) * mix(.07, .02, k))
  }
}

export function serverhallen(scene, ctx) {
  const room = setupInteriorCinema(scene, ctx)
  scene.background = new T.Color(0x070b19)
  scene.fog = new T.FogExp2(0x0b1628, .045)
  ctx.key.intensity = .26
  ctx.key.position.set(0, 3, 5)
  ctx.rim.position.set(0, 3, -6)
  ctx.rim.color.set(0x3458af)
  ctx.sky.intensity = .35
  gloss(scene, ctx, 8, 92, finish(0x151b29, .45, .05, { transparent: true, opacity: .63 }), { z: -35 })
  slab(scene, 0x10142b, 0, 3.55, -34, 8, .1, 90)
  const rows = range(22, i => {
    const z = 4 - 3 * i, strip = lit(0x55edff)
    for (const side of [-1, 1]) {
      slab(scene, 0x252b39, side * 2, 1.55, z, 1.1, 3.1, 2.96)
      slab(scene, strip, side * 1.43, 1.55, z + 1.46, .05, 3.1, .05)
      instances(scene, new T.BoxGeometry(.04, .023, .087), strip, 96, (o, k) => {
        o.position.set(side * 1.44, .24 + (k % 16) * .163, z + Math.floor(k / 16) * .47 - 1.21)
        return new T.Color().setScalar(.1 + hash(k, i) ** 2)
      })
    }
    slab(scene, strip, 0, 3.42, z + 1.46, 2.9, .06, .08)
    return strip
  })
  room.bakeEnv()
  const red = light(scene, 0xff3011, 0, 0, 1, -28)
  const iris = node(scene, 0, 1.6, -32)
  for (const r of [.49, .63, .67]) hoop(iris, lit(0xff5d19, 3), 0, 0, 0, r, .016)
  const glow = mist(iris, 0xff4510, 0, 0, .1, 3, 3, .65)
  glow.material.blending = T.AdditiveBlending
  return (cam, u) => {
    const beat = u * 8, z = mix(5, -30, u)
    rows.forEach((strip, i) => {
      strip.color.setHex(beat >= 4 + (11 - i) * .25 ? 0xff3411 : 0x55edff)
      strip.color.multiplyScalar(1 + 2 * Math.exp(-6 * (beat % 1)))
    })
    red.intensity = 18 * ease(beat, 4, 6)
    shot(cam, [0, 1.6, z], [0, 1.6, -32], 65, PI * ease(u, .12, .92))
  }
}
