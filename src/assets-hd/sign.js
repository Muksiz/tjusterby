// High-detail road signs (src/assets-hd/README.md): the old signs (world/places.js buildSigns) are a panel on two posts, the
// E18's a green shield (6 × 3.4), the places' blue (8 × 4), the face 4.4 up. The same size and place here, made close up:
// round galvanised posts with caps and clamps, a folded aluminium back plate with a rolled rim, a reflective white border,
// and the face (a canvas texture painted by the caller, since the text needs a browser) on both sides.
// In the sign's own frame: the ground at y = 0, the face looking along +z, the panel's middle at FACE_Y.
import * as THREE from 'three/webgpu'
import { Builder } from './hdkit.js'

export const FACE_Y = 4.4
export const SIZE = { e18: [6, 3.4], place: [8, 4] }
const ZINC = 0xb9bdbf, PLATE = 0x8f9699, RIM = 0xd5d8da

export const signSize = kind => SIZE[kind === 'e18' ? 'e18' : 'place']

// the sign's metal parts into a Builder (M: the set's materials, metal), in its own frame
export function buildSignFrame(b, M, kind) {
  const [w, h] = signSize(kind), px = w / 2 - 1, top = FACE_Y + h / 2 - .5, depth = .09
  for (const s of [-1, 1]) {
    const x = s * px, g = new THREE.CylinderGeometry(.15, .15, top, 12).translate(x, top / 2, 0)
    b.geometry(M.metal, g, ZINC, new THREE.Matrix4())
    // a cap, and the foot's collar
    b.geometry(M.metal, new THREE.CylinderGeometry(.17, .15, .08, 12).translate(x, top + .04, 0), PLATE, new THREE.Matrix4())
    b.geometry(M.metal, new THREE.CylinderGeometry(.24, .26, .14, 12).translate(x, .07, 0), 0x777b7d, new THREE.Matrix4())
    // two clamps holding the plate (a flat strap round the post and a bolt head)
    for (const dy of [-h * .3, h * .3]) {
      const y = FACE_Y + dy
      b.box(M.metal, PLATE, .34, .16, .26, x, y - .08, -depth / 2 - .1)
      b.box(M.metal, 0x6d7274, .09, .09, .05, x, y - .04, -depth / 2 - .25)
    }
  }
  // the back plate (a thin box) and a rolled rim round its edge, front and back
  b.box(M.metal, PLATE, w, h, depth, 0, FACE_Y - h / 2, 0)
  const r = .09
  for (const yc of [FACE_Y + h / 2, FACE_Y - h / 2]) b.box(M.metal, RIM, w + r * 2, r * 1.4, depth + r, 0, yc - r * .7, 0)
  for (const x of [-w / 2 - r * .3, w / 2 + r * .3]) b.box(M.metal, RIM, r * 1.4, h + r * 2, depth + r, x, FACE_Y - h / 2 - r, 0)
  return b
}

// the face: a plane a hair in front of the plate on each side, text reading the right way round on both
export function faceGeometry(kind) {
  const [w, h] = signSize(kind), z = .06
  const front = new THREE.PlaneGeometry(w, h).translate(0, FACE_Y, z)
  const back = new THREE.PlaneGeometry(w, h).rotateY(Math.PI).translate(0, FACE_Y, -z)
  const g = new THREE.BufferGeometry()
  for (const name of ['position', 'normal', 'uv']) {
    const a = front.attributes[name], c = back.attributes[name], arr = new Float32Array(a.array.length + c.array.length)
    arr.set(a.array); arr.set(c.array, a.array.length)
    g.setAttribute(name, new THREE.BufferAttribute(arr, a.itemSize))
  }
  const n = front.index.count, idx = new Uint16Array(n * 2)
  idx.set(front.index.array); for (let i = 0; i < n; i++) idx[n + i] = back.index.array[i] + front.attributes.position.count
  g.setIndex(new THREE.BufferAttribute(idx, 1))
  g.computeBoundingSphere()
  return g
}

// where a record [{ text, x, z, a, kind }] puts the sign (the old group's: placed on the ground, turned by a)
export const signMatrix = (s, y) => new THREE.Matrix4().makeRotationY(s.a).setPosition(s.x, y, s.z)

export function signModel(s, M) { return buildSignFrame(new Builder(), M, s.kind) }
