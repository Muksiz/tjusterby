// Borgå torg on a market day, filling the city block bounded by Fredsgatan,
// Mannerheimgatan, Sibeliusbulevarden and Alexandersgatan. Features Ani's Café
// (pink trailer with striped awning), a market pavilion, central granite
// fountain, berry/produce/flower stalls, clipped trees, flagpoles and crowd.
// Draped over the local terrain in one merged mesh.
import * as THREE from 'three/webgpu'
import { part, box, cyl, cone, ball, gable, merge, mesh } from '../../world/kit.js'

const LIFT = .22
const _c = new THREE.Color()

// Terrain-draped brick & granite paving with a perimeter stone curb skirt
function paving(w, d, groundY) {
  const nx = 24, nz = 14
  const dx = w / nx, dz = d / nz
  const x0 = -w / 2, z0 = -d / 2
  const pos = [], col = []
  const pushTri = (ax, ay, az, bx, by, bz, cx, cy, cz, hex) => {
    pos.push(ax, ay, az, bx, by, bz, cx, cy, cz)
    _c.set(hex)
    for (let k = 0; k < 3; k++) col.push(_c.r, _c.g, _c.b)
  }
  const pushQuad = (a, b, c, dPt, hex) => {
    pushTri(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], hex)
    pushTri(a[0], a[1], a[2], c[0], c[1], c[2], dPt[0], dPt[1], dPt[2], hex)
  }
  const yAt = (x, z) => groundY(x, z) + LIFT

  // Top paving tiles
  for (let i = 0; i < nx; i++) {
    const xa = x0 + i * dx, xb = xa + dx, xm = (xa + xb) / 2
    for (let j = 0; j < nz; j++) {
      const za = z0 + j * dz, zb = za + dz, zm = (za + zb) / 2
      const border = i === 0 || i === nx - 1 || j === 0 || j === nz - 1
      const walkway = Math.abs(xm) < 3.6 || Math.abs(zm) < 3.2
      const band = !border && !walkway && (i % 4 === 0 || j % 4 === 0)
      const hex = border ? 0xc6bcb0
        : walkway ? 0xe0d4c2
        : band ? 0xd8c9b5
        : (i + j) % 2 ? 0xc49983 : 0xcda58e
      pushQuad(
        [xa, yAt(xa, za), za],
        [xa, yAt(xa, zb), zb],
        [xb, yAt(xb, zb), zb],
        [xb, yAt(xb, za), za],
        hex,
      )
    }
  }

  // Perimeter granite curb skirt dropping into the slope so edges never float
  const skirt = 0x867e76, drop = 1.3
  for (let i = 0; i < nx; i++) {
    const xa = x0 + i * dx, xb = xa + dx
    // North edge (-z0, facing -z)
    pushQuad([xb, yAt(xb, z0), z0], [xb, yAt(xb, z0) - drop, z0], [xa, yAt(xa, z0) - drop, z0], [xa, yAt(xa, z0), z0], skirt)
    // South edge (+z1, facing +z)
    const z1 = -z0
    pushQuad([xa, yAt(xa, z1), z1], [xa, yAt(xa, z1) - drop, z1], [xb, yAt(xb, z1) - drop, z1], [xb, yAt(xb, z1), z1], skirt)
  }
  for (let j = 0; j < nz; j++) {
    const za = z0 + j * dz, zb = za + dz
    // West edge (-x0, facing -x)
    pushQuad([x0, yAt(x0, za), za], [x0, yAt(x0, za) - drop, za], [x0, yAt(x0, zb) - drop, zb], [x0, yAt(x0, zb), zb], skirt)
    // East edge (+x1, facing +x)
    const x1 = -x0
    pushQuad([x1, yAt(x1, zb), zb], [x1, yAt(x1, zb) - drop, zb], [x1, yAt(x1, za) - drop, za], [x1, yAt(x1, za), za], skirt)
  }

  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3))
  g.computeVertexNormals()
  return g
}

export function marketSquare(w, d, groundY = () => 0) {
  const parts = [paving(w, d, groundY)]
  const surf = (x, z) => groundY(x, z) + LIFT
  const put = (shape, color, x, y, z, pose) => parts.push(part(shape, color, { x, y, z, ...pose }))
  const block = (x, y, z, width, height, depth, color, pose) => put(box(width, height, depth), color, x, y, z, pose)

  const cream = 0xfff2d9, red = 0xd63e36, pine = 0x287669, dark = 0x30383c, wood = 0xa96434
  const granite = 0x9b958e, stone = 0x76706b, navy = 0x2f5378, ochre = 0xf2b53b, pink = 0xf6a8b9

  function person(x, z, coat, hair) {
    const y = surf(x, z)
    for (const dx of [-.09, .09]) block(x + dx, y - .12, z, .11, .52, .13, dark)
    put(cyl(.18, .15, .46, 7), coat, x, y + .36, z)
    put(ball(.16, 0), 0xefb58e, x, y + .95, z)
    put(ball(.17, 0), hair, x, y + 1.03, z, { sy: .66 })
  }

  function umbrellaTable(x, z, topColor) {
    const y = surf(x, z)
    put(cyl(.56, .56, .09, 10), cream, x, y + .56, z)
    put(cyl(.05, .05, 1.95, 6), dark, x, y - .2, z)
    put(cone(1.18, .4, 8), topColor, x, y + 1.72, z)
    for (const [dx, dz] of [[-.76, 0], [.76, 0], [0, -.76], [0, .76]]) {
      put(cyl(.21, .16, .48, 6), wood, x + dx, y - .15, z + dz)
    }
  }

  function bench(x, z, ry = 0) {
    const y = surf(x, z), c = Math.cos(ry), s = Math.sin(ry)
    const at = (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c]
    for (const lx of [-.75, .75]) {
      const [px, pz] = at(lx, 0)
      block(px, y - .2, pz, .12, .56, .42, dark, { ry })
    }
    block(x, y + .36, z, 2.0, .1, .48, wood, { ry })
    const [bx, bz] = at(0, .21)
    block(bx, y + .46, bz, 2.0, .36, .09, wood, { ry })
  }

  function planterTree(x, z, scale = 1) {
    const y = surf(x, z)
    block(x, y - .35, z, 1.35, .82, 1.35, stone)
    block(x, y + .44, z, 1.48, .1, 1.48, granite)
    put(cyl(.11 * scale, .15 * scale, 1.85 * scale, 6), wood, x, y + .45, z)
    // Clipped topiary with a dark lower tier and fresh growth along the crown.
    put(ball(1.2 * scale, 1), 0x50843d, x, y + 2.11 * scale, z, { sy: .76 })
    put(ball(1.06 * scale, 1), 0x76a749, x, y + 2.84 * scale, z, { sy: .91, ry: .5 })
    for (let i = 0; i < 5; i++) {
      const a = i * Math.PI * .4 + x
      put(ball(.43 * scale, 0), i % 2 ? 0x689945 : 0x84b453, x + Math.cos(a) * .79 * scale,
        y + 2.53 * scale, z + Math.sin(a) * .79 * scale)
    }
  }

  function lamp(x, z) {
    const y = surf(x, z)
    put(cyl(.12, .18, .55, 6), dark, x, y - .25, z)
    put(cyl(.06, .08, 3.1, 6), dark, x, y + .25, z)
    put(ball(.24, 0), 0xfff5d6, x, y + 3.45, z)
    put(cone(.32, .16, 6), dark, x, y + 3.65, z)
  }

  // Market stall facing +z (dir = 1) or -z (dir = -1)
  function stall(x, z, dir, canvas, produce) {
    const y = surf(x, z)
    for (const dx of [-1.25, 1.25]) for (const dz of [-1.15, 1.15]) {
      block(x + dx, y - .3, z + dz, .07, 2.05, .07, cream)
    }
    block(x, y + 1.68, z, 2.9, .18, 2.7, canvas)
    put(cone(2.0, .78, 4), canvas, x, y + 1.86, z, { ry: Math.PI / 4 })
    person(x, z - dir * .35, pine, cream)
    const front = z + dir * .88
    block(x, y - .25, front, 2.45, .84, .66, wood)
    for (let i = -1; i <= 1; i++) {
      const cx = x + i * .78
      block(cx, y + .59, front, .7, .15, .64, 0xe9b061)
      for (const dx of [-.16, .16]) for (const dz of [-.14, .14]) {
        put(ball(.16, 0), produce[i + 1], cx + dx, y + .78, front + dz)
      }
    }
  }

  // 1. Central octagonal granite fountain & surrounding benches
  {
    const y = surf(0, 0)
    put(cyl(3.2, 3.4, .75, 8), granite, 0, y - .35, 0)
    put(cyl(2.65, 2.65, .14, 8), 0x6ea6b8, 0, y + .34, 0)
    put(cyl(.65, .9, 1.8, 8), stone, 0, y + .35, 0)
    put(cyl(1.15, .35, .36, 8), granite, 0, y + 2.0, 0)
    put(cyl(.22, .32, 1.2, 8), dark, 0, y + 2.35, 0)
    put(ball(.36, 0), 0xfff0c2, 0, y + 3.68, 0)
    bench(0, -5.2, Math.PI)
    bench(0, 5.2, 0)
    bench(-5.2, 0, Math.PI / 2)
    bench(5.2, 0, -Math.PI / 2)
  }

  // 2. Ani's Café (pink trailer with red-and-cream striped awning) & terrace on the NW side
  {
    const cx = -21, cz = -13.5, y = surf(cx, cz)
    for (const dx of [-1.4, 1.4]) put(cyl(.32, .32, .18, 10), dark, cx + dx, y + .22, cz - .78, { rx: Math.PI / 2 })
    block(cx, y - .15, cz, 5.2, .45, 2.0, dark)
    block(cx, y + .28, cz, 5.2, .82, 1.9, pink)
    block(cx, y + 1.1, cz - .08, 5.2, 1.05, 1.72, pink)
    block(cx, y + 1.1, cz + .82, 4.8, 1.0, .08, dark)
    for (const dx of [-2.45, 0, 2.45]) block(cx + dx, y + 1.1, cz + .86, .22, 1.05, .22, pink)
    block(cx, y + 2.15, cz, 5.38, .16, 2.08, cream)
    block(cx, y + 1.04, cz + 1.04, 5.1, .09, .5, cream)
    for (let i = 0; i < 21; i++) {
      const x = cx - 2.5 + i * .25, col = i % 2 ? cream : red
      put(box(.25, .06, 1.35), col, x, y + 2.12, cz + 1.62, { rx: .14 })
      block(x, y + 1.88, cz + 2.28, .25, .16, .06, col)
    }
    // Chalkboard menu
    const mx = cx - 3.3, mz = cz + 1.7, my = surf(mx, mz)
    block(mx, my - .15, mz, .62, 1.05, .1, dark)
    for (let i = 0; i < 4; i++) block(mx, my + .38 + i * .12, mz + .06, i % 2 ? .42 : .3, .03, .02, cream)
    // Café terrace umbrella tables
    umbrellaTable(-25.5, -8.5, pine)
    umbrellaTable(-21.0, -8.5, red)
    umbrellaTable(-16.5, -8.5, pine)
    umbrellaTable(-23.2, -5.2, ochre)
    umbrellaTable(-18.5, -5.2, red)
    person(-20.2, -11.4, pine, wood)
    person(-21.3, -11.1, 0xf8ba39, dark)
    person(-19.1, -10.8, navy, cream)
  }

  // 3. Wooden Market Pavilion / Coffee Kiosk on the NE side
  {
    const kx = 22.5, kz = -12.5, y = surf(kx, kz)
    block(kx, y - .35, kz, 7.6, .65, 4.8, stone)
    block(kx, y + .3, kz, 7.2, 2.5, 4.4, cream)
    for (const dx of [-3.55, 0, 3.55]) block(kx + dx, y + .3, kz + 2.22, .22, 2.5, .16, red)
    block(kx, y + 1.15, kz + 2.22, 5.2, 1.1, .08, dark)
    block(kx, y + 1.08, kz + 2.46, 5.4, .1, .52, wood)
    put(gable(7.8, 5.0, 1.75, .25), 0x3b4248, kx, y + 2.8, kz)
    for (let i = 0; i < 16; i++) {
      const x = kx - 2.62 + i * .35
      put(box(.35, .06, 1.1), i % 2 ? cream : pine, x, y + 2.38, kz + 2.75, { rx: .18 })
    }
    umbrellaTable(19.2, -6.8, red)
    umbrellaTable(23.0, -6.8, pine)
    umbrellaTable(26.8, -6.8, ochre)
    person(22.2, -9.4, red, dark)
    person(23.4, -9.2, navy, wood)
  }

  // 4. Market stalls — four lively rows of berries, produce, flowers & bakery
  const berries = [red, 0x48467e, 0xf65942]
  const greens = [0x81b742, 0xff9225, 0x459647]
  const flowers = [0xf479a3, 0xf9d142, 0x9b6bd4]
  const bakery = [0xd69652, 0xf0c97a, 0xa86032]

  // North row along the Mannerheimgatan side (facing +z)
  stall(-9.0, -12.8, 1, red, berries)
  stall(-2.5, -12.8, 1, cream, flowers)
  stall(4.0, -12.8, 1, pine, greens)
  stall(10.5, -12.8, 1, ochre, bakery)

  // South-West double aisle (facing each other across z = 10.75)
  stall(-23.5, 6.8, 1, cream, greens)
  stall(-17.0, 6.8, 1, red, berries)
  stall(-10.5, 6.8, 1, navy, flowers)
  stall(-23.5, 14.7, -1, ochre, bakery)
  stall(-17.0, 14.7, -1, pine, greens)
  stall(-10.5, 14.7, -1, red, berries)

  // South-East double aisle (facing each other across z = 10.75)
  stall(10.5, 6.8, 1, red, berries)
  stall(17.0, 6.8, 1, cream, flowers)
  stall(23.5, 6.8, 1, ochre, greens)
  stall(10.5, 14.7, -1, pine, greens)
  stall(17.0, 14.7, -1, navy, bakery)
  stall(23.5, 14.7, -1, cream, berries)

  // 5. Flagpoles near the Sibeliusbulevarden entrance
  for (const [z, flagCol] of [[-2.6, 0xffffff], [0, 0x2659a8], [2.6, 0xffffff]]) {
    const fx = 31.2, fy = surf(fx, z)
    put(cyl(.06, .09, 6.2, 6), 0xf0f0ee, fx, fy - .3, z)
    put(ball(.11, 0), 0xe6b83c, fx, fy + 5.95, z)
    block(fx + .65, fy + 5.05, z, 1.25, .72, .06, flagCol)
    if (flagCol === 0xffffff) {
      block(fx + .65, fy + 5.34, z, 1.25, .14, .08, 0x1d4f9c)
      block(fx + .48, fy + 5.05, z, .14, .72, .08, 0x1d4f9c)
    }
  }

  // 6. Clipped trees in granite planters framing the four streets
  for (const x of [-33.5, 33.5]) {
    for (const z of [-17.5, -7.2, 7.2, 17.5]) planterTree(x, z, 1.05)
  }
  for (const z of [-18.5, 18.5]) {
    for (const x of [-15, 15]) planterTree(x, z, .95)
  }

  // 7. Perimeter benches & lampposts
  bench(-31.5, -2.4, Math.PI / 2)
  bench(-31.5, 2.4, Math.PI / 2)
  bench(-28, -18.5, Math.PI)
  bench(28, -18.5, Math.PI)
  bench(-28, 18.5, 0)
  bench(28, 18.5, 0)
  bench(0, -18.5, Math.PI)
  bench(0, 18.5, 0)

  for (const [lx, lz] of [
    [-29, -3.6], [-29, 3.6], [29, -3.6], [29, 3.6],
    [-11, -3.6], [11, -3.6], [-11, 3.6], [11, 3.6],
  ]) lamp(lx, lz)

  // 8. Market crowd browsing the stalls and strolling the promenades
  const shoppers = [
    [-22.5, 10.4, 0x4871ac, dark], [-19.4, 11.2, red, wood], [-16.2, 10.1, 0x865583, cream],
    [-12.8, 11.0, pine, 0xeaba56], [-9.4, 10.3, 0xf8ba39, dark], [-14.2, 11.8, 0x4583a4, wood],
    [9.8, 10.5, 0x4871ac, cream], [13.2, 11.1, red, dark], [16.5, 10.2, 0x865583, wood],
    [19.8, 11.3, pine, dark], [22.6, 10.4, 0xf8ba39, cream], [25.2, 11.0, navy, wood],
    [-8.5, -9.2, 0x4583a4, dark], [-4.8, -9.5, red, cream], [-1.8, -9.0, pine, wood],
    [3.8, -9.4, 0x865583, dark], [7.4, -9.1, 0xf8ba39, wood], [10.8, -9.5, navy, cream],
    [-14.5, -1.2, red, dark], [-13.4, -.7, navy, cream], [-7.2, 1.4, pine, wood],
    [7.8, -1.1, 0x4871ac, dark], [14.2, .9, 0x865583, cream], [15.3, 1.5, 0xf8ba39, wood],
    [23.5, -.8, red, dark], [-26.5, .8, 0x4583a4, cream], [1.8, 8.2, pine, dark],
    [-1.9, -6.8, navy, wood],
  ]
  for (const [sx, sz, coat, hair] of shoppers) person(sx, sz, coat, hair)

  return mesh(merge(parts))
}
