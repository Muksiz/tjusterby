// The wooden frame round the board: a varnished walnut plinth and lip with rounded (bevelled) edges, a maple and
// ebony inlay round the map with a thin maple line near the outer edge, and the brass plaque on the front.
import * as THREE from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { BOARD, BW, BD, rng } from './geo.js'

// a strip of wood grain along u, to be tiled (see grainUV)
function woodTexture({ base = '#5a3820', dark = '30,16,6', light = '120,80,45', seed = 9 } = {}) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 64
  const g = cv.getContext('2d'), r = rng(seed)
  g.fillStyle = base; g.fillRect(0, 0, 1024, 64)
  for (let i = 0; i < 90; i++) {
    g.strokeStyle = `rgba(${r() < .5 ? dark : light},${r.range(.15, .4)})`
    g.lineWidth = r.range(.5, 2.5)
    // whole waves across the width, and drawn again one height up and down, so the strip tiles without a seam
    const y = r.range(0, 64), amp = r.range(1, 4)
    for (const dy of [-64, 0, 64]) {
      g.beginPath(); g.moveTo(0, y + dy + Math.sin(i) * amp)
      for (let x = 32; x <= 1024; x += 32) g.lineTo(x, y + dy + Math.sin(x / 1024 * Math.PI * 6 + i) * amp)
      g.stroke()
    }
  }
  const t = new THREE.CanvasTexture(cv)
  t.wrapS = t.wrapT = THREE.RepeatWrapping
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

function plaqueTexture([title, sub]) {
  const cv = document.createElement('canvas'); cv.width = 1024; cv.height = 128
  const g = cv.getContext('2d')
  const gr = g.createLinearGradient(0, 0, 0, 128)
  gr.addColorStop(0, '#e9cd7a'); gr.addColorStop(.5, '#c59a3f'); gr.addColorStop(1, '#9c7428')
  g.fillStyle = gr; g.fillRect(0, 0, 1024, 128)
  g.strokeStyle = '#6f5016'; g.lineWidth = 6; g.strokeRect(8, 8, 1008, 112)
  g.fillStyle = '#3d2a08'; g.textAlign = 'center'; g.textBaseline = 'middle'
  g.font = '400 52px "Alfa Slab One", Georgia, serif'
  g.fillText(title, 512, 48)
  g.font = '500 24px Rubik, sans-serif'
  g.fillText(sub, 512, 86)
  g.font = '500 15px Rubik, sans-serif'
  g.fillText('Kartdata © OpenStreetMap-bidragsgivare', 512, 110)
  const t = new THREE.CanvasTexture(cv)
  t.colorSpace = THREE.SRGBColorSpace
  t.anisotropy = 8
  return t
}

// texture coordinates for a non-indexed geometry, by the way each face points: the grain runs along x on faces
// that look up or along z, and along z on faces that look along x
function grainUV(geo) {
  const g = geo.index ? geo.toNonIndexed() : geo, p = g.attributes.position, uv = new Float32Array(p.count * 2)
  const a = new THREE.Vector3(), b = new THREE.Vector3(), c = new THREE.Vector3()
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2)
    const n = c.clone().sub(b).cross(a.clone().sub(b))
    const ax = Math.abs(n.x), ay = Math.abs(n.y), az = Math.abs(n.z)
    for (let k = 0; k < 3; k++) {
      const x = p.getX(i + k), y = p.getY(i + k), z = p.getZ(i + k)
      const [u, v] = ay >= ax && ay >= az ? [x, z] : ax > az ? [z, y] : [x, y]
      uv[(i + k) * 2] = u / 400; uv[(i + k) * 2 + 1] = v / 25
    }
  }
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2))
  return g
}

// a slab w × h × d with its base on y = 0 and every edge rounded off by a bevel of size b
function slab(w, d, h, b, seg = 4) {
  const x = w / 2 - b, z = d / 2 - b, s = new THREE.Shape()
  s.moveTo(-x, -z); s.lineTo(x, -z); s.lineTo(x, z); s.lineTo(-x, z); s.closePath()
  const g = new THREE.ExtrudeGeometry(s, { depth: h - 2 * b, bevelEnabled: true, bevelThickness: b, bevelSize: b, bevelSegments: seg, curveSegments: 1 })
  g.rotateX(-Math.PI / 2).translate(0, b, 0)
  g.computeVertexNormals()
  return grainUV(g)
}

// a flat rectangle facing up, its grain along x or along z
function rect(x0, z0, x1, z1, alongX) {
  const g = new THREE.PlaneGeometry(x1 - x0, z1 - z0).rotateX(-Math.PI / 2).translate((x0 + x1) / 2, 0, (z0 + z1) / 2)
  const p = g.attributes.position, uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), z = p.getZ(i)
    if (alongX) uv.setXY(i, x / 300, z / 12); else uv.setXY(i, z / 300, x / 12)
  }
  return g
}

// top: the height of the plinth's top face, which the board's soil stands on
// words: [title, subtitle] on the brass plaque
export function buildFrame(scene, top, words) {
  const cx = BOARD.x0 + BW / 2, cz = BOARD.z0 + BD / 2
  // varnished: a little glossier than raw wood
  const walnut = new THREE.MeshStandardMaterial({ map: woodTexture(), roughness: .36, metalness: 0, color: 0xd8b8a0 })
  const plinth = new THREE.Mesh(slab(BW + 22, BD + 22, 12, 1.2), walnut)
  plinth.position.set(cx, top - 12 + .01, cz)
  const lip = new THREE.Mesh(slab(BW + 30, BD + 30, 3, 1.4, 5), walnut)
  lip.position.set(cx, top - 15, cz)
  for (const m of [plinth, lip]) { m.receiveShadow = m.castShadow = true; scene.add(m) }

  // the inlay on the plinth's top, just above it (and drawn in front of it, so it never flickers)
  const inlayMat = map => new THREE.MeshStandardMaterial({ map, roughness: .3, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })
  const maple = inlayMat(woodTexture({ base: '#d9b47c', dark: '150,100,50', light: '250,222,170', seed: 4 }))
  const ebony = inlayMat(woodTexture({ base: '#2b1b11', dark: '8,4,2', light: '75,48,30', seed: 6 }))
  const M = [], E = []
  const { x0, x1, z0, z1 } = BOARD
  // a ring from a to b outside the board's edge: the strips along the north and south edges run the full width,
  // the ones along the east and west edges fit between them, so the lines meet at the corners
  const ring = (out, a, b) => {
    out.push(rect(x0 - b, z0 - b, x1 + b, z0 - a, true), rect(x0 - b, z1 + a, x1 + b, z1 + b, true),
      rect(x0 - b, z0 - a, x0 - a, z1 + a, false), rect(x1 + a, z0 - a, x1 + b, z1 + a, false))
  }
  const IN = 1, L = .35 // the inlay starts IN outside the edge; the ebony lines are L wide
  ring(E, IN, IN + L); ring(M, IN + L, IN + L + 2); ring(E, IN + L + 2, IN + 2 * L + 2)
  // a thin maple stringer near the outer edge, so the border is doubled as on a chessboard
  ring(M, 8.9, 9.2)
  for (const [parts, mat] of [[M, maple], [E, ebony]]) {
    const m = new THREE.Mesh(mergeGeometries(parts), mat)
    m.position.y = top + .02; m.receiveShadow = true
    scene.add(m)
  }

  const plaque = new THREE.Mesh(new THREE.PlaneGeometry(170, 21), new THREE.MeshStandardMaterial({ map: plaqueTexture(words), metalness: .75, roughness: .32 }))
  plaque.position.set(cx, top - 6, BOARD.z1 + 11.2)
  scene.add(plaque)
}
