// The council's folded mantles and the leader's presentation tray for council.js.
import { T, V, node, slab, shot, finish, brass, sin, cos, tau } from '../../trailer/art/workshop.js'
import { robeMesh } from '../../under-the-refinery/cult.js'

const smooth = T.MathUtils.smoothstep

// The underside of the tray and the camera use the same path as the cloth.
const trayY = reach => .389 - .144 * reach
const trayZ = reach => -.315 + .32 * reach
const tilt = reach => .34 - .04 * reach

// One sweep from shoulder to shoulder keeps the two bell cuffs closed at their seam.
// The leader's two offering poses share the same rings so the cloth can follow the tray.
function sleeves(reach) {
  const offering = reach != null
  const y = offering ? trayY(reach) - .105 : .18
  const z = offering ? trayZ(reach) - .052 : -.43
  const side = s => [
    V(.16 * s, .52, -.80),
    V(.219 * s, .41, -.769),
    V(.274 * s, offering ? .215 : .149, offering ? -.62 + .18 * reach : -.634),
    V(.212 * s, y - .035, z - .086),
    V(.104 * s, y - .004, z - .012),
  ]
  const path = new T.CatmullRomCurve3([...side(-1), V(0, y, z), ...side(1).reverse()])
  const rings = 128, sides = 48
  const geo = new T.TubeGeometry(path, rings, 1, sides)
  const pos = geo.attributes.position, colours = new T.BufferAttribute(new Float32Array(pos.count * 3), 3)
  const wool = new T.Color(0x1e2024), hem = new T.Color(0x1e5838), seam = new T.Color(0x101715)
  const centre = V(), offset = V()
  for (let j = 0; j <= rings; j++) {
    const d = Math.abs(j - rings / 2)
    const flare = 1 - smooth(d, 1, 32)
    const r = .09 + .041 * flare - .018 * smooth(d, 44, 64) - (d === 0 ? .009 : 0)
    const dye = d === 0 ? seam : d <= 2 ? hem : wool
    path.getPointAt(j / rings, centre)
    for (let i = 0; i <= sides; i++) {
      const k = j * (sides + 1) + i, a = tau * i / sides
      const fold = .067 * sin(7 * a + d * .12) + .028 * cos(4 * a + d * .61)
      offset.fromBufferAttribute(pos, k).sub(centre).multiplyScalar(r * (1 + fold))
      if (offset.y < 0) offset.y *= 1 + .38 * flare
      // The weight of the tray flattens the tops of the supporting cuffs.
      let h = centre.y + offset.y
      if (offering) h = Math.min(h, trayY(reach) - .025 - Math.tan(tilt(reach)) * (centre.z + offset.z - trayZ(reach)))
      pos.setXYZ(k, centre.x + offset.x, .84 + Math.max(.005, h), .83 + centre.z + offset.z)
      colours.setXYZ(k, dye.r, dye.g, dye.b)
    }
  }
  geo.setAttribute('color', colours)
  geo.computeVertexNormals()
  return geo
}

export function family(scene, paper) {
  const group = node(scene)
  group.visible = false
  const folded = sleeves(), raised = sleeves(0), extended = sleeves(1)
  for (const key of ['position', 'normal']) raised.morphAttributes[key] = [extended.attributes[key]]
  const brothers = [-1, 0, 1].map(i => {
    const robe = robeMesh({ joined: folded })
    group.add(robe)
    robe.position.set(.8 * i, -.84, -.83)
    robe.rotation.y = -.12 * i
    return robe
  })
  const rest = brothers[1].userData.sleeves
  const carry = new T.Mesh(raised, rest.children[0].material)
  brothers[1].add(carry)
  // Narrow brass inlay around a dark, felt-lined wooden tray.
  slab(paper, finish(0x432719, .41), 0, -.014, 0, .639, .024, .334, .011)
  slab(paper, brass, 0, -.004, 0, .625, .006, .32, .003)
  slab(paper, finish(0x15382e, .97), 0, -.002, 0, .614, .003, .309, .001)
  paper.visible = false

  return (cam, id, u) => {
    group.visible = id === 'offer' || id === 'council'
    if (!group.visible) return
    const meeting = id === 'council'
    rest.visible = meeting
    carry.visible = !meeting
    const extend = meeting ? 0 : smooth(u, .12, .78)
    carry.morphTargetInfluences[0] = extend
    paper.position.set(0, trayY(extend), trayZ(extend))
    paper.rotation.x = tilt(extend)
    for (const [i, robe] of brothers.entries()) {
      robe.userData.hood.rotation.x = .08 + .22 * extend
      robe.userData.hood.rotation.y = (1 - i) * (meeting ? .62 * smooth(u, .19, .64) : .24)
    }
    if (meeting) shot(cam, [-.62 + u, .35, 1.3 - .52 * u], [0, .51, -.8], 44)
    else {
      const push = smooth(u, .18, 1)
      shot(cam, [0, .738 - .098 * push, .96 - .39 * push],
        [0, paper.position.y + .189 * (1 - extend), paper.position.z - .13 * (1 - extend)], 49 - 8 * push)
    }
  }
}
