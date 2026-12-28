// The committee's photographs and its illuminated map of influence, for main.js.
import * as T from 'three'
import { group, box, bar, piece, round, lanterns, cyl, steel, white, dark } from '../arkivet-lib/model.js'
import { spruce } from '../arkivet-lib/oldworks.js'
import { rng, panel, sign } from '../arkivet-lib/fabrication.js'
import { slab, hoop, drum, oval, finish, surfaceMat } from '../trailer/art/workshop.js'
import { player } from '../trailer/art/players.js'
import { ease, mix } from '../arkivet-lib/reel.js'

export async function photographs() {
  const loader = new T.TextureLoader()
  const photos = {}
  await Promise.all(['garden', 'future', 'supra-e18', 'raffinaderi-topp'].map(async name => {
    const local = ['garden', 'future'].includes(name)
    const map = await loader.loadAsync((local ? '/cinematics/under-the-refinery/' : '/entry/') + name + '.webp')
    map.colorSpace = T.SRGBColorSpace
    photos[name] = map
  }))
  return photos
}

// Look back from the refinery side through the torn chain-link, as in Nightfall.
function perimeter(g) {
  const rand = rng(514)
  slab(g, surfaceMat(0x7f7554, 'gravel', 12, .91, .017), 0, -.11, 0, 68, .2, 68)
  slab(g, surfaceMat(0x444550, 'gravel', 4), 0, -.054, 8, 64, .1, 5)
  box(g, white, 0, -.002, 6, 60, .004, .076)
  for (let i = -4; i <= 4; i++) {
    round(g, 0x253527, i * 6, -.78, 28, 19, 10 + Math.sin(i * 5) * 3, 10)
  }
  for (let i = -10; i <= 10; i++) {
    spruce(g, i * 2, 17 + rand.range(-2, 2), rand.range(5, 11))
    for (let k = 0; k < 4; k++) spruce(g, i * 2 + rand(), 20 + 9 * rand(), rand.range(7, 18))
    round(g, rand.pick([0x293d27, 0x374423, 0x445034]), i * 1.64, .15, rand.range(12, 14), 3.64, rand.range(1, 3.6), 2)
  }
  // Marker posts and a corrugated guardrail across the road. A few rows of
  // birch trunks break up the dark lower branches of the spruce wood.
  for (const h of [.46, .57, .68]) box(g, steel, 0, h, 10.96, 27, .112, h === .57 ? .064 : .12)
  for (let i = -6; i <= 6; i++) {
    const x = i * 2
    box(g, dark, x, .36, 11.07, .093, .74, .11)
    if (i % 3) continue
    box(g, white, x - 1.56, .54, 10.73, .11, 1.08, .069)
    box(g, dark, x - 1.56, .893, 10.73, .112, .207, .074)
    box(g, 0xffc468, x - 1.56, .913, 10.688, .081, .056, .013)
  }
  const verge = rng(751)
  const leaves = new T.DodecahedronGeometry(1)
  for (let i = 0; i < 16; i++) {
    const x = verge.range(-11, 10), z = verge.range(12, 15)
    cyl(g, 0xa39e88, x, 2.73, z, .065, 5.46)
    for (let j = 0; j < 17; j++) cyl(g, 0x484644, x, verge.range(.24, 4), z, .067, verge.range(.02, .113))
    for (let j = 0; j < 6; j++) {
      const dx = verge.range(-.83, .83), h = verge.range(2.42, 4.65)
      bar(g, 0x736859, [x, h - 1.16, z], [x + dx, h, z], .032)
      piece(g, leaves, verge.pick([0x475724, 0x555826, 0x325123]), x + dx, h, z, .71, 1, .59)
    }
  }
  for (let i = 0; i < 1850; i++) {
    const x = rand.range(-5, 5), z = rand.range(-1, 5.2)
    if (x > -.16 && x < 1.63) continue
    const h = rand.range(.042, .42)
    box(g, rand.pick([0x495336, 0x596535, 0x8c8450]), x, h * .38, z, .023, h, .021).rotation.z = rand.range(-.68, .68)
  }
  for (const x of [-4, 5.6]) {
    cyl(g, steel, x, 3.3, 10.8, .075, 6.6)
    bar(g, steel, [x, 6.56, 10.8], [x, 6.75, 9.35], .052)
    box(g, white, x, 6.68, 9.31, .54, .12, .92)
    lanterns(g, [[x, 6.59, 9.31]], 2)
    const pool = new T.PointLight(0xffa74a, 18, 12, 1.52)
    pool.position.set(x, 6.45, 9.31)
    g.add(pool)
  }
  for (let i = -3; i <= 3; i++) {
    const x = i * 2 - .18
    cyl(g, steel, x, 1.3, 0, .051, 2.6)
    for (const y of [.14, 1.15, 2.27, 2.6]) cyl(g, dark, x, y, 0, .064, .052)
    bar(g, steel, [x, 2.55, 0], [x, 2.91, .26], .036)
  }
  for (let i = 0; i < 3; i++) bar(g, 0x544e42, [-7, 2.58 + i * .15, .12 * i], [7, 2.58 + i * .15, .12 * i], .012)
  // Two ranks of wires. Shorten the broken ones one diamond at a time,
  // then curl their ends back away from the reporter's path.
  for (let j = 0; j < 20; j++) {
    const y = j * .126
    for (let i = -36; i < 37; i++) {
      const x = i * .089
      const broken = j < 17 && x > -.1 && x < 1.57
      if (broken && x > .03 && x < 1.4) continue
      const dx = (i + j) % 2 ? .089 : -.089
      const a = broken ? rand.range(-.16, .15) : 0
      bar(g, 0x858579, [x, y, 0], [x + dx, y + .126, a], .006)
      if (!broken) bar(g, 0x77796e, [x, y, .006], [x - dx, y + .126, .006], .006)
    }
  }
  // Enamel warning plate on the last post beside the gap.
  box(g, steel, 1.82, 1.32, -.073, .49, .274, .022)
  panel(g, 1.82, 1.32, -.086, .474, .258, c => {
    c.fillStyle = '#881c18'
    c.fillRect(0, 0, 1024, 640)
    c.fillStyle = '#ffefc9'
    c.font = 'bold 168px Rubik'
    c.textAlign = 'center'
    c.fillText('TILLTRÄDE', 512, 275, 890)
    c.fillText('FÖRBJUDET', 512, 499, 890)
  }, Math.PI)
  for (const x of [1.617, 2.023]) for (const y of [1.216, 1.424]) round(g, dark, x, y, -.089, .014)
}

export function evidence(stage, photos) {
  const board = stage(), prints = {}, paths = []
  for (const [name, map] of Object.entries(photos)) {
    const print = prints[name] = group(board)
    const photo = new T.Mesh(new T.PlaneGeometry(16, 9), new T.MeshBasicMaterial({ map }))
    print.add(photo)
    box(print, 0xfff1ce, 0, 0, -.07, 16.65, 9.7, .1)
  }
  slab(board, surfaceMat(0x543a2e, 'cork', 4), 0, 0, -.31, 38, 22, .19)
  for (const side of [-1, 1]) {
    const paper = group(board, 0, 0, -.058 + side * .008)
    paper.rotation.z = .045 * side
    box(paper, 0xc3ac84, 0, 0, -.068, 16.56, 9.55, .021)
    for (const up of [-1, 1]) {
      const x = 7.79 * side, y = 4.35 * up
      box(board, 0xfbe9c2, x, y, .013, 1.16, .37, .014).rotation.z = -.68 * side * up
      drum(board, steel, x, y, .072, .029, .15, 'z')
      oval(board, 0x8f241d, x, y, .193, .115)
    }
  }
  const network = group(board, 0, 0, .1)
  const gold = new T.MeshBasicMaterial({ color: new T.Color(3, 1.4, .18) })
  // Borgå simhall on the 16 × 9 city print: the blue roof east of the river.
  const hall = new T.Vector3(1.85, -.95, 0)
  const brass = finish(0xd29942, .24, .65)
  const dots = new T.SphereGeometry(.062, 14, 8)
  for (const r of [.166, .28, .42]) hoop(network, brass, hall.x, hall.y, -.03, r, .024)
  // The first two favours lead to the hall. Pins on the rest of the board light up behind them.
  const city = [-3.6, .75], bank = [.82, 2.45]
  const labels = [['Borgå stad', ...city, 3.1], ['Banken', ...bank, 2.45], ['Borgå simhall', hall.x, hall.y, 3.9]]
    .map(([text, x, y, width]) => sign(network, text, x, y + .63, 1.14, width, .69, 0, '#241817', '#ffe3a2'))
  for (let i = 0; i < 22; i++) {
    const [x, y] = i === 0 ? city : i === 1 ? bank : [Math.sin(i * 42) * 6.4, Math.cos(i * 15) * 3.4]
    const path = new T.QuadraticBezierCurve3(new T.Vector3(x, y, 0), new T.Vector3(x * .4, y + 1, 1.6), hall)
    const tube = new T.Mesh(new T.TubeGeometry(path, 40, .019, 6), gold)
    network.add(tube)
    const lamp = lanterns(network, [[x, y, 0]], i < 2 ? .77 : .26)
    drum(network, brass, x, y, -.015, .104, .16, 'z')
    drum(network, dark, x, y, .067, .055, .02, 'z')
    const pulse = new T.Mesh(dots, gold)
    network.add(pulse)
    paths.push({ tube, pulse, path, lamp })
  }
  const hub = lanterns(network, [hall.toArray()], 1.2)

  const fence = stage()
  perimeter(fence)
  const reporter = player(fence, 0, 'summer', { glasses: true })
  return ({ view, name, p, u }) => {
    if (name === 'fence') {
      const walk = u, z = 1.95 - walk * 1.4
      // The arms swing from the shoulder within reach, so the elbows never lock. The palms keep to his sides.
      const stride = Math.sin(walk * 7.7), arms = [-1, 1].map(s => {
        const a = -.42 * stride * s, reach = .545 - .025 * Math.max(0, Math.sin(a))
        return { hand: [s * .232, .423 - reach * Math.cos(a), reach * Math.sin(a) + .03], wrist: [Math.PI - a - .16, 0, 0] }
      })
      reporter.pose(walk, {
        at: [.77, .97, z], turn: Math.PI, stride, hands: arms.map(a => a.hand), wrists: arms.map(a => a.wrist),
        lean: .1, yaw: -.78 * Math.sin(walk * 1.5), pitch: -.06,
      })
      // Track him from inside the fence, looking back through the gap.
      const x = 1.38 - .34 * ease((walk - .92) / 1.88)
      return view(fence, [x, 1.73, -3.8], [.77, 1.27, z], 31, { light: .46, gold: .61, sunDir: [.73, .45, -.45], haze: .026, roll: -.06,
        shadowRange: 12, focus: 1 / (3.8 + z), iris: 6, exposure: 1.16 })
    }
    const file = name === 'surveillance' || name === 'car'
    const key = name === 'car' ? 'supra-e18' : name === 'refinery' ? 'raffinaderi-topp'
      : name === 'network' || name === 'future' ? 'future' : 'garden'
    for (const [id, print] of Object.entries(prints)) print.visible = key === id
    network.visible = key === 'future'
    if (network.visible) {
      const reprise = name === 'future'
      labels.forEach((label, i) => {
        label.visible = !reprise && u >= i * .5 && u < 4
        label.material.opacity = ease((u - i * .5) * 6) * ease((4 - u) * 2)
      })
      hub.visible = reprise || u >= 1
      paths.forEach(({ tube, pulse, path, lamp }, i) => {
        const start = reprise ? i * .04 : i < 2 ? i * .5 : 1.85 + i * .07
        const q = ease((u - start) / (reprise ? 1 : 1.55))
        lamp.visible = u >= start
        tube.geometry.setDrawRange(0, 36 * Math.ceil(40 * q))
        pulse.visible = q > 0 && q < 1
        path.getPointAt(q, pulse.position)
      })
      if (!reprise) {
        // Follow the city's wire into the hub, then cut to the golden pipes below.
        const dive = ease((u - 3.9) / 2.1)
        const point = paths[0].path.getPointAt(.44 + dive * .56)
        const target = mix([0, .35, .22], [point.x, point.y, point.z + .1], dive)
        const eye = mix([-3 + p * 4, 2.1 - p, 14 - 3 * p], [hall.x, hall.y, 2], dive)
        return view(board, eye, target, 40, { sky: false, roll: -.06 + .09 * p })
      }
    }
    const z = file ? 15 - u * .75 : 13.6 - p * 2.9
    view(board, [.45 * (p - .5), -.38, z], [0, 0, 0], 40, { sky: false, roll: file ? key === 'garden' ? .062 : -.074 : 0 })
  }
}
