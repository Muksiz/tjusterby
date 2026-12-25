// Headless tests for the refinery level's wind socks (src/assets/oil/sock.js): limp in the same breeze as the flags and the
// garden's pennant (src/world/breeze.js), and drawn and moved only for one who is near.
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three'
import { buildSocks, sockCloth } from '../src/assets/oil/sock.js'
import { breath } from '../src/world/breeze.js'

describe('the wind socks', () => {
  test('hang down beside their pole and barely stir', () => {
    const { geo, wave } = sockCloth(), P = geo.attributes.position, first = P.array.slice(); let most = 0
    for (let t = 0; t < 60; t += .7) {
      wave(t); let low = 0, out = 0
      for (let i = 0; i < P.count; i++) {
        const x = P.getX(i), y = P.getY(i); expect(x).toBeGreaterThan(.06); low = Math.min(low, y); out = Math.max(out, x)
        most = Math.max(most, Math.hypot(x - first[i * 3], y - first[i * 3 + 1], P.getZ(i) - first[i * 3 + 2]))
      }
      expect(-low).toBeGreaterThan(1.9); expect(out).toBeLessThan(1.7)
    }
    expect(most).toBeGreaterThan(.05); expect(most).toBeLessThan(.8)
  })
  test('the breeze is a light one: 0 to 1, and never at a stand', () => {
    const b = Array.from({ length: 400 }, (_, i) => breath(i * .5))
    expect(Math.min(...b)).toBeGreaterThanOrEqual(0); expect(Math.max(...b)).toBeLessThanOrEqual(1); expect(Math.max(...b) - Math.min(...b)).toBeGreaterThan(.7)
  })
  test('stir for one who is near, not from afar, nor under reduced motion, nor for one under the ground', () => {
    const s = buildSocks([{ x: 0, y: 8, z: 0 }, { x: 400, y: 8, z: 0 }], new THREE.MeshBasicMaterial()), P = s.group.children[0].geometry.attributes.position
    const moved = (...a) => { const was = P.version; s.update(...a); return P.version > was }, near = new THREE.Vector3(5, 2, 0), far = new THREE.Vector3(0, 2, 600)
    expect(moved(1, near)).toBe(true); expect(moved(1.01, near)).toBe(false); expect(moved(2, near)).toBe(true)
    expect(moved(3, far)).toBe(false); expect(moved(4, near, true)).toBe(false); expect(moved(5, near, false, true)).toBe(false); expect(s.group.children[0].visible).toBe(false)
  })
})
