// A handful of silhouettes along the E18. Each is built with its own stretch of road, in
// local coordinates (+x towards Lovisa, +z to the right), and drawn as one mesh per material.
import * as THREE from 'three/webgpu'
import { MAT, part, merge, mesh, box, cyl, cone, ball, gable } from './kit.js'
import { rng } from './geo.js'
import { DAM, HEAD } from './e18trip.js'

const steel = 0x879395, slate = 0x41494b, brick = 0x9c4937, glass = 0x416070, stone = 0xa39f92, white = 0xf1eee2

// A slow three-bladed turbine facing back towards Borgå. The long
// taper and a wider shoulder just outboard of the hub keep the blades legible far off.
function turbine(parts) {
  parts.push(part(cyl(1.35, 2.8, 85), white, { y: -3 }), part(box(8, 3.6, 3.6), white, { x: 1, y: 80.2 }),
    part(box(1.1, .6, 1.1), 0xb5392d, { x: 4, y: 83.8 }))
  const blade = merge([
    part(cyl(1.7, .8, 8, 7), white, { sx: .44 }),
    part(cyl(.13, 1.7, 31, 7), white, { y: 8, sx: .44, rx: -.04 }),
  ])
  return merge([part(ball(2), white, { sx: 1.45 }), blade, blade.clone().rotateX(2 * Math.PI / 3), blade.clone().rotateX(-2 * Math.PI / 3)])
}

// A grain dryer and three galvanised bins behind one of the red barns.
function silos(parts) {
  parts.push(part(box(5, 23, 7), brick, { x: -9, y: -3 }), part(gable(5, 7, 2, .4), slate, { x: -9, y: 20 }),
    part(box(19, .8, .8), steel, { y: 16.8 }))
  for (const x of [-3, 3, 9]) {
    parts.push(part(cyl(2.8, 2.8, 17), 0xc3c6c3, { x, y: -3 }), part(cone(3, 2.4), steel, { x, y: 14 }),
      part(cyl(.38, .38, 1), slate, { x, y: 16 }))
    for (const y of [5, 9, 13]) parts.push(part(cyl(2.85, 2.85, .2), steel, { x, y }))
  }
}

// A pale timber church with a dark shingled spire.
function church(parts) {
  parts.push(part(box(23, 4, 11), stone, { y: -3 }), part(box(22, 8, 10), 0xf2deb1, { y: 1 }),
    part(gable(22, 10, 5, .6), slate, { y: 9 }), part(box(7, 19, 7), white, { x: -8 }),
    part(cyl(3.2, 5.6, 3, 4), slate, { x: -8, y: 19, ry: Math.PI / 4 }),
    part(cyl(3.1, 3.1, 4, 8), white, { x: -8, y: 22 }), part(cone(3.7, 13, 8), slate, { x: -8, y: 26 }),
    part(box(.32, 3, .32), 0xb19049, { x: -8, y: 38 }), part(box(1.8, .32, .32), 0xb19049, { x: -8, y: 40 }))
  for (const side of [-1, 1]) {
    for (const x of [-2, 1.5, 5, 8.5]) parts.push(part(box(1.5, 4, .2), glass, { x, y: 3, z: side * 5 }))
    parts.push(part(box(2.5, 4, .2), slate, { x: -8, y: 14, z: side * 3.5 }),
      part(box(.2, 4, 2.5), slate, { x: -8 + side * 3.5, y: 14 }))
  }
}

// The flared concrete water tower just above the treeline.
function tower(parts) {
  parts.push(part(cyl(3.5, 4, 29), stone, { y: -4 }), part(cyl(12, 3.5, 8, 20), stone, { y: 25 }),
    part(cyl(12, 12, 5, 20), 0xd4cdc0, { y: 33 }), part(cyl(11.9, 11.9, 1.2, 20), glass, { y: 38 }),
    part(cyl(3, 12.5, 1.6, 20), slate, { y: 39.2 }), part(cyl(.16, .22, 7), steel, { y: 40 }))
}

// The powerhouse looks downstream at the bridge. Granite footings, deep window
// reveals, a copper roof, three spillways and the service walk across the gates.
function hydro(parts) {
  const copper = 0x466960
  parts.push(part(box(65, HEAD + 4, 5), stone, { y: -3 }),
    part(box(25, 9, 15), 0x817e73, { x: 17, y: -3 }),
    part(box(24, 11, 14), brick, { x: 17, y: 6 }),
    part(gable(24, 14, 3, .7), copper, { x: 17, y: 17 }),
    part(box(25, .6, 15), copper, { x: 17, y: 16.6 }),
    part(box(10, 2, 3), copper, { x: 17, y: 19 }))
  for (const x of [8, 12.5, 17, 21.5, 26]) {
    parts.push(part(box(2.9, 7, .25), glass, { x, y: 8, z: -7 }),
      part(box(.18, 7, .35), stone, { x, y: 8, z: -7 }),
      part(box(3, .18, .35), stone, { x, y: 13, z: -7 }),
      part(box(3.4, .35, .6), stone, { x, y: 7.8, z: -7 }))
  }
  for (const x of [5, 29]) for (const z of [-3, 0, 3]) parts.push(part(box(.25, 6, 1.8), glass, { x, y: 9, z }))
  for (const x of [9, 15, 21]) parts.push(part(box(5, 5, .4), 0x26373a, { x, y: -1, z: -7.5 }))
  for (const x of [-22, -13, -4, 5]) {
    parts.push(part(box(1.6, 10, 10), 0xc5c1b6, { x, y: -3, z: -1.5 }),
      part(box(1, 3, 1), slate, { x, y: 7 }))
  }
  parts.push(part(box(29, .6, 2), slate, { x: -8.5, y: 6.7 }),
    part(box(29, .45, 1.3), 0xb37137, { x: -8.5, y: 10 }))
}

// Calm headpond and darker tailwater. The sheets extend into the banks. Sloping
// tongues of white water and small fans of foam break up the three outlets.
function* river() {
  const parts = [], r = rng(1875)
  for (const [y, a, b] of [[0, -DAM - 152, 0], [HEAD, 0, 152 - DAM]]) {
    const sheet = new THREE.PlaneGeometry(144, b - a, 16, Math.ceil((b - a) / 5))
    const water = part(sheet, 0x457987, { y, z: (a + b) / 2, rx: -Math.PI / 2 })
    const { position, color } = water.attributes
    for (let i = 0; i < position.count; i++) {
      const x = position.getX(i), z = position.getZ(i)
      const k = .92 + .065 * Math.cos(z * .31 + x * .25) + .32 * Math.abs(x) / 72
      color.setXYZ(i, color.getX(i) * k, color.getY(i) * k, color.getZ(i) * k)
    }
    parts.push(water)
    yield
  }
  // Narrow streaks in the current.
  const streaks = []
  for (let i = 0; i < 145; i++) {
    const z = r.range(-DAM - 110, 64), x = r.range(-34, 34), y = (z < 0 ? 0 : HEAD) + .04
    streaks.push(x, y, z, x + .24, y, z + r.range(1, 5), x + .44, y, z)
  }
  const lines = new THREE.BufferGeometry()
  lines.setAttribute('position', new THREE.Float32BufferAttribute(streaks, 3))
  lines.computeVertexNormals()
  parts.push(part(lines, 0x74a3ab))
  for (const x of [-17.5, -8.5, .5]) {
    parts.push(part(box(7.5, .7, 8), 0x94c4cc, { x, y: 2.3, z: -5, rx: -.82 }))
    for (let i = 0; i < 9; i++) parts.push(part(box(r.range(.12, .5), .12, r.range(4, 7)), r.pick([0xc3e1df, 0xadd7da]),
      { x: x + i * .8 - 3.2, y: 2.8, z: -5.52, rx: -.82 }))
    for (let i = 0; i < 15; i++) parts.push(part(ball(1, 0), r.pick([0xdef2ee, 0x8dbfc2]), {
      x: x + r.range(-3, 3), y: .1, z: r.range(-11, -7), sx: r.range(.6, 1.8), sy: r.range(.4, 1), sz: r.range(2, 5),
    }))
    yield
  }
  // Pink and grey boulders where the river rounds the toes of the banks.
  for (const [x, z] of [[-36, -22], [34, -18], [-33, -110], [47, -123]]) {
    for (let i = 0; i < 6; i++) {
      const size = r.range(.7, 2.5)
      parts.push(part(ball(size, 0), r.pick([0x807d74, 0x746664, 0x938e85]), {
        x: x + r.range(-3, 3), z: z + r.range(-4, 4), ry: r.range(0, 3), sy: .75,
      }))
    }
  }
  yield
  return merge(parts)
}

const builders = { wind: turbine, silos, hydro, church, tower }
export function* buildSight(group, site) {
  const parts = [], blades = builders[site.kind](parts)
  const base = mesh(merge(parts), MAT.vc, { shadow: false })
  base.name = site.kind
  base.position.set(site.x, site.y, site.z)
  base.rotation.y = site.a
  base.updateMatrix(); base.matrixAutoUpdate = false
  group.add(base)
  if (site.kind === 'hydro') {
    yield
    base.add(mesh(yield* river(), MAT.vcShiny, { shadow: false }))
  }
  if (blades) {
    const rotor = mesh(blades, MAT.vc, { shadow: false })
    rotor.position.set(-3.6, 82, 0)
    base.add(rotor)
    return rotor
  }
  return null
}
