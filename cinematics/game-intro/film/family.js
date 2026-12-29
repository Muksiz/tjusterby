// The cult leader presents the donation to the camera in council.js.
import { batch } from '../../arkivet-lib/model.js'
import { T, node, form, fit, oval, shot, finish, hoop } from '../../trailer/art/workshop.js'
import { robeMesh } from '../../under-the-refinery/cult.js'

const smooth = T.MathUtils.smoothstep
const V = (x, y, z) => new T.Vector3(x, y, z)

// Gloved cult hand holding the edge of the banknote as it is offered forward.
function grip(parent, mirror = 1) {
  const hand = node(parent)
  const colour = finish(0x3b3033, .64)
  oval(hand, colour, 0, -.024, -.044, .055, .029, .067)
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * .023 * mirror
    oval(hand, colour, x, -.015, .026, .013, .013, .054 - .004 * Math.abs(i - 1))
  }
  const thumb = oval(hand, colour, .038 * mirror, .016, .008, .018, .016, .058)
  thumb.rotation.y = .48 * mirror
  oval(hand, colour, .03 * mirror, 0, -.029, .024, .024, .031)
  return hand
}

// Fit the sleeve along its local Y axis. The lining ends inside the flared cuff.
function sleeve(parent, cuff) {
  const part = node(parent)
  const cloth = finish(0x22242a, .91, 0, { side: T.DoubleSide })
  const geo = new T.CylinderGeometry(cuff ? .096 : .084, cuff ? .082 : .107, 1, 48, 16, true)
  const pos = geo.attributes.position
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), y = pos.getY(i), z = pos.getZ(i)
    const fold = 1 + .039 * Math.sin(8 * Math.atan2(x, z) + y) + .022 * Math.sin(26 * y + x * 14)
    pos.setXYZ(i, x * fold, y, z * fold)
  }
  geo.computeVertexNormals()
  form(part, geo, cloth)
  if (cuff) {
    hoop(part, 0x285941, 0, .48, 0, .096, .006, 'y')
    form(part, new T.CylinderGeometry(.094, .081, .045, 40), 0x121319, 0, .27, 0)
    oval(part, 0x382d30, 0, .45, 0, .041, .315, .041)
  }
  return part
}

export function family(scene, paper) {
  const group = node(scene)
  group.visible = false
  const brothers = [-1, 0, 1].map(i => {
    const robe = robeMesh()
    robe.userData.sleeves.removeFromParent()
    group.add(robe)
    robe.position.set(.8 * i, -.84, -.83)
    robe.rotation.y = -.12 * i
    return robe
  })
  batch(group)
  const arms = []
  for (const i of [-1, 0, 1]) for (const s of [-1, 1]) arms.push({
    i, s, shoulder: V(.8 * i + .207 * s, .52, -.79),
    upper: sleeve(group, false), fore: sleeve(group, true),
    joint: oval(group, 0x22242a, 0, 0, 0, .086),
    hand: grip(group, -s),
  })
  return (cam, id, u) => {
    group.visible = id === 'offer' || id === 'council'
    if (!group.visible) return
    const meeting = id === 'council'
    const extend = meeting ? 0 : smooth(u, .12, .78)
    paper.position.set(0, .38 - .135 * extend, -.305 + .31 * extend)
    paper.rotation.x = .55 - .25 * extend
    paper.updateMatrix()
    for (const { i, s, shoulder, upper, fore, joint, hand } of arms) {
      const offer = !meeting && !i
      if (offer) {
        hand.position.set(.175 * s, 0, -.125).applyMatrix4(paper.matrix)
        hand.rotation.x = paper.rotation.x
      } else {
        hand.position.set(.8 * i + s * .105, .056 + .006 * (1 + s * i), -.345)
        hand.rotation.set(.26, -.47 * s, .49 * s)
      }
      const elbow = joint.position
      elbow.set(.8 * i + .295 * s, offer ? .27 + extend * .028 : .145, offer ? -.605 + .15 * extend : -.60)
      fit(upper, shoulder, elbow)
      fit(fore, elbow, V(0, 0, -.106).applyQuaternion(hand.quaternion).add(hand.position))
    }
    for (const [i, robe] of brothers.entries()) {
      robe.userData.hood.rotation.x = .08 + .22 * extend
      robe.userData.hood.rotation.y = (1 - i) * (meeting ? .62 * smooth(u, .19, .64) : .24)
    }
    if (meeting) shot(cam, [-.62 + u, .35, 1.3 - .52 * u], [0, .51, -.8], 44)
    else {
      const push = smooth(u, .18, 1)
      shot(cam, [0, .80 - .16 * push, .96 - .39 * push],
        [0, paper.position.y + .225 * (1 - extend), paper.position.z - .13 * (1 - extend)], 49 - 8 * push)
    }
  }
}
