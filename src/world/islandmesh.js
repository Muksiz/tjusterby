// The traffic islands (islands.js) as drawn: a kerb round a paved top, a keep-right sign at each end facing the traffic
// that comes towards it, all in one mesh, and a white line on the asphalt round the kerb. roadmesh.js draws them with
// their junction.
import * as THREE from 'three/webgpu'
import { part, merge, mesh } from './kit.js'
import { halfAt, wayAt, usOf, POINT } from './islands.js'

const HIGH = .17, CAP = .16      // the kerb: how high it stands, how wide its stone is on top
const LINE_OUT = .22             // the white line's middle, out from the kerb
const KERB = 0xb4b1a8, TOP = 0x8f8b84, POST = 0x9aa0a3, BLUE = 0x1f56a8, WHITE = 0xf2f2ee
const SIGN = { r: .36, y: 1.3 }  // the sign's radius and the height of its middle

const ARROW = [[-.27, .05], [.03, .05], [.03, .16], [.28, 0], [.03, -.16], [.03, -.05], [-.27, -.05]]

// a sign at p ([x, z, y]) whose face looks along n ([x, z])
function signAt([x, z, y], n) {
  const arrow = new THREE.ShapeGeometry(new THREE.Shape(ARROW.map(([a, b]) => new THREE.Vector2(a, b)))).rotateZ(-Math.PI / 4)
  const parts = [
    part(new THREE.CylinderGeometry(.04, .04, SIGN.y, 6), POST, { y: SIGN.y / 2 }),
    part(new THREE.CylinderGeometry(SIGN.r, SIGN.r, .03, 20), WHITE, { rx: Math.PI / 2, y: SIGN.y, z: .055 }),
    part(new THREE.CylinderGeometry(SIGN.r - .03, SIGN.r - .03, .03, 20), BLUE, { rx: Math.PI / 2, y: SIGN.y, z: .062 }),
    part(arrow, WHITE, { y: SIGN.y, z: .082 }),
  ]
  const m = new THREE.Matrix4().makeRotationY(Math.atan2(n[0], n[1])).setPosition(x, y, z)
  return parts.map(g => g.applyMatrix4(m))
}

// isle: one of islandsOf's; white: the junction's painter for its white lines (roadmesh.js); ground(x, z): how high its
// asphalt lies
export function islandMesh(isle, white, ground) {
  const kerb = [], top = [], rows = usOf(isle).map(u => ({ ...wayAt(isle, u), h: halfAt(isle, u) }))
  const at = ({ p, d }, o, y) => { const x = p[0] - d[1] * o, z = p[1] + d[0] * o; return [x, ground(x, z) + y, z] }
  const quad = (out, a, b, c, e) => out.push(...a, ...c, ...b, ...a, ...e, ...c)
  for (let i = 1; i < rows.length; i++) {
    const a = rows[i - 1], b = rows[i], ia = Math.max(0, a.h - CAP), ib = Math.max(0, b.h - CAP)
    for (const s of [1, -1]) {
      const q = (o, ...c) => s > 0 ? quad(o, ...c) : quad(o, c[0], c[3], c[2], c[1])
      q(kerb, at(a, s * a.h, -.06), at(a, s * a.h, HIGH), at(b, s * b.h, HIGH), at(b, s * b.h, -.06))
      q(kerb, at(a, s * a.h, HIGH), at(a, s * ia, HIGH), at(b, s * ib, HIGH), at(b, s * b.h, HIGH))
    }
    if (ia || ib) quad(top, at(a, ia, HIGH), at(a, -ia, HIGH), at(b, -ib, HIGH), at(b, ib, HIGH))
  }
  const flat = (pos, color) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return part(g, color) }
  const head = wayAt(isle, isle.from + isle.w / 2), tail = wayAt(isle, isle.to - POINT * 1.6)
  const up = ({ p }) => [p[0], p[1], ground(p[0], p[1]) + HIGH]
  const ring = s => rows.map(r => { const [x, y, z] = at(r, s * (r.h + LINE_OUT), 0); return [x, z, y] })
  white.through([...ring(1), ...ring(-1).reverse(), ring(1)[0]], .14)
  return mesh(merge([flat(kerb, KERB), flat(top, TOP), ...signAt(up(head), [-head.d[0], -head.d[1]]), ...signAt(up(tail), tail.d)]))
}
