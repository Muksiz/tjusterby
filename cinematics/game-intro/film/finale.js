// The closing title as a thing in the film: "Tjusterby Tycoon" in lit letters on a gantry over the E18, under northern
// lights. e18.js drives the Supra beneath it. The letters are traced from the film's own fonts, so main.js loads those first.
import { T, PI, node, slab, rod, finish, mist, motes, bitmap, range, sin, cos, light } from '../../trailer/art/workshop.js'

const clamp = x => Math.min(1, Math.max(0, x))
const ease = x => clamp(x) ** 2 * (3 - 2 * clamp(x))

// ---------- the time line, in seconds from the cut ----------
export const LETTERS = 9, FIRST_LETTER = .35, LETTER_STEP = .13, SCRIPT_AT = 1.68, SUPRA_SPEED = 52
const FAST = 46, SLOW = 5, BRAKE_AT = .2, BRAKE = 1.9
// how far the camera has driven: with the Supra at first, then falling back to a drift before the sign
export function cameraRun(s) {
  const k = clamp((s - BRAKE_AT) / BRAKE)
  return SLOW * s + (FAST - SLOW) * (Math.min(s, BRAKE_AT) + BRAKE * (k - k ** 3 + k ** 4 / 2))
}
// A tube catches, drops out twice and stays.
const strike = a => a < 0 ? 0 : a < .05 ? 1 : a < .1 ? .1 : a < .15 ? .85 : a < .2 ? .25 : 1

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

// Aurora, a sunset and a spruce forest, seen through the letters. It slides past as the camera moves.
const window_ = () => {
  const map = bitmap(1024, 256, (g, w, h) => {
    const sky = g.createLinearGradient(0, 0, 0, h)
    for (const [k, c] of [[0, '#4ff0c4'], [.3, '#ffe69e'], [.62, '#ff8a70'], [1, '#a03a78']]) sky.addColorStop(k, c)
    g.fillStyle = sky
    g.fillRect(0, 0, w, h)
    g.fillStyle = '#1b1430'
    for (let i = 0; i < 32; i++) {
      const x = i * 32 + 16, tall = 34 + (i * 37 % 41)
      for (const [y, half] of [[0, 15], [.3, 12], [.58, 8]]) {
        g.beginPath()
        g.moveTo(x - half, h - tall * y)
        g.lineTo(x, h - tall * (y + .44))
        g.lineTo(x + half, h - tall * y)
        g.fill()
      }
    }
  })
  map.wrapS = T.RepeatWrapping
  return map
}

// The sign faces -X. Returns { group, update(s) } with the middle of the sign over group's origin.
export function titleSign(scene, parent, x) {
  const group = node(parent, x, 0, -1.6)
  group.rotation.y = -PI / 2
  const steel = finish(0x39435c, .5, .5), dark = finish(0x20273c, .6, .3)
  const glow = (color, extra) => new T.MeshBasicMaterial({ color, fog: false, ...extra })
  const lamps = []
  function word(text, font, { size, squeeze = 1, y, left, depth, rims, face, start, step }) {
    const glyphs = [...text].map(c => trace(c, font)), width = glyphs.reduce((w, g) => w + g.advance, 0) * size * squeeze
    let at = left ?? -width / 2
    glyphs.forEach((glyph, i) => {
      const letter = node(group, at, y, 0), mid = at + glyph.advance * size * squeeze / 2
      letter.scale.set(size * squeeze, size, 1)
      const front = glow(0xffffff, face), rim = glow(0xffffff)
      const body = new T.ExtrudeGeometry(glyph.shapes, { depth, bevelEnabled: false, curveSegments: 1 })
      if (face) {
        // (the picture runs on from letter to letter)
        const uv = body.attributes.uv, p = body.attributes.position
        for (let k = 0; k < uv.count; k++) uv.setXY(k, (at + p.getX(k) * size * squeeze) / 24, .16 + p.getY(k) * 1.02)
      }
      letter.add(new T.Mesh(body, [front, dark]))
      // neon round every edge, thick as an arm
      for (const loop of glyph.loops) {
        const line = new T.CatmullRomCurve3(loop.map(p => new T.Vector3(p.x * size * squeeze, p.y * size, depth + .06)), true, 'catmullrom', 0)
        const tube = new T.Mesh(new T.TubeGeometry(line, loop.length * 4, rims.thick, 6, true), rim)
        tube.position.set(at, y, 0)
        group.add(tube)
      }
      const halo = mist(group, rims.color(clamp(mid / width + .5)), mid, y + size * .34, depth + .5, size * 1.5, size * 1.6, 0)
      halo.material.blending = T.AdditiveBlending
      halo.material.fog = false
      lamps.push({ front, rim, halo, tint: new T.Color(rims.color(clamp(mid / width + .5))), base: new T.Color(rims.face ?? 0xffffff), at: start + step * i })
      at += glyph.advance * size * squeeze
    })
    return width
  }
  const picture = window_()
  const cyan = new T.Color(0x5cecff), pink = new T.Color(0xff6cc8), gold = new T.Color(0xffc060)
  const width = word('Tjusterby', '400 EMpx "Alfa Slab One"', {
    size: 7.4, squeeze: .75, y: 9.4, depth: 1.1, face: { map: picture }, start: FIRST_LETTER, step: LETTER_STEP,
    rims: { thick: .085, color: k => k < .5 ? cyan.clone().lerp(pink, 2 * k) : pink.clone().lerp(gold, 2 * k - 1) },
  })
  word('Tycoon', '700 EMpx Caveat', {
    size: 6.8, y: 4.9, left: -2.6, depth: .5, start: SCRIPT_AT, step: .035,
    rims: { thick: .05, color: () => new T.Color(0xff5c7c), face: 0xff8f82 },
  })

  // the gantry: a lattice behind the letters on two legs beside the road
  const half = width / 2 + 1.2
  for (const s of [-1, 1]) {
    for (const z of [-1.5, -.5]) slab(group, steel, s * half, 7.6, z, .3, 15.2, .3)
    for (let y = .8; y < 15; y += 1.6) rod(group, steel, .06, [s * half, y, -1.5], [s * half, y + 1.6, -.5])
  }
  for (const y of [9, 15.1]) for (const z of [-1.5, -.5]) slab(group, steel, 0, y, z, 2 * half, .24, .24)
  const bays = 14
  range(bays, i => rod(group, steel, .07, [-half + 2 * half * i / bays, i % 2 ? 15.1 : 9, -.5], [-half + 2 * half * (i + 1) / bays, i % 2 ? 9 : 15.1, -.5]))
  slab(group, steel, 1.6, 6.9, -.8, .16, 4.2, .16)
  slab(group, steel, 7.6, 6.9, -.8, .16, 4.2, .16)

  // what the letters light: the snow, the road and the car below, and their glow on the wet asphalt
  const pools = [[-half * .6, 0x64e6ff], [0, 0xff7ccc], [half * .6, 0xffb060]].map(([px, c]) => light(group, c, 0, px, 8, 6))
  const sheen = bitmap(256, 256, (g, w, h) => {
    const px = g.createImageData(w, h)
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const across = Math.sin(PI * (x + .5) / w) ** 1.4, along = (y / h) * (1 - y / h) ** 1.6 * 3.4, k = x / w
      const c = k < .5 ? cyan.clone().lerp(pink, 2 * k) : pink.clone().lerp(gold, 2 * k - 1)
      px.data.set([c.r * 255, c.g * 255, c.b * 255, 255 * across * along * (.72 + .28 * sin(x * .9) * cos(x * .37))], 4 * ((h - 1 - y) * w + x))
    }
    g.putImageData(px, 0, 0)
  })
  const wet = new T.Mesh(new T.PlaneGeometry(26, 48), glow(0xffffff, { map: sheen, transparent: true, opacity: 0, depthWrite: false, blending: T.AdditiveBlending }))
  wet.rotation.x = -PI / 2
  wet.position.set(1, .035, 22)
  group.add(wet)

  // sparks where a tube has just caught
  let now = 0
  const sparks = motes(group, 0xffd9a0, .22, 150, i => {
    const l = i % lamps.length, a = now - lamps[l].at - .05 * (i % 3), r = i * 2.399
    if (a < 0 || a > .75) return [0, -50, 0]
    const p = lamps[l].halo.position
    return [p.x + cos(r) * (1 + i % 5) * a * 1.6, p.y + 1 + sin(r) * 3 * a - 9 * a * a, 1.6 + 4 * a]
  })

  // ---------- the sky, which stays as far off ----------
  const sky = node(scene)
  const veil = bitmap(1024, 256, (g, w, h) => {
    const px = g.createImageData(w, h)
    for (let x = 0; x < w; x++) {
      const a = x / w * PI * 2, ray = .5 + .2 * sin(a * 5 + 1) + .16 * sin(a * 23 + 2 * sin(a * 3)) + .14 * sin(a * 61 + sin(a * 9))
      for (let y = 0; y < h; y++) {
        const k = 1 - y / h, low = ease(k / .16), high = (1 - k) ** (1.2 + ray)
        const c = clamp((k - .3) / .6)
        px.data.set([70 + 150 * c, 255 - 150 * c, 170 + 50 * c, 255 * clamp(ray * low * high)], 4 * (y * w + x))
      }
    }
    g.putImageData(px, 0, 0)
  })
  veil.wrapS = T.RepeatWrapping
  const curtains = range(3, i => {
    const map = veil.clone(), geo = new T.PlaneGeometry(560, 88 - 14 * i, 90, 1)
    map.repeat.x = 1.4 + .5 * i
    const m = new T.Mesh(geo, glow(0xffffff, { map, transparent: true, opacity: 0, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending }))
    m.rotation.y = -PI / 2
    m.position.set(300 + 40 * i, 78 + 16 * i, 0)
    sky.add(m)
    return { m, map, flat: geo.attributes.position.array.slice(), i }
  })
  motes(sky, 0xdfe8ff, 1.5, 420, i => {
    const a = (i * 2.399) % 2.6 - 1.3, up = .06 + .62 * ((i * .618) % 1)
    return [400 * cos(a) * cos(up), 400 * sin(up), 400 * sin(a) * cos(up)]
  })(0)

  return {
    group,
    update(s) {
      now = s
      let on = 0
      for (const l of lamps) {
        // (a slow breath of light runs through the letters once they are lit)
        const k = strike(s - l.at), hum = 1 + .1 * sin(s * 5 - l.halo.position.x * .35)
        on += k / lamps.length
        l.front.color.copy(l.base).multiplyScalar(.05 + .57 * k * hum)
        l.rim.color.copy(l.tint).multiplyScalar(.08 + .92 * k * hum)
        l.halo.material.opacity = .15 * k * hum
      }
      pools.forEach((p, i) => { p.intensity = 430 * ease(1.6 * on - .3 * i) })
      wet.material.opacity = .36 * on
      picture.offset.x = s * .035
      sparks(s)
      for (const { m, map, flat, i } of curtains) {
        m.material.opacity = (.62 - .13 * i) * (.35 + .65 * ease(s / 2.2))
        map.offset.x = s * (.022 + .012 * i) * (i % 2 ? -1 : 1)
        const p = m.geometry.attributes.position
        for (let k = 0; k < p.count; k++) p.setZ(k, 26 * sin(flat[3 * k] * .021 + s * .7 + i * 2) + 9 * sin(flat[3 * k] * .067 - s * 1.1))
        p.needsUpdate = true
      }
    },
  }
}
