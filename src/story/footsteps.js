// The footsteps that show the way, as they are seen: one instanced mesh of soles (bare feet in the simhall) laid on the
// floor, that shine by themselves. When they come and go is trail.js's; main.js has the key. One draw call, none without them.
import * as THREE from 'three/webgpu'
import { attribute, uniform, vec4 } from 'three/tsl'
import { MOST, createTrail } from './trail.js'

// what they look like in each level: a colour that is seen on its floors by day and night, and shoes or not
const LOOK = { raffinaderi: { color: 0x8fe3ff, bare: false }, simmaren: { color: 0xff6a2a, bare: true } }
const { min, max, sin, cos, atan2, hypot } = Math

// a foot flat on y 0 with its toes towards +z, about 0.3 m long
function sole(bare) {
  const at = [], disc = (x, z, rx, rz, n = 18) => { for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, b = (i + 1) / n * Math.PI * 2; at.push(x, 0, z, x + sin(a) * rx, 0, z + cos(a) * rz, x + sin(b) * rx, 0, z + cos(b) * rz) } }
  // (outline: how wide it is on each side along its length; the inside of the foot is x < 0 on a right one)
  const strip = rows => { for (let i = 1; i < rows.length; i++) { const [z0, a0, b0] = rows[i - 1], [z1, a1, b1] = rows[i]; at.push(a0, 0, z0, a1, 0, z1, b0, 0, z0, b0, 0, z0, a1, 0, z1, b1, 0, z1) } }
  if (bare) {
    strip([[-.15, -.015, .015], [-.14, -.032, .032], [-.115, -.04, .04], [-.08, -.036, .042], [-.03, -.012, .044], [.02, -.02, .05], [.06, -.05, .054], [.09, -.054, .048], [.105, -.04, .03]])
    for (const [x, z, r] of [[-.042, .137, .019], [-.012, .143, .0135], [.012, .138, .012], [.033, .128, .011], [.05, .113, .0095]]) disc(x, z, r, r * 1.15)
  } else {
    strip([[-.155, -.012, .012], [-.148, -.028, .028], [-.125, -.038, .038], [-.07, -.036, .037]])
    strip([[-.045, -.03, .034], [0, -.036, .043], [.05, -.05, .05], [.1, -.05, .046], [.135, -.036, .03], [.152, -.014, .008]])
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(at, 3))
  return g
}

// place: the level (its way: { walk } and scene); id: which; goal(me): where to now (trail.js)
export function createFootsteps(place, id, { goal, reduce = false }) {
  const { color, bare } = LOOK[id], geometry = sole(bare), shine = new THREE.InstancedBufferAttribute(new Float32Array(MOST), 1).setUsage(THREE.DynamicDrawUsage), bright = uniform(1)
  geometry.setAttribute('shine', shine)
  const material = new THREE.MeshBasicNodeMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4, fog: false })
  const tint = uniform(new THREE.Color(color)), k = attribute('shine', 'float')
  material.colorNode = vec4(tint.mul(bright).mul(k.mul(.5).add(.7)), 1); material.opacityNode = k.clamp(0, 1).mul(.92)
  const mesh = new THREE.InstancedMesh(geometry, material, MOST), m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(0, 0, 0, 'YXZ'), at = new THREE.Vector3(), size = new THREE.Vector3(), me = { x: 0, y: 0, z: 0, wet: false, speed: 0, gaze: 0, busy: false }
  // (one of them somewhere below from the start, so that its shader is made behind the veil)
  mesh.setMatrixAt(0, m.makeTranslation(0, -90, 0)); mesh.count = 1; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = 3; mesh.name = 'footsteps'; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage)
  place.scene.add(mesh)
  const trail = createTrail({ walk: place.way.walk, goal })
  let t = 0
  function look(dt) {
    const s = place.state()
    me.speed = dt ? me.speed + (min(25, hypot(s.x - me.x, s.z - me.z) / dt) - me.speed) * min(1, dt * 3) : 0
    me.x = s.x; me.y = s.y; me.z = s.z; me.wet = (s.wade ?? 0) > .05; me.gaze = s.yaw + Math.PI; me.busy = !!(s.climbing || s.air || s.sliding || s.lost)
    return me
  }
  return {
    trail,
    press: () => trail.press(look(0)), show: () => trail.show(look(0)),
    // one frame, the player moved. exposure: the renderer's, taken off again: they shine alike in the dark and in the sun
    update(dt, exposure) {
      t += dt; look(dt); trail.step(dt, me)
      const { prints, glow } = trail
      let n = 0
      for (let i = max(0, trail.at - 20), end = min(prints.length, trail.at + MOST); i < end && n < MOST; i++) {
        if (!glow[i]) continue
        const p = prints[i], a = prints[i - 1], b = prints[i + 1], up = b && !b.gap ? b : p, down = a && !p.gap ? a : p, l = hypot(up.x - down.x, up.z - down.z)
        // (they lie as the ground slopes, and a light runs along them the way to go)
        e.set(l > .3 ? -atan2(up.y - down.y, l) : 0, p.yaw, 0)
        mesh.setMatrixAt(n, m.compose(at.set(p.x, p.y + .035, p.z), q.setFromEuler(e), size.set(p.left ? -1.25 : 1.25, 1, 1.25)))
        shine.array[n++] = glow[i] * (reduce ? .85 : .72 + .28 * max(0, sin(i * .55 - t * 6)) ** 2)
      }
      mesh.visible = n > 0
      if (!n) return
      bright.value = 1.1 / max(.05, exposure)
      mesh.count = n; mesh.instanceMatrix.needsUpdate = shine.needsUpdate = true
    },
  }
}
