// Car parks laid in the roads' asphalt (kit.js asphaltLot, setLotAsphalt): roadmesh.js gives every registered lot
// material its picture once it has made it, whether the lot was made before the roads or after
import '../scripts/lib/canvas-stub.js'
import { test, expect } from 'bun:test'
import { MAT, asphaltLot, setLotAsphalt } from '../src/world/kit.js'
import { standardMat } from '../src/world/material.js'

test('lot materials made before and after the roads all take the asphalt look, and Snigel\'s and the shared lot among them', () => {
  const before = asphaltLot(standardMat({ color: 0x55595c }))
  const seen = []
  setLotAsphalt(m => seen.push(m))
  const after = asphaltLot(standardMat({ vertexColors: true }))
  expect(seen).toContain(MAT.lot)
  expect(seen).toContain(before)
  expect(seen).toContain(after)
  // (and a material once only for each time the look is given)
  expect(seen.filter(m => m === before).length).toBe(1)
})
