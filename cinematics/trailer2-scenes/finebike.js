// The BMW S1000RR (K67, from 2023, in its M colours) as the films show it close up. Traced from BMW's own side view: one metre
// here is one metre there, with the axles where the game has them (src/assets/vehicles/s1000rr.js), whose bike lends its joints,
// so that it rolls, steers, leans and wheelies as in the game. +X forward, +Z right. rider.js puts the rider on it.
import * as THREE from 'three/webgpu'
import { T, PI, tau, sin, cos, bitmap, finish, form, instances, lit } from '../trailer/art/workshop.js'
import { merge, part } from '../../src/world/kit.js'
import { roundel } from '../../src/assets/vehicles/roundel.js'
import { MOTO, s1000rrBike } from '../../src/assets/vehicles/s1000rr.js'
import { clamp, gameCar } from './art.js'
import { V, bevelled, limb, smooth } from './shapes.js'

const CARBON = 0x15181d, PLASTIC = 0x1c2026, FRAME = 0x23272e, ENGINE = 0x2b3037, SEAT = 0x121417, AMBER = 0xe08a1e
const ALU = 0xc3cad1, STEEL = 0xdde3e8, TITANIUM = 0xa9abad, GOLD = 0xc9a04a, CALIPER = 0x1b55c4, TYRE = 0x141518, WHITE = 0xffffff
const M_BLUE = '#16318c', M_CYAN = '#1f8fe0', M_RED = '#e0261c'

// y at x along [x, y] points, straight between them
const along = (pts, x) => {
  let i = 1
  while (i < pts.length - 1 && x > pts[i][0]) i++
  const [a, b] = [pts[i - 1], pts[i]]
  return a[1] + (b[1] - a[1]) * clamp((x - a[0]) / (b[0] - a[0]))
}
// A smooth row of numbers through the given ones, u from 0 to 1
const spline = (rows, u) => {
  const x = u * (rows.length - 1), k = Math.min(rows.length - 2, Math.floor(x)), f = x - k
  const at = j => rows[clamp(j, 0, rows.length - 1)]
  return rows[0].map((_, i) => {
    const [a, b, c, d] = [at(k - 1)[i], at(k)[i], at(k + 1)[i], at(k + 2)[i]]
    return .5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3)
  })
}
// n by m quads through at(i / n, j / m) => [x, y, z]
function grid(color, n, m, at, flip = false) {
  const pos = []
  for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) {
    const [a, b, c, d] = [at(i / n, j / m), at((i + 1) / n, j / m), at((i + 1) / n, (j + 1) / m), at(i / n, (j + 1) / m)]
    for (const v of flip ? [a, c, b, a, d, c] : [a, b, c, a, c, d]) pos.push(...v)
  }
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3))
  g.computeVertexNormals()
  return part(g, color)
}
// A body panel, both sides of the bike: the sheet between a lower and an upper edge seen from the side ([x, y] from back to
// front), standing out to z(x, y), its edges folded in.
function panel(color, low, high, z, { n = 70, m = 26, fold = .016, lift = 0, from = 0, to = 1 } = {}) {
  return [-1, 1].map(s => grid(color, n, m + 2, (u, v) => {
    const k = clamp((v * (m + 2) - 1) / m), q = from + (to - from) * k
    const a = spline(low, u), b = spline(high, u), x = a[0] + (b[0] - a[0]) * q, y = a[1] + (b[1] - a[1]) * q
    const edge = v === 0 || v === 1 || u === 0 || u === 1 ? fold : 0
    return [x, y, s * Math.max(0, z(x, y) + lift - edge)]
  }, s < 0))
}
// A closed body along x through [x, top, bottom, half its width], square-shouldered by `square` (1 is an ellipse)
function hull(color, rows, { n = 72, m = 64, square = .72 } = {}) {
  const pow = v => Math.sign(v) * Math.abs(v) ** square
  return grid(color, n + 2, m, (u, v) => {
    const k = u * (n + 2), [x, top, low, w] = spline(rows, clamp((k - 1) / n)), a = v * tau, end = k < .5 || k > n + 1.5 ? 0 : 1
    return [x, (top + low) / 2 + end * pow(cos(a)) * (top - low) / 2, end * pow(sin(a)) * w]
  })
}
const rod = (color, a, b, r0, r1 = r0, sides = 32) => {
  const d = V(...b).sub(V(...a)), l = d.length()
  return part(new THREE.CylinderGeometry(r1, r0, l, sides).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())),
    color, { x: (a[0] + b[0]) / 2, y: (a[1] + b[1]) / 2, z: (a[2] + b[2]) / 2 })
}
const disc = (color, x, y, z, r, depth, sides = 64) => part(new THREE.CylinderGeometry(r, r, depth, sides).rotateX(PI / 2), color, { x, y, z })
const ring = (color, x, y, z, r, b, sides = 72) => part(new THREE.TorusGeometry(r, b, 12, sides), color, { x, y, z })

// ---------- how far out the bodywork stands, half its width at x, y ----------
// the nose: from its back edge round to the middle line at its front edge
const NOSE_FRONT = [[.7, .85], [.76, .846], [.84, .822], [.937, .757], [.985, .708], [1.04, .65]]
const NOSE_BACK = [[.7, .6], [.784, .612], [.82, .625], [.893, .655], [.98, .622], [1.04, .59]]
const NOSE_WIDE = [[.68, .168], [.74, .19], [.82, .192], [.9, .175], [.98, .145], [1.04, .118]]
const noseZ = (x, y) => {
  const a = along(NOSE_BACK, y), b = along(NOSE_FRONT, y), k = clamp((x - a) / (b - a))
  return along(NOSE_WIDE, y) * (1 - k ** 2.3) ** .62
}
const SIDE = [[-.06, .178], [.1, .208], [.3, .232], [.48, .236], [.6, .222], [.7, .188], [.78, .135], [.84, .07], [.872, 0]]
const sideZ = (x, y) => along(SIDE, x) + .012 * (1 - ((y - .66) / .07) ** 2) * (x < .8 ? 1 : 0) - .35 * Math.max(0, .56 - y) ** 1.2

// ---------- the colours, seen from the right side: x from -1 to 1 m, y from .15 to 1.15 m ----------
const WIDE = 4096, HIGH = 2048
function livery(g, left) {
  g.save()
  g.scale(WIDE / 2, -HIGH); g.translate(1, -1.15)
  const shape = (color, ...pts) => { g.fillStyle = color; g.beginPath(); g.moveTo(...pts[0]); for (const p of pts) g.lineTo(...p); g.closePath(); g.fill() }
  const curve = (color, [from, ...rest]) => { g.fillStyle = color; g.beginPath(); g.moveTo(...from); for (const c of rest) { if (c.length === 2) g.lineTo(...c); else g.bezierCurveTo(...c) } g.closePath(); g.fill() }
  const words = (text, x, y, size, color, { slant = .35, turn = 0, line = 0 } = {}) => {
    const m = left ? -1 : 1
    g.save(); g.translate(x, y); g.rotate(turn); g.transform(m, 0, slant, -1, 0, 0); g.scale(size / 100, size / 100)
    g.font = '800 100px Rubik'; g.textAlign = 'center'; g.textBaseline = 'middle'
    if (line) { g.strokeStyle = color; g.lineWidth = line; g.strokeText(text, 0, 0) } else { g.fillStyle = color; g.fillText(text, 0, 0) }
    g.restore()
  }
  g.fillStyle = '#f2f4f6'; g.fillRect(-1, .15, 2, 1)
  // the tank: white behind, its front and the sweep down to the seat black
  curve('#15181d', [[.4, 1.06], [.262, .99], [.2, .985, .16, .93, .1, .885], [.02, .845, -.08, .83, -.2, .815], [-.2, .775], [.4, .775]])
  // the side: cyan into blue with the number in it, a red RR, and the blue patch under the opening
  shape(M_CYAN, [.05, .632], [.1, .668], [.3, .684], [.235, .612], [.1, .605])
  shape(M_BLUE, [.3, .684], [.415, .69], [.36, .622], [.235, .612])
  shape('#15181d', [.432, .69], [.452, .69], [.396, .622], [.376, .622])
  words('S1000', .22, .645, .05, '#ffffff', { turn: .07 })
  words('RR', .5, .655, .062, M_RED, { turn: .03 })
  shape(M_BLUE, [.372, .566], [.545, .566], [.5, .52], [.42, .505])
  // the nose: a broad slash of the same RR in black, and cyan behind it
  words('RR', .705, .885, .125, '#15181d', { slant: .5, turn: -.75 })
  shape(M_CYAN, [.625, .835], [.668, .9], [.69, .9], [.648, .82])
  // the tail's three
  shape(M_CYAN, [-.79, 1.06], [-.74, 1.06], [-.67, .9], [-.72, .9])
  shape(M_BLUE, [-.735, 1.06], [-.7, 1.06], [-.63, .9], [-.665, .9])
  shape(M_RED, [-.695, 1.06], [-.66, 1.06], [-.59, .9], [-.625, .9])
  // panel joints and the screws along them
  g.strokeStyle = 'rgba(8,12,20,.75)'; g.lineWidth = .0024
  for (const [a, b, c, d] of [[[.56, .73], [.6, .7], [.66, .69], [.86, .69]], [[.63, .8], [.69, .8], [.74, .79], [.84, .745]], [[-.05, 1.05], [-.02, .96], [-.04, .88], [-.1, .8]]]) {
    g.beginPath(); g.moveTo(...a); g.bezierCurveTo(...b, ...c, ...d); g.stroke()
  }
  for (const [x, y] of [[.03, .633], [.56, .7], [.42, .47], [.6, .545], [.64, .84], [.66, .97]]) {
    g.fillStyle = '#7d848c'; g.beginPath(); g.arc(x, y, .006, 0, tau); g.fill()
    g.fillStyle = '#20242a'; g.beginPath(); g.arc(x, y, .0028, 0, tau); g.fill()
  }
  g.restore()
}
// The picture goes straight through from the side: every triangle takes the half for its own side.
function painted(parts) {
  const geo = smooth(merge(parts), .7), p = geo.attributes.position, uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i += 3) {
    const left = p.getZ(i) + p.getZ(i + 1) + p.getZ(i + 2) < 0
    for (let k = i; k < i + 3; k++) { uv[2 * k] = (p.getX(k) + 1) / 2; uv[2 * k + 1] = (p.getY(k) - .15 + (left ? 1 : 0)) / 2 }
  }
  geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  const map = bitmap(WIDE, HIGH * 2, g => {
    livery(g, false)
    const half = g.getImageData(0, 0, WIDE, HIGH)
    livery(g, true)
    g.putImageData(half, 0, HIGH)
  })
  map.anisotropy = 16
  return new T.Mesh(geo, new T.MeshPhysicalMaterial({ map, roughness: .3, metalness: .05, clearcoat: 1, clearcoatRoughness: .06, side: T.DoubleSide }))
}

// Take the triangles of these colours out of a mesh into one of their own, a child of it.
export function split(mesh, colors, material) {
  const g = mesh.geometry, c = g.attributes.color, hit = [], rest = [], want = colors.map(h => new THREE.Color(h))
  for (let i = 0; i < c.count; i += 3)
    (want.some(w => Math.abs(w.r - c.getX(i)) + Math.abs(w.g - c.getY(i)) + Math.abs(w.b - c.getZ(i)) < 2e-3) ? hit : rest).push(i, i + 1, i + 2)
  const take = list => {
    const out = new THREE.BufferGeometry()
    for (const k of ['position', 'normal', 'color']) {
      const from = g.attributes[k].array, to = new Float32Array(list.length * 3)
      list.forEach((v, i) => { to[3 * i] = from[3 * v]; to[3 * i + 1] = from[3 * v + 1]; to[3 * i + 2] = from[3 * v + 2] })
      out.setAttribute(k, new THREE.BufferAttribute(to, 3))
    }
    return out
  }
  if (!hit.length) return null
  const bit = new T.Mesh(take(hit), material)
  bit.castShadow = bit.receiveShadow = true
  mesh.geometry = take(rest)
  mesh.add(bit)
  return bit
}
const coat = (roughness, metalness) => finish(WHITE, roughness, metalness, { vertexColors: true, side: T.DoubleSide })
// Everything that is not painted, as one mesh for each kind of surface
function put(p, parts) {
  const m = new T.Mesh(smooth(merge(parts), .7), coat(.5, .15))
  m.castShadow = m.receiveShadow = true
  p.add(m)
  split(m, [CARBON], new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .38, metalness: .2, clearcoat: .8, clearcoatRoughness: .12, side: T.DoubleSide }))
  split(m, [GOLD, CALIPER], coat(.28, .75))
  split(m, [ALU, STEEL, TITANIUM], coat(.27, .88))
  split(m, [TYRE], coat(.88, 0))
  return m
}

// ---------- bodywork ----------
const swap = pts => pts.map(([y, x]) => [x, y])
function bodywork() {
  const white = [], dark = []
  // the nose's two halves, and between them the black V down to the beak
  white.push(...panel(WHITE, swap(NOSE_BACK), swap(NOSE_FRONT), noseZ, { to: .93, n: 60, m: 50, fold: .01 }))
  dark.push(...panel(CARBON, swap(NOSE_BACK), swap(NOSE_FRONT), noseZ, { from: .925, n: 60, m: 20, fold: 0, lift: -.004 }))
  for (const s of [-1, 1]) dark.push(limb(CARBON, [[.852, .7, s * .012, .007, .006], [.828, .84, s * .02, .008, .007], [.764, .938, s * .032, .008, .007], [.71, .985, s * .045, .006, .006]], { around: 16 }))
  // the arrow along the side, out to the beak, and the lobe under it in front of the radiator
  white.push(...panel(WHITE, [[-.06, .633], [.02, .607], [.1, .588], [.2, .598], [.36, .608], [.5, .6], [.64, .606], [.77, .632], [.87, .672]],
    [[-.06, .642], [.02, .665], [.13, .69], [.24, .702], [.36, .711], [.5, .72], [.64, .726], [.77, .716], [.87, .692]], sideZ, { n: 110 }))
  white.push(...panel(WHITE, [[.262, .522], [.34, .478], [.41, .44], [.5, .476], [.61, .532], [.7, .594]], [[.262, .53], [.34, .55], [.41, .566], [.5, .607], [.61, .612], [.7, .612]], sideZ, { n: 80 }))
  // the white flash under the tank
  const flank = (x, y) => .155 + .03 * Math.exp(-(((x - .06) / .16) ** 2)) + .14 * (.76 - y)
  white.push(...panel(WHITE, [[-.19, .69], [-.08, .697], [.03, .697], [.13, .7], [.235, .742]], [[-.19, .7], [-.1, .76], [.0, .776], [.12, .77], [.235, .748]], flank))
  // black above the arrow up to the bars, and the belly pan
  dark.push(...panel(PLASTIC, [[.1, .68], [.25, .7], [.4, .71], [.52, .718], [.64, .722]], [[.1, .7], [.24, .785], [.38, .865], [.52, .86], [.645, .835]], (x, y) => along(SIDE, x) - .012 - .42 * Math.max(0, y - .71), { fold: .012 }))
  const belly = (x, y) => .105 + .3 * clamp(y - .13, 0, .24) + .02 * clamp((x - .1) / .3)
  dark.push(...panel(CARBON, [[-.03, .168], [.06, .142], [.16, .13], [.3, .127], [.445, .127]], [[-.03, .19], [.1, .262], [.18, .35], [.27, .46], [.44, .432]], belly, { n: 80 }))
  dark.push(grid(CARBON, 24, 12, (u, v) => { const x = -.03 + .475 * u; return [x, .168 - .04 * clamp(u * 3), (v - .5) * 2 * belly(x, .13)] }))
  for (const s of [-1, 1]) dark.push(limb(PLASTIC, [[.2, .2, s * .168, .008, .004], [.3, .235, s * .185, .01, .004], [.4, .3, s * .2, .008, .004]], { around: 16 }))
  // tank, seat, tail
  white.push(hull(WHITE, [[-.19, .835, .76, .06], [-.15, .925, .735, .112], [-.05, .994, .725, .158], [.06, 1.022, .72, .19], [.17, 1.004, .72, .196], [.28, .972, .735, .172], [.345, .925, .77, .128], [.37, .875, .81, .06]]))
  white.push(hull(WHITE, [[-.875, 1.014, .992, .022], [-.8, 1.026, .968, .066], [-.7, 1.024, .935, .09], [-.6, 1.002, .905, .088], [-.555, .965, .915, .06]], { square: .62 }))
  dark.push(hull(SEAT, [[-.6, .97, .9, .05], [-.545, .915, .85, .09], [-.47, .862, .79, .122], [-.36, .846, .765, .134], [-.24, .832, .75, .118], [-.14, .826, .755, .08]], { square: .66 }))
  dark.push(hull(PLASTIC, [[-.885, 1.008, .984, .026], [-.79, .978, .925, .072], [-.68, .945, .85, .1], [-.56, .9, .735, .112], [-.47, .83, .665, .108], [-.36, .79, .68, .1]], { square: .6 }))
  return { white, dark }
}

// ---------- what shows between the panels and under them ----------
function machinery() {
  const p = [], box = (...a) => p.push(bevelled(...a))
  // the engine: case, cylinders leaning forward, head, sump, radiator and its fan
  box(ENGINE, .34, .25, .3, .03, { x: -.0, y: .41 }); box(ENGINE, .24, .2, .31, .025, { x: .15, y: .55, rz: -.5 })
  box(PLASTIC, .2, .09, .3, .02, { x: .2, y: .64, rz: -.5 }); box(ENGINE, .3, .1, .22, .02, { x: .02, y: .27 })
  box(PLASTIC, .05, .3, .31, .012, { x: .43, y: .5, rz: .16 })
  for (let i = 0; i < 16; i++) box(ENGINE, .012, .005, .3, .002, { x: .458 - .0028 * i + .004, y: .385 + .0165 * i, rz: .16 })
  for (let i = 0; i < 5; i++) box(ALU, .15, .006, .318, .003, { x: .13 + i * .011, y: .505 + .021 * i, rz: -.5 })
  for (const s of [-1, 1]) {
    // the clutch's big round cover with its bolts, the pump, and the swingarm's pivot in its bright ring
    p.push(disc(ENGINE, -.01, .485, s * .165, .092, .05), disc(PLASTIC, -.01, .485, s * .195, .07, .014), ring(ALU, -.01, .485, s * .191, .081, .0025))
    for (let i = 0; i < 9; i++) p.push(disc(STEEL, -.01 + cos(i * tau / 9) * .082, .485 + sin(i * tau / 9) * .082, s * .194, .0055, .01, 6))
    box(ALU, .13, .1, .03, .012, { x: .09, y: .37, z: s * .155, rz: .2 }); p.push(disc(ALU, .125, .435, s * .165, .03, .03), disc(ENGINE, .125, .435, s * .182, .02, .008))
    p.push(disc(FRAME, -.118, .41, s * .15, .056, .05), disc(STEEL, -.118, .41, s * .178, .038, .012), disc(FRAME, -.118, .41, s * .186, .023, .008), disc(STEEL, -.118, .41, s * .19, .011, .006, 6))
    // frame: the spar from the steering head to the pivot, its plate, and the struts up to the seat
    p.push(limb(FRAME, [[.43, .86, s * .07, .02, .055], [.3, .79, s * .14, .018, .05], [.08, .68, s * .158, .018, .045], [-.1, .56, s * .155, .018, .045], [-.13, .4, s * .145, .018, .04]], { around: 32 }),
      limb(FRAME, [[-.1, .64, s * .15, .012, .018], [-.3, .74, s * .135, .012, .016], [-.52, .8, s * .112, .01, .016]]),
      limb(FRAME, [[-.1, .55, s * .15, .011, .014], [-.28, .62, s * .14, .011, .013], [-.48, .74, s * .112, .009, .012]]),
      limb(FRAME, [[-.24, .72, s * .14, .009, .01], [-.27, .63, s * .14, .009, .01]]))
    // rearset: plate, peg, pedal, heel guard
    box(ALU, .1, .03, .014, .006, { x: -.2, y: .46, z: s * .162, rz: .7 }); p.push(rod(ALU, [-.243, .42, s * .162], [-.25, .363, s * .162], .009), rod(ALU, [-.25, .363, s * .15], [-.25, .363, s * .245], .0105))
    for (let i = 0; i < 6; i++) p.push(ring(FRAME, -.25, .363, s * (.18 + i * .011), .0105, .0018, 20))
    p.push(rod(ALU, [-.25, .363, s * .155], [-.11, .33, s * .155], .007), rod(FRAME, [-.11, .33, s * .15], [-.11, .33, s * .215], .008))
    box(CARBON, .075, .085, .006, .003, { x: -.285, y: .485, z: s * .165, rz: .25 })
    // swingarm: deep at the pivot, slim at the axle, with its brace over it and the adjuster
    p.push(limb(FRAME, [[-.13, .405, s * .118, .022, .05], [-.32, .36, s * .134, .018, .042], [-.55, .33, s * .142, .016, .032], [-.755, .318, s * .144, .014, .024]], { around: 36 }),
      limb(FRAME, [[-.22, .42, s * .125, .012, .018], [-.42, .44, s * .136, .011, .016], [-.66, .345, s * .143, .01, .013]]))
    box(ALU, .095, .05, .012, .005, { x: -.735, y: .317, z: s * .16 }); p.push(disc(STEEL, -.72, .315, s * .168, .025, .014, 6), disc(FRAME, -.72, .315, s * .176, .013, .008))
    p.push(rod(STEEL, [-.79, .315, s * .16], [-.76, .315, s * .16], .005, .005, 12))
  }
  // rear shock with its spring and blue adjusters, the chain on the left
  p.push(rod(STEEL, [-.24, .66, 0], [-.3, .4, 0], .016), rod(CALIPER, [-.305, .43, 0], [-.312, .395, 0], .036), rod(CALIPER, [-.22, .64, .07], [-.26, .52, .075], .02))
  const coil = new THREE.CatmullRomCurve3(Array.from({ length: 120 }, (_, i) => V(-.248 - .05 * i / 119 + .035 * cos(i * .42), .625 - .19 * i / 119, .035 * sin(i * .42))))
  p.push(part(new THREE.TubeGeometry(coil, 360, .0068, 10), 0x2b2f36))
  // hugger over the back tyre
  const arc = (r, a, w) => [MOTO.rearAxle + cos(a) * r, MOTO.radius + sin(a) * r, w]
  p.push(grid(CARBON, 40, 20, (u, v) => { const a = .62 + 1.25 * u, k = v * 2 - 1, w = .1 * (.55 + .45 * sin(PI * Math.min(1, u * 1.5 + .2))); return arc(.338 - .03 * k ** 4, a, k * w) }))
  // the headers, the box under the engine, the pipe up and the short fat silencer with its slanted black end
  for (const z of [-.1, -.034, .034, .1]) p.push(limb(TITANIUM, [[.27, .57, z, .018, .018], [.37, .48, z, .018, .018], [.365, .32, z * .9, .018, .018], [.24, .215, z * .7, .019, .019], [.02, .19, z * .5, .022, .022]], { around: 24 }))
  p.push(hull(TITANIUM, [[-.37, .205, .135, .07], [-.34, .232, .122, .115], [-.22, .24, .118, .125], [-.1, .238, .12, .115], [.03, .215, .15, .07]], { square: .5 }))
  p.push(limb(TITANIUM, [[-.26, .2, .1, .032, .032], [-.34, .225, .135, .032, .032], [-.42, .29, .165, .031, .031], [-.478, .345, .178, .03, .03]], { around: 32 }))
  p.push(limb(TITANIUM, [[-.462, .33, .176, .037, .034], [-.5, .364, .183, .05, .062], [-.62, .474, .2, .054, .07], [-.725, .571, .214, .054, .07]], { around: 56, ends: [.1, .05], crease: (u, a) => .07 * cos(a * 4) }))
  p.push(limb(CARBON, [[-.72, .566, .2135, .0555, .0715], [-.765, .61, .219, .049, .06]], { around: 56, ends: [.02, .1], crease: (u, a) => .07 * cos(a * 4) }))
  p.push(part(new THREE.CylinderGeometry(.03, .03, .01, 40).rotateZ(PI / 4), 0x050607, { x: -.771, y: .617, z: .22 }))
  for (const k of [.06, .93]) { const t = new THREE.TorusGeometry(1, .035, 10, 64).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 0, 1), V(-.225, .207, .03).normalize())); p.push(part(t.scale(.062, .062, .062), STEEL, { x: -.5 - .225 * k, y: .364 + .207 * k, z: .183 + .031 * k })) }
  p.push(limb(FRAME, [[-.5, .68, .12, .008, .012], [-.54, .56, .165, .008, .012], [-.57, .48, .195, .008, .012]], { around: 20 }))
  return p
}

// M winglets: a broad blade from under the lamps out to a short fin, a smaller one behind it
function wings() {
  const p = []
  for (const s of [-1, 1]) {
    const blade = (root, tip, thick) => [0, 1].map(under => grid(CARBON, 24, 18, (u, v) => {
      const a = spline(root, v), b = spline(tip, v), k = u ** .85
      return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k - .012 * sin(PI * u) - (under ? thick * sin(PI * clamp(v, .03, .97)) ** .6 : 0), s * (a[2] + (b[2] - a[2]) * k)]
    }, (s > 0) === !!under))
    p.push(...blade([[.5, .592, .21], [.64, .612, .2], [.79, .655, .12]], [[.585, .628, .325], [.66, .64, .325], [.735, .652, .318]], .012),
      bevelled(CARBON, .165, .046, .007, .003, { x: .66, y: .645, z: s * .326, rz: .13 }),
      bevelled(CARBON, .1, .02, .01, .004, { x: .66, y: .648, z: s * .255, rz: .2 }))
  }
  return p
}

// ---------- fork, bars and front mudguard, in the bike's own place; they steer with the front wheel ----------
function front() {
  const p = [], [hx, hy] = MOTO.head, fx = MOTO.frontAxle, fy = MOTO.radius, lean = -MOTO.rake
  p.push(bevelled(FRAME, .09, .024, .235, .01, { x: hx - .005, y: hy + .012, rz: lean }), bevelled(FRAME, .085, .04, .24, .012, { x: hx + .075, y: hy - .17, rz: lean }), disc(STEEL, fx, fy, 0, .014, .235))
  p.push(part(new THREE.CylinderGeometry(.021, .021, .02, 6), STEEL, { x: hx - .012, y: hy + .03, rz: lean }))
  for (const s of [-1, 1]) {
    const z = s * .1, at = k => [hx - .02 + (fx - hx + .005) * k, hy + .045 + (fy - hy + .01) * k, z]
    p.push(rod(GOLD, at(0), at(.56), .027, .027, 48), rod(FRAME, at(.535), at(.57), .0295, .0295, 48), rod(STEEL, at(.56), at(.9), .0215, .0215, 40),
      rod(s > 0 ? 0xc8221a : CALIPER, at(-.012), at(.002), .015, .015, 24), limb(ALU, [[...at(.84), .025, .027], [...at(.95), .02, .036], [fx, fy, z, .018, .03]], { around: 32 }))
    // four-piston caliper behind the leg, with its bridge, bolts and hose
    p.push(limb(CALIPER, [[fx - .062, fy + .088, s * .084, .027, .026], [fx - .1, fy + .035, s * .084, .029, .03], [fx - .112, fy - .03, s * .084, .027, .026]], { around: 32, crease: (u, a) => .07 * cos(a * 4) }))
    for (const k of [0, 1]) p.push(disc(FRAME, fx - .087 - .024 * k, fy + .06 - .066 * k, s * .112, .0165, .008, 32), disc(STEEL, fx - .087 - .024 * k, fy + .06 - .066 * k, s * .116, .007, .006, 6))
    p.push(limb(ALU, [[fx - .05, fy + .09, s * .095, .009, .012], [fx - .012, fy + .07, s * .1, .009, .014]], { around: 16 }), limb(ALU, [[fx - .09, fy - .04, s * .095, .009, .012], [fx - .012, fy - .005, s * .1, .009, .014]], { around: 16 }))
    p.push(limb(0x0b0c0e, [[fx - .07, fy + .11, s * .085, .004, .004], [fx - .12, fy + .22, s * .1, .004, .004], [hx + .1, hy - .2, s * .08, .004, .004], [hx + .03, hy - .03, s * .05, .004, .004]], { around: 10 }))
    // clip-ons: bar, grip with its ribs, bar end, switches, lever on its perch
    p.push(rod(FRAME, [hx - .02, hy - .012, s * .105], [hx - .095, hy - .026, s * .33], .0125), limb(0x0b0c0e, [[hx - .063, hy - .019, s * .22, .0175, .0175], [hx - .103, hy - .028, s * .352, .0165, .0165]], { around: 28, ends: [.1, .1], along: 40, crease: u => .05 * sin(u * 110) }))
    p.push(rod(STEEL, [hx - .103, hy - .028, s * .354], [hx - .111, hy - .03, s * .383], .0155, .013), bevelled(PLASTIC, .04, .042, .045, .01, { x: hx - .052, y: hy - .016, z: s * .188, ry: -s * .24 }))
    p.push(limb(FRAME, [[hx - .035, hy - .018, s * .19, .012, .009], [hx - .003, hy - .024, s * .225, .009, .006], [hx - .02, hy - .03, s * .3, .007, .005], [hx - .042, hy - .034, s * .368, .009, .007]], { around: 18 }))
    // the white blade beside the leg, with its reflector
    p.push(limb(0xf2f4f6, [[fx - .07, fy + .3, s * .09, .008, .02], [fx - .005, fy + .2, s * .108, .009, .042], [fx + .012, fy + .1, s * .112, .008, .03], [fx + .012, fy + .045, s * .11, .005, .012]], { around: 32 }), bevelled(AMBER, .032, .06, .008, .004, { x: fx - .004, y: fy + .17, z: s * .12, rz: .1 }))
  }
  p.push(part(new THREE.CylinderGeometry(.022, .02, .042, 36), 0xd7c79a, { x: hx, y: hy + .035, z: .165 }), part(new THREE.CylinderGeometry(.024, .024, .012, 36), PLASTIC, { x: hx, y: hy + .061, z: .165 }))
  // mudguard: arched across, longer behind, its front edge drawn to a point
  p.push(grid(CARBON, 48, 24, (u, v) => {
    const k = v * 2 - 1, a = .5 + 2.15 * u + .22 * (1 - Math.abs(k)) * (u < .5 ? -1 : 1) * Math.abs(u * 2 - 1) ** 3, r = MOTO.radius + .02 - .035 * Math.abs(k) ** 3
    return [fx + cos(a) * r, fy + sin(a) * r, k * (.074 + .012 * sin(PI * u))]
  }))
  return p
}

// ---------- wheels ----------
// Lettering round a tyre's wall, drawn once.
const sidewall = () => {
  const map = bitmap(1024, 1024, (g, w) => {
    g.translate(w / 2, w / 2)
    g.fillStyle = '#b9bcc2'
    g.textAlign = 'center'
    g.textBaseline = 'middle'
    for (const [words, at, size] of [['GUPI RACING', 0, 50], ['190/55 ZR17 (75W)', PI * .66, 36], ['TJUSTERBY SPORT', PI * 1.33, 40]]) {
      g.save()
      g.rotate(at - words.length * size * .31 / 435)
      g.font = `600 ${size}px Rubik`
      for (const c of words) { g.fillText(c, 0, -435); g.rotate(g.measureText(c).width / 435) }
      g.restore()
    }
  })
  return new T.MeshStandardMaterial({ map, transparent: true, opacity: .65, roughness: .7, depthWrite: false })
}
function wheel(spin, width, isFront) {
  const R = MOTO.radius, rim = .222, hw = width / 2, p = []
  const wall = [[rim, -hw * .78], [rim + .012, -hw * .9], [R - .055, -hw], [R - .03, -hw * .93], [R - .012, -hw * .62], [R - .003, -hw * .28], [R, 0]]
  const full = [...wall, ...wall.slice(0, -1).toReversed().map(([r, z]) => [r, -z])].map(([r, z]) => new THREE.Vector2(r, z))
  p.push(part(new THREE.LatheGeometry(new THREE.SplineCurve(full).getPoints(60), 160).rotateX(PI / 2), TYRE))
  // rim: a deep black barrel with rolled lips
  const barrel = [[rim + .004, -hw * .8], [rim - .012, -hw * .8], [rim - .016, -hw * .7], [rim - .008, -hw * .4], [rim - .012, 0], [rim - .008, hw * .4], [rim - .016, hw * .7], [rim - .012, hw * .8], [rim + .004, hw * .8]]
  p.push(part(new THREE.LatheGeometry(barrel.map(([r, z]) => new THREE.Vector2(r, z)), 160).rotateX(PI / 2), PLASTIC))
  p.push(disc(PLASTIC, 0, 0, 0, .046, width * .8), disc(STEEL, 0, 0, 0, .017, width * .95))
  // five spokes, each opening into a V
  for (let i = 0; i < 5; i++) for (const d of [-1, 1]) {
    const a = i * tau / 5 + .3, b = a + d * .25
    p.push(limb(PLASTIC, [[cos(a + d * .2) * .036, sin(a + d * .2) * .036, 0, width * .25, .015], [cos(a + d * .12) * .11, sin(a + d * .12) * .11, 0, width * .2, .0105], [cos(b) * .206, sin(b) * .206, 0, width * .25, .0125]], { around: 24, along: 10 }))
  }
  // discs: holed rings on buttons, a black carrier
  const out = isFront ? .16 : .11, inner = isFront ? .122 : .078, zs = isFront ? [-1, 1] : [1]
  for (const s of zs) {
    const z = s * (hw * .7 + .02), shape = new THREE.Shape().absarc(0, 0, out, 0, tau)
    shape.holes.push(new THREE.Path().absarc(0, 0, inner, 0, tau))
    for (let i = 0; i < 40; i++) { const a = i * tau / 40, r = inner + (out - inner) * [.25, .5, .75][i % 3]; shape.holes.push(new THREE.Path().absarc(cos(a) * r, sin(a) * r, .0036, 0, tau)) }
    p.push(part(new THREE.ExtrudeGeometry(shape, { depth: .005, bevelEnabled: false, curveSegments: 48 }), STEEL, { z: z - .0025 }))
    for (let i = 0; i < 5; i++) { const a = i * tau / 5; p.push(limb(FRAME, [[cos(a) * .04, sin(a) * .04, z, .004, .014], [cos(a) * (inner + .004), sin(a) * (inner + .004), z, .003, .009]], { around: 16 })) }
    p.push(ring(FRAME, 0, 0, z, inner - .004, .004))
    for (let i = 0; i < 10; i++) p.push(disc(STEEL, cos(i * tau / 10) * inner, sin(i * tau / 10) * inner, z, .0065, .01, 20))
  }
  // the sprocket on the left, with its teeth, and the cush drive's bolts
  if (!isFront) {
    const gear = new THREE.Shape(), N = 45
    for (let i = 0; i < N * 4; i++) { const a = i * tau / (N * 4), r = i % 4 < 2 ? .112 : .104; if (i) gear.lineTo(cos(a) * r, sin(a) * r); else gear.moveTo(r, 0) }
    for (let i = 0; i < 5; i++) gear.holes.push(new THREE.Path().absarc(cos(i * tau / 5) * .076, sin(i * tau / 5) * .076, .018, 0, tau))
    p.push(part(new THREE.ExtrudeGeometry(gear, { depth: .007, bevelEnabled: false, curveSegments: 20 }), FRAME, { z: -.121 }))
    for (let i = 0; i < 5; i++) p.push(disc(STEEL, cos(i * tau / 5 + .6) * .05, sin(i * tau / 5 + .6) * .05, -.122, .006, .01, 6))
  }
  p.push(rod(STEEL, [0, -rim + .012, .012], [0, -rim + .045, .018], .004, .003, 12))
  put(spin, p)
  // the M stripes on the lip, tread grooves and the walls' lettering
  for (const s of [-1, 1]) {
    for (const [from, long, c] of [[.2, .62, 0xe0261c], [.86, .32, 0x16318c], [1.2, .42, 0x1f8fe0], [.2 + PI, .62, 0xe0261c], [.86 + PI, .32, 0x16318c], [1.2 + PI, .42, 0x1f8fe0]]) {
      const o = form(spin, new T.RingGeometry(rim - .011, rim + .004, 40, 1, from, long), finish(c, .4, .1, { side: T.DoubleSide }), 0, 0, s * (hw * .8 + .0012)); o.castShadow = false
    }
    const text = form(spin, new T.PlaneGeometry(.64, .64), sidewall(), 0, 0, s * (hw + .0012))
    text.rotation.y = s < 0 ? PI : 0
    instances(spin, new T.BoxGeometry(.06, .003, .0055), finish(0x050506, .9), 30, (o, i) => {
      const a = i * tau / 30
      o.position.set(-sin(a) * (R - .0075), cos(a) * (R - .0075), s * hw * .5); o.rotation.set(s * .42, s * .6, a, 'ZYX')
    })
  }
}

// The bike put under p, ready for a film.
export function fineBike(p) {
  const bike = gameCar(p, s1000rrBike), u = bike.userData, { exterior } = u
  const rider = exterior.getObjectByName('s1000rrRider'), spins = []
  const old = []
  exterior.traverse(o => { if (o.userData.spin) spins.push(o); if (o.isMesh && o !== rider) old.push(o) })
  for (const o of old) o.removeFromParent()
  const steering = spins.find(o => o.parent !== exterior), rear = spins.find(o => o.parent === exterior)

  const { white, dark } = bodywork(), body = painted(white)
  body.castShadow = body.receiveShadow = true
  exterior.add(body)
  const trim = put(exterior, [...dark, ...machinery(), ...wings(),
    // badges on the sides, the filler cap, the dash, mirrors on their arms
    ...[-1, 1].flatMap(s => [roundel(.632, .668, s * (sideZ(.632, .668) + .003), .026, s > 0 ? .3 : PI - .3),
      limb(CARBON, [[.655, 1.02, s * .115, .012, .02], [.63, 1.06, s * .17, .009, .014], [.6, 1.1, s * .235, .009, .012]], { around: 24 }),
      limb(CARBON, [[.595, 1.1, s * .225, .024, .012], [.588, 1.115, s * .275, .034, .022], [.582, 1.125, s * .33, .03, .02], [.58, 1.128, s * .352, .016, .012]], { around: 36 }),
      part(new THREE.SphereGeometry(1, 32, 20), 0x8fa4b4, { x: .566, y: 1.118, z: s * .292, sx: .004, sy: .024, sz: .05, rz: -.1 })]),
    disc(PLASTIC, 0, 0, 0, .046, .014).rotateX(PI / 2).rotateZ(-.13).translate(.2, 1.004, 0),
    disc(STEEL, 0, 0, 0, .012, .018, 6).rotateX(PI / 2).rotateZ(-.13).translate(.2, 1.005, 0),
    bevelled(PLASTIC, .02, .095, .165, .008, { x: .575, y: .985, rz: .55 }),
  ])
  const dash = form(exterior, new T.PlaneGeometry(.145, .078), lit(0x2a6c9c, .8), .5625, .992, 0); dash.rotation.set(0, -PI / 2, 0); dash.rotation.order = 'ZYX'; dash.rotation.z = .55

  // the headlights: a black slit in the white, a round lens, and the bright hook under it
  const slit = panel(0x08090b, [[.692, .722], [.74, .712], [.79, .708], [.832, .708]], [[.682, .758], [.73, .782], [.785, .766], [.836, .722]], noseZ, { lift: .005, fold: .008, n: 40, m: 14 })
  const glassy = new T.Mesh(smooth(merge(slit)), new T.MeshPhysicalMaterial({ vertexColors: true, roughness: .08, metalness: .3, clearcoat: 1, side: T.DoubleSide }))
  exterior.add(glassy)
  const glow = []
  for (const s of [-1, 1]) {
    const on = (x, y, up) => [x + .004, y, s * (noseZ(x, y) + .009 + (up ?? 0))]
    glow.push(limb(WHITE, [[.694, .754], [.692, .727], [.74, .7165], [.79, .7125], [.826, .7125]].map(([x, y]) => [...on(x, y), .0036, .0036]), { around: 12 }),
      part(new THREE.SphereGeometry(.0145, 32, 20), WHITE, { x: .772, y: .739, z: s * (noseZ(.772, .739) + .002) }))
  }
  const lamps = new T.Mesh(merge(glow), lit(0xf2f8ff, 2.6))
  const tail = new T.Mesh(merge([-1, 1].map(s => limb(WHITE, [[-.872, 1.0, s * .024, .005, .006], [-.84, .985, s * .052, .005, .007], [-.79, .972, s * .074, .004, .005]], { around: 14 }))), lit(0xff2214, 1.5))
  exterior.add(lamps, tail)

  // the screen: a bubble over the clocks, its foot in the V
  const screen = new T.Mesh(grid(WHITE, 40, 40, (a, v) => {
    const k = a * 2 - 1, [x, y, w] = spline([[.735, .96, .03], [.69, 1.025, .098], [.63, 1.1, .118], [.57, 1.165, .1], [.515, 1.207, .045]], v)
    return [x - .085 * k * k * (1 - .5 * v), y - .03 * k * k, k * w]
  }), new T.MeshPhysicalMaterial({ color: 0x5b6873, roughness: .05, metalness: 0, transparent: true, opacity: .34, clearcoat: 1, side: T.DoubleSide, depthWrite: false }))
  smooth(screen.geometry)
  screen.renderOrder = 3
  exterior.add(screen)

  // the chain: links over and under, from the gearbox to the sprocket
  const y = MOTO.radius, x = MOTO.rearAxle, loop = [[-.15, .43], [x, y + .11], [x, y - .11], [-.15, .375]]
  for (const [a, b] of [[loop[0], loop[1]], [loop[3], loop[2]]]) instances(exterior, new T.BoxGeometry(.0125, .013, .012), finish(0xd0a447, .3, .8), 46, (o, i) => {
    const k = i / 45
    o.position.set(a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, i % 2 ? -.113 : -.122)
  })

  wheel(steering.userData.spin, .122, true)
  wheel(rear.userData.spin, .194, false)
  // (built where it stands on the bike, hung in the joint that steers)
  const hung = new T.Group(), fork = steering.parent
  fork.add(hung)
  put(hung, front())
  const [hx, hy] = MOTO.head
  const unhang = new THREE.Matrix4().makeTranslation(hx, hy, 0).multiply(new THREE.Matrix4().makeRotationZ(MOTO.rake)).invert()
  unhang.decompose(hung.position, hung.quaternion, hung.scale)

  u.damageMeshes = [body, trim, tail, lamps]
  return bike
}
