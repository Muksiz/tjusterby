// The closing title as a place: "Tjusterby Tycoon" in letters as tall as a block of flats on a ridge over the village, on a
// summer morning. The opening's small town sign, grown out of all proportion. The camera rises from a garden over the roofs
// and a hay meadow while the letters are raised one by one, then the red word lights its bulbs. For reel.js, built from the
// trailer's village (trailer/art/hamlet.js). The letters are traced from the film's own fonts, which main.js loads first.
import { T, PI, node, put, form, rod, drum, finish, oak, instances, bitmap, range, rng, mist, shot, surface, sin } from '../../trailer/art/workshop.js'
import { sceneFor, vapor, birch, pine } from '../../trailer/art/weather.js'
import { mood } from '../../trailer/art/dream.js'
import { hamlet } from '../../trailer/art/hamlet.js'
import { dress } from '../../trailer/dressing/index.js'
import { ground, spruceGeometry, conifer } from '../../trailer/art/trees.js'
import { cottage } from '../../trailer/art/town.js'
import { flock, hayBale, fence } from '../../trailer/art/kit.js'
import { cow } from '../../trailer/art/cow.js'
import { noise2 } from '../../intro/lib/rand.js'
import { createBensa } from '../../bensas-day/bensa.js'
import { cuts } from './edit.js'

const clamp = x => Math.min(1, Math.max(0, x))
const ease = x => clamp(x) ** 2 * (3 - 2 * clamp(x))
const mix = (a, b, k) => a + (b - a) * k

// ---------- the time line, in seconds from the cut ----------
// (*Tycoon* lights on the third beat)
export const LETTERS = 9, FIRST_LETTER = .12, LETTER_STEP = .085, RAISE = .42, SCRIPT_AT = 1.38
const TITLES = cuts.find(c => c.name === 'titles'), LENGTH = TITLES.end - TITLES.start
// How far up a letter is, 0 lying to 1 standing: swung up, a little past, and back to rest.
const raised = a => {
  const k = clamp(a / RAISE)
  return k < 1 ? k * k * (2.2 - 1.2 * k) : 1 + .05 * Math.exp(-7 * (a - RAISE)) * sin(17 * (a - RAISE))
}

// ---------- letters from a font ----------
const EM = 220, PAD = 40
// One letter as shapes, one unit an em, its baseline at y = 0: the edge of its picture followed square by square.
function trace(char, font) {
  const g = document.createElement('canvas').getContext('2d', { willReadFrequently: true })
  g.font = font.replace('EM', EM)
  const advance = g.measureText(char).width, W = Math.ceil(advance) + 4 * PAD, H = EM * 2, base = EM * 1.3
  g.canvas.width = W
  g.canvas.height = H
  g.font = font.replace('EM', EM)
  g.fillText(char, 2 * PAD, base)
  const { data } = g.getImageData(0, 0, W, H), at = (x, y) => data[4 * (y * W + x) + 3] / 255 - .5
  const next = new Map(), key = p => p[0].toFixed(3) + ',' + p[1].toFixed(3)
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) {
    const c = [[x, y], [x + 1, y], [x + 1, y + 1], [x, y + 1]], v = c.map(p => at(...p)), ins = [], outs = []
    for (let i = 0; i < 4; i++) {
      const j = (i + 1) % 4
      if (v[i] > 0 === v[j] > 0) continue
      const k = v[i] / (v[i] - v[j]), p = [c[i][0] + k * (c[j][0] - c[i][0]), c[i][1] + k * (c[j][1] - c[i][1])]
      ;(v[i] > 0 ? outs : ins).push(p)
    }
    // (two in a square where strokes touch corner to corner: either pairing will do)
    outs.forEach((p, i) => next.set(key(p), [p, ins[i]]))
  }
  const loops = []
  while (next.size) {
    const loop = []
    let k = next.keys().next().value
    while (next.has(k)) { const [p, q] = next.get(k); next.delete(k); loop.push(new T.Vector2((p[0] - 2 * PAD) / EM, (base - p[1]) / EM)); k = key(q) }
    if (loop.length > 12) loops.push(simplify(loop, .0022))
  }
  const area = T.ShapeUtils.area, outer = Math.sign(area(loops.reduce((a, b) => Math.abs(area(a)) > Math.abs(area(b)) ? a : b)))
  const shapes = loops.filter(l => Math.sign(area(l)) === outer).map(l => new T.Shape(l))
  for (const hole of loops.filter(l => Math.sign(area(l)) !== outer)) {
    const home = shapes.find(s => inside(hole[0], s.getPoints())) ?? shapes[0]
    home.holes.push(new T.Path(hole))
  }
  return { shapes, loops, advance: advance / EM }
}
function inside(p, loop) {
  let odd = false
  for (let i = 0, j = loop.length - 1; i < loop.length; j = i++) {
    const a = loop[i], b = loop[j]
    if (a.y > p.y !== b.y > p.y && p.x < (b.x - a.x) * (p.y - a.y) / (b.y - a.y) + a.x) odd = !odd
  }
  return odd
}
// Douglas and Peucker's, on a closed line
function simplify(loop, most) {
  const cut = (a, b) => {
    let far = 0, at = 0
    const p = loop[a], q = loop[b % loop.length], n = Math.hypot(q.x - p.x, q.y - p.y) || 1
    for (let i = a + 1; i < b; i++) {
      const o = loop[i], d = Math.abs((q.x - p.x) * (o.y - p.y) - (q.y - p.y) * (o.x - p.x)) / n
      if (d > far) { far = d; at = i }
    }
    return far > most ? [...cut(a, at), ...cut(at, b)] : [p]
  }
  const half = loop.length >> 1
  return [...cut(0, half), ...cut(half, loop.length)]
}

// ---------- the ridge ----------
const RIDGE = -138, SCRIPT_Z = -106.5
function height(x, z) {
  const up = ease((-89 - z) / 40), back = 1 - .7 * ease((-156 - z) / 70), side = Math.exp(-((x / 135) ** 2))
  return up * back * (5 + 25 * side + 2.4 * noise2(x * .021 + 4, z * .03, 5) + .8 * noise2(x * .09, z * .09, 8)) - .06
}
// The clearing the sign stands in, felled for it, with a ragged edge.
const clearing = (x, z) => z > -149 && Math.abs(x) < 50 + 34 * ease((-91 - z) / 15) + 9 * noise2(z * .11, 3, 2) + 5 * sin(x + z)

// The gravel track's middle, in a long bend from the village over the meadow and up.
const trackAt = z => -34 + 17 * sin((z + 88) * (z < -88 ? .062 : .045)) * (z < -88 ? 1 : 1.38)

function hill(p) {
  const land = ground(0x4d6129, 0x74843d, 0x9a8a50)
  form(p, surface(220, 120, (u, v) => {
    const x = mix(-330, 330, u), z = mix(-300, -86, v)
    return [x, height(x, z), z]
  }), land)
  const rand = rng(27), spots = []
  while (spots.length < 2700) {
    const x = rand() * 560 - 280, z = -91 - rand() * 125
    // (thinner at the foot, where the meadow runs into the forest)
    if (clearing(x, z) || z > -97 && rand() < .7) continue
    spots.push([x, z, (7 + 8 * rand() ** 1.4) * (z > -112 && Math.abs(x) < 95 ? .7 : 1)])
  }
  for (let k = 0; k < 3; k++) {
    const some = spots.filter((_, i) => i % 3 === k)
    instances(p, spruceGeometry([2, 5, 9][k]), conifer, some.length, (o, i) => {
      const [x, z, h] = some[i]
      o.position.set(x, height(x, z) - .2, z)
      o.scale.set(h * .95, h, h * .95)
      o.rotation.y = i * 2.4
      const b = .85 + .6 * rand()
      return new T.Color(b * 1.06, b, b * .85)
    })
  }
  // blue ridges behind, one after another into the haze
  for (const [z, high, seed] of [[-330, 27, 3], [-430, 44, 7]]) {
    const top = x => high * (.62 + .5 * noise2(x * .0075 + seed, seed, seed))
    form(p, surface(160, 1, (u, v) => { const x = mix(-520, 520, u); return [x, v ? -2 : top(x), z + 8 * v] }), finish(0x24371f, 1)).castShadow = false
    instances(p, spruceGeometry(seed), conifer, 900, o => {
      const x = rand() * 1000 - 500
      o.position.set(x, top(x) - 2 - 14 * rand() ** 2, z + 3)
      o.scale.setScalar(9 + 7 * rand())
      o.rotation.y = 6 * rand()
    }).castShadow = false
  }
  // what the felling left: stumps and stones, and what has come up since: grass, juniper and drifts of fireweed
  // (`patch` gathers them: the higher, the fewer places they grow in)
  const free = (n, patch, seed) => {
    const out = []
    while (out.length < n) {
      const x = rand() * 172 - 86, z = -89 - rand() * 60
      if (clearing(x, z) && noise2(x * .06 + seed, z * .09, seed) > patch && Math.abs(x - trackAt(z)) > 2.4) out.push([x, height(x, z), z])
    }
    return out
  }
  const stumps = free(130, .1, 3).map(q => [...q, .3 + .25 * rand()])
  const stand = (o, [x, y, z], up = 0) => o.position.set(x, y + up, z)
  instances(p, new T.CylinderGeometry(.85, 1.15, 1, 12), finish(0x4d4136, .95), stumps.length, (o, i) => {
    stand(o, stumps[i], .1)
    o.scale.set(stumps[i][3], .7, stumps[i][3])
  })
  instances(p, new T.CylinderGeometry(.85, .85, .04, 12), finish(0xcfae7c, .9), stumps.length, (o, i) => {
    stand(o, stumps[i], .46)
    o.scale.set(stumps[i][3], 1, stumps[i][3])
  })
  const rocks = free(70, .15, 9)
  instances(p, new T.IcosahedronGeometry(1, 1), finish(0x85827a, .95, 0, { flatShading: true }), rocks.length, (o, i) => {
    stand(o, rocks[i])
    const k = .35 + 1.3 * rand() ** 3
    o.scale.set(k * 1.4, k * .8, k)
    o.rotation.set(rand(), 6 * rand(), rand())
  })
  const junipers = free(2600, .16, 5), clump = i => junipers[i - i % 9]
  instances(p, new T.IcosahedronGeometry(1, 1), finish(0x3c5626, 1, 0, { flatShading: true }), junipers.length, (o, i) => {
    const [x, , z] = clump(i), dx = x + 1.6 * (rand() - .5), dz = z + 1.6 * (rand() - .5), k = .18 + .4 * rand()
    o.position.set(dx, height(dx, dz) + k * rand(), dz)
    o.scale.set(k, k * 1.5, k)
    o.rotation.set(6 * rand(), 6 * rand(), 0)
    return new T.Color().setScalar(.65 + .8 * rand())
  })
  const blade = new T.ConeGeometry(.12, 1, 3).translate(0, .5, 0), grass = free(26000, -1, 1)
  instances(p, blade, finish(0xffffff, 1), grass.length, (o, i) => {
    stand(o, grass[i], -.05)
    o.scale.setScalar(.4 + .9 * rand())
    o.rotation.set(.7 * (rand() - .5), 6 * rand(), .7 * (rand() - .5))
    return new T.Color().setHSL(.19 + .07 * rand(), .45, .15 + .14 * rand())
  }).castShadow = false
  const weed = free(3800, .28, 12)
  instances(p, new T.ConeGeometry(.17, 1.3, 5).translate(0, .9, 0), finish(0xffffff, 1), weed.length, (o, i) => {
    stand(o, weed[i])
    o.scale.setScalar(.6 + .7 * rand())
    o.rotation.z = .3 * (rand() - .5)
    return new T.Color().setHSL(.87 + .04 * rand(), .55, .42 + .16 * rand())
  }).castShadow = false
  // the track the letters came up by
  form(p, surface(6, 160, (u, v) => {
    const z = mix(-146, -26, v), x = trackAt(z) + 3.4 * (u - .5)
    return [x, Math.max(0, height(x, z)) + .1, z]
  }), ground(0x8a785f, 0xa39074, 0x74704a, 2.2))
  const pile = node(p, 44, height(44, -96), -96)
  pile.rotation.y = .3
  for (let row = 0; row < 5; row++) for (let i = 0; i < 9 - row; i++) {
    drum(pile, oak, 0, .45 + .72 * row, (i + row / 2 - 4) * .84, .42, 9, 'x')
    for (const e of [-1, 1]) drum(pile, 0xe2bd85, 4.51 * e, .45 + .72 * row, (i + row / 2 - 4) * .84, .38, .02, 'x')
  }
}

// The hay meadow between the village and the ridge: mown in swathes, with bales, a hay barn, tall grass and flowers at its edges.
function meadow(p) {
  const rand = rng(61), wide = 62, near = -33, far = -88
  const mown = ground(0x7f8a3e, 0xa3a452, 0xb5a45c)
  range(11, i => {
    const z = mix(near - 3, far + 4, i / 10), swathe = surface(90, 2, (u, v) => {
      const x = mix(-wide, wide, u) * (1 - .12 * sin(i * 1.7) ** 2)
      return [x, .03 + .004 * (i % 2), z + 2.1 * (.5 - v) + 1.6 * sin(x * .045 + .4)]
    })
    form(p, swathe, mown).castShadow = false
  })
  const free = (n, keep) => {
    const out = []
    while (out.length < n) {
      const x = (rand() - .5) * 2.3 * wide, z = mix(near + 4, far - 2, rand())
      if (Math.abs(x - trackAt(z)) > 2.2 && keep(x, z)) out.push([x, z])
    }
    return out
  }
  const patchy = (x, z) => noise2(x * .07 + 9, z * .1, 4) > .08
  const grass = free(26000, (x, z) => rand() < .3 || patchy(x, z))
  instances(p, new T.ConeGeometry(.09, 1, 3).translate(0, .5, 0), finish(0xffffff, 1), grass.length, (o, i) => {
    o.position.set(grass[i][0], -.02, grass[i][1])
    o.scale.setScalar(.25 + .6 * rand())
    o.rotation.set(.7 * (rand() - .5), 6 * rand(), .7 * (rand() - .5))
    return new T.Color().setHSL(.17 + .08 * rand(), .45, .16 + .15 * rand())
  }).castShadow = false
  const flowers = free(4200, patchy), tints = [0xf4efe2, 0xe9bd35, 0xf4efe2, 0x7d74c4]
  instances(p, new T.IcosahedronGeometry(.11, 0), finish(0xffffff, 1), flowers.length, (o, i) => {
    o.position.set(flowers[i][0], .35 + .3 * rand(), flowers[i][1])
    return new T.Color(tints[Math.floor(4 * rand())])
  }).castShadow = false
  for (const [x, z] of [[-6, -47], [9, -58], [27, -50], [-1, -72], [21, -77], [42, -66], [-40, -52], [-47, -76], [51, -80], [12, -41]]) hayBale(p, x, z, 6 * rand()).scale.setScalar(1.6)
  const barn = cottage(p, 46, -52, false, true)
  barn.rotation.y = -.5
}

// ---------- the letters ----------
// Sheet metal painted by hand: panels with seams, rivets and rain below them.
function sheet(color, seed) {
  const map = bitmap(512, 512, (g, w, h) => {
    const rand = rng(seed)
    g.fillStyle = '#fff'
    g.fillRect(0, 0, w, h)
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      g.fillStyle = `rgba(70,62,50,${(.02 + .08 * rand()).toFixed(3)})`
      g.fillRect(x * 128, y * 128, 128, 128)
      g.fillStyle = 'rgba(60,52,44,.4)'
      g.fillRect(x * 128, y * 128, 128, 2)
      g.fillRect(x * 128, y * 128, 2, 128)
      for (let i = 0; i < 8; i++) { g.fillRect(x * 128 + 8 + i * 16, y * 128 + 6, 2, 2); g.fillRect(x * 128 + 6, y * 128 + 8 + i * 16, 2, 2) }
      for (let i = 0; i < 5; i++) {
        const long = 20 + 80 * rand(), at = x * 128 + 128 * rand(), run = g.createLinearGradient(0, y * 128, 0, y * 128 + long)
        run.addColorStop(0, 'rgba(120,84,52,.2)')
        run.addColorStop(1, 'rgba(120,84,52,0)')
        g.fillStyle = run
        g.fillRect(at, y * 128 + 2, 2 + 3 * rand(), long)
      }
    }
  })
  map.wrapS = map.wrapT = T.RepeatWrapping
  map.repeat.set(1.7, 1.7)
  return finish(color, .62, .04, { map, bumpMap: map, bumpScale: .4 })
}

function word(p, text, font, { size, squeeze = 1, middle, z, lift, depth, paint, at, step, bulbs }) {
  const side = finish(paint.edge, .75), front = sheet(paint.face, text.length), steel = finish(0x5b6266, .55, .5)
  const glyphs = [...text].map(c => trace(c, font)), width = glyphs.reduce((w, g) => w + g.advance, 0) * size * squeeze
  // (one level for the whole word, with each letter a little off it)
  const level = range(9, i => height(middle + (i / 8 - .5) * width, z)).reduce((a, b) => Math.max(a, b)) + lift
  let x = middle - width / 2
  return glyphs.map((glyph, i) => {
    const wide = glyph.advance * size * squeeze, mid = x + wide / 2, foot = height(mid, z), off = .45 * sin(i * 2.7 + 1)
    const hinge = node(p, mid, foot, z), base = level - foot + off
    const box = new T.Box2().setFromPoints(glyph.loops.flat())
    const body = new T.ExtrudeGeometry(glyph.shapes, { depth: 1, bevelEnabled: false, curveSegments: 1 })
    const letter = form(hinge, body, front, -wide / 2, base, 0)
    letter.material = [front, side]
    letter.scale.set(size * squeeze, size, depth)
    letter.rotation.z = .012 * sin(i * 4.1)
    // the scaffold behind it: legs down to the ground, cross-braces and stays
    const top = base + box.max.y * size * .92, l = (box.min.x * squeeze * size) - wide / 2 + .9, r = (box.max.x * squeeze * size) - wide / 2 - .9
    const legs = r - l > 9 ? 3 : 2, leg = k => mix(l, r, k / (legs - 1)), bays = Math.max(2, Math.round(top / 4.4))
    for (let k = 0; k < legs; k++) {
      rod(hinge, steel, .15, [leg(k), -2, -.4], [leg(k), top, -.4])
      rod(hinge, steel, .11, [leg(k), -3, -6.5], [leg(k), top * .8, -.5])
    }
    for (let b = 0; b < bays; b++) {
      const y = top * b / bays, y1 = top * (b + 1) / bays
      rod(hinge, steel, .09, [l, y1, -.45], [r, y1, -.45])
      for (let k = 0; k + 1 < legs; k++) {
        rod(hinge, steel, .07, [leg(k), y, -.45], [leg(k + 1), y1, -.45])
        rod(hinge, steel, .07, [leg(k + 1), y, -.45], [leg(k), y1, -.45])
      }
    }
    let lamps
    if (bulbs) {
      const spots = glyph.loops.flatMap(loop => {
        const line = new T.CatmullRomCurve3(loop.map(q => new T.Vector3(q.x * size * squeeze - wide / 2, base + q.y * size, depth + .12)), true, 'catmullrom', 0)
        return line.getSpacedPoints(Math.round(line.getLength() / bulbs))
      })
      lamps = new T.MeshBasicMaterial({ color: 0xffffff })
      instances(hinge, new T.SphereGeometry(.17, 10, 8), lamps, spots.length, (o, k) => { o.position.copy(spots[k]) }).castShadow = false
    }
    const out = { hinge, letter, box, wide, base, size, squeeze, at: at + step * i, lamps, x: mid, foot, z }
    x += wide
    return out
  })
}

export function summerSign() {
  const env = sceneFor('titles'), p = env.set('clear', 'field', 120, 470)
  env.far = 1100
  env.dry = true
  mood(env, 'golden', .0021)
  // Early sun low over the left shoulder: it lights the letters' faces and draws long shadows over the slope.
  const sun = new T.Vector3(-.8, .46, .56).normalize(), U = env.sky.uniforms
  U.uSun.value.copy(sun)
  U.uZenith.value.setHex(0x2a80d0)
  U.uHorizon.value.setHex(0xdce6ea)
  U.uSunward.value.setHex(0xffe9cb)
  U.uOvercast.value.setHex(0xf2d9cb)
  U.uClouds.value = .47
  U.uCrisp.value = .72
  U.uExposure.value = 1.06
  env.scene.fog.color.setHex(0xd2d6d6)
  env.key.color.setHex(0xffd3a0)
  env.key.intensity = 3.7
  env.key.target.position.set(0, 10, -70)
  env.key.position.copy(sun).multiplyScalar(220).add(env.key.target.position)
  env.key.shadow.mapSize.set(8192, 8192)
  Object.assign(env.key.shadow.camera, { near: 10, far: 480 })
  env.key.shadow.normalBias = .06

  const live = hamlet(env, p)
  dress(env, 'homestead')
  // (the village's birches are on the turn in the trailer: here it is high summer)
  const leaf = new T.Color()
  p.traverse(o => {
    if (!o.isInstancedMesh || o.count !== 620) return
    for (let i = 0; i < o.count; i++) { o.getColorAt(i, leaf); leaf.r = Math.min(leaf.r, leaf.g * .62); o.setColorAt(i, leaf) }
  })
  hill(p)
  for (const [x, z, h] of [[-58, -94, 11], [-49, -97, 9], [47, -95, 12], [66, -96, 10], [-74, -92, 12], [32, -92, 8]]) birch(p, x, z, h, { color: [.09, .24, .06], vary: .03 }).position.y = height(x, z)
  for (const [x, z, h] of [[-66, -108, 15], [69, -118, 16], [-70, -124, 14]]) pine(p, x, z, h).position.y = height(x, z)
  meadow(p)
  // cows and bales on the slope under the sign
  for (const [x, z, a, i] of [[-12, -98, .7, 1], [-5, -101, 2.1, 2], [-16, -104, -.6, 3], [2, -97, 1.4, 1], [26, -96, -1.9, 2]]) {
    const animal = node(p, x, height(x, z), z)
    animal.rotation.y = a
    animal.scale.setScalar(1.35)
    cow(animal, i)
  }
  for (const [x, z, a] of [[11, -95, .4], [16, -99, 1.3], [31, -100, .2], [-42, -98, .8]]) hayBale(p, x, z, a, height(x, z)).scale.setScalar(1.7)
  const barn = cottage(p, -47, -97, false, true)
  barn?.position.setY(height(-47, -97))
  fence(p, [-60, -91], [60, -91], { h: 1.2, step: 3 })

  const letters = word(p, 'Tjusterby', '400 EMpx "Alfa Slab One"', {
    size: 30, squeeze: .8, middle: -2, z: RIDGE, lift: 7.5, depth: 1.8, at: FIRST_LETTER, step: LETTER_STEP, paint: { face: 0xfffaf0, edge: 0xa9a294 },
  })
  const script = word(p, 'Tycoon', '700 EMpx Caveat', {
    size: 27, middle: 34, z: SCRIPT_Z, lift: 1.5, depth: .9, at: SCRIPT_AT - RAISE, step: .035, paint: { face: 0xe0301e, edge: 0x7a1c14 }, bulbs: 1.15,
  })
  // Bensa asleep on the y, much too large to be true and still easy to miss.
  const y = letters.at(-1), bensa = createBensa()
  bensa.pose({ mode: 'sleep', leftEye: 0, rightEye: 0 })
  put(y.letter.parent, bensa.root, (y.box.min.x + .15) * y.size * y.squeeze - y.wide / 2, y.base + y.box.max.y * y.size - .1, .9)
  bensa.root.scale.setScalar(5.5)

  // morning mist on the meadow and along the forest's foot, smoke from two chimneys, gulls the letters have put to flight
  const wisps = range(16, i => mist(p, 0xf6f1ea, -80 + 10.5 * i, .9 + .5 * sin(i * 5), -82 + 13 * sin(i * 2.3), 34 + 9 * sin(i * 3), 3.2 + sin(i * 7), .17 + .05 * sin(i * 4)))
  for (const [x, z, w] of [[-120, -100, 90], [125, -104, 100], [-150, -150, 120], [160, -160, 120], [0, -230, 260]]) mist(p, 0xffe9d2, x, height(x, z) + 7, z, w, 15, .3)
  vapor(env, [-14.4, 9.2, -15.5], 5, 0xf0e6dc, .05)
  vapor(env, [19.3, 9.2, -16.5], 5, 0xf0e6dc, .05)
  env.tick.push(flock(p, [0, 52, -112], 22, { radius: 46, size: 2.1, speed: .5 }), flock(p, [-6, 24, -20], 6, { radius: 15, size: .55, speed: .6 }))

  // earth and needles thrown up where a letter comes to stand
  const all = [...letters, ...script], glow = new T.Color(0xffd890), dead = new T.Color(0x6b4a35)
  let now = 0
  const puffs = all.flatMap(l => range(5, i => ({ l, i, sprite: mist(p, 0x8f7a56, 0, 0, 0, 1, 1, 0) })))
  const dust = () => {
    for (const { l, i, sprite } of puffs) {
      const a = (now - l.at - RAISE * .9 - .03 * i) / 1.3, on = a > 0 && a < 1
      sprite.visible = on
      if (!on) continue
      const open = 1 - (1 - a) ** 3, size = (4 + i % 3) * (.5 + open)
      sprite.position.set(l.x + (i / 4 - .5) * l.wide * (.8 + .7 * open), l.foot + 1 + (1.5 + i % 2) * open, l.z + 3 + open)
      sprite.scale.set(size * 1.5, size, 1)
      sprite.material.opacity = .26 * Math.min(1, a * 10) * (1 - a) ** 1.5
    }
  }
  env.animate = (cam, u, t) => {
    const s = now = u * LENGTH
    live(t)
    for (const l of all) {
      l.hinge.rotation.x = -PI / 2 * .98 * (1 - raised(s - l.at))
      l.hinge.visible = s > l.at
    }
    script.forEach((l, i) => {
      const a = s - SCRIPT_AT - .05 * i, on = a < 0 ? 0 : a < .05 ? 1 : a < .1 ? .2 : 1
      l.lamps.color.copy(dead).lerp(glow, on).multiplyScalar(1 + on * (1.1 + .25 * sin(9 * s - i)))
    })
    dust()
    wisps.forEach((w, i) => { w.position.x = -80 + 10.5 * i + (.5 + .2 * sin(i)) * s })
    // Up out of the garden, over the roofs, and slower and slower towards the sign.
    const k = 1 - (1 - clamp(s / 2.1)) ** 3, drift = s / LENGTH
    shot(cam,
      [mix(-3, 0, k) + 1.5 * drift, mix(2.4, 22, k) + 1.5 * drift, mix(11, 47, k) - 7 * drift],
      [mix(-5, 3, k), mix(12, 16.5, k), -125], mix(50, 40, k), .03 * (1 - k))
  }
  return env
}
