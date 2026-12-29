// The handoff across the council table. The banknote is the one that buys
// the four tractors in council.js. Its front edge faces the player's seat.
import { batch } from '../../arkivet-lib/model.js'
import { T, node, form, fit, oval, shot, brass, slab } from '../../trailer/art/workshop.js'
import { robeMesh } from '../../under-the-refinery/cult.js'

const smooth = T.MathUtils.smoothstep
const V = (x, y, z) => new T.Vector3(x, y, z)

// The fingers support the paper from below and the thumb closes over its edge.
function grip(parent, player) {
  const hand = node(parent)
  const colour = player ? 0xb77854 : 0x27232a
  const side = player ? 1 : -1
  oval(hand, colour, 0, -.024, .044 * side, .055, .029, .067)
  for (let i = 0; i < 4; i++) {
    const x = (i - 1.5) * .023
    oval(hand, colour, x, -.015, -.026 * side, .013, .013, .054 - .004 * Math.abs(i - 1))
  }
  const thumb = oval(hand, colour, -.038 * side, .016, -.008 * side, .018, .016, .058)
  thumb.rotation.y = .48
  oval(hand, colour, -.03 * side, 0, .029 * side, .024, .024, .031)
  if (player) {
    oval(hand, 0xd19272, -.053, .029, -.04, .011, .004, .015).rotation.y = .48
    slab(hand, brass, 0, -.018, .105, .094, .065, .018, .007)
  }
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
  const shoulder = V(-.19, .53, -.8)
  const sleeve = (a, b, colour) => form(group, new T.CylinderGeometry(a, b, 1, 24), colour)
  const upper = sleeve(.098, .113, 0x15382d), fore = sleeve(.106, .09, 0x163a31)
  const coat = sleeve(.064, .096, 0x353942)
  const giver = grip(group, false), taker = grip(group, true)
  const left = V(-.14, 0, -.13), right = V(.14, 0, .13)
  return (cam, id, u) => {
    group.visible = id === 'offer' || id === 'gift' || id === 'council'
    paper.position.set(0, .003, 0)
    paper.rotation.x = 0
    if (!group.visible) return
    const gift = id === 'gift', meeting = id === 'council'
    seated.visible = meeting
    brothers[1].visible = upper.visible = fore.visible = giver.visible = taker.visible = coat.visible = !meeting
    seated.userData.hood.rotation.x = .33 * Math.sin(Math.PI * u)
    const extend = gift ? 1 : smooth(u, .1, .77)
    const take = gift ? smooth(u, 0, .9) : 0
    const reach = gift ? 1 : smooth(u, .55, .91)
    const withdraw = gift ? smooth(u, .53, .9) : 0
    const release = gift ? smooth(u, 0, .45) : 0
    paper.position.set(0, .42 - .17 * extend - .247 * take, -.53 + .44 * extend + .09 * take)
    paper.rotation.x = .55 - .24 * extend - .31 * take
    paper.updateMatrix()
    giver.position.copy(left).applyMatrix4(paper.matrix)
    giver.position.z -= release * .39
    giver.position.y += release * .12
    giver.position.x -= release * .08
    giver.rotation.x = paper.rotation.x
    const elbow = V(-.32, .24 + extend * .07, -.57 + extend * .065)
    fit(upper, shoulder, elbow)
    fit(fore, elbow, giver.position.clone().add(V(0, 0, -.083)))
    taker.position.copy(right).applyMatrix4(paper.matrix)
    taker.position.z += .84 * (1 - reach) + .63 * withdraw
    taker.position.y += .052 * withdraw - .13 * (1 - reach)
    taker.rotation.x = paper.rotation.x
    fit(coat, V(.42, .12, .87), taker.position.clone().add(V(0, -.02, .113)))
    for (const [i, robe] of brothers.entries()) {
      robe.userData.hood.rotation.x = .07 + .22 * extend
      robe.userData.hood.rotation.y = (1 - i) * (meeting ? .62 * smooth(u, .19, .64) : .24)
    }
    if (meeting) shot(cam, [-.62 + u, .35, 1.3 - .52 * u], [0, .58, -.8], 44)
    else if (gift) shot(cam, [.06 * (1 - u), .84 - .24 * u, .66 - .45 * u], [0, paper.position.y, paper.position.z], 42)
    else shot(cam, [0, .74, .94 - .16 * u], [0, .64 - .37 * extend, -.67 + .55 * extend], 45)
  }
}
