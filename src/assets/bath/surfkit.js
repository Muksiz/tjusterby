// The surf ramps of the parkour's trial stretch (world/bath/surfcourse.js, story/surfrun.js): a tiled ridge with two steep
// faces on posts, one mesh each, built once. In course metres over SCALE, in a group that pontoons.js puts in the frame of
// the room the runner is in.
import * as T from 'three/webgpu'
import { RAMP } from '../../world/bath/surfcourse.js'
import { SCALE } from '../../world/bath/courses.js'

const BODY = [0x12a9cf, 0x1c8fc0], NEAR = 0x8beaf2, EDGE = 0x123561, ARROW = 0xfffdf1, POST = 0x2b5a86
const ACROSS = 6 // tiles from the ridge down to the edge
const THICK = .3

export function surfRamps(scene, ramps) {
  const group = new T.Group(), material = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), tint = new T.Color()
  const meshes = ramps.map(r => {
    const xyz = [], rgb = []
    const quad = (a, b, c, d, color, k = 1) => { tint.setHex(color).multiplyScalar(k); for (const p of [a, b, c, c, b, d]) { xyz.push(p[0] / SCALE, p[1] / SCALE, p[2] / SCALE); rgb.push(tint.r, tint.g, tint.b) } }
    // side: -1 left, 1 right of the way the ridge runs; a: metres out from it; drop: under the face
    const at = (p, side, a, drop = 0) => [p.x - p.tz * side * a, p.y - RAMP.slope * a - drop, p.z + p.tx * side * a]
    const n = r.pts.length - 1, wide = RAMP.half / ACROSS
    for (const side of [-1, 1]) {
      const light = side < 0 ? .84 : 1
      for (let i = 0; i < n; i++) {
        const p = r.pts[i], q = r.pts[i + 1]
        for (let j = 0; j < ACROSS; j++) {
          // (arrows the way it runs, every eighth metre, and a pale line to hold on to just under the ridge)
          const color = j === ACROSS - 1 ? EDGE : j === 0 ? NEAR : (i + j) % 8 === 0 && j < 4 ? ARROW : BODY[(i + j) % 2]
          quad(at(p, side, j * wide), at(q, side, j * wide), at(p, side, (j + 1) * wide), at(q, side, (j + 1) * wide), color, light * (1 - .035 * j))
        }
        quad(at(p, side, 0, THICK), at(q, side, 0, THICK), at(p, side, RAMP.half, THICK), at(q, side, RAMP.half, THICK), EDGE, .8)
        quad(at(p, side, RAMP.half), at(q, side, RAMP.half), at(p, side, RAMP.half, THICK), at(q, side, RAMP.half, THICK), ARROW, .9)
      }
      for (const p of [r.pts[0], r.pts[n]]) quad(at(p, side, 0), at(p, side, RAMP.half), at(p, side, 0, THICK), at(p, side, RAMP.half, THICK), ARROW)
    }
    // the posts, down to the deck or the pool's floor
    for (let i = 4; i < n; i += 14) {
      const p = r.pts[i], w = .22, top = p.y - THICK - .1, c = [[-w, -w], [w, -w], [w, w], [-w, w]]
      for (let k = 0; k < 4; k++) { const [a, b] = c[k], [d, e] = c[(k + 1) % 4]; quad([p.x + a, top, p.z + b], [p.x + d, top, p.z + e], [p.x + a, -2, p.z + b], [p.x + d, -2, p.z + e], POST, k % 2 ? 1 : .8) }
    }
    const geometry = new T.BufferGeometry()
    geometry.setAttribute('position', new T.Float32BufferAttribute(xyz, 3))
    geometry.setAttribute('color', new T.Float32BufferAttribute(rgb, 3))
    geometry.computeBoundingSphere()
    const mesh = new T.Mesh(geometry, material)
    mesh.userData.section = r.section
    group.add(mesh)
    return mesh
  })
  scene.add(group)
  return {
    // r: the room that stands on its own site
    place(r) {
      group.position.set(-r.dx, r.y, -r.dz)
      for (const m of meshes) m.visible = Math.abs(m.userData.section.index - r.index) <= 1
    },
  }
}
