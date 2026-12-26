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
  const head = model(...workerHead(i, look))
  head.geometry.translate(0, -1.56, 0)
  head.position.y = 1.56
  const jacket = [tube(.214, .595, cloth, 0, 1.105, 0, .196), tube(.105, .083, cloth, 0, 1.415, 0, .175)]
  if (smoke) for (const h of [.94, 1.16]) jacket.push(tube(.22, .074, yellow, 0, h, 0), tube(.221, .023, white, 0, h, 0))
  jacket.push(block(.011, .59, .014, navy, 0, 1.11, .206), block(.082, .063, .016, white, -.11, 1.29, .184), block(.084, .016, .017, NASTE_BLUE, -.11, 1.31, .19))
  if (suit) jacket.push(block(.11, .21, .014, white, 0, 1.317, .215), block(.045, .34, .018, 0xb32e36, 0, 1.246, .23))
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
    const time = t - shots.smoke[0] - [0, -.21, .22][i % 3]
    const turn = ease((time - .52) / .93), walk = Math.max(0, Math.min(7, time) - 1.27)
    const step = walk * (5.77 + i * .12) + i * 2.3, moving = ease(walk * 3)
    const lift = sit ? -.335 : smoke ? -.035 * moving * cos(2 * step) : 0
    body.position.set(0, lift, sit ? .059 : 0)
    head.rotation.set(.08 + .061 * sin(t * 3 + i), .19 * sin(1.6 * t + i), 0)
    if (smoke) {
      root.rotation.y = yaw + ((i === 2 ? -PI : PI) - yaw) * turn
      root.position.z = z - walk * 1.32
      root.position.x = x + (HOLE.x - x) * .22 * turn + .033 * moving * sin(step)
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
      const advance = smoke ? moving * s * sin(step) : 0
      const rise = smoke ? moving * Math.max(0, s * cos(step)) : 0
      const hip = [s * .109, .83 + lift, 0], knee = [hip[0], sit ? .45 : .46 + .08 * rise, sit ? .392 : .046 + .17 * advance + .105 * rise]
      const ankle = [hip[0], .065 + .14 * rise, sit ? .51 : .29 * advance]
      thigh(hip, knee)
      shin(knee, ankle)
      shoe.position.set(...ankle)
      shoe.rotation.x = rise * .28
      const shoulder = [.211 * s, 1.336, 0], elbow = [.266 * s, 1.07, .16]
      let wrist = [.18 * s, 1.163, .414]
      if (smoke) {
        const drag = s === 1 ? 1 - ease((time - .45) / .76) : 0
        elbow[2] = .014 - .113 * advance + .066 * drag
        wrist = [s * (.28 - .214 * drag), .811 + .63 * drag + .074 * Math.abs(advance), .065 - .24 * advance + .117 * drag]
      }
      if (task === 'cad') wrist = [s * .091 + .015 * sin(t * 8), 1.139 + .012 * sin(t * 27 + s), .421 + .026 * cos(t * 11 + s)]
      if (task === 'director' && s > 0) { wrist = [.21, 1.48, .024]; elbow[1] = 1.188 }
      if (task === 'present' && s > 0) {
        elbow[0] = .46
        elbow[1] = 1.37 + .14 * sin(shot.u * PI)
        wrist = [.717, 1.55 + .22 * sin(shot.u * PI), .137]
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
