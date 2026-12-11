// A herring gull, facing +x: a white body with a pale grey back, the head with its eyes and yellow bill (the red spot
// on it), a fanned tail, its legs tucked in, and two wings, each in two parts that bend at the wrist: the arm (grey) and
// the hand (grey, its tip black). Where the gulls fly is world/nature.js (buildGulls).
//
// GULL: the shared geometries (body; each wing's arm and hand, left and right: the right ones mirrored, not scaled by
// -1, so they stay lit right when instanced) and material. gull(): one gull as a group (its wings L and R, each with its
// hand as a child: L.hand, R.hand). gullFlock(n): n gulls as five instanced meshes, posed by flock.set(i, matrix, pose).
// wingPose(t, ph): how a gull's wings stand at time t: flapping in bursts, gliding between them with the gull's bent
// wings.
import * as THREE from 'three/webgpu'
import { standardMat } from '../../world/material.js'
import { part, merge } from '../../world/kit.js'

const WHITE = 0xf5f5f2, GREY = 0xaab4bb, BLACK = 0x26282a, BILL = 0xf2c230, SPOT = 0xd0342a, LEG = 0xe8b49a
// where the wings hinge on the body (the left one; the right one is at -z), the arm's span (where the hand hinges) and
// the hand's
export const SHOULDER = [.18, .12, .22]
export const ARM = 1.45, HAND = 1.55
export const GULL_SCALE = 1.1

// a flat wing part in the x-z plane, from z 0 to span, given its outline as [x, z] points, `t` thick
function plate(pts, color, t = .07) {
  const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, z)))
  const g = new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false }).rotateX(Math.PI / 2).translate(0, t / 2, 0)
  return part(g, color)
}
// the mirror of a geometry across z = 0, its triangles turned so they still face out
function mirrorZ(geo) {
  const g = geo.clone().scale(1, 1, -1)
  for (const name of Object.keys(g.attributes)) {
    const a = g.attributes[name], n = a.itemSize
    for (let i = 0; i < a.count; i += 3) for (let k = 0; k < n; k++) { const v = a.array[(i + 1) * n + k]; a.array[(i + 1) * n + k] = a.array[(i + 2) * n + k]; a.array[(i + 2) * n + k] = v }
  }
  g.computeVertexNormals()
  return g
}

let shared = null
function build() {
  const body = merge([
    // the body: a long egg, white below; its back, the mantle, pale grey
    part(new THREE.SphereGeometry(.34, 12, 8).scale(1.9, 1, 1.05), WHITE),
    part(new THREE.SphereGeometry(.3, 12, 6, 0, Math.PI * 2, 0, Math.PI * .42).scale(1.75, .9, 1), GREY, { y: .07, x: -.05 }),
    // the head, the eyes, the bill (and the red spot near its tip)
    part(new THREE.SphereGeometry(.23, 10, 8), WHITE, { x: .72, y: .16 }),
    ...[-1, 1].map(s => part(new THREE.SphereGeometry(.035, 5, 4), 0x1d1d1d, { x: .86, y: .22, z: s * .16 })),
    part(new THREE.ConeGeometry(.07, .36, 6).rotateZ(-Math.PI / 2), BILL, { x: 1.1, y: .12 }),
    part(new THREE.BoxGeometry(.06, .05, .05), SPOT, { x: 1.16, y: .09 }),
    // the tail: a fan behind, a little raised
    plate([[0, -.2], [-.55, -.3], [-.62, 0], [-.55, .3], [0, .2]], WHITE, .05).translate(-.5, .06, 0),
    // the legs, tucked back under the tail
    ...[-1, 1].map(s => part(new THREE.CylinderGeometry(.03, .03, .4, 4).rotateZ(Math.PI / 2), LEG, { x: -.55, y: -.12, z: s * .07 })),
  ])
  // the arm: broad at the body, its leading edge thickened; the hand: swept back to a point, the last part black
  const arm = merge([plate([[.32, 0], [.3, ARM], [-.3, ARM], [-.48, 0]], GREY), part(new THREE.CylinderGeometry(.06, .06, ARM, 6).rotateX(Math.PI / 2), GREY, { x: .29, z: ARM / 2 })])
  const cut = HAND * .62
  const hand = merge([
    plate([[.3, 0], [.12, cut], [-.32, cut], [-.3, 0]], GREY),
    plate([[.12, cut], [-.32, HAND], [-.32, cut]], BLACK),
    // a white "mirror" spot near the tip
    part(new THREE.CylinderGeometry(.07, .07, .075, 8), 0xffffff, { x: -.2, z: cut + .3 }),
  ])
  return {
    body, armL: arm, armR: mirrorZ(arm), handL: hand, handR: mirrorZ(hand),
    mat: standardMat({ vertexColors: true, roughness: .75, flatShading: false }),
  }
}
export const GULL = () => (shared ??= build())

// one gull as a group: its body, and the wings L and R (each turned about x at the shoulder: + lifts them; the hand at
// the wing's end, L.hand and R.hand, turns the same way at the wrist)
export function gull() {
  const S = GULL(), g = new THREE.Group()
  g.add(new THREE.Mesh(S.body, S.mat))
  const wing = (side, arm, hand) => {
    const w = new THREE.Mesh(arm, S.mat), h = new THREE.Mesh(hand, S.mat)
    w.position.set(SHOULDER[0], SHOULDER[1], side * SHOULDER[2]); h.position.z = side * ARM
    w.add(h); w.hand = h
    return w
  }
  const L = wing(1, S.armL, S.handL), R = wing(-1, S.armR, S.handR)
  g.add(L, R)
  g.scale.setScalar(GULL_SCALE)
  return Object.assign(g, { L, R })
}
// a pose ({ arm, hand }: how far up, radians) on a gull's two wings (the right one mirrored)
export function poseWings(g, { arm, hand }) {
  g.L.rotation.x = -arm; g.L.hand.rotation.x = -hand
  g.R.rotation.x = arm; g.R.hand.rotation.x = hand
}

// how a gull's wings stand at time t (s), ph its own phase: bursts of flapping (the hand following the arm a little
// late, so the tip whips) and long glides between them, the arms raised and the hands angled down: the gull's M. Gives
// { arm, hand, flap: 0 gliding .. 1 flapping }
export const FLAP_RATE = 9, BURSTS = .55
export function wingPose(t, ph = 0) {
  const c = Math.sin(t * BURSTS + ph * 1.7)
  const u = Math.min(1, Math.max(0, (c + .2) / .5)), flap = u * u * (3 - 2 * u)
  const w = t * FLAP_RATE + ph * 3
  const glide = { arm: .2, hand: -.32 }, beat = { arm: .12 + .62 * Math.sin(w), hand: .1 + .42 * Math.sin(w - .8) }
  return { arm: glide.arm + (beat.arm - glide.arm) * flap, hand: glide.hand + (beat.hand - glide.hand) * flap, flap }
}

// n gulls in five instanced meshes (the bodies, the arms and the hands, left and right): flock.set(i, m, pose) puts
// gull i at matrix m (its place, turn and size) with its wings in pose; flock.done() after the last of a frame's
const _a = new THREE.Matrix4(), _b = new THREE.Matrix4(), _r = new THREE.Matrix4(), _t = new THREE.Matrix4()
export function gullFlock(n) {
  const S = GULL()
  const mk = geo => { const m = new THREE.InstancedMesh(geo, S.mat, n); m.frustumCulled = false; m.castShadow = false; return m }
  const meshes = { body: mk(S.body), armL: mk(S.armL), armR: mk(S.armR), handL: mk(S.handL), handR: mk(S.handR) }
  const group = new THREE.Group(); group.name = 'gulls'
  group.add(...Object.values(meshes))
  return {
    group, meshes,
    set(i, m, { arm, hand }) {
      meshes.body.setMatrixAt(i, m)
      for (const side of [1, -1]) {
        // shoulder, then the arm's turn; the wrist at the arm's end, then the hand's
        _a.multiplyMatrices(m, _t.makeTranslation(SHOULDER[0], SHOULDER[1], side * SHOULDER[2])).multiply(_r.makeRotationX(-side * arm))
        _b.multiplyMatrices(_a, _t.makeTranslation(0, 0, side * ARM)).multiply(_r.makeRotationX(-side * hand))
        meshes[side > 0 ? 'armL' : 'armR'].setMatrixAt(i, _a)
        meshes[side > 0 ? 'handL' : 'handR'].setMatrixAt(i, _b)
      }
    },
    done() { for (const m of Object.values(meshes)) m.instanceMatrix.needsUpdate = true },
  }
}
