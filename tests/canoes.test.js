// The canoes (world/canoes.js): on the main map's smaller inland waters, clear of the shores.
import '../scripts/lib/canvas-stub.js'
import { describe, expect, test } from 'bun:test'
import * as THREE from 'three'
import { readFileSync } from 'node:fs'
import { inflateSync } from 'node:zlib'
import { planCanoes, canoeAt, CANOES } from '../src/world/canoes.js'
import { canoe } from '../src/assets/people/canoe.js'
import { MAPS } from '../src/world/scale.js'

const W = JSON.parse(readFileSync('public/map/main/meta.json', 'utf8')).water
const raw = inflateSync(readFileSync('public/map/main/' + W.file))
const levels = new Int16Array(raw.buffer, raw.byteOffset, W.w * W.h)
const waterY = (x, z) => {
  const i = Math.floor(x - W.x0), j = Math.floor(z - W.z0), v = i >= 0 && j >= 0 && i < W.w && j < W.h ? levels[j * W.w + i] : -32768
  return v === -32768 ? 0 : v / 100
}
const env = { water: (x, z) => waterY(x, z) > 0, waterY }

describe('canoes', () => {
  const list = planCanoes(MAPS.main, env)
  test('a few, apart from each other, the same every time', () => {
    expect(list.length).toBeGreaterThan(4)
    expect(list.length).toBeLessThanOrEqual(CANOES)
    expect(planCanoes(MAPS.main, env)).toEqual(list)
    for (const a of list) for (const b of list) if (a !== b) expect(Math.hypot(a.cx - b.cx, a.cz - b.cz)).toBeGreaterThanOrEqual(150)
  })
  test('their loops stay on inland water', () => {
    for (const c of list) for (let a = 0; a < 7; a += .1) {
      const [x, z] = canoeAt(c, a)
      expect(waterY(x, z)).toBeGreaterThan(0)
    }
  })
  test('none on the sea, a big water or where something is in the way', () => {
    const wide = { water: () => true, waterY: () => 2 }
    expect(planCanoes(MAPS.main, wide)).toEqual([])
    expect(planCanoes(MAPS.main, { water: () => true, waterY: () => 0 })).toEqual([])
    expect(planCanoes(MAPS.main, { ...env, free: () => false })).toEqual([])
  })
  test('a paddle for each paddler', () => {
    for (const two of [false, true]) {
      const g = canoe(1, two), size = new THREE.Box3().setFromObject(g).getSize(new THREE.Vector3())
      expect(g.userData.paddles.length).toBe(two ? 2 : 1)
      expect(size.x).toBeGreaterThan(3.4)
      expect(size.x).toBeLessThan(4)
    }
  })
})
