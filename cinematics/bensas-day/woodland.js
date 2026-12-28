// The forest beyond Bensa's fence, from the track ballast to the spruces behind the pump house.
import * as T from 'three'
import { piece, cyl, bar, round } from '../arkivet-lib/model.js'
import { random } from '../arkivet-lib/print.js'
import { spruceGeometry, birch, conifer } from '../trailer/art/trees.js'

const needles = [1, 2, 3].map(spruceGeometry)
const crowns = new WeakMap()
const stone = new T.DodecahedronGeometry(.5)
const blade = new T.ConeGeometry(.5, 1, 5)
const leaf = new T.SphereGeometry(.5, 6, 4)
export function spruce(g, x, z, h) {
  const i = Math.floor(Math.abs(x * 13 + z * 7)) % 3
  cyl(g, 0x56402e, x, .43 * h, z, .014 * h, .86 * h)
  // Keep the vertex shading from the trailer and let sunlight reach the forest floor.
  if (!crowns.has(g)) crowns.set(g, needles.map(() => null))
  const batch = crowns.get(g)
  if (!batch[i]) {
    batch[i] = new T.InstancedMesh(needles[i], conifer, 128)
    batch[i].count = 0
    g.add(batch[i])
  }
  const mesh = batch[i], j = mesh.count++
  const start = h * (.12 + i * .055)
  const matrix = new T.Matrix4().makeRotationY(x * 4).scale(new T.Vector3(.73 * h, h - start, .73 * h))
  mesh.setMatrixAt(j, matrix.setPosition(x, start, z))
  mesh.setColorAt(j, new T.Color([0x9bdad1, 0xc4eebc, 0x97e2bc][i]))
}

// Pinnate fronds arch out from the crown. Each leaflet has a tapered tip and a folded midrib.
function fronds() {
  const xyz = []
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, height = .24 + (i % 4) * .063, length = .47 - .028 * (i % 4)
    function at(u, side) {
      const along = length * u
      return [along * Math.cos(a) + side * Math.sin(a), height * u * (2.65 - 2 * u) - Math.abs(side) * .35,
        along * Math.sin(a) - side * Math.cos(a)]
    }
    for (let j = 0; j < 17; j++) {
      const u = j / 17
      for (const sign of [-1, 1]) {
        const w = sign * .085 * Math.sin(u * 3.08) ** .65
        const base = at(u, 0), end = at(u + .061, 0), tip = at(u + .095, w)
        xyz.push(...base, ...end, ...tip, ...tip, ...end, ...base)
      }
    }
  }
  const geo = new T.BufferGeometry()
  geo.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
  geo.computeVertexNormals()
  return geo
}
const fernShape = fronds()
export function fern(g, x, y, z, s, yaw) {
  piece(g, fernShape, 0x578433, x, y, z, s, s, s).rotation.y = yaw
}

export function verge(g, x, y, z, w, d, seed, gravel = false) {
  const rnd = random(seed)
  for (let i = 0; i < (gravel ? 1200 : 460); i++) {
    const px = x + w * (rnd() - .5), pz = z + d * (rnd() - .5)
    const r = .015 + rnd() ** 3 * (gravel ? .07 : .15)
    piece(g, stone, [0x695a4c, 0x443c32, 0xa2967d, 0x4c5435][i % 4], px, y, pz, r, .55 * r, .76 * r).rotation.y = rnd() * 6
    if (gravel && i % 16) continue
    const h = (.045 + rnd() ** 3 * .32) * (gravel ? .46 : 1)
    for (let k = -2; k <= 2; k++) {
      const stem = piece(g, blade, [0x445c26, 0x658130, 0x779136, 0xa0a94c][i % 4],
        px + k * h * .12, y + h * .43, pz, h * .075, h, h * .066)
      stem.rotation.set(rnd() - .5, rnd(), -k * .32)
    }
    if (i % 15 === 0) {
      for (let j = 0; j < 5; j++) {
        const a = j * 1.257
        piece(g, leaf, 0xfff1cc, px + .016 * Math.sin(a), y + h, pz + .016 * Math.cos(a), .015, .009, .032).rotation.y = a
      }
      piece(g, stone, 0xf2bd3f, px, y + h + .004, pz, .018, .013, .018)
    }
  }
}

export function forest(g, x, z, direction, seed) {
  const rnd = random(seed)
  for (let i = 0; i < 62; i++) {
    const px = x + (rnd() - .5) * 38, pz = z + direction * rnd() * 17
    if (i % 7 === 0) birch(g, px, pz, 4 + rnd() * 5, { count: 160 })
    else spruce(g, px, pz, 5 + rnd() * 13)
    if (i % 2) piece(g, stone, i % 3 ? 0x37492a : 0x617439, px, .22, pz, 4, 2.7 * rnd(), 3)
  }
  for (let i = -3; i <= 3; i++) birch(g, x + i * 2.4 + rnd(), z + direction * rnd() * 2, 1.9 + rnd() * 3, { count: 190 })
  verge(g, x, 0, z, 12, 2.5, seed + 2)
}

export function marsh(g) {
  const rnd = random(102)
  for (let i = 0; i < 58; i++) {
    const x = (rnd() - .5) * 8, z = -2.8 - rnd() * 3.9, h = .32 + rnd() * .68
    bar(g, 0x788033, [x, .14, z], [x + .08, h, z], .008)
    cyl(g, 0x633f25, x + .08, h, z, .022, .18)
    for (const s of [-1, 1]) piece(g, blade, 0x627d32, x + s * .083, h * .52, z, .065, h * .88, .024).rotation.z = -.35 * s
  }
  for (let i = 0; i < 16; i++) {
    const x = rnd() * 6 - 3, z = -1.6 - rnd() * 4
    cyl(g, 0x478244, x, .154, z, .17, .01)
    for (let j = 0; j < 9; j++) {
      const a = j * 2.4
      piece(g, leaf, 0xffead5, x + .04 * Math.sin(a), .187, z + .04 * Math.cos(a), .038, .046, .096).rotation.set(-.35, a, 0, 'YXZ')
    }
    round(g, 0xffc346, x, .207, z, .052, .043, .052)
  }
}
