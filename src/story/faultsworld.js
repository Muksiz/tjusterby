// The refinery's safety violations as they are seen, heard and photographed (rules and poses: faults.js, places and what stands
// still: world/oil/oilfaults.js): the few workers among them, what they hold, and the sparks. Part of sideworld.js. Each person
// moves joint by joint only from near; farther off they are one mesh, and far away nothing.
import * as THREE from 'three/webgpu'
import { bakeModel, bufGeometry } from '../assets/oil/geometry.js'
import { buildPoints } from '../assets/oil/glows.js'
import { part } from '../assets/oil/animals.js'
import { createWalker } from '../assets/people/walker.js'
import { merge } from '../world/kit.js'
import { hill, lift } from '../world/oil/oilground.js'
import { PAINT as C, paint } from '../world/oil/oilkit.js'
import { CREW, FAULTS, FLAME, faultOf, placed } from '../world/oil/oilfaults.js'
import { BOUNCE, PRIZE, WAVES, found, glance, poseOf } from './faults.js'
import { shows } from './side.js'

const { hypot, atan2, tan, PI, max, min } = Math
// how near one has to be for the joints, and to see them at all (with the camera's usual lens; zoomed in, farther)
const JOINTS = 26, SEES = 80, WIDE = tan(34 * PI / 180)
const SPARKS = 9, GLOVE = paint(0xd9b44a, .15), KORV = paint(0x9c3f22, .4), BREAD = paint(0xb98a4a, .1), CHEESE = paint(0xf0c04a, .2), MUG = paint(0xf0f0ea, .5)
// what each has in the hand, built with the hand at the origin of its forearm (down it: -y; y -.32 is the palm)
const HOLDS = {
  // (the thumb: lying, the forearm along the chest, it points up)
  ligger: [0, s => { s.bar(0, -.31, 0, 0, -.33, -.13, .036, GLOVE); s.rbox(0, -.36, 0, .085, .1, .08, .03, GLOVE) }],
  grillar: [1, s => { s.bar(0, -.3, 0, 0, -.72, .1, .012, C.steel); s.lathe(0, -.76, .1, [[0, -.085], [.02, -.075], [.024, 0], [.02, .075], [0, .085]], KORV, { seg: 10, axis: 'x' }) }],
  rastar: [1, s => { s.at(0, -.36, .03, 0, () => s.lathe(0, 0, 0, [[0, -.05], [.036, -.05], [.036, .05], [.03, .05], [.03, -.04], [0, -.04]], MUG, { seg: 14, axis: 'z' })) }],
  svetsar: [1, s => { s.bar(0, -.3, .02, 0, -.46, .02, .03, C.dark); s.bar(0, -.46, .02, 0, -.56, .0, .016, C.steel) }],
  sitter: [1, s => { s.rbox(-.04, -.4, .02, .13, .03, .11, .01, BREAD); s.box(-.04, -.37, .02, .135, .012, .115, CHEESE); s.rbox(-.04, -.358, .02, .13, .03, .11, .01, BREAD) }],
}
// all of a posed figure as one mesh's geometry, seen from its root
function fused(root) {
  root.updateMatrixWorld(true)
  const inv = root.matrixWorld.clone().invert(), M = new THREE.Matrix4(), N = new THREE.Matrix3(), v = new THREE.Vector3(), pos = [], nrm = [], col = [], aux = [], idx = []
  root.traverse(o => {
    if (!o.isMesh) return
    const { position: P, nrm: Q, col: K, aux: A } = o.geometry.attributes, base = pos.length / 3, I = o.geometry.index
    M.multiplyMatrices(inv, o.matrixWorld); N.getNormalMatrix(M)
    for (let i = 0; i < P.count; i++) {
      v.fromBufferAttribute(P, i).applyMatrix4(M); pos.push(v.x, v.y, v.z); v.fromBufferAttribute(Q, i).applyMatrix3(N).normalize(); nrm.push(v.x * 127, v.y * 127, v.z * 127, 0)
      for (let k = 0; k < 4; k++) { col.push(K.array[i * 4 + k]); aux.push(A.array[i * 4 + k]) }
    }
    for (let i = 0; i < I.count; i++) idx.push(base + I.getX(i))
  })
  const g = new THREE.BufferGeometry()
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(pos), 3)); g.setAttribute('nrm', new THREE.BufferAttribute(new Int8Array(nrm), 4, true)); g.setAttribute('col', new THREE.BufferAttribute(new Uint8Array(col), 4, true)); g.setAttribute('aux', new THREE.BufferAttribute(new Uint8Array(aux), 4, true))
  g.setIndex(new THREE.BufferAttribute(new Uint16Array(idx), 1)); g.computeBoundingSphere()
  return g
}

// K: kept.side; hooks: nasteworld.js's: line, save, prize({ title, text }): an achievement won
export function createFaultsWorld(K, hooks) {
  let ctx = null, points = null, crackle = 0
  const crew = [], base = (x, z) => lift(x, z) + hill(x, z)
  const torch = { x: 0, y: 0, z: 0 }
  return {
    crew,
    start(c) {
      ctx = c
      const solid = c.air.solid, mesh = parts => new THREE.Mesh(bakeModel(new THREE.Mesh(merge(parts), new THREE.MeshBasicMaterial({ vertexColors: true })), { gloss: .15 }), solid)
      for (const w of CREW) {
        const f = faultOf(w.fault), at = placed(f, w.x, w.z), walker = createWalker(mesh, w.i, w.look), { root } = walker, hold = HOLDS[w.does]
        root.name = `tok-${w.does}`
        const y = base(f.x, f.z) + w.y; root.position.set(at.x, y, at.z)
        root.rotation.order = 'YXZ'; root.rotation.set(w.flat ? -PI / 2 : 0, w.a + f.a, 0)
        if (hold) for (const b of part(hold[1])) if (b.m) walker.arms[hold[0]].fore.add(new THREE.Mesh(bufGeometry(b), solid))
        walker.pose({ limbs: poseOf(w.does, 0) })
        const near = root.children[0], far = new THREE.Mesh(fused(root), solid); root.add(far); c.scene.add(root)
        crew.push({ ...w, f, walker, root, near, far, y, yaw: w.a + f.a, waved: WAVES, last: 0 })
      }
      { const f = faultOf('svets'), at = placed(f, FLAME.x, FLAME.z); Object.assign(torch, { x: at.x, z: at.z, y: base(f.x, f.z) + FLAME.y }) }
      points = buildPoints(c.air, SPARKS); c.scene.add(points.mesh); points.mesh.visible = false
    },
    // a picture taken from e (side.js shows): true if it was of one of them
    shoot(e) {
      for (const f of FAULTS) {
        if (shows(e, { x: f.x, y: base(f.x, f.z) + f.y, z: f.z }, 1.7, .11) !== 'bra') continue
        const got = found(K, f.id); for (const w of crew) if (w.f === f) w.waved = 0
        if (got.first) { hooks.save(); ctx.sound(got.last ? 'win' : 'stamp') }
        hooks.line(['', got.text], 7); if (got.last) hooks.prize?.(PRIZE)
        return true
      }
      return false
    },
    update(dt, t, eyes, camera) {
      const zoom = WIDE / tan((camera?.fov ?? 68) * PI / 360)
      for (const w of crew) {
        const p = w.root.position, d = hypot(eyes.x - p.x, eyes.z - p.z) / max(1, zoom)
        w.root.visible = d < SEES; if (!w.root.visible) continue
        const close = d < JOINTS, q = poseOf(w.does, t, w.waved); w.near.visible = close; w.far.visible = !close
        if (q.up !== undefined) {
          p.y = w.y + q.up
          const n = Math.floor(t / BOUNCE); if (n !== w.last) { w.last = n; const k = 1 - d * zoom / 22; if (k > 0) ctx.sound('bump', k * .3) }
        }
        if (!close) continue
        w.waved = min(WAVES, w.waved + dt)
        w.walker.pose({ limbs: q, nod: q.nod ?? 0, turn: w.flat ? 0 : glance(atan2(eyes.x - p.x, eyes.z - p.z) - w.yaw, hypot(eyes.x - p.x, eyes.z - p.z)), t })
      }
      // the sparks off the pipe: each falls in its own little arc
      const d = hypot(eyes.x - torch.x, eyes.z - torch.z), lit = d < SEES * max(1, zoom); points.mesh.visible = lit; if (!lit) return
      const flick = .75 + .25 * Math.sin(t * 47) * Math.sin(t * 31)
      points.set(0, torch.x, torch.y, torch.z, .55 * flick, 3.2 * flick, 2.7 * flick, 1.7 * flick)
      for (let i = 1; i < SPARKS; i++) { const u = (t * 1.7 + i * .37) % 1, n = Math.floor(t * 1.7 + i * .37) + i * 7, a = n * 2.4, v = .25 + (n * 13 % 7) * .05; points.set(i, torch.x + Math.cos(a) * v * u, torch.y + .25 * u - 1.3 * u * u, torch.z + Math.sin(a) * v * u, .035 * (1 - u * .5), 2.6 * (1 - u), 1.5 * (1 - u), .4 * (1 - u)) }
      points.send()
      if ((crackle -= dt) < 0) { crackle = .5 + (t * 7.3 % 1) * .8; const k = 1 - d / 28; if (k > 0) ctx.sound('crackle', k) }
    },
  }
}
