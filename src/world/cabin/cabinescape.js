// The cabin's puzzles as one sees them (cabinworld.js): what of them is where, open or shut, by the mission as it is kept
// (story/emsalo.js M), and how it moves there: doors, the well's bucket, the bees and the smoke that calms them, the boat
// putting out. The rules are emsalo.js's, the models assets/cabin/puzzles.js's.
import * as THREE from 'three/webgpu'
import { buildPuzzles } from '../../assets/cabin/puzzles.js'
import { buildFlames, buildSmoke } from '../../assets/cabin/fire.js'
import { spotsAt } from './cabinclues.js'
import { YARD, groundAt } from './cabinplan.js'

const BEES = 42, PUFF_TIME = 7, NEAR = 30
// where the bucket hangs, down in the well and wound up
const DOWN = -1.7, UP = .62
const ease = (v, to, k) => Math.abs(to - v) < .002 ? to : v + (to - v) * k

// M: the mission; time: the place's clock, as the shaders have it; motorOnBoat: the motor as it hangs on the moored boat; settled(): something that throws a shadow has come to rest
export function createCabinPuzzles({ scene, materials, time, low = false, reduce = false, M, motorOnBoat, settled = () => {} }) {
  const P = buildPuzzles(materials, { low })
  scene.add(P.root)
  // (a flame as big as the lamp's glass, so that from the boat one sees by day too which are lit)
  for (const l of P.lamps) l.add(buildFlames([[0, 1.3, 0, .2, .34]], time))
  // how far each has opened, 0..1, and what it is on its way to
  const at = { panel: 0, bathus: 0, skap: 0, brunn: 0 }, names = Object.keys(at)
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), v = new THREE.Vector3(), s = new THREE.Vector3(1, 1, 1)
  const bees = new THREE.InstancedMesh(new THREE.OctahedronGeometry(.013, 1).scale(1.5, 1, 1), new THREE.MeshLambertNodeMaterial({ color: 0x9a6a12 }), BEES)
  bees.name = 'bees'; bees.frustumCulled = false; scene.add(bees)
  const hives = YARD.bikupor.map(([x, z]) => ({ x, z, y: groundAt(x, z) + .5 })), found = []
  const puffs = buildSmoke([[0, .1, 0, 1.3, .9, .5], [.5, 0, .5, 1.2, .8, .45], [.4, 0, -.5, 1.2, .8, .45]], time)
  puffs.position.set(hives[0].x + .3, hives[0].y, hives[0].z); puffs.renderOrder = 5; puffs.visible = false; scene.add(puffs)
  let puffed = PUFF_TIME, calm = +M.bin, moving = false
  function pose() {
    P.panel.rotation.y = Math.PI / 2 + at.panel * 2
    P.doors.forEach((d, i) => { d.rotation.y = (i ? 1 : -1) * at.bathus * 1.9 })
    P.hatches.forEach((d, i) => { d.rotation.y = Math.PI / 2 + (i ? 1 : -1) * at.skap * 1.9 })
    P.bucket.position.y = DOWN + (UP - DOWN) * at.brunn; P.winch.rotation.x = at.brunn * 22
  }
  // (what has been taken is gone, and what it was put on has it)
  function show() {
    P.key.visible = !M.nyckel; P.motor.visible = !M.motor; motorOnBoat.visible = M.motor === 2
    P.petrol.visible = !M.bensin; P.lock.visible = !M.skap; P.smoker.visible = !M.rok
    P.lid.visible = !M.vev; P.winch.visible = M.brunn; P.tin.visible = !M.karta
    P.lamps.forEach((l, i) => { l.visible = M.lyktor[i] })
  }
  const goal = k => +M[k]
  function sync() { show(); for (const k of names) at[k] = goal(k); calm = +M.bin; pose() }
  sync()
  return {
    // what E does here: the nearest thing that has anything to be done (rules: emsalo.js promptAt), or null
    near(me, promptAt) { for (const id of spotsAt(me.x, me.z, me.y, found)) if (promptAt(M, id)) return id; return null },
    // something has changed: seen at once, and the doors on their way
    changed({ smoke = false } = {}) { show(); moving = true; if (smoke) puffed = 0; if (reduce) sync() },
    untie() { P.line.visible = false },
    sync,
    update(dt, clock, me) {
      if (moving) {
        moving = false
        const k = 1 - Math.exp(-dt * 2.6)
        for (const n of names) { at[n] = ease(at[n], goal(n), k); if (at[n] !== goal(n)) moving = true }
        pose()
        if (!moving) settled()
      }
      const h = hives[0], by = Math.hypot(me.x - h.x, me.z - h.z) < NEAR
      bees.visible = by
      if (by) {
        calm += (+M.bin - calm) * Math.min(1, dt * .8)
        for (let i = 0; i < BEES; i++) {
          const c = hives[i % 3], t = reduce ? i : clock * (1.6 - calm) * (.8 + (i % 7) * .09) + i * 2.4, r = (.35 + (i % 5) * .17) * (1 - calm * .6)
          v.set(c.x + Math.cos(t) * r + Math.sin(t * 2.7) * .12, c.y + Math.sin(t * 1.7 + i) * .3 * (1 - calm * .7) + .1, c.z + Math.sin(t * 1.1) * r)
          m4.compose(v, q.setFromEuler(e.set(0, -t, 0)), s.setScalar(calm > .9 && i % 3 ? 0 : 1)); bees.setMatrixAt(i, m4)
        }
        bees.instanceMatrix.needsUpdate = true
      }
      puffs.visible = puffed < PUFF_TIME
      if (puffs.visible) {
        // (it swells up, and thins out)
        puffed += dt; puffs.scale.setScalar(Math.max(.01, Math.min(1, puffed / .8, (PUFF_TIME - puffed) / 1.6))); puffs.updateMatrix()
      }
      P.root.children.forEach(hideFar, me)
    },
  }
}
// (each but the lamps is only drawn from near by: this: the walker)
const FAR = 34
function hideFar(g) { if (g.name === 'shore lamp' || g.name === 'shore light' || g.name === 'mooring line') return; const d = Math.hypot(g.position.x - this.x, g.position.z - this.z); for (const m of g.children) if (m.isMesh) m.visible = d < FAR }

// ---------- putting out ----------
// The boat under way from the jetty, t s after the motor started: how far its place and its turn are from where it lay moored.
// It swings out from the jetty's head first, and then goes
export const PUT_OUT = 4.6
export function putOut(t, out) {
  const k = Math.min(1, t / 2.2), turn = k * k * (3 - 2 * k) * 1.25, go = Math.max(0, t - 1.5)
  out.turn = -turn; out.x = turn * .9 + go * go * 1.1; out.z = -go * go * .32
  return out
}
