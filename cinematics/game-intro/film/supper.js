// The council's place setting, seen across the table from the diner's seat in council.js.
import { T, PI, cos, sin, form, node, turn, oval, tube, rod, hoop, slab, finish, steel, surfaceMat, surface } from '../../trailer/art/workshop.js'

function silverware(p) {
  // The diner sits at -Z. The fork is on their left, with the knife blade facing the plate.
  for (const s of [-1, 1]) {
    const g = node(p, .226 * s, .006, -.018)
    slab(g, steel, 0, 0, -.07, .017, .011, .136, .005)
    slab(g, 0x43332a, 0, .005, -.074, .013, .002, .119, .001)
    for (const z of [-.118, -.032]) oval(g, steel, 0, .006, z, .002, .0007, .002)
    if (s > 0) {
      tube(g, steel, .004, [0, 0, -.01], [0, .007, .028], [0, .005, .051])
      slab(g, steel, 0, .005, .056, .026, .004, .022, .002)
      for (let j = 0; j < 4; j++) {
        const x = (j - 1.5) * .007
        tube(g, steel, .00185, [x, .005, .062], [x, .003, .079], [x, .008, .112])
      }
    } else {
      const blade = new T.Shape()
      blade.moveTo(-.006, -.005)
      blade.lineTo(-.006, .121)
      blade.bezierCurveTo(.021, .119, .012, .075, .012, -.005)
      blade.closePath()
      form(g, new T.ExtrudeGeometry(blade, { depth: .0018, bevelSegments: 3, bevelSize: .001, bevelThickness: .001 }), steel).rotation.x = PI / 2
    }
  }
}

function garnish(dish, s) {
  const g = node(dish, .112 * s, .035, -.068)
  g.rotation.set(-1.06, .55 * s, .2)
  const half = (r, z, colour) => form(g, new T.CircleGeometry(r, 48, 0, PI), colour, 0, 0, z)
  const skin = new T.CylinderGeometry(.043, .043, .022, 48, 1, false, 0, PI)
  form(g, skin, 0xe7a611).rotation.set(PI / 2, 0, -PI / 2)
  half(.041, .0111, 0xfff0bc)
  half(.038, .0112, 0xffd64b)
  for (let i = 0; i <= 6; i++) {
    const a = i * PI / 6
    rod(g, 0xffefb8, .0007, [0, 0, .0115], [.038 * cos(a), .038 * sin(a), .0115])
  }
  for (let j = 0; j < 3; j++) {
    const sprig = node(dish, .114 * s, .032, -.01)
    sprig.rotation.set(.02 + .22 * j, s * (-.86 + .4 * j), 0)
    rod(sprig, 0x466827, .001, [0, 0, 0], [0, 0, -.083])
    for (let i = 1; i < 13; i++) for (const e of [-1, 1]) {
      const leaf = oval(sprig, j === 1 ? 0x4c7326 : 0x74952c, e * .005, .002, -.006 * i, .0011, .001, .011)
      leaf.rotation.y = -e * (.41 + .33 * sin(i))
    }
  }
}

export function lobster(dish) {
  silverware(dish)
  turn(dish, finish(0xfaf5e9, .22), 0, 0, 0, [
    [0, 0], [.11, .001], [.164, .017], [.195, .027], [.195, .031], [.166, .024], [.115, .01], [0, .009],
  ])
  for (const r of [.19, .186]) hoop(dish, steel, 0, .031 - (.19 - r) * .25, 0, r, .0008, 'y')
  const shell = surfaceMat(0xba3018, 'shell', 4, .31, .0005)
  const coral = surfaceMat(0xe6491b, 'shell', 3, .33, .00045)
  const seam = finish(0x782014, .4)
  // Overlapping abdominal plates narrow into five flat tail fins.
  for (let i = -2; i <= 2; i++)
    oval(dish, coral, .012 * i, .029, -.146 + .004 * Math.abs(i), .012, .004, .028).rotation.y = -.38 * i
  for (let j = 0; j < 6; j++) {
    const z = -.127 + .019 * j, w = .019 + .0033 * j
    oval(dish, j % 2 ? coral : shell, 0, .029 + .003 * j, z, w, w * .77, .018)
    for (const s of [-1, 1])
      oval(dish, shell, s * w * .84, .028, z - .004, .006, .009, .014).rotation.y = -.46 * s
  }
  oval(dish, shell, 0, .047, .019, .042, .036, .064)
  for (const s of [-1, 1]) {
    garnish(dish, s)
    for (let i = 0; i < 4; i++) {
      const z = -.035 + i * .019
      const knee = [(.061 + i * .004) * s, .04 + .006 * sin(i + s), z - .024 + i * .009]
      const ankle = [(.083 + i * .008) * s, .021, z - .047 + i * .015]
      rod(dish, coral, .005, [.023 * s, .031, z], knee)
      oval(dish, shell, ...knee, .006)
      rod(dish, shell, .004, knee, ankle)
      rod(dish, coral, .002, ankle, [ankle[0] - s * .01, .012, ankle[2] - .015])
    }
    const elbow = [s * .079, .032, .027]
    rod(dish, coral, .011, [.028 * s, .039, .05], elbow)
    oval(dish, seam, ...elbow, .012)
    rod(dish, shell, .013, elbow, [s * .086, .037, .071])
    const claw = node(dish, .086 * s, .042, .083)
    claw.rotation.y = -.37 * s
    claw.scale.set(s, 1, s > 0 ? 1 : .93)
    oval(claw, shell, 0, 0, 0, .033, .02, .046)
    // Taper both mandibles to curved tips with small interlocking teeth.
    for (const e of [-1, 1]) {
      const geo = surface(32, 18, (u, v) => {
        const a = 2 * PI * u, r = (e > 0 ? .018 : .011) * (1 - v ** 1.6)
        return [e * (.016 + .005 * sin(v * PI) - .012 * v ** 3) + r * cos(a), r * sin(a) * .8, .012 + v * (e > 0 ? .077 : .069)]
      })
      geo.setIndex(Array.from(geo.index.array).reverse())
      geo.computeVertexNormals()
      form(claw, geo, e > 0 ? shell : coral)
      for (let j = 0; j < 5; j++) oval(claw, coral, e * (.007 + .001 * j), 0, .038 + j * .008, .003)
    }
    rod(dish, seam, .0045, [s * .015, .062, .066], [s * .023, .072, .077])
    oval(dish, finish(0x201916, .14), s * .023, .072, .077, .005)
    tube(dish, coral, .0012, [.014 * s, .056, .067], [.016 * s, .077, .115], [.078 * s, .086, .158], [.156 * s, .02, .17])
    for (let j = 0; j < 8; j++)
      oval(dish, coral, s * (.01 + .003 * sin(j)), .08 - .0006 * (j - 2) ** 2, j * .009, .0025)
  }
}
