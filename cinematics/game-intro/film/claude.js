// Claude Code mascot driving a closed saloon up a steepening exponential hill.
// Paired with optics.js, where the hill and car dissolve smoothly into a drawn dot
// rocketing up an exponential curve. Keep hillY / curveX / curveY & camera pullback exact!
import { T, node, form, slab, drum, finish, lit, mist, motes, shot, instances, light, range, mix, sin } from '../../trailer/art/workshop.js'
import { auto } from '../../trailer/art/transport.js'
import { spruceGeometry, conifer, birch } from '../../trailer/art/trees.js'
import { contact } from './shadow.js'
import { setupCinema, asphaltMat, gravelMat, concreteMat } from './setkit.js'

const ease = x => {
  const c = Math.max(0, Math.min(1, x))
  return c * c * (3 - 2 * c)
}

// The graph optics.js draws, in centred 1280 × 720 coordinates. Constant horizontal
// speed lets the increasing slope accelerate the dot right up to the cut.
const LEFT = -510, WIDE = 1015, BASE = 228, TALL = 515, RATE = 4.8
export const curveX = s => LEFT + s * WIDE
export const curveY = s => BASE - TALL * Math.expm1(RATE * s) / Math.expm1(RATE)

// The road is that same exponential in metres, at the scale the side-on camera sees it, so its centre line
// lies under the drawn curve all the way through the dissolve.
const DISTANCE = 48, FOV = 32, START = -4
const METRES_PER_PIXEL = DISTANCE * Math.tan(FOV / 2 * Math.PI / 180) / 360
const SPAN = WIDE * METRES_PER_PIXEL, K = RATE / SPAN, A = TALL * METRES_PER_PIXEL / Math.expm1(RATE)
export const hillY = x => A * Math.expm1(K * (x - START))
export const hillSlope = x => A * K * Math.exp(K * (x - START))

// The Claude Code CLI pixel mascot ("Clawd") built in crisp terracotta voxels,
// seated cleanly inside the closed cabin (no arms on the wheel) so you catch a
// clear glimpse of it through the car's windows.
function claudeMascot(parent) {
  const root = node(parent)
  const coral = finish(0xd97757, .42, .06, { emissive: 0xd97757, emissiveIntensity: .46 })
  const shade = finish(0xb85b3f, .52, .05, { emissive: 0xb85b3f, emissiveIntensity: .24 })
  const eye = finish(0x161622, .6)

  const body = node(root, 0, .34, 0)
  slab(body, coral, 0, 0, 0, .34, .38, .50)
  slab(body, coral, 0, .21, 0, .30, .05, .42)
  for (const s of [-1, 1]) {
    slab(body, coral, 0, .02, s * .30, .20, .14, .12)
    slab(body, shade, -.03, -.25, s * .15, .13, .16, .11)
    slab(body, shade, .07, -.25, s * .06, .11, .16, .09)
  }
  body.rotation.y = -.42
  for (const s of [-1, 1]) {
    slab(body, eye, .175, .04, s * .12, .032, .098, .078)
  }
  light(root, 0xffc6a0, 3.2, .35, .48, .35)
  return { root, body }
}

// Detailed closed saloon roof, rubber window trim, chrome drip rails, pillars & lightly tinted glass.
function encloseCar(car) {
  const paint = new T.MeshPhysicalMaterial({ color: 0xa42916, metalness: .42, roughness: .24, clearcoat: 1 })
  const trim = finish(0x181b22, .58, .3)
  const chrome = finish(0xd2d8e0, .2, .88)
  const tint = finish(0x7ca0b8, .08, .28, { transparent: true, opacity: .22, depthWrite: false })
  // Roof panel & interior headliner
  slab(car, paint, -.36, 1.385, 0, 1.76, .085, 1.50, .04)
  slab(car, finish(0x262428, .9), -.36, 1.34, 0, 1.66, .02, 1.4)
  for (const s of [-1, 1]) {
    // Chrome roof drip rails
    slab(car, chrome, -.36, 1.39, s * .755, 1.78, .022, .022)
    // B-pillars, C-pillars & rubber window sills
    slab(car, paint, -.46, 1.09, s * .73, .085, .58, .058)
    slab(car, trim, -.46, 1.09, s * .745, .05, .54, .02)
    const cp = slab(car, paint, -1.24, 1.09, s * .73, .14, .68, .06)
    cp.rotation.z = -.46
    slab(car, trim, -.36, .83, s * .75, 1.82, .035, .03)
    slab(car, tint, -.36, 1.09, s * .745, 1.78, .52, .016)
  }
  const rear = slab(car, tint, -1.32, 1.08, 0, .02, .68, 1.44)
  rear.rotation.z = -.52
  // Small roof radio antenna
  const ant = drum(car, trim, -.95, 1.55, 0, .009, .36)
  ant.rotation.z = .38
}

// Extruded textured exponential highway, concrete kerbs, steel guardrails, streetlamps & rocky wooded hillside.
function buildHill(scene, random) {
  const segs = 200, x0 = -26, x1 = 64
  const roadPos = [], roadUv = [], roadIdx = []
  const hillPos = [], hillUv = [], hillCol = [], hillIdx = []
  const rw = 4.6, hw = 48
  let arc = 0, prevX = x0, prevY = hillY(x0)

  for (let i = 0; i <= segs; i++) {
    const x = x0 + (x1 - x0) * (i / segs)
    const y = hillY(x)
    if (i > 0) arc += Math.hypot(x - prevX, y - prevY)
    prevX = x; prevY = y

    roadPos.push(x, y + .02, -rw, x, y + .02, rw)
    roadUv.push(arc * .08, 0, arc * .08, 1)

    // Sculpted hillside flank with gravel shoulder & rocky slope falling away into the night valley
    const rockNoise = .5 + .5 * sin(x * .27)
    hillPos.push(
      x, -10, hw,
      x, y - 1.1, rw + 4.5,
      x, y - .04, rw,
      x, y - .04, -rw,
      x, y - .9, -(rw + 4.5),
      x, -10, -hw,
    )
    hillUv.push(arc * .05, 4, arc * .05, 1.3, arc * .05, .8, arc * .05, -.8, arc * .05, -1.3, arc * .05, -4)
    // Dark grassy shoulder transitioning into dark rocky granite embankment
    const cShoulder = [.36, .42, .34], cSlope = [.32 + .08 * rockNoise, .34 + .06 * rockNoise, .38 + .06 * rockNoise], cDeep = [.18, .21, .28]
    hillCol.push(...cDeep, ...cSlope, ...cShoulder, ...cShoulder, ...cSlope, ...cDeep)

    if (i < segs) {
      const a = i * 2
      roadIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
      const h = i * 6
      for (let k = 0; k < 5; k++) {
        hillIdx.push(h + k, h + k + 1, h + k + 6, h + k + 1, h + k + 7, h + k + 6)
      }
    }
  }
  const roadGeo = new T.BufferGeometry()
  roadGeo.setAttribute('position', new T.Float32BufferAttribute(roadPos, 3))
  roadGeo.setAttribute('uv', new T.Float32BufferAttribute(roadUv, 2))
  roadGeo.setIndex(roadIdx)
  roadGeo.computeVertexNormals()
  const roadMat = asphaltMat({ rx: 3, ry: 1, wet: .24, seed: 41 })
  const roadMesh = form(scene, roadGeo, roadMat)
  roadMesh.castShadow = false

  const hillGeo = new T.BufferGeometry()
  hillGeo.setAttribute('position', new T.Float32BufferAttribute(hillPos, 3))
  hillGeo.setAttribute('uv', new T.Float32BufferAttribute(hillUv, 2))
  hillGeo.setAttribute('color', new T.Float32BufferAttribute(hillCol, 3))
  hillGeo.setIndex(hillIdx)
  hillGeo.computeVertexNormals()
  const flankMat = gravelMat({ color: 0xffffff, rx: 4, ry: 4, damp: .25, seed: 47 })
  flankMat.vertexColors = true
  const hillMesh = form(scene, hillGeo, flankMat)
  hillMesh.castShadow = false

  // Steel guardrail beams + glowing terracotta/coral guide rail strips along BOTH sides of the climbing curve!
  const steelMat = finish(0x7d8692, .38, .75)
  const railGlow = lit(0xd97757, 2.35)
  const edgePaint = lit(0xffe0cc, 1.35)
  for (const s of [-1, 1]) {
    const pts = [], railPts = []
    for (let i = 0; i <= 150; i++) {
      const x = x0 + (x1 - x0) * (i / 150)
      pts.push(new T.Vector3(x, hillY(x) + .09, s * 4.2))
      railPts.push(new T.Vector3(x, hillY(x) + .58, s * 4.55))
    }
    form(scene, new T.TubeGeometry(new T.CatmullRomCurve3(pts), 280, .075, 6), railGlow)
    form(scene, new T.TubeGeometry(new T.CatmullRomCurve3(railPts), 240, .09, 6), steelMat)
  }
  // Guardrail posts & crisp painted centreline dashes following the exponential curve
  instances(scene, new T.BoxGeometry(.1, .72, .1), steelMat, 80, (o, i) => {
    const x = -22 + Math.floor(i / 2) * 2.1, s = i % 2 ? 1 : -1
    o.position.set(x, hillY(x) + .32, s * 4.55)
  })
  instances(scene, new T.BoxGeometry(1.9, .025, .16), edgePaint, 46, (o, i) => {
    const x = -22 + i * 1.75
    o.position.set(x, hillY(x) + .05, 0)
    o.rotation.z = Math.atan(hillSlope(x))
  })

  // Roadside highway streetlamps on the far (-Z) shoulder casting warm pools onto the rising curve!
  const lampSteel = finish(0x5c6472, .42, .72)
  for (const lx of [-10, 4, 18, 30, 40]) {
    const ly = hillY(lx)
    const lp = node(scene, lx, ly, -4.9)
    drum(lp, lampSteel, 0, 3.6, 0, .08, 7.2)
    slab(lp, lampSteel, 0, 7.15, 1.1, .12, .12, 2.3)
    slab(lp, lit(0xffc082, 3.2), 0, 7.05, 2.1, .95, .12, .42)
    const halo = mist(lp, 0xffad6c, 0, 6.95, 2.1, 4.6, 3.2, .56)
    halo.material.blending = T.AdditiveBlending
  }

  // Granite rock outcrops along the lower slope & dense Finnish spruce/birch forest climbing the ridge behind (-Z only!)
  const rockMat = concreteMat({ color: 0x4c5260, rx: 2, ry: 2, seed: 59 })
  for (let i = 0; i < 10; i++) {
    const rx = -14 + i * 3.8 + (random() - .5) * 1.5
    const rz = -(7.4 + random() * 8)
    const r = form(scene, new T.DodecahedronGeometry(1, 1), rockMat, rx, hillY(rx) - 1.5, rz)
    r.scale.set(1.8 + random() * 2.0, 1.0 + random() * 1.2, 1.5 + random() * 1.6)
  }
  const fir = spruceGeometry(4)
  instances(scene, fir, conifer, 210, o => {
    const x = random() * 64 - 18
    const z = -(7.2 + random() * 34)
    o.position.set(x, hillY(x) - 1.1 - Math.abs(z) * .14, z)
    o.scale.setScalar(5.5 + random() * 9.5)
    o.rotation.y = random() * 6.28
    return new T.Color(.46 + random() * .26, .54 + random() * .26, .62 + random() * .26)
  })
  for (let i = -2; i <= 7; i++) {
    const bx = i * 6.5 + random() * 2, bz = -(8.5 + random() * 6)
    const bn = node(scene, 0, hillY(bx) - 1.6, 0)
    birch(bn, bx, bz, 6.5 + random() * 3.5)
  }
}

export function claudeHill(scene, ctx) {
  const { random } = ctx
  const cinema = setupCinema(scene, ctx, {
    sunAlt: -8.5,
    sunDir: [-.4, .18, -1],
    clouds: .46,
    crisp: .12,
    fogColor: 0x141b34,
    fogDensity: .0075,
    exposure: 1.08,
    envIntensity: .55,
    envGround: 0x161c2e,
    shadowSpan: 48,
    far: 750,
    stars: .82,
    keyColor: 0xffc6a2,
    keyIntensity: 2.1,
    skyIntensity: .78,
    skyGround: 0x1b2236,
    rimColor: 0xd97757,
    rimIntensity: 2.2,
  })

  buildHill(scene, random)

  // Rising warm coral code-spark motes & subtle exhaust puffs behind the climbing saloon
  const sparks = motes(scene, 0xffad88, .11, 280, (i, t) => [
    ((i * 7.31 + t * 2) % 58) - 14,
    ((i * 3.17 + t * 1.4) % 26) - 1,
    ((i * 5.93) % 28) - 18,
  ])

  const { car, wheels, spin } = auto(scene, 1, 'open')
  const halfBase = Math.abs(wheels[0].position.x)
  encloseCar(car)
  contact(car, 0, .025, 0, 5.2, 2.4)
  for (const s of [-1, 1]) {
    const head = mist(car, 0xffe4b8, 2.18, .56, s * .57, 1.35, .75, .68)
    head.material.blending = T.AdditiveBlending
    const tail = mist(car, 0xff4936, -2.18, .55, s * .57, 1.1, .6, .58)
    tail.material.blending = T.AdditiveBlending
  }
  // Headlight spotlight illuminating the climbing asphalt road ahead of the car!
  const headBeam = new T.SpotLight(0xffe8c2, 55, 36, .58, .65)
  headBeam.position.set(2.2, .62, 0)
  headBeam.target.position.set(12, .2, 0)
  car.add(headBeam, headBeam.target)

  const mascot = claudeMascot(car)
  mascot.root.position.set(-.17, .72, -.393)
  mascot.root.scale.setScalar(.86)

  const exhaust = range(12, () => mist(scene, 0xb8c4d8, -50, -50, 0, .8, .8, .22))

  return (cam, _id, u, t) => {
    cinema.update(cam, t)
    sparks(t)
    const x = START + SPAN * u
    const dx = halfBase / Math.hypot(1, hillSlope(x))
    const rear = hillY(x - dx), front = hillY(x + dx)
    const y = (rear + front) / 2
    const pitch = Math.atan2(front - rear, 2 * dx)
    car.position.set(x, y + .02, .6)
    car.rotation.z = pitch
    spin(x)
    mascot.body.position.y = .34 + .009 * sin(t * 15)
    mascot.body.rotation.z = -.08 - pitch * .25

    // Subtle winter-night exhaust puffs trailing behind the car as it climbs
    exhaust.forEach((m, i) => {
      const f = ((i / 12) + t * 2.4) % 1
      const ex = x - 2.3 - f * 4.2
      m.position.set(ex, hillY(ex) + .35 + f * 1.1, .15 + .2 * sin(i * 4 + t * 3))
      m.scale.setScalar(.4 + f * 1.35)
      m.material.opacity = .24 * sin(f * Math.PI)
    })

    // EXACT pullback camera math preserved so the road lies strictly under optics.js's drawn curve!
    const pull = ease((u - .26) / .26)
    const wideX = x - curveX(u) * METRES_PER_PIXEL
    const wideY = hillY(x) + curveY(u) * METRES_PER_PIXEL
    const camZ = 5.1 * (DISTANCE / 5.1) ** pull
    const dolly = (camZ - 5.1) / (DISTANCE - 5.1)
    const camX = mix(x + 1.65, wideX, dolly)
    const camY = mix(y + 1.55, wideY, dolly)
    const lookX = mix(x + .5, wideX, dolly)
    const lookY = mix(y + 1.14, wideY, dolly)
    shot(cam, [camX, camY, camZ], [lookX, lookY, 0], mix(41, FOV, pull), mix(-.03, 0, pull))
  }
}
