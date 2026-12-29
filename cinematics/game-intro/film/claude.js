// Claude Code mascot driving a closed saloon up a steepening exponential hill.
// Paired with optics.js, where the hill and car dissolve smoothly into a drawn dot
// rocketing up an exponential curve.
import { T, node, form, slab, finish, lit, mist, motes, shot, instances, light, mix } from '../../trailer/art/workshop.js'
import { auto } from '../../trailer/art/transport.js'
import { spruceGeometry, conifer } from '../../trailer/art/trees.js'
import { contact } from './shadow.js'

const ease = x => {
  const c = Math.max(0, Math.min(1, x))
  return c * c * (3 - 2 * c)
}

// Round the join over eight metres. The ramp has zero slope on the flat
// and unit slope where it meets the original exponential at x = 4.
const K = .106, A = .24
const ramp = x => x >= 4 ? x : Math.max(0, x + 4) ** 2 / 16
export const hillY = x => A * Math.expm1(K * ramp(x))
export const hillSlope = x => A * K * Math.exp(K * ramp(x)) * T.MathUtils.clamp((x + 4) / 8, 0, 1)

// The Claude Code CLI pixel mascot ("Clawd") built in crisp terracotta voxels,
// seated cleanly inside the closed cabin (no arms on the wheel) so you catch a
// clear glimpse of it through the car's windows.
function claudeMascot(parent) {
  const root = node(parent)
  const coral = finish(0xd97757, .42, .06, { emissive: 0xd97757, emissiveIntensity: .42 })
  const shade = finish(0xb85b3f, .52, .05, { emissive: 0xb85b3f, emissiveIntensity: .22 })
  const eye = finish(0x161622, .6)

  // Blocky main body angled slightly toward the viewer on +Z so both dark pixel eyes read through the glass.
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
  // Soft warm cabin dome glow so the mascot peeks clearly through the closed car's windows.
  light(root, 0xffbe98, 2.6, .35, .48, .35)
  return { root, body }
}

// Add a closed saloon roof, pillars and lightly tinted clear windows to the open-body car
// so it reads as a normal non-open car while still giving a clear glimpse of Clawd inside.
function encloseCar(car) {
  const paint = new T.MeshPhysicalMaterial({ color: 0xa42916, metalness: .4, roughness: .27, clearcoat: 1 })
  const tint = finish(0x6c8ca0, .12, .25, { transparent: true, opacity: .24, depthWrite: false })
  // Solid saloon roof & rear C-pillar deck.
  slab(car, paint, -.36, 1.385, 0, 1.76, .09, 1.50, .04)
  for (const s of [-1, 1]) {
    // B-pillars & angled C-pillars.
    slab(car, paint, -.46, 1.09, s * .73, .08, .58, .055)
    const cp = slab(car, paint, -1.24, 1.09, s * .73, .14, .68, .06)
    cp.rotation.z = -.46
    // Lightly tinted side windows (clear enough to spot the terracotta mascot inside).
    slab(car, tint, -.36, 1.09, s * .745, 1.78, .52, .016)
  }
  // Rear window glass.
  const rear = slab(car, tint, -1.32, 1.08, 0, .02, .68, 1.44)
  rear.rotation.z = -.52
}

// Extruded ribbon along the exponential curve (x from -16 to 44) for both road surface and hill flank.
function buildHill(scene, random) {
  const segs = 120, x0 = -16, x1 = 44
  const roadPos = [], roadIdx = []
  const hillPos = [], hillIdx = []
  const rw = 4.6, hw = 42
  for (let i = 0; i <= segs; i++) {
    const x = x0 + (x1 - x0) * (i / segs)
    const y = hillY(x)
    roadPos.push(x, y + .02, -rw, x, y + .02, rw)
    // Hill cross-section: flat shoulder out to z = ±hw dropping down to y = -6.
    hillPos.push(x, -6, hw, x, y - .04, rw, x, y - .04, -rw, x, -6, -hw)
    if (i < segs) {
      const a = i * 2
      roadIdx.push(a, a + 1, a + 2, a + 1, a + 3, a + 2)
      const h = i * 4
      for (let k = 0; k < 3; k++) {
        hillIdx.push(h + k, h + k + 1, h + k + 4, h + k + 1, h + k + 5, h + k + 4)
      }
    }
  }
  const roadGeo = new T.BufferGeometry()
  roadGeo.setAttribute('position', new T.Float32BufferAttribute(roadPos, 3))
  roadGeo.setIndex(roadIdx)
  roadGeo.computeVertexNormals()
  form(scene, roadGeo, finish(0x23273a, .65, .12))

  const hillGeo = new T.BufferGeometry()
  hillGeo.setAttribute('position', new T.Float32BufferAttribute(hillPos, 3))
  hillGeo.setIndex(hillIdx)
  hillGeo.computeVertexNormals()
  form(scene, hillGeo, finish(0x1b2438, .88))

  // Glowing coral guide rails & centre dashes along the climbing road so the curve reads vividly.
  const railMat = lit(0xd97757, 2.2)
  for (const s of [-1, 1]) {
    const pts = []
    for (let i = 0; i <= 90; i++) {
      const x = x0 + (x1 - x0) * (i / 90)
      pts.push(new T.Vector3(x, hillY(x) + .09, s * 4.2))
    }
    const curve = new T.CatmullRomCurve3(pts)
    form(scene, new T.TubeGeometry(curve, 110, .09, 6), railMat)
  }
  instances(scene, new T.BoxGeometry(1.9, .03, .16), lit(0xffcfb3, 1.5), 32, (o, i) => {
    const x = -12 + i * 1.75
    o.position.set(x, hillY(x) + .05, 0)
    o.rotation.z = Math.atan(hillSlope(x))
  })

  // Silhouetted Nordic spruces behind the hill (-Z only) so nothing blocks the pullback camera on +Z.
  const fir = spruceGeometry(4)
  instances(scene, fir, conifer, 95, o => {
    const x = random() * 52 - 14
    const z = -(7.8 + random() * 22)
    o.position.set(x, hillY(x) - .8 - Math.abs(z) * .12, z)
    o.scale.setScalar(5 + random() * 8)
    o.rotation.y = random() * 6
  })
}

export function claudeHill(scene, { random, key, sky, rim }) {
  scene.background = new T.Color(0x101428)
  scene.fog = new T.FogExp2(0x131932, .012)
  key.color.setHex(0xffc9a8)
  key.intensity = 2.1
  key.position.set(12, 18, 16)
  rim.color.setHex(0xd97757)
  rim.intensity = 2.8
  rim.position.set(-10, 12, -10)
  sky.intensity = 1.1

  buildHill(scene, random)

  // Starry twilight backdrop & subtle rising code-spark motes.
  const sparks = motes(scene, 0xffad88, .12, 260, (i, t) => [
    ((i * 7.31 + t * 2) % 56) - 14,
    ((i * 3.17 + t * 1.4) % 24) - 1,
    ((i * 5.93) % 28) - 18,
  ])

  const { car, wheels, spin } = auto(scene, 1, 'open')
  const halfBase = Math.abs(wheels[0].position.x)
  encloseCar(car)
  contact(car, 0, .025, 0, 5.2, 2.4)
  // Glowing headlights & tail halos on the car.
  for (const s of [-1, 1]) {
    const head = mist(car, 0xffe4b8, 2.18, .56, s * .57, 1.1, .6, .55)
    head.material.blending = T.AdditiveBlending
    const tail = mist(car, 0xff4936, -2.18, .55, s * .57, .9, .5, .45)
    tail.material.blending = T.AdditiveBlending
  }
  // Place Claude Code mascot neatly inside the closed cabin behind the side window.
  const mascot = claudeMascot(car)
  mascot.root.position.set(-.05, .74, -.393)
  mascot.root.scale.setScalar(.86)

  return (cam, _id, u, t) => {
    sparks(t)
    // Car accelerates from x = -4 up the steepening exponential hill to x = 39.
    const x = mix(-4, 39, u ** 1.08)
    // The front axle starts climbing before the rear. Project the wheelbase
    // onto the road's horizontal axis and ride the chord between the tyres.
    const dx = halfBase / Math.hypot(1, hillSlope(x))
    const rear = hillY(x - dx), front = hillY(x + dx)
    const y = (rear + front) / 2
    const pitch = Math.atan2(front - rear, 2 * dx)
    car.position.set(x, y + .02, .6)
    car.rotation.z = pitch
    spin(x)
    // Excited little bounce as Claude Code floors it up the exponential curve.
    mascot.body.position.y = .36 + .022 * Math.sin(t * 15)
    mascot.body.rotation.z = -.08 - pitch * .25

    // First half: close 3/4 tracking shot showing the Claude Code mascot driving up the hill.
    // Second half: pull wide & side-on into an exponential-curve profile as the 2D graph takes over.
    // Finish side-on before the dissolve. Frame the centre of the car at
    // the dot's exact screen coordinates throughout the overlap.
    const pull = ease((u - .26) / .26)
    const distance = 48
    const metresPerPixel = distance * Math.tan(16 * Math.PI / 180) / 360
    const wideX = x - curveX(u) * metresPerPixel
    const wideY = y + .72 + curveY(u) * metresPerPixel
    // Interpolate distance logarithmically and move the aim with the dolly.
    const farZ = distance + car.position.z
    const camZ = 5.1 * (farZ / 5.1) ** pull
    const dolly = (camZ - 5.1) / (farZ - 5.1)
    const camX = mix(x + 1.65, wideX, dolly)
    const camY = mix(y + 1.55, wideY, dolly)
    const lookX = mix(x + .5, wideX, dolly)
    const lookY = mix(y + 1.14, wideY, dolly)
    shot(cam, [camX, camY, camZ], [lookX, lookY, 0], mix(41, 32, pull), mix(-.03, 0, pull))
  }
}

// The graph uses centred 1280 × 720 coordinates. Constant horizontal
// speed lets the increasing slope accelerate the dot right up to the cut.
export const curveX = s => -510 + s * 1015
export const curveY = s => 228 - 515 * Math.expm1(4.8 * s) / Math.expm1(4.8)
