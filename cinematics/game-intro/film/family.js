// The offering across the council table. The cult members present the 103 €
// banknote that buys the four tractors in council.js, without any hand grabbing it.
import { batch } from '../../arkivet-lib/model.js'
import { T, node, form, fit, oval, shot } from '../../trailer/art/workshop.js'
import { robeMesh } from '../../under-the-refinery/cult.js'

const smooth = T.MathUtils.smoothstep
const V = (x, y, z) => new T.Vector3(x, y, z)

// Gloved cult hand holding the edge of the banknote as it is offered forward.
function grip(parent, mirror = 1) {
  const hand = node(parent)
  const colour = 0x27232a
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

export function family(scene, paper) {
  const group = node(scene)
  const brothers = [-1, 0, 1].map(i => {
    const robe = robeMesh({ leader: !i, reaching: !i })
    group.add(robe)
    robe.position.set(.74 * i, -.84, -.83)
    robe.rotation.y = -.18 * i
    return robe
  })
  const seated = robeMesh({ leader: true })
  seated.position.copy(brothers[1].position)
  group.add(seated)
  batch(group)
  const sleeve = (a, b, colour) => form(group, new T.CylinderGeometry(a, b, 1, 24), colour)
  const arms = [-1, 1].map(s => ({
    side: s,
    shoulder: V(.19 * s, .53, -.8),
    upper: sleeve(.098, .113, 0x15382d),
    fore: sleeve(.106, .09, 0x163a31),
    hand: grip(group, -s),
    edge: V(.19 * s, 0, -.12),
  }))
  return (cam, id, u) => {
    group.visible = id === 'offer' || id === 'gift' || id === 'council'
    paper.position.set(0, .003, 0)
    paper.rotation.x = 0
    if (!group.visible) return
    const gift = id === 'gift', meeting = id === 'council'
    seated.visible = meeting
    brothers[1].visible = !meeting
    for (const a of arms) a.upper.visible = a.fore.visible = a.hand.visible = !meeting
    seated.userData.hood.rotation.x = .33 * Math.sin(Math.PI * u)
    // In `offer` the leader brings the note forward; in `gift` he lowers it onto the table and eases back.
    const extend = gift ? 1 : smooth(u, .08, .82)
    const setDown = gift ? smooth(u, .05, .62) : 0
    const release = gift ? smooth(u, .48, .94) : 0
    paper.position.set(0, .42 - .15 * extend - .267 * setDown, -.53 + .42 * extend + .11 * setDown)
    paper.rotation.x = .52 - .22 * extend - .30 * setDown
    paper.updateMatrix()
    for (const a of arms) {
      a.hand.position.copy(a.edge).applyMatrix4(paper.matrix)
      a.hand.position.z -= release * .32
      a.hand.position.y += release * .11
      a.hand.position.x += a.side * release * .07
      a.hand.rotation.x = paper.rotation.x
      const elbow = V(.33 * a.side, .24 + extend * .07, -.57 + extend * .065)
      fit(a.upper, a.shoulder, elbow)
      fit(a.fore, elbow, a.hand.position.clone().add(V(0, 0, -.083)))
    }
    for (const [i, robe] of brothers.entries()) {
      robe.userData.hood.rotation.x = .08 + .22 * extend
      robe.userData.hood.rotation.y = (1 - i) * (meeting ? .62 * smooth(u, .19, .64) : .24)
    }
    if (meeting) shot(cam, [-.62 + u, .35, 1.3 - .52 * u], [0, .58, -.8], 44)
    else if (gift) shot(cam, [.08 * (1 - u), .82 - .22 * u, .72 - .42 * u], [0, paper.position.y, paper.position.z], 42)
    else shot(cam, [0, .74, .96 - .16 * u], [0, .62 - .35 * extend, -.66 + .52 * extend], 45)
  }
}
