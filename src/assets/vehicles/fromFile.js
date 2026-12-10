// Vehicles from files (files.js; the rules for modelling one are in this folder's README): a model turned, sized and
// placed (geosOf), and built into a vehicle with the game's own lamps, beams and indicators (assemble). The lights are
// found by colour, so they survive any modelling tool: pure white the headlights, pure red the tail lights, pure orange
// the indicators (left on the model's -z side, right on +z). Everything else is the body, in its own colours. A file's
// settings (set): rotate [x, y, z] in degrees, to face +x with y up if the tool exported it otherwise; length (the
// model's length along x, in the game's units) or scale; and unless place is false it is stood on the ground (y = 0)
// and centred on x and z, then moved by offset [x, y, z]. Without rotate it is turned to face +x by itself: its long
// side along x, its headlights at the front (turn: false leaves it as it is). old: true lights it warm (an old car's
// lamps), as lampTone does.
import * as THREE from 'three'
import { part, merge, box, MAT, mesh } from '../../world/kit.js'
import { addBeams, noPick, blinkSprite, BLINK_OFF, BLINK_ON } from './lights.js'
import { W, cruiserBody, cruiserRoof, cruiserRest, cruiserLamps, AMBER_AT, cruiserAmber } from './cruiser.js'
import { vehicleFile } from './files.js'

export const LIGHT_COLORS = { head: 0xffffff, tail: 0xff0000, blink: 0xff8000 }
// and the paint: parts in magenta are painted each car's own colour, parts in cyan its second (a roof in another
// colour), and so are parts in the colours the settings name (tint: [the paint's, the second's]); a model with
// neither keeps its own colours on every car
export const PAINT_COLORS = { paint: 0xff00ff, paint2: 0x00ffff }
const LIGHT_TOL = 12
const _fc = new THREE.Color()
const near = (a, b) => [16, 8, 0].every(sh => Math.abs(((a >> sh) & 255) - ((b >> sh) & 255)) <= LIGHT_TOL)
const markOf = hex => {
  for (const [k, c] of Object.entries({ ...LIGHT_COLORS, ...PAINT_COLORS })) if (near(hex, c)) return k
  return null
}
markOf.near = near
// a mesh's geometry in the file's frame, with only position and normal (and its colour, for the body)
function plainGeo(m, M, color) {
  let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone()
  const vc = g.attributes.color
  for (const k of Object.keys(g.attributes)) if (k !== 'position' && k !== 'normal' && k !== 'color') g.deleteAttribute(k)
  g.applyMatrix4(M)
  if (!g.attributes.normal) g.computeVertexNormals()
  if (color) {
    const n = g.attributes.position.count, col = new Float32Array(n * 3)
    for (let i = 0; i < n; i++) {
      const r = vc ? vc.getX(i) : 1, gg = vc ? vc.getY(i) : 1, b = vc ? vc.getZ(i) : 1
      col[i * 3] = color.r * r; col[i * 3 + 1] = color.g * gg; col[i * 3 + 2] = color.b * b
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3))
  } else g.deleteAttribute('color')
  return g
}
const boxOfGeo = g => (g.computeBoundingBox(), g.boundingBox)
// (white: the paint's parts with a colour of their own, so they draw with the body's tinted material like the code's)
const whiten = g => { const n = g.attributes.position.count; g.setAttribute('color', new THREE.BufferAttribute(new Float32Array(n * 3).fill(1), 3)); return g }
// the vehicle for kind from its file, or null if it has none (the caller builds it from the code)
export function fromFile(kind) {
  const F = vehicleFile(kind)
  if (!F) return null
  return buildFromScene(F.scene, F.set)
}
// a kind's file as geometries (kept with the file: built once), or null
export function fileGeos(kind) {
  const F = vehicleFile(kind)
  if (!F) return null
  return F.geos ??= geosOf(F.scene, F.set)
}
// A file's model, turned, sized and placed, as geometries in the model's frame: body (in its own colours, vertex
// coloured), paint and paint2 (white vertex colours, to be tinted; null if the model has none), head, tail, blink (a
// list, one a part) and box (the whole model's bounds)
export function geosOf(scene, set = {}) {
  // (an OBJ is z up unless its settings say otherwise: Tinkercad's are)
  const deg = Math.PI / 180, [rx = 0, ry = 0, rz = 0] = set.rotate ?? (set.obj ? [-90, 0, 0] : [])
  scene.updateMatrixWorld(true)
  const R = new THREE.Matrix4().makeRotationFromEuler(new THREE.Euler(rx * deg, ry * deg, rz * deg, 'XYZ'))
  // every mesh, turned, sorted by what it is
  const parts = { body: [], head: [], tail: [], blink: [], paint: [], paint2: [] }
  scene.traverse(o => {
    if (!o.isMesh || !o.geometry?.attributes?.position) return
    const mat = Array.isArray(o.material) ? o.material[0] : o.material, vc = o.geometry.attributes.color
    const col = _fc.copy(mat?.color ?? new THREE.Color(1, 1, 1))
    // (vertex colours all alike count as the mesh's colour: a light can come with them; mixed ones are body)
    const one = !vc || Array.from({ length: vc.count }, (_, i) => i).every(i => Math.abs(vc.getX(i) - vc.getX(0)) + Math.abs(vc.getY(i) - vc.getY(0)) + Math.abs(vc.getZ(i) - vc.getZ(0)) < .01)
    const seen = vc && one ? col.clone().multiply(new THREE.Color(vc.getX(0), vc.getY(0), vc.getZ(0))) : col
    // (the settings can name colours of the model to paint as well: tint, [the paint's, the second's])
    const tinted = one && (set.tint ?? []).findIndex(c => markOf.near(new THREE.Color(c).getHex(), seen.getHex()))
    const k = tinted === 0 ? 'paint' : tinted === 1 ? 'paint2' : one ? markOf(seen.getHex()) : null, M = R.clone().multiply(o.matrixWorld)
    if (k === 'paint' || k === 'paint2') parts[k].push(whiten(plainGeo(o, M, null)))
    else if (k) parts[k].push(plainGeo(o, M, null)); else parts.body.push(plainGeo(o, M, col.clone()))
  })
  if (!parts.body.length && !parts.paint.length) return null
  // facing +x: unless the settings turned it themselves, a model longer across z than along x is turned a quarter, and
  // one with its headlights behind its tail lights turned round (the front is where the white lamps are)
  const allGeo = () => Object.values(parts).flat(), turnY = a => { const Q = new THREE.Matrix4().makeRotationY(a); for (const g of allGeo()) g.applyMatrix4(Q) }
  const centre = list => { const b = new THREE.Box3(); for (const g of list) b.union(boxOfGeo(g)); return b.getCenter(new THREE.Vector3()) }
  if (!set.rotate && set.turn !== false) {
    const b0 = new THREE.Box3(); for (const g of allGeo()) b0.union(boxOfGeo(g))
    if (b0.max.z - b0.min.z > b0.max.x - b0.min.x) turnY(Math.PI / 2)
    if (parts.head.length && parts.tail.length && centre(parts.head).x < centre(parts.tail).x) turnY(Math.PI)
  }
  // its size and place
  const all = new THREE.Box3()
  for (const g of allGeo()) all.union(boxOfGeo(g))
  const len = all.max.x - all.min.x || 1, k = set.length ? set.length / len : set.scale ?? 1
  const [ox = 0, oy = 0, oz = 0] = set.offset ?? [], place = set.place !== false
  const T = new THREE.Matrix4().makeTranslation(
    (place ? -(all.min.x + all.max.x) / 2 * k : 0) + ox, (place ? -all.min.y * k : 0) + oy, (place ? -(all.min.z + all.max.z) / 2 * k : 0) + oz)
  T.multiply(new THREE.Matrix4().makeScale(k, k, k))
  for (const g of allGeo()) g.applyMatrix4(T)
  const one = list => list.length ? merge(list) : null, box = new THREE.Box3()
  for (const g of allGeo()) box.union(boxOfGeo(g))
  return { body: one(parts.body), paint: one(parts.paint), paint2: one(parts.paint2), head: one(parts.head), tail: one(parts.tail), blink: parts.blink, box }
}
// where a model's headlights' strips start: the front of its white lamps, as far out as their middles, at their height
function beamSpot(head) {
  const b = boxOfGeo(head), pos = head.attributes.position, zs = []
  for (let i = 0; i < pos.count; i++) zs.push(Math.abs(pos.getZ(i)))
  const z = zs.length ? (Math.max(...zs) + Math.min(...zs)) / 2 : (b.max.z - b.min.z) / 4
  return { front: b.max.x, z: Math.max(.3, z), y: (b.min.y + b.max.y) / 2 }
}
export function buildFromScene(scene, set = {}) {
  const G = geosOf(scene, set)
  return G && assemble(G, set.paint ?? [0xc8312a, 0xf4f4f2], set.old)
}
// a vehicle from its geometries (geosOf), its paint in [colour, second colour]; old: its lamps warm
export function assemble(G, [c1, c2] = [], old = false) {
  const tint = c => { const m = MAT.vcShiny.clone(); m.color.set(c); return m }
  const g = new THREE.Group()
  if (G.body) g.add(mesh(G.body, MAT.vcShiny))
  if (G.paint) g.add(mesh(G.paint, tint(c1)))
  if (G.paint2) g.add(mesh(G.paint2, tint(c2 ?? c1)))
  if (G.head) g.add(new THREE.Mesh(G.head, MAT.lamp))
  if (G.tail) g.add(new THREE.Mesh(G.tail, MAT.red))
  g.rotation.order = 'YZX'
  if (G.head) { const { front, z, y } = beamSpot(G.head); addBeams(g, front, z, y, !!old) }
  // the indicators: each side's lamps lit in turn, and a glow at their front and back ends
  if (G.blink.length) {
    const _blinkSprite = blinkSprite()
    const sides = [-1, 1].map(sd => {
      const mine = G.blink.filter(q => { const b = boxOfGeo(q); return Math.sign(b.min.z + b.max.z) === sd })
      if (!mine.length) return null
      const m = new THREE.Mesh(merge(mine), BLINK_OFF), boxes = mine.map(boxOfGeo)
      const ends = [boxes.reduce((a, q) => q.max.x > a.max.x ? q : a), boxes.reduce((a, q) => q.min.x < a.min.x ? q : a)]
      const glow = [...new Set(ends)].map(q => { const s = new THREE.Sprite(_blinkSprite), c = q.getCenter(new THREE.Vector3()); s.position.set(c.x * 1.02, c.y, c.z * 1.06); s.scale.setScalar(2.4); s.visible = false; s.raycast = noPick; return s })
      g.add(m, ...glow)
      return { m, glow, sd }
    }).filter(Boolean)
    g.userData.blink = (side, t) => {
      const on = side !== 0 && (t * 1.6) % 1 < .5
      for (const { m, glow, sd } of sides) { const lit = on && side === sd; m.material = lit ? BLINK_ON : BLINK_OFF; glow.forEach(q => { q.visible = lit }) }
    }
  }
  g.userData.fromFile = true
  return g
}

// The fifties cruiser, as the raggare's yank and the night cruise draw it: from its file (raggare_yank) if there is
// one, else from the code. { paint, roof, rest, lamps: { front, rear }, amberAt (the four flashers' corners), amber
// (their boxes), beam: { front, z } }. paint and roof are white, tinted per car; either can be null
export function cruiser() {
  const G = fileGeos('raggare_yank')
  if (!G) return { paint: cruiserBody, roof: cruiserRoof, rest: cruiserRest, lamps: cruiserLamps, amberAt: AMBER_AT, amber: cruiserAmber, beam: { front: 2.72, z: .72 } }
  const b = G.box, h = G.head ? boxOfGeo(G.head) : null, y = h ? (h.min.y + h.max.y) / 2 : (b.max.y - b.min.y) * .6
  const at = [[b.max.x - .08, y, b.max.z - .2], [b.max.x - .08, y, b.min.z + .2], [b.min.x + .08, y, b.max.z - .2], [b.min.x + .08, y, b.min.z + .2]]
  const empty = () => new THREE.BufferGeometry().setAttribute('position', new THREE.BufferAttribute(new Float32Array(9), 3))
  const spot = G.head ? beamSpot(G.head) : { front: b.max.x, z: .7 }
  return {
    paint: G.paint, roof: G.paint2, rest: G.body,
    lamps: { front: G.head ?? empty(), rear: G.tail ?? empty() },
    amberAt: at, amber: G.blink.length ? merge(G.blink.map(q => whiten(q.clone()))) : merge(at.map(([x, yy, z]) => part(box(.18, .2, .3), W, { x, y: yy, z }))),
    beam: { front: spot.front, z: spot.z },
  }
}

