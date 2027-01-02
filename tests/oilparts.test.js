// The refinery's equipment from close by (src/world/oil/oilparts.js, oilkit.js S.part, assets/oil/parts.js): where a part lands
// when it is turned and stretched, that each hides the plain shape one sees from afar, and which are drawn from where one stands.
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { buildParts } from '../src/assets/oil/parts.js'
import { faces } from '../src/assets/oil/panels.js'
import { PAINT, createSite } from '../src/world/oil/oilkit.js'
import { partModel } from '../src/world/oil/oilparts.js'
import { buildPlan } from '../src/world/oil/oilplan.js'

const { site } = buildPlan({ story: true }), set = buildParts({ placed: new THREE.MeshBasicMaterial() }, [[site.parts, null]])
const camera = (x, y, z, yaw = 0, fov = 66) => { const c = new THREE.PerspectiveCamera(fov, 16 / 9, .08, 900); c.position.set(x, y, z); c.rotation.set(0, yaw, 0, 'YXZ'); c.updateMatrixWorld(); return c }
const drawn = s => s.group.children.reduce((n, m) => n + (m.visible ? m.geometry.instanceCount : 0), 0)
const size = b => { const o = new THREE.Box3(), v = new THREE.Vector3(); for (let i = 0; i < b.n; i++) o.expandByPoint(v.set(b.pos[i * 3], b.pos[i * 3 + 1], b.pos[i * 3 + 2])); return o }

describe('where a part stands', () => {
  test('turned with what it is built on, raised with the ground, stretched along its own axes', () => {
    const s = createSite({ lift: () => 2 }); s.chunk('t')
    s.at(10, 1, 20, 1, () => s.part('motor|blue', 3, .5, 0, [0, 0, 1], [0, 1, 0], [.3, .3, 2]))
    // (a quarter turn: +x comes to point at -z, +z at +x)
    const m = s.parts[0].m; [[3, [0, .3, 0]], [6, [2, 0, 0]], [9, [10, 3.5, 17]]].forEach(([i, v]) => v.forEach((c, k) => expect(m[i + k]).toBeCloseTo(c)))
    const x = [m[0], m[1], m[2]], y = [0, .3, 0], z = [2, 0, 0], cross = new THREE.Vector3(...x).cross(new THREE.Vector3(...y)).dot(new THREE.Vector3(...z))
    expect(cross).toBeGreaterThan(0) // (not a mirror picture of it)
  })
  test('what has been left to rust is the rusted one', () => {
    const s = createSite(); s.chunk('t').rust(true); s.valve(0, 1, 0, .2, PAINT.dark); expect(s.parts.map(p => p.name)).toEqual(['valve|rust'])
    const rust = n => { const b = partModel(n).main; let m = 0; for (let i = 0; i < b.n; i++) m = Math.max(m, b.aux[i * 4 + 1]); return m }
    expect(rust('valve')).toBe(0); expect(rust('valve|rust')).toBeGreaterThan(100)
  })
  test('a valve and a flange hide the plain ones, whichever way the pipe runs', () => {
    for (const kind of ['valve', 'flange']) for (const axis of ['x', 'y', 'z']) for (const r of [.06, .28]) {
      const s = createSite(); s.chunk('t'); s[kind](1, 2, 3, r, PAINT.steel, axis)
      const { m, name } = s.parts[0], c = s.chunks.get('t'), plain = size(c.main).union(size(c.fine)), t = createSite(); t.chunk('t').place(partModel(name), m[9], m[10], m[11], m.slice(0, 3), m.slice(3, 6), m.slice(6, 9))
      const near = size(t.chunks.get('t').main).union(size(t.chunks.get('t').fine)).expandByScalar(1e-4); expect([kind, axis, r, near.containsBox(plain)]).toEqual([kind, axis, r, true])
    }
  })
  test('every part in the refinery can be made, and faces outwards with unit normals', () => {
    for (const name of new Set(site.parts.map(p => p.name))) { const { main: b } = partModel(name); expect(b.n).toBeGreaterThan(8); for (let i = 0; i < b.n; i += 7) expect(Math.hypot(b.nrm[i * 4], b.nrm[i * 4 + 1], b.nrm[i * 4 + 2])).toBeGreaterThan(120) }
  })
})

describe('what is drawn of them', () => {
  const gauge = site.parts.find(p => p.name === 'gauge').m, [x, y, z] = gauge.slice(9)
  const has = s => { const k = s.group.children.find(m => m.name === 'gauge'), at = k.geometry.attributes.iAt; for (let i = 0; i < k.geometry.instanceCount && k.visible; i++) if (Math.hypot(at.getX(i) - x, at.getY(i) - y, at.getZ(i) - z) < .01) return true; return false }
  test('a gauge one stands before, not when one turns one\'s back or walks away, and from further off through a long lens', () => {
    set.update(camera(x, y, z + 4)); expect(has(set)).toBe(true)
    set.update(camera(x, y, z + 4, Math.PI)); expect(has(set)).toBe(false)
    set.update(camera(x, y, z + 40)); expect(has(set)).toBe(false)
    set.update(camera(x, y, z + 40, 0, 24)); expect(has(set)).toBe(true)
    set.update(camera(x, y, z + 20), false, .6); expect(has(set)).toBe(false)
  })
  test('nothing from outside or from under the ground, and a small step is not laid out again', () => {
    set.update(camera(0, 200, 0)); expect(drawn(set)).toBe(0)
    set.update(camera(x, y, z + 4), true); expect(set.group.visible).toBe(false)
    set.update(camera(x, y, z + 4)); const was = set.group.children.map(m => m.geometry.attributes.iAt.data.version)
    set.update(camera(x + .3, y, z + 4)); expect(set.group.children.map(m => m.geometry.attributes.iAt.data.version)).toEqual(was)
  })
  test('in the thick of any unit it stays within a frame\'s means', () => {
    let calls = 0, triangles = 0
    for (const p of site.parts.filter((_, i) => i % 97 === 0)) for (const yaw of [0, 2, 4]) { set.update(camera(p.m[9], p.m[10] + .5, p.m[11] + 2, yaw)); const on = set.group.children.filter(m => m.visible); calls = Math.max(calls, on.length); triangles = Math.max(triangles, on.reduce((n, m) => n + m.geometry.index.count / 3 * m.geometry.instanceCount, 0)) }
    expect(calls).toBeLessThan(34); expect(triangles).toBeLessThan(450000)
  })
  test('the parts of a frame that stands askew are where its plain shapes are', () => {
    const turned = new THREE.Matrix4().makeRotationY(1).setPosition(100, 0, 0), s = createSite(); s.chunk('t').part('gauge', 2, 1, 0)
    const q = buildParts({ placed: new THREE.MeshBasicMaterial() }, [[s.parts, turned]]), at = new THREE.Vector3(2, 1, 0).applyMatrix4(turned); q.update(camera(at.x, at.y, at.z + 2))
    const iAt = q.group.children[0].geometry.attributes.iAt; expect(drawn(q)).toBe(1); expect(Math.hypot(iAt.getX(0) - at.x, iAt.getY(0) - at.y, iAt.getZ(0) - at.z)).toBeLessThan(1e-4)
  })
})

test('a gauge\'s face is a disc inside its case, looking out of it', () => {
  for (const s of site.screens.filter(q => q.kind.startsWith('dial'))) expect([s.kind, s.round]).toEqual([s.kind, true])
  const g = faces([{ x: 1, y: 2, z: 3, w: .2, h: .2, a: .7, uv: [0, 1, 1, 0], round: true }]), p = g.attributes.position, v = i => new THREE.Vector3().fromBufferAttribute(p, i), way = new THREE.Vector3(Math.sin(.7), 0, Math.cos(.7))
  for (let i = 0; i < p.count; i++) expect(v(i).distanceTo(new THREE.Vector3(1, 2, 3))).toBeCloseTo(.1, 4)
  for (let i = 0; i < g.index.count; i += 3) { const [a, b, c] = [0, 1, 2].map(k => v(g.index.getX(i + k))); expect(b.sub(a).cross(c.sub(a)).normalize().dot(way)).toBeGreaterThan(.99) }
})
