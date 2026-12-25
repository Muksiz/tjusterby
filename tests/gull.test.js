// Headless tests for the gulls (src/assets/nature/gull.js, world/nature.js buildGulls; issue #158): a herring gull's
// look, wings that bend at the wrist and glide between bursts of flapping, and the whole flock in five draw calls.
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three'
import { GULL, gull, gullFlock, wingPose, poseWings, SHOULDER, ARM, HAND, GULL_SCALE } from '../src/assets/nature/gull.js'
import { buildGulls, GULLS, NEAR_PX, SETTLE } from '../src/world/nature.js'

const colors = geo => { const c = geo.attributes.color, out = new Set(); for (let i = 0; i < c.count; i++) out.add(new THREE.Color(c.getX(i), c.getY(i), c.getZ(i)).getHex()); return out }
const box = geo => { geo.computeBoundingBox(); return geo.boundingBox }

describe('a herring gull', () => {
  test('a white body with a grey back, a yellow bill with its red spot, grey wings with black tips', () => {
    const S = GULL(), body = colors(S.body)
    for (const c of [0xf5f5f2, 0xaab4bb, 0xf2c230, 0xd0342a]) expect(body.has(c)).toBe(true)
    expect(colors(S.armL).has(0xaab4bb)).toBe(true)
    expect(colors(S.handL).has(0x26282a)).toBe(true)
    // (the black is at the hand's far end: its tip)
    const c = S.handL.attributes.color, p = S.handL.attributes.position
    let blackZ = Infinity
    for (let i = 0; i < c.count; i++) if (new THREE.Color(c.getX(i), c.getY(i), c.getZ(i)).getHex() === 0x26282a) blackZ = Math.min(blackZ, p.getZ(i))
    expect(blackZ).toBeGreaterThan(HAND * .5)
    // more detail than a capsule and two triangles
    expect(S.body.attributes.position.count + S.armL.attributes.position.count + S.handL.attributes.position.count).toBeGreaterThan(600)
  })

  test('its wings: the arm ARM long, the hand HAND; the right ones the left ones\' mirror, facing out', () => {
    const S = GULL()
    expect(box(S.armL).max.z).toBeCloseTo(ARM, 1); expect(box(S.handL).max.z).toBeCloseTo(HAND, 1)
    for (const [l, r] of [[S.armL, S.armR], [S.handL, S.handR]]) {
      const a = l.attributes.position, b = r.attributes.position, na = l.attributes.normal, nb = r.attributes.normal
      expect(b.count).toBe(a.count)
      // (each triangle's corners swapped, so its face still points out: check the mirrored set of points and normals)
      for (let i = 0; i < a.count; i += 3) {
        expect(b.getX(i)).toBeCloseTo(a.getX(i)); expect(b.getZ(i)).toBeCloseTo(-a.getZ(i))
        const ta = new THREE.Triangle().setFromAttributeAndIndices(a, i, i + 1, i + 2).getNormal(new THREE.Vector3())
        const tb = new THREE.Triangle().setFromAttributeAndIndices(b, i, i + 1, i + 2).getNormal(new THREE.Vector3())
        if (ta.lengthSq() > 0) { expect(tb.z).toBeCloseTo(-ta.z, 4); expect(tb.y).toBeCloseTo(ta.y, 4) }
      }
      expect(nb.count).toBe(na.count)
    }
  })

  test('posed, both wings rise together and the hands bend at the wrist', () => {
    const g = gull()
    const tip = w => w.hand.localToWorld(new THREE.Vector3(0, 0, Math.sign(w.position.z) * HAND))
    const wrist = w => w.hand.getWorldPosition(new THREE.Vector3())
    const at = pose => { poseWings(g, pose); g.updateMatrixWorld(true); return [g.L, g.R].map(w => ({ wrist: wrist(w), tip: tip(w) })) }
    const straight = at({ arm: .5, hand: 0 }), bent = at({ arm: .5, hand: -.3 })
    for (let k = 0; k < 2; k++) {
      expect(bent[k].wrist.y).toBeGreaterThan(SHOULDER[1] * GULL_SCALE + .5)
      // (bending the hand down at the wrist lowers the tip, the arm staying put)
      expect(bent[k].wrist.distanceTo(straight[k].wrist)).toBeLessThan(1e-6)
      expect(bent[k].tip.y).toBeLessThan(straight[k].tip.y - .3)
    }
    expect(bent[0].wrist.y).toBeCloseTo(bent[1].wrist.y, 5)
    expect(bent[0].wrist.z).toBeCloseTo(-bent[1].wrist.z, 5)
    expect(bent[0].tip.y).toBeCloseTo(bent[1].tip.y, 5)
    // gliding, the gull's M: the wrists up, the tips below them
    // (at t 0 with this phase its burst cycle is at its lowest: gliding)
    const glide = wingPose(0, -Math.PI / 2 / 1.7)
    expect(glide.flap).toBe(0)
    for (const w of at(glide)) expect(w.tip.y).toBeLessThan(w.wrist.y)
  })
})

describe('a gull\'s flight', () => {
  const T = Array.from({ length: 6000 }, (_, i) => i / 60)
  test('it glides with its wings in an M (arms up, hands down) and flaps in bursts between', () => {
    const P = T.map(t => wingPose(t, 1.3))
    const glides = P.filter(p => p.flap === 0), flaps = P.filter(p => p.flap === 1)
    expect(glides.length).toBeGreaterThan(P.length * .2); expect(flaps.length).toBeGreaterThan(P.length * .2)
    for (const p of glides) { expect(p.arm).toBeGreaterThan(0); expect(p.hand).toBeLessThan(0) }
    // flapping, the wings swing through a wide stroke, up and down
    expect(Math.max(...flaps.map(p => p.arm)) - Math.min(...flaps.map(p => p.arm))).toBeGreaterThan(1)
  })
  test('smoothly: no jumps from one frame to the next, and the wings stay within reach', () => {
    for (const ph of [0, 2.2, 5.1]) {
      let last = null
      for (const t of T) {
        const p = wingPose(t, ph)
        expect(Math.abs(p.arm)).toBeLessThan(1); expect(Math.abs(p.hand)).toBeLessThan(1)
        if (last) { expect(Math.abs(p.arm - last.arm)).toBeLessThan(.15); expect(Math.abs(p.hand - last.hand)).toBeLessThan(.15) }
        last = p
      }
    }
  })
  test('the gulls don\'t all beat in step', () => {
    const at = t => [0, 1.1, 2.7, 4.4].map(ph => wingPose(t, ph).arm.toFixed(3))
    expect(new Set(at(12.3)).size).toBeGreaterThan(1)
  })
})

describe('the flock', () => {
  test('all the gulls in five instanced meshes, each hand at the end of its arm', () => {
    const scene = new THREE.Scene(), update = buildGulls(scene)
    const meshes = []; scene.traverse(o => { if (o.isMesh) meshes.push(o) })
    expect(meshes.length).toBe(5)
    for (const m of meshes) { expect(m.isInstancedMesh).toBe(true); expect(m.count).toBe(GULLS) }
    update(7.5)
    const { armL, handL, armR, handR, body } = update.flock.meshes, m = new THREE.Matrix4(), q = new THREE.Matrix4()
    for (let i = 0; i < GULLS; i++) {
      // the wrist: the arm's matrix carried ARM along it is where the hand starts
      for (const [arm, hand, s] of [[armL, handL, 1], [armR, handR, -1]]) {
        arm.getMatrixAt(i, m); hand.getMatrixAt(i, q)
        const w = new THREE.Vector3(0, 0, s * ARM).applyMatrix4(m), h = new THREE.Vector3().applyMatrix4(q)
        expect(w.distanceTo(h)).toBeLessThan(1e-4)
      }
      // and every gull up in the air, its wings at its shoulders
      body.getMatrixAt(i, m)
      expect(new THREE.Vector3().applyMatrix4(m).y).toBeGreaterThan(15)
    }
  })
  test('it flies on: the gulls move, and flap, from one moment to the next', () => {
    const scene = new THREE.Scene(), update = buildGulls(scene), m = new THREE.Matrix4(), pos = () => { update.flock.meshes.body.getMatrixAt(0, m); return new THREE.Vector3().setFromMatrixPosition(m) }
    update(3); const a = pos(); update(4); const b = pos()
    expect(a.distanceTo(b)).toBeGreaterThan(1)
  })
  test('gullFlock poses any number of gulls', () => {
    const f = gullFlock(3), m = new THREE.Matrix4().makeTranslation(1, 2, 3)
    f.set(2, m, { arm: .3, hand: 0 }); f.done()
    const out = new THREE.Matrix4(); f.meshes.body.getMatrixAt(2, out)
    expect(out.equals(m)).toBe(true)
  })
})

describe('at night the gulls sleep', () => {
  const m = new THREE.Matrix4(), v = new THREE.Vector3()
  const size = (u, i) => { u.flock.meshes.body.getMatrixAt(i, m); return v.setFromMatrixScale(m).x }
  const awake = u => u.proxies.filter(p => p.visible).length
  const shown = u => u.flock.meshes.body.visible
  // the flock from clock t on for secs seconds, at 30 frames a second
  const run = (u, t, secs, night, each) => { for (let k = 0; k <= secs * 30; k++) { u(t + k / 30, night); each?.() } return t + secs }
  test('at dusk they glide down one after another without a jump, and none is left in the air', () => {
    const u = buildGulls(new THREE.Scene(), undefined, () => 5)
    let t = run(u, 0, 1, 0), mid = 0, last = u.proxies.map(p => p.position.clone())
    expect(awake(u)).toBe(GULLS)
    t = run(u, t, SETTLE + .1, 1, () => {
      const n = awake(u); if (n > 0 && n < GULLS) mid++
      u.proxies.forEach((p, i) => { expect(p.position.distanceTo(last[i])).toBeLessThan(1.5); expect(p.position.y).toBeGreaterThan(5); last[i].copy(p.position) })
    })
    expect(mid).toBeGreaterThan(30)
    expect(awake(u)).toBe(0); expect(shown(u)).toBe(false)
    // each went out of sight at the ground, not in the air
    for (const p of u.proxies) expect(p.position.y).toBeLessThan(6)
    // and at dawn they are all up again, full size
    run(u, t, SETTLE + .1, 0)
    expect(awake(u)).toBe(GULLS); expect(shown(u)).toBe(true)
    for (let i = 0; i < GULLS; i++) { expect(size(u, i)).toBeGreaterThan(1); expect(u.proxies[i].position.y).toBeGreaterThan(15) }
  })
  test('a game loaded at night starts with them asleep', () => {
    const u = buildGulls(new THREE.Scene()); u(100, 1)
    expect(awake(u)).toBe(0); expect(shown(u)).toBe(false)
  })
  test('with reduced motion they are gone at night and back by day at once, standing still', () => {
    const u = buildGulls(new THREE.Scene()); u(10, 0, true)
    const p = u.proxies[0].position.clone()
    u(20, 0, true); expect(u.proxies[0].position.distanceTo(p)).toBe(0)
    u(21, 1, true); expect(awake(u)).toBe(0)
    u(22, 0, true); expect(awake(u)).toBe(GULLS); expect(size(u, 3)).toBeGreaterThan(1)
  })
  test('a sleeping gull can\'t be clicked', () => {
    const u = buildGulls(new THREE.Scene()); u(21.7)
    const p = u.proxies[4].position, camera = new THREE.PerspectiveCamera(36, 4 / 3, .5, 20000), rect = { left: 0, top: 0, width: 800, height: 600 }
    camera.position.set(p.x + 60, p.y + 24, p.z + 18); camera.lookAt(p); camera.updateMatrixWorld()
    expect(u.near(400, 300, camera, rect)).toBe(u.proxies[4])
    run(u, 21.7, SETTLE + .1, 1)
    camera.lookAt(p); camera.updateMatrixWorld()
    expect(u.near(400, 300, camera, rect)).toBe(null)
  })
})

describe('following a gull', () => {
  const rect = { left: 0, top: 0, width: 800, height: 600 }
  // a camera looking at gull i from d away, and where the gull is drawn on the screen
  const setup = (i = 4, d = 60) => {
    const scene = new THREE.Scene(), update = buildGulls(scene)
    update(21.7)
    const p = update.proxies[i].position, camera = new THREE.PerspectiveCamera(36, 4 / 3, .5, 20000)
    camera.position.set(p.x + d, p.y + d * .4, p.z + d * .3); camera.lookAt(p); camera.updateMatrixWorld()
    const s = p.clone().project(camera)
    return { update, camera, i, sx: (s.x + 1) / 2 * rect.width, sy: (1 - s.y) / 2 * rect.height }
  }
  test('each gull has an empty stand-in that flies with it, kind mås, in the scene (so the camera can follow it)', () => {
    const scene = new THREE.Scene(), update = buildGulls(scene), m = new THREE.Matrix4()
    expect(update.proxies.length).toBe(GULLS)
    for (const t of [0, 13.4]) {
      update(t)
      update.proxies.forEach((p, i) => {
        expect(p.userData.kind).toBe('mås')
        expect(p.isMesh).toBeFalsy()
        let root = p; while (root.parent) root = root.parent
        expect(root).toBe(scene)
        update.flock.meshes.body.getMatrixAt(i, m)
        expect(p.getWorldPosition(new THREE.Vector3()).distanceTo(new THREE.Vector3().setFromMatrixPosition(m))).toBeLessThan(1e-3)
      })
    }
  })
  test('a click on a gull, or a few pixels off it, finds that gull', () => {
    const { update, camera, i, sx, sy } = setup()
    expect(update.near(sx, sy, camera, rect)).toBe(update.proxies[i])
    expect(update.near(sx + NEAR_PX * .6, sy - NEAR_PX * .4, camera, rect)).toBe(update.proxies[i])
  })
  test('over the part of the map not open yet a gull is neither drawn nor found, and it comes back in the light', () => {
    const { update, camera, i, sx, sy } = setup(), P = update.proxies[i].position.clone(), m = new THREE.Matrix4()
    const drawn = k => { update.flock.meshes.body.getMatrixAt(k, m); return m.getMaxScaleOnAxis() > 0 }
    update(21.7, 0, false, (x, z) => Math.hypot(x - P.x, z - P.z) < 1)
    expect(update.proxies[i].visible).toBe(false); expect(drawn(i)).toBe(false)
    expect(update.near(sx, sy, camera, rect)).not.toBe(update.proxies[i])
    // (the others fly on)
    const j = update.proxies.findIndex(p => p.position.distanceTo(P) > 5)
    expect(update.proxies[j].visible).toBe(true); expect(drawn(j)).toBe(true)
    update(21.7, 0, false, () => false)
    expect(drawn(i)).toBe(true); expect(update.near(sx, sy, camera, rect)).toBe(update.proxies[i])
  })
  test('a click away from every gull finds none', () => {
    const { update, camera, sx, sy } = setup()
    // (the far corner from the gull in view)
    const x = sx < 400 ? 795 : 5, y = sy < 300 ? 595 : 5
    const others = update.proxies.map(p => p.position.clone().project(camera)).filter(s => Math.abs(s.z) <= 1).map(s => [(s.x + 1) * 400, (1 - s.y) * 300])
    if (others.every(([ox, oy]) => Math.hypot(ox - x, oy - y) > NEAR_PX)) expect(update.near(x, y, camera, rect)).toBe(null)
    // nor one behind the camera, drawn there by the projection's mirror image
    const behind = setup(), back = new THREE.PerspectiveCamera(36, 4 / 3, .5, 20000), p = behind.update.proxies[behind.i].position
    back.position.set(p.x + 60, p.y, p.z); back.lookAt(p.x + 200, p.y, p.z); back.updateMatrixWorld()
    const s = p.clone().project(back)
    expect(behind.update.near((s.x + 1) * 400, (1 - s.y) * 300, back, rect)).not.toBe(behind.update.proxies[behind.i])
  })
  test('of two gulls near the click, the nearer one on the screen', () => {
    // (one gull moved next to gull i, both in view: the click is 4 px from i's stand-in and 8 from the other's)
    const { update, camera, i, sx, sy } = setup(), j = (i + 1) % GULLS, P = update.proxies
    const at = px => { const v = new THREE.Vector3((px / rect.width) * 2 - 1, -(sy / rect.height) * 2 + 1, P[i].position.clone().project(camera).z); return v.unproject(camera) }
    P[i].position.copy(at(sx)); P[j].position.copy(at(sx + 12))
    expect(update.near(sx + 4, sy, camera, rect)).toBe(P[i])
    expect(update.near(sx + 9, sy, camera, rect)).toBe(P[j])
  })
})
