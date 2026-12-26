// The three from the map's fence, the drawing office, the lab and the top floor. Local forward is +Z.
import * as T from 'three/webgpu'
import { part, merge, mesh, box } from '../../src/world/kit.js'
import { workerHead } from '../../src/assets/people/worker.js'
import { CREW } from '../../src/assets/people/smoker.js'
import { hand, HAIR } from '../../src/assets/people/features.js'
import { skin } from '../../src/assets/people/person.js'
import { NASTE_BLUE } from '../../src/world/refineryplan.js'
import { HOLE } from '../../src/world/oil/oilstory.js'
import { ease, shots } from './plan.js'

const { PI, sin, cos } = Math, up = new T.Vector3(0, 1, 0)
const yellow = 0xffce22, navy = 0x182b48, white = 0xf3f4ef
const block = (w, h, d, c, x, y, z) => part(box(w, h, d), c, { x, y: y - h / 2, z })
const round = (r, c, x, y, z, sy = 1) => part(new T.SphereGeometry(r, 16, 10), c, { x, y, z, sy })
const tube = (r, h, c, x, y, z, width = r) => part(new T.CylinderGeometry(r, width, h, 18), c, { x, y, z })
const material = new T.MeshStandardNodeMaterial({ vertexColors: true, roughness: .8 })
const model = (...parts) => mesh(merge(parts), material)

// Endpoints are in the actor's frame. The pivot at the elbow or knee carries the cuff along with the limb.
function link(parent, color, radius, stripe) {
  const parts = [tube(radius * .87, 1, color, 0, .5, 0, radius)]
  if (stripe) parts.push(tube(radius, .17, yellow, 0, .45, 0), tube(radius, .04, white, 0, .58, 0))
  const bar = model(...parts), joint = model(round(radius, color, 0, 0, 0)), axis = new T.Vector3()
  parent.add(bar, joint)
  return (a, b) => {
    bar.position.set(...a)
    joint.position.copy(bar.position)
    axis.set(...b).sub(bar.position)
    bar.scale.y = axis.length()
    bar.quaternion.setFromUnitVectors(up, axis.normalize())
  }
}

// Comb silver locks away from a side part, with a higher hairline at the temples.
function silverHair() {
  const locks = []
  const lock = (points, width, tint) => {
    const curve = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)))
    const geo = new T.TubeGeometry(curve, 10, width, 6, false)
    const p = geo.attributes.position
    for (let k = 0; k <= 10; k++) {
      const centre = curve.getPointAt(k / 10)
      for (let j = 0; j < 7; j++) {
        const i = k * 7 + j
        const v = new T.Vector3().fromBufferAttribute(p, i).lerp(centre, .89 * (k / 10) ** 3)
        p.setXYZ(i, v.x, v.y, v.z)
      }
    }
    locks.push(part(geo, tint, { y: 1.56 }))
  }
  for (const s of [-1, 1]) {
    for (let i = 0; i < 36; i++) {
      const a = i / 35, z = .079 - a * .191
      const x = Math.sqrt(.147 ** 2 - z * z), rise = .015 * Math.sin(i * 2.4)
      lock([[s * x * .36, x * .895, z], [s * x * .88, x * .5, z], [s * x, .024, z - .012],
        [s * x * .975, -.008 + rise, z - .032]], .009, [0x72685d, 0x9a9080, 0x84796c][i % 3])
    }
  }
  for (let i = 0; i < 52; i++) {
    const z = .105 - .0043 * i, h = Math.sqrt(.15 ** 2 - z * z)
    lock([[.055, h - .01, z], [.002, h + .015 + .004 * sin(i), z + .009], [-.071, h - .009, z],
      [-.12, .057 + .018 * sin(i * .36), z - .03]], .009, [0x867c6c, 0xb9ac9c, 0x9b9186, 0x706960][i % 4])
  }
  return locks
}

// Lapels, shirt collar and a four-in-hand knot above a pointed blade, cut to the jacket.
function tailoring(i) {
  function cut(path, z, tint) {
    const shape = new T.Shape(path.map(([x, y]) => new T.Vector2(x, y)))
    return part(new T.ExtrudeGeometry(shape, { depth: .005, bevelSegments: 1, bevelSize: .0015, bevelThickness: .001 }), tint, { z })
  }
  const silk = [0x96334a, 0xa72334, 0x285e84][i % 3]
  return [
    cut([[-.089, 1.406], [.089, 1.406], [0, 1.16]], .216, white),
    ...[-1, 1].flatMap(s => [
      cut([[0, 1.39], [.078 * s, 1.414], [.06 * s, 1.343]], .225, 0xe9e5d7),
      cut([[.076 * s, 1.408], [.145 * s, 1.329], [.103 * s, 1.313], [.118 * s, 1.28], [0, 1.115]], .213, 0x293848),
    ]),
    cut([[-.028, 1.389], [.028, 1.389], [.013, 1.349], [-.013, 1.349]], .236, silk),
    cut([[-.011, 1.351], [.011, 1.351], [.026, 1.154], [0, 1.125], [-.026, 1.154]], .229, silk),
  ]
}

// One heads in first. The other two finish at different times and drift into the gap behind him.
const breaks = [
  { turnAt: 3.85, turnFor: .87, start: 4.6, speed: 1.29, stride: .642, lane: -.44, phase: .12 },
  { turnAt: 3.33, turnFor: .86, start: 4.03, speed: 1.53, stride: .732, lane: .13, phase: .64 },
  { turnAt: 4.28, turnFor: .93, start: 5.15, speed: 1.38, stride: .59, lane: .39, phase: .33 },
]
function walkHome(i, t, root, body, head, yaw, x, z) {
  const { turnAt, turnFor, start, speed, stride, lane, phase } = breaks[i]
  const turn = ease((t - turnAt) / turnFor), elapsed = Math.min(5, Math.max(0, t - start))
  const moving = ease(elapsed / .35), distance = speed * (elapsed - .18 * (1 - Math.exp(-elapsed / .18)))
  const step = PI * (phase + distance / stride), enter = ease(distance / (z - HOLE.z + .45))
  const clear = ease((distance - 2.4) / 3)
  root.position.set(x + (HOLE.x + lane - x) * enter + .031 * moving * sin(step) + lane * clear, 4.02, z - distance)
  root.rotation.y = yaw + ((i === 2 ? -PI : PI) - yaw) * turn + (i - 1) * .32 * sin(PI * enter)
  body.rotation.y = -.108 * moving * cos(step)
  body.rotation.z = .019 * moving * sin(step)
  body.position.y = moving * (.021 * cos(2 * step) - .009)
  const glance = i === 2 ? .82 * sin(PI * ease((t - 5.4) / 1.49)) : i === 1 ? -.56 * sin(PI * ease((t - 4.36) / 1.5)) : 0
  head.rotation.y += glance + (i === 2 ? -1 : 1) * .36 * sin(PI * turn)
  head.rotation.x += .17 * sin(PI * enter)
  return { step, stride, moving }
}

function actor(scene, i, task, x, y, z, yaw) {
  const smoke = task === 'smoke', lab = task === 'sample', suit = task === 'director' || task === 'meeting'
  const sit = !smoke && !lab && task !== 'present'
  const cloth = smoke ? NASTE_BLUE : lab ? white : suit ? [navy, 0x464351, 0x214845][i % 3] : 0x79a9c7
  const root = new T.Group(), body = new T.Group()
  scene.add(root)
  root.add(body)
  root.position.set(x, y, z)
  root.rotation.y = yaw
  const look = smoke ? CREW[i] : { hair: HAIR[i % HAIR.length], hat: false, glasses: lab || i % 2 === 0 }
  const head = task === 'director'
    ? model(...workerHead(i, { ...look, hair: null }), ...silverHair())
    : model(...workerHead(i, look))
  head.geometry.translate(0, -1.56, 0)
  head.position.y = 1.56
  const jacket = [tube(.214, .595, cloth, 0, 1.105, 0, .196), tube(.105, .083, cloth, 0, 1.415, 0, .175)]
  if (smoke) for (const h of [.94, 1.16]) jacket.push(tube(.22, .074, yellow, 0, h, 0), tube(.221, .023, white, 0, h, 0))
  if (!suit) jacket.push(block(.011, .59, .014, navy, 0, 1.11, .206), block(.082, .063, .016, white, -.11, 1.29, .184), block(.084, .016, .017, NASTE_BLUE, -.11, 1.31, .19))
  if (suit) jacket.push(...tailoring(i))
  const torso = model(...jacket)
  torso.scale.z = .77
  body.add(head, torso)
  const sides = [-1, 1].map(side => {
    const upper = link(body, cloth, .078), lower = link(body, cloth, .066, smoke)
    const thigh = link(root, navy, .096), shin = link(root, navy, .083, smoke)
    const palm = model(...hand(lab ? 0x4ca6cf : skin[i % skin.length], 0, 0, 0, .067, side))
    const shoe = model(block(.157, .107, .245, 0x211d1a, 0, 0, .044), block(.16, .025, .255, 0x101112, 0, -.047, .044))
    body.add(palm)
    root.add(shoe)
    return { side, upper, lower, thigh, shin, palm, shoe }
  })
  const right = sides[1].palm
  let prop, puff
  if (lab) {
    prop = model(tube(.048, .17, 0xd46718, 0, .041, .066), tube(.05, .047, white, 0, .047, .066), tube(.046, .05, 0xd6e6ed, 0, .151, .066, .048), tube(.039, .026, 0x27558b, 0, .188, .066))
    right.add(prop)
  }
  if (task === 'director') right.add(model(block(.025, .196, .093, 0x101720, -.051, .067, .015), block(.026, .165, .08, 0x48719e, -.053, .067, .015)))
  if (smoke) {
    prop = model(block(.013, .013, .115, white, .014, -.063, .183))
    const ember = mesh(new T.SphereGeometry(.009), new T.MeshBasicMaterial({ color: 0xff6224 }))
    ember.position.set(.014, -.063, .241)
    prop.add(ember)
    head.add(prop)
    const vapour = new T.MeshBasicMaterial({ color: 0xb9c6d8, transparent: true, depthWrite: false })
    puff = Array.from({ length: 28 }, () => {
      const wisp = mesh(new T.SphereGeometry(1, 8, 6), vapour)
      head.add(wisp)
      return wisp
    })
  }
  return (t, shot) => {
    root.visible = t < shots.stars[0]
    if (!root.visible) return
    const time = smoke ? t - breaks[i].turnAt + .65 : 0
    body.position.set(0, sit ? -.335 : 0, sit ? .059 : 0)
    head.rotation.set(.08 + .061 * sin(t * 3 + i), .19 * sin(1.6 * t + i), 0)
    const gait = smoke ? walkHome(i, t, root, body, head, yaw, x, z) : null
    if (smoke) {
      prop.visible = time < .76
      puff[0].material.opacity = .07 * (1 - ease((time - .38) / .44))
      puff.forEach((p, k) => {
        const f = (k / puff.length + t * .86) % 1
        p.position.set(.014 + f * (.095 + .038 * sin(13 * f + 6 * t)), -.061 + f * .48, .24 + f * .06)
        p.scale.setScalar(.009 + .048 * sin(f * PI))
      })
    }
    if (task === 'director') head.rotation.set(.13 + .06 * sin(5 * t), .134, -.092)
    if (sit) head.rotation.y += task === 'meeting' ? (yaw ? -.85 : .85) : 0
    if (lab) head.rotation.set(.4 - .33 * ease(shot.u * 2), .31, 0)
    for (const { side: s, upper, lower, thigh, shin, palm, shoe } of sides) {
      // Feet stay planted for the supporting half of the stride and lift on the return.
      const phase = smoke ? (gait.step / PI + (s < 0 ? 1 : 0)) % 2 : 0
      const rise = smoke && phase > 1 ? gait.moving * sin(PI * (phase - 1)) : 0
      const advance = smoke ? gait.moving * (phase <= 1 ? 1 - 2 * phase : 2 * ease(phase - 1) - 1) : 0
      const hip = [s * .109, .83 + body.position.y, 0], knee = [hip[0], sit ? .45 : .46 + .08 * rise, sit ? .392 : .046 + .17 * advance + .105 * rise]
      const ankle = [hip[0], .065 + .14 * rise, sit ? .51 : (gait?.stride ?? 0) * .5 * advance]
      thigh(hip, knee)
      shin(knee, ankle)
      shoe.position.set(...ankle)
      shoe.rotation.x = rise * .28
      const shoulder = [.211 * s, 1.336, 0], elbow = [.266 * s, 1.07, .16]
      let wrist = [.18 * s, 1.163, .414]
      if (smoke) {
        const swing = s * gait.moving * cos(gait.step)
        const drag = s === 1 ? 1 - ease((time - .45) / .76) : 0
        elbow[2] = .014 - .096 * swing + .066 * drag
        wrist = [s * (.28 - .214 * drag), .811 + .63 * drag + .069 * Math.abs(swing), .065 - .215 * swing + .117 * drag]
      }
      if (task === 'cad') wrist = [s * .091 + .015 * sin(t * 8), 1.139 + .012 * sin(t * 27 + s), .421 + .026 * cos(t * 11 + s)]
      if (task === 'director' && s > 0) { wrist = [.21, 1.48, .024]; elbow[1] = 1.188 }
      if (task === 'present' && s < 0) {
        elbow[0] = -.45
        elbow[1] = 1.37 + .14 * sin(shot.u * PI)
        wrist = [-.705, 1.55 + .22 * sin(shot.u * PI), .137]
      }
      if (lab && s > 0) {
        wrist = [.146, 1.07 + .366 * ease(shot.u * 2), .386]
        prop.rotation.z = .26 * sin(shot.u * PI * 3)
      }
      upper(shoulder, elbow)
      lower(elbow, wrist)
      palm.position.set(...wrist)
      palm.rotation.x = task === 'cad' || task === 'meeting' ? -1.34 : 0
    }
  }
}

export function shift(scene) {
  const cast = []
  const add = (...args) => cast.push(actor(scene, ...args))
  for (let i = 0; i < 3; i++) add(i, 'smoke', HOLE.x + (i - 1) * 1.03, 4.02, HOLE.z + (i === 1 ? 1.49 : 1.94), (1 - i) * 1.04)
  add(3, 'cad', -195.2, 9.35, 116.63, PI)
  add(2, 'sample', -194.37, 5.15, 344.94, .94)
  for (const s of [-1, 1]) for (let k = 0; k < 5; k++) add(k + s + 3, 'meeting', -182 + k * .846, 13.95, 103.2 + s * 1.55, s === 1 ? PI : 0)
  add(1, 'present', -174.66, 13.95, 104.46, -PI / 2)
  add(4, 'director', -197.2, 13.95, 120.63, PI)
  return (t, shot) => { for (const pose of cast) pose(t, shot) }
}
