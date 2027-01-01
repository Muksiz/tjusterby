// The continuous parts of the course. Tiled flumes share one vertex buffer and use
// obstacles.js's height function. All other fittings use the pontoon paint batch.
import * as T from 'three/webgpu'
import { moves, surface, swingHeight } from '../../world/bath/obstacles.js'
import { SCALE } from '../../world/bath/courses.js'

const { sin, cos, hypot, atan2 } = Math
const dark = 0x123561, white = 0xfffdf1, lemon = 0xffd24b
const strips = 8, rows = 8
export function parkourKit(scene, put, paint, count, reduce) {
  const capacity = count * rows * strips * 6 * 3
  const mesh = new T.BufferGeometry(), tint = new T.Color()
  const xyz = new T.BufferAttribute(new Float32Array(capacity), 3)
  const rgb = new T.BufferAttribute(new Float32Array(capacity), 3)
  mesh.setAttribute('position', xyz.setUsage(T.DynamicDrawUsage))
  mesh.setAttribute('color', rgb.setUsage(T.DynamicDrawUsage))
  mesh.setDrawRange(0, 0)
  const trough = new T.Mesh(mesh, new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }))
  trough.frustumCulled = false
  scene.add(trough)
  let n = 0, x, y, z, s, c, yaw, len, rise, shade, p, q, floor
  // Local frame: metres forward along this span, right of centre, above the near end.
  function bar(d, a, h, width, height, depth, color, pitch = 0, turn = 0) {
    put(paint, color, x + (a*c - d*s)/SCALE, y + h/SCALE, z - (a*s + d*c)/SCALE,
      width/SCALE, height/SCALE, depth/SCALE, yaw+turn, pitch)
  }
  function point(j, k) {
    const t = j/rows, a = (k/strips - .5) * 3.2
    const ax = p.bankX + (q.bankX - p.bankX) * t, az = p.bankZ + (q.bankZ - p.bankZ) * t
    xyz.setXYZ(n, x+(a*ax-len*t*s)/SCALE, floor+surface(p,q,t,a)/SCALE, z+(a*az-len*t*c)/SCALE)
    rgb.setXYZ(n++, tint.r, tint.g, tint.b)
  }
  function bank(past) {
    // Reflected skylight, sunset and the luminous walls of the last rooms.
    const bottom = p.section.index >= 28 ? 0x6953cb : p.section.index >= 19 ? 0x3374d4 : 0x25bad6
    for (let j = 0; j < rows; j++) for (let k = 0; k < strips; k++) {
      const rail = !k || k === strips-1, stripe = k === 1 || k === strips-2
      tint.setHex(rail ? dark : stripe ? (j < 2 ? white : shade) : past ? 0x4487a6 : (k < 3 || k > 4 ? 0x158ec3 : bottom))
      if (j % 2) tint.multiplyScalar(.88)
      point(j,k); point(j+1,k); point(j,k+1)
      point(j,k+1); point(j+1,k); point(j+1,k+1)
    }
  }
  function span(pad, next, origin, past, swing) {
    p = pad; q = next
    x = p.cx/SCALE-origin.dx; z = p.cz/SCALE-origin.dz
    floor = origin.y; y = floor+p.y/SCALE
    yaw = p.yaw; c = cos(yaw); s = sin(yaw)
    len = p.distance; rise = q.y - p.y
    const type = p.move, side = p.side
    shade = past ? 0x5683a6 : moves[type][1]
    const pitch = atan2(rise, len), length = hypot(len, rise)
    if (type === 'surf') bank(past)
    if (type === 'rail' || type === 'slide' || type === 'ice') {
      const rail = type === 'rail', w = rail ? .24 : 2.45
      bar(len/2, 0, rise/2-.13, w, .22, length+.02, rail ? dark : shade, pitch)
      for (let a = -1; a <= 1; a+=2) bar(len/2, a*w*.41, rise/2-.025, .06, .06, length, rail ? shade : white, pitch)
      if (rail) bar(len/2, 0, rise/2-.46, .14, .7, .14, shade)
    }
    if (type === 'wall' || type === 'kick') {
      const wall = type === 'wall', offset = side * (wall ? 1 : 1.23)
      const d = wall ? len/2 : .12, h = wall ? rise/2 : 0
      const size = wall ? length+.03 : 1.7
      bar(d, offset, h+.85, .15, 2.75, size, dark, wall ? pitch : 0)
      for (let j = 0; j < 5; j++) bar(d, offset-side*.081, h-.15+j*.51, .025, .47, size-.06, j === 1 || j === 4 ? shade : 0x416499, wall ? pitch : 0)
      for (let j = -1; j <= 1; j+=2) bar(d, offset-side*.11, h+1+j*.16, .04, .09, .6, white, j*.65)
    }
    if (type === 'slide' || type === 'vault') {
      const high = type === 'slide', h = high ? (reduce ? 1.98 : 1.32) : .68
      for (let a = -1; a <= 1; a+=2) bar(len/2, a*1.14, (rise+h)/2, .095, h, .11, dark)
      bar(len/2, 0, rise/2+h, 2.43, .23, .18, shade)
      for (let i = -2; i <= 2; i++) bar(len/2, i*.46, rise/2+h, .2, .235, .185, white)
    }
    if (type === 'rope') {
      const u = swing ?? 0, d = (u-.5)*len, top = 1.28+Math.sqrt((len*.84)**2-(len/2)**2)
      const h = top - swingHeight(p,u) - 1.28
      const ceiling = p.section.height - p.y - rise/2 - top
      if (ceiling > 0) bar(len/2, 0, rise/2+top+ceiling/2, .08, ceiling, .08, dark)
      bar(len/2, 0, rise/2+top, 1.5, .15, .16, dark)
      bar(len/2+d/2, 0, rise/2+top-h/2, .055, hypot(d,h), .055, lemon, atan2(d,h))
      bar(len*u, 0, rise/2+top-h, .65, .1, .1, shade)
      for (let a = -1; a <= 1; a+=2) bar(len*u, .25*a, rise/2+top-h, .15, .115, .12, dark)
    }
    if (type === 'current' || type === 'skim') {
      for (let j = 0; j < 6; j++) for (let a = -1; a <= 1; a+=2) {
        bar(len*j/6, a*1.23, .085-p.y, .16, .16, len/6-.06, j%2 ? white : shade)
      }
      for (let a = -1; a <= 1; a+=2) bar(len/2, .19*a, .046-p.y, .52, .03, .088, white, 0, -.68*a)
    }
  }
  function flush() {
    mesh.setDrawRange(0, n)
    if (n) {
      xyz.clearUpdateRanges(); xyz.addUpdateRange(0, n * 3); xyz.needsUpdate = true
      rgb.clearUpdateRanges(); rgb.addUpdateRange(0, n * 3); rgb.needsUpdate = true
    }
    n = 0
  }
  return { span, flush }
}
