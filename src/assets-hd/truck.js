// Shared running gear and two heights of the same forward-control cab. All dimensions in the imports' units.
import * as THREE from 'three/webgpu'
import { mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { Builder } from './hdkit.js'
import { COLOUR } from './palette.js'

export const PAINT = 0xffffff, IRON = 0x464c50, DARK = 0x25292d, STEEL = 0x929b9d, ALLOY = 0xc7c9c4
const RUBBER = 0x202124, TREAD = 0x313236
const up = new THREE.Vector3(0, 1, 0)
const thinTube = new THREE.CylinderGeometry(1, 1, 1, 8)
const tube = new THREE.CylinderGeometry(1, 1, 1, 16)

// Only copy the visible faces of imported relief artwork onto the new panels.
export function artwork(kit, source, accept, project) {
  const { position: p, normal: n, color } = source.attributes
  const tint = new THREE.Color()
  const point = j => project(p.getX(j), p.getY(j), p.getZ(j))
  for (let i = 0; i < p.count; i += 3) {
    const c = tint.fromBufferAttribute(color, i).getHex()
    if (accept(c, n.getZ(i) * p.getZ(i))) kit.tri(c, point(i), point(i + 1), point(i + 2))
  }
}

export function crest(kit, source, left, bottom, scale, x0, y0, sill) {
  artwork(kit, source, (c, outward) => c === 0xe1ad34 && outward > .95, (x, y, z) => {
    const h = bottom + (y - y0) * scale
    return [left + (x - x0) * scale, h, Math.sign(z) * (1.274 - .055 * Math.max(0, h - sill) / 1.02)]
  })
}

export function truckKit(M) {
  const b = new Builder()
  const mat = c => c === PAINT ? M.carPaint : M.carRest
  const box = (c, ...args) => b.box(mat(c), c, ...args)
  const quad = (c, ...p) => b.quad(mat(c), ...p, c)
  function pipe(c, r, a, end) {
    const start = new THREE.Vector3(...a), dir = new THREE.Vector3(...end).sub(start)
    const centre = start.addScaledVector(dir, .5), scale = new THREE.Vector3(r, dir.length(), r)
    const rotation = new THREE.Quaternion().setFromUnitVectors(up, dir.normalize())
    b.geometry(mat(c), r < .11 ? thinTube : tube, c, new THREE.Matrix4().compose(centre, rotation, scale))
  }
  // Horizontal sections [height, back, nose, half-width, corner cut]. Wind the perimeter towards +y.
  function shell(c, rows, z = 0) {
    const rings = rows.map(([y, a, f, w, d, centre = z]) => [
      [a + d, w], [f - d, w], [f, w - d], [f, d - w],
      [f - d, -w], [a + d, -w], [a, d - w], [a, w - d],
    ].map(([x, t]) => [x, y, centre + t]))
    for (let k = 1; k < rings.length; k++) {
      const lo = rings[k - 1], hi = rings[k]
      for (let i = 0; i < 8; i++) {
        const j = (i + 1) % 8
        quad(c, lo[i], lo[j], hi[j], hi[i])
      }
    }
    for (const ring of [rings[0].reverse(), rings.at(-1)]) {
      for (let i = 1; i < 7; i++) b.tri(mat(c), ring[0], ring[i], ring[i + 1], c)
    }
  }
  // Turn a profile from the inboard face out. Each row gives axial offset, radius and colour to the next
  // row. Smooth around the circumference, keeping crisp edges between the tread, bead and turned rim.
  function turn(profile, point, segments = 24) {
    const rings = profile.map(([d, r]) => Array.from({ length: segments }, (_, i) => {
      const a = i * Math.PI * 2 / segments
      return point(d, r * Math.cos(a), r * Math.sin(a))
    }))
    for (let k = 1; k < rings.length; k++) {
      const c = profile[k - 1][2], lo = rings[k - 1], hi = rings[k]
      const pos = [...lo, ...hi].flat(), indices = []
      for (let i = 0; i < segments; i++) {
        const j = (i + 1) % segments
        if (profile[k - 1][1]) indices.push(i, j, j + segments)
        if (profile[k][1]) indices.push(i, j + segments, i + segments)
      }
      const g = new THREE.BufferGeometry()
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
      g.setIndex(indices)
      g.computeVertexNormals()
      b.geometry(mat(c), g, c, new THREE.Matrix4())
    }
  }
  function finish() {
    const parts = b.geometries()
    // Both car materials are untextured. Keep the builder UVs on flat panels and weld matching corners.
    const indexed = m => mergeVertices(parts.get(m), 1e-6)
    return { paint: indexed(M.carPaint), rest: indexed(M.carRest) }
  }
  const tri = (c, a, end, d) => b.tri(mat(c), a, end, d, c)
  return { tri, box, quad, pipe, shell, turn, finish }
}

export function axle({ pipe, turn, box, quad }, x, r, y = r, outer = 2.6 * r, steer = false) {
  pipe(IRON, .105, [x, y, -.9], [x, y, .9])
  box(IRON, .38, .3, .46, x, y - .15, 0)
  for (const s of [-1, 1]) {
    const face = (d, u, v) => [x + u, y + s * v, s * (outer + d)]
    turn([
      [-r, 0, IRON], [-r, .34, RUBBER], [-r + .012, r - .055, TREAD],
      [-r + .065, r, TREAD], [-.327, r, RUBBER], [-.314, r - .01, RUBBER], [-.301, r, TREAD],
      [-.196, r, RUBBER], [-.183, r - .01, RUBBER], [-.17, r, TREAD], [-.065, r, RUBBER], [-.014, r - .037, RUBBER],
      [0, .385, TREAD], [-.004, .35, ALLOY], [.008, .323, STEEL],
      [-.044, .283, IRON], [-.05, .24, ALLOY], [-.018, .215, STEEL],
      [-.018, .115, IRON], [.015, .099, steer ? ALLOY : STEEL], [.015, 0],
    ], face)
    // Hex nuts with the hidden back omitted.
    for (let i = 0; i < 8; i++) {
      const a = i * Math.PI / 4, u = .165 * Math.cos(a), v = .165 * Math.sin(a)
      // Dark ventilation slots between the bolts, inset into the dished face.
      const mid = a + Math.PI / 8
      const slot = (t, radius) => face(-.034, radius * Math.cos(mid + t), radius * Math.sin(mid + t))
      quad(RUBBER, slot(-.127, .248), slot(-.094, .279), slot(.094, .279), slot(.127, .248))
      const nut = (j, d) => face(d, u + .023 * Math.cos(j * Math.PI / 3), v + .023 * Math.sin(j * Math.PI / 3))
      for (let j = 0; j < 6; j++) quad(IRON, nut(j, -.02), nut(j + 1, -.02), nut(j + 1, .007), nut(j, .007))
      quad(ALLOY, nut(0, .007), nut(1, .007), nut(2, .007), nut(3, .007))
      quad(ALLOY, nut(3, .007), nut(4, .007), nut(5, .007), nut(0, .007))
    }
    // Rolled arch lip, dark underside and rubber flap.
    const arch = (i, radius, z) => [x + s * radius * Math.cos(i * Math.PI / 12), y + radius * Math.sin(i * Math.PI / 12), s * z]
    for (let i = 0; i < 12; i++) {
      const panel = (c, a, h, d, k) => quad(c, arch(i, a, h), arch(i + 1, a, h), arch(i + 1, d, k), arch(i, d, k))
      panel(IRON, .589, .73, .589, 1.31)
      panel(DARK, .589, 1.31, .534, 1.31)
      panel(DARK, .534, 1.31, .534, .73)
      panel(IRON, .534, .73, .589, .73)
    }
    box(DARK, .045, y - .135, .54, x - .56, .145, s * 1.018)
    box(STEEL, .055, .045, .55, x - .56, y - .055, s * 1.018)
    box(IRON, .84, .126, .19, x, y + .076, s * .63)
  }
}

export function frame({ box }, back, front, top = .96) {
  for (const s of [-1, 1]) {
    box(IRON, front - back, .25, .115, (front + back) / 2, top - .26, s * .52)
    for (const h of [top - .28, top - .04]) box(DARK, front - back, .04, .18, (front + back) / 2, h, s * .52)
  }
  for (let x = back + .08; x < front; x += 1.45) box(IRON, .11, .19, .97, x, top - .235, 0)
}

// Back face sits just inside the original tail, indicator and reversing lenses.
export function tail({ box }, x, y) {
  box(IRON, .16, .258, 2.48, x + .08, y - .129, 0)
  box(ALLOY, .135, .14, 2.53, x + .034, .292, 0)
  box(0xece6d6, .025, .134, .49, x - .01, y - .067, 0)
  for (const s of [-1, 1]) {
    box(DARK, .11, .24, .12, x + .065, .415, s * .51)
    box(0xb44132, .012, .073, .37, x - .039, .325, s * .975)
  }
}

// The tipper has the shorter roof and a raised bumper. Anchor both noses at the steering axle.
export function cab(kit, x, tipper) {
  const { box, pipe, shell, quad } = kit
  const lift = tipper ? .09 : 0, sill = 1.83 + lift, brow = 2.85 + lift
  const roof = tipper ? 3.405 : 4, rear = x - (tipper ? 1.25 : 1.44)
  const nose = x + .861, glass = COLOUR.glass
  axle(kit, x, tipper ? .501 : .497, undefined, tipper ? 1.303 : 1.292, true)
  shell(PAINT, [
    [1.085, rear + .035, nose - .03, 1.228, .128], [1.18, rear, nose, 1.265, .13],
    [sill, rear, nose, 1.265, .13], [brow, rear, nose - .205, 1.21, .134],
    [brow + .23, rear, nose - .26, 1.2, .14],
    [roof - .09, rear + .025, nose - (tipper ? .34 : .63), 1.19, .145],
    [roof, rear + .12, nose - (tipper ? .45 : .74), 1.09, .12],
  ])
  // Rubber-isolated cab mounting deck above the frame rails.
  box(IRON, 1.973, .179, 1.365, x - .264, .929, 0)
  box(DARK, 1.901, .054, 1.619, x - .234, 1.045, 0)
  // Raked wraparound glass with a reflected strip of sky under the visor.
  const wind = (v, z, gap) => [nose + gap - .205 * v, sill + 1.02 * v, z * (1 - .04 * v)]
  const pane = (c, l, h, w, gap) => quad(c, wind(l, w, gap), wind(l, -w, gap), wind(h, -w, gap), wind(h, w, gap))
  pane(DARK, 0, 1, 1.118, .007)
  pane(glass, .04, .94, 1.075, .014)
  pane(0x52636c, .79, .936, 1.072, .02)
  for (const z of [-.7, 0, .7]) {
    pipe(DARK, .015, wind(.018, z - .24, .047), wind(.15, z + .04, .047))
    pipe(DARK, .022, wind(.114, z - .27, .051), wind(.182, z + .325, .051))
  }
  shell(DARK, [[brow - .14, nose - .235, x + .96, 1.22, .068], [brow + .245, nose - .31, x + .96, 1.192, .068]])
  box(STEEL, .055, .05, 2.26, x + .977, brow + .207, 0)
  // Low auxiliary lamps on the tractor and a separate bank above each visor.
  const high = tipper ? 3.438 : 3.652
  box(IRON, .36, .116, 2.28, x + .45, high - .112, 0)
  for (const s of [-1, 1]) {
    box(DARK, .12, .213, .33, x + 1.003, brow + .062, s * .81)
    box(IRON, .17, .146, .258, x + .91, brow - .14, s * 1.049)
    for (const z of tipper ? [.334, .67] : [.63, .962]) {
      pipe(DARK, .146, [x + .525, high, s * z], [x + .713, high, s * z])
    }
    if (!tipper) {
      box(IRON, .14, .146, .23, 4.494, 3.84, s * 1.222)
      box(PAINT, .15, .55, .108, 4.483, 3.34, s * 1.14)
    } else {
      pipe(DARK, .115, [2.967, 3.38, s * 1.026], [2.967, 3.506, s * 1.026])
    }
    const side = (a, v, gap) => [x + a, sill + v * 1.02, s * (1.265 - .055 * v + gap)]
    function windowPanel(c, a, f, l, h, gap) {
      const corners = [[a, l], [f, l], [f - .204 * (h - l), h], [a, h]]
      if (s < 0) corners.reverse()
      quad(c, ...corners.map(([u, v]) => side(u, v, gap)))
    }
    const back = -.35
    windowPanel(DARK, back, .682, -.024, .975, .007)
    windowPanel(glass, back + .048, .63, .018, .922, .014)
    windowPanel(0x52636c, back + .05, .473, .78, .92, .021)
    windowPanel(DARK, .289, .32, .015, .923, .027)
    for (const u of [back - .035, .695]) box(IRON, .018, sill - 1.18, .017, x + u, 1.18, s * 1.267)
    box(DARK, .264, .094, .038, x + back + .182, 1.59 + lift, s * 1.27)
    box(ALLOY, .208, .034, .04, x + back + .182, 1.637 + lift, s * 1.292)
    box(IRON, 1.654, .017, .015, x - .125, 1.18, s * 1.266)
    // Pressed door crease, sill strip and intake louvres beside the grille.
    box(STEEL, 1.568, .021, .016, x - .12, 1.326, s * 1.264)
    box(IRON, 1.578, .017, .017, x - .12, 1.305, s * 1.264)
    for (let i = 0; i < 4; i++) {
      box(DARK, .029, .042, .235, nose + .009, 1.207 + lift + i * .083, s * .981)
      box(STEEL, .044, .014, .241, nose + .012, 1.245 + lift + i * .083, s * .981)
    }
    // Two-part mirror in a painted shell, the bright face looking aft.
    for (const v of [.19, .84]) pipe(DARK, .032, [x + .48 - v * .2, sill + v, s * 1.224], [x + .59, sill + v, s * 1.515])
    shell(PAINT, [[sill + .074, x + .514, x + .62, .108, .025],
      [sill + .135, x + .48, x + .676, .149, .045], [sill + .846, x + .48, x + .676, .149, .045],
      [sill + .901, x + .52, x + .63, .105, .02]], s * 1.505)
    box(DARK, .04, .704, .233, x + .48, sill + .14, s * 1.505)
    for (const [v, h] of [[.165, .177], [.375, .446]]) box(0x849aa3, .018, h, .2, x + .456, sill + v, s * 1.505)
    // Step well behind the wheel, with anti-slip strips on each tread.
    box(DARK, .58, .76, .35, x - .92, .328, s * .972)
    for (const y of [.333, .605, .877]) {
      box(STEEL, .566, .065, .27, x - .92, y, s * 1.16)
      for (let i = 0; i < 6; i++) box(IRON, .044, .014, .145, x - 1.14 + i * .087, y + .064, s * 1.214)
    }
    // Lamp pockets end behind both the front and return lenses.
    box(DARK, .23, .332, .54, x + .756, .594 + lift, s * 1.007)
    box(IRON, .3, .19, .2, x + .706, .698 + lift, s * 1.142)
    box(PAINT, .32, .182, .556, x + .737, .923 + lift, s * .98)
  }
  shell(IRON, [[.264 + lift, x + .632, x + .941, 1.14, .075], [.351 + lift, x + .608, x + 1.035, 1.269, .089],
    [.578 + lift, x + .608, x + 1.035, 1.269, .089]])
  box(DARK, .278, .605, 1.48, x + .718, .524 + lift, 0)
  if (!tipper) for (const z of [-.5, -.167, .173, .505]) pipe(IRON, .142, [x + .84, .694, z], [x + 1.045, .694, z])
  box(0xece5d2, .036, .13, .52, x + 1.042, .368 + lift, 0)
  box(0x395583, .012, .126, .056, x + 1.065, .37 + lift, .226)
  for (const z of [-.173, -.119, -.065, .028, .082, .136]) box(IRON, .012, .07, .029, x + 1.065, .397 + lift, z)
  box(DARK, .072, .853, 1.573, nose - .015, .927 + lift, 0)
  for (let i = 0; i < 7; i++) {
    const y = .965 + i * .079 + lift
    box(IRON, .049, .044, 1.16 + i * .051, nose + .04, y, 0)
    box(STEEL, .022, .009, 1.15 + i * .051, nose + .062, y + .033, 0)
  }
  box(ALLOY, .07, .108, .895, nose + .048, 1.587 + lift, 0)
  box(IRON, .044, .153, .164, nose + .095, 1.565 + lift, 0)
  box(STEEL, .024, .077, .103, nose + .122, 1.603 + lift, 0)
  // A single heat-shielded stack on the driver's side.
  const stack = rear - .129, exhaustZ = tipper ? -1.427 : -.88
  pipe(IRON, .082, [stack, .74, exhaustZ], [stack, roof - .094, exhaustZ])
  pipe(STEEL, .108, [stack, 1.15, exhaustZ], [stack, roof - .418, exhaustZ])
  for (const y of [1.32, roof - .612]) box(DARK, .356, .061, tipper ? .48 : .228, rear - .073, y, tipper ? -1.31 : exhaustZ)
  pipe(DARK, .065, [stack, roof - .1, exhaustZ], [stack, roof - .086, exhaustZ])
}

export function reservoirs({ pipe, box }, x, length, markerZ) {
  const a = x - length / 2, f = x + length / 2
  pipe(ALLOY, .288, [a, .626, .924], [f, .626, .924])
  for (const y of [.468, .793]) pipe(STEEL, .152, [a, y, -1.032], [f, y, -1.032])
  for (const s of [-1, 1]) {
    for (const u of [a + .231, f - .231]) {
      box(IRON, .077, .655, .57, u, .303, s * .918)
      box(IRON, .08, .069, .84, u, .322, s * .815)
    }
    box(STEEL, length + .13, .144, .068, x, markerZ > 1.24 ? .73 : .805, s * (markerZ - .037))
  }
  pipe(IRON, .084, [f - .382, .865, .997], [f - .382, .96, .997])
}
