// The sliding doors of Sista simmaren. Each opening owns half of the tiled threshold. When two rooms
// are fitted together by swimroute.js the two halves share a centre line, floor, width and ceiling.
import * as THREE from 'three/webgpu'
import { PORTALS } from '../../world/bath/bathplan.js'
import { DOOR_HEIGHT as H, width } from '../../story/swimroute.js'

// One sheet for the enamel panels and ceramic tiles. A door leaf slides into the wall, revealing the brass edge.
function sheet() {
  const cv = document.createElement('canvas')
  cv.width = cv.height = 512
  const g = cv.getContext('2d')
  const rect = (c, x, y, w, h) => { g.fillStyle = c; g.fillRect(x, y, w, h) }
  const enamel = g.createLinearGradient(0, 0, 0, 512)
  enamel.addColorStop(0, '#21484c'); enamel.addColorStop(.4, '#428689'); enamel.addColorStop(1, '#1b4a50')
  rect(enamel, 0, 0, 256, 512)
  for (let x = 0; x < 256; x += 16) { rect('#0002', x, 0, 2, 512); rect('#fff2', x + 2, 0, 1, 512) }
  rect('#c7a575', 0, 310, 256, 5); rect('#173c40', 0, 475, 256, 37)
  rect('#193537', 0, 0, 14, 512); rect('#ddb37c', 5, 0, 6, 512)
  rect('#765b39', 17, 200, 8, 118); rect('#edcea0', 18, 200, 4, 117)
  rect('#829895', 256, 0, 256, 512)
  for (let y = 0; y < 512; y += 32) for (let x = 256; x < 512; x += 32) {
    rect(y === 288 ? '#37858a' : '#cddad2', x + 1, y + 1, 31, 31)
    rect('#fff5', x + 1, y + 1, 30, 1)
  }
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4
  return t
}

// One batch per room. Only the two moving doorways need their vertices updated.
export function slidingDoors(rooms) {
  const mat = new THREE.MeshBasicMaterial({ map: sheet(), side: THREE.DoubleSide, vertexColors: true })
  const batches = {}
  for (const [id, r] of Object.entries(rooms)) {
    const doors = PORTALS.filter(p => !p.see && !p.wet && (p.low === id || p.high === id))
    if (!doors.length) continue
    const geo = new THREE.BufferGeometry(), n = doors.length * 9 * 6
    const pos = new THREE.BufferAttribute(new Float32Array(n * 3), 3), uv = new THREE.BufferAttribute(new Float32Array(n * 2), 2), color = new THREE.BufferAttribute(new Float32Array(n * 3), 3)
    geo.setAttribute('position', pos); geo.setAttribute('uv', uv); geo.setAttribute('color', color)
    const mesh = new THREE.Mesh(geo, mat)
    mesh.name = id + '-doors'; mesh.frustumCulled = false; mesh.visible = false
    r.group.add(mesh)
    let last = null, gap = -1, i, door, sign, edge
    function point(u, y, d, x, v, k) {
      const along = edge + d * sign, across = door.c + u
      pos.setXYZ(i, door.at === 'x' ? along : across, door.y + y, door.at === 'x' ? across : along)
      uv.setXY(i, x, v); color.setXYZ(i++, k, k, k)
    }
    function quad(a, b, y, top, d, end, k, panel = false) {
      const x0 = panel ? .002 : .502, x1 = panel ? Math.min(.498, Math.abs(b - a) * .44) : .998
      point(a, y, d, x0, 0, k); point(b, y, end, x1, 0, k); point(b, top, end, x1, 1, k)
      point(a, y, d, x0, 0, k); point(b, top, end, x1, 1, k); point(a, top, d, x0, 1, k)
    }
    batches[id] = (active, p, open, w) => {
      mesh.visible = active
      if (!active || last === p && gap === open) return
      last = p; gap = open; i = 0
      for (door of doors) {
        sign = door.low === id ? 1 : -1; edge = sign > 0 ? door.lo : door.hi
        const a = door.w / 2, b = Math.min(a, 1.4), l = (door.hi - door.lo) / 2, h = door === p ? w / 2 : b
        quad(-a, a, H, door.h, .008, .008, .65)
        for (const s of [-1, 1]) {
          quad(s * b, s * a, 0, H, .008, .008, .68)
          quad(s * (door === p ? open * h : 0), s * b, 0, H, .012, .012, 1, true)
          if (door === p) quad(s * h, s * h, 0, H, .012, l, .43)
        }
        if (door === p) {
          // Floor and soffit. The ends at depth l coincide with the other room's.
          for (const y of [0, H]) {
            const k = y ? .32 : .62
            point(-h, y, 0, .502, 0, k); point(h, y, 0, .998, 0, k); point(h, y, l, .998, 1, k)
            point(-h, y, 0, .502, 0, k); point(h, y, l, .998, 1, k); point(-h, y, l, .502, 1, k)
          }
        }
      }
      geo.setDrawRange(0, i); pos.needsUpdate = uv.needsUpdate = color.needsUpdate = true
    }
  }
  return (id, active, p, link) => batches[id]?.(active, p, link?.open ?? 0, link ? width(link) : 0)
}
