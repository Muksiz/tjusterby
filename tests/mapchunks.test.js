// The main map in squares (src/world/mapchunks.js), gone through one by one in the map check
import { describe, expect, test } from 'bun:test'
import { mapChunks, chunkAt, nextChunk } from '../src/world/mapchunks.js'

const N = { segs: { a: { pts: [[10, 10], [390, 10]] }, b: { pts: [[250, 150], [250, 190]] } } }
const C = mapChunks({ x0: 0, z0: 0, x1: 400, z1: 200 }, N, 100)

describe('the map in squares', () => {
  test('covers the map, named by column and row, each next to the one before', () => {
    expect(C.map(c => c.id)).toEqual(['A1', 'B1', 'C1', 'D1', 'D2', 'C2', 'B2', 'A2'])
    expect(chunkAt(C, 250, 150).id).toBe('C2')
    expect(chunkAt(C, 500, 150)).toBeNull()
  })
  test('only squares with road in them are to be checked', () => {
    expect(C.filter(c => c.check).map(c => c.id)).toEqual(['A1', 'B1', 'C1', 'D1', 'C2'])
    expect(C[1].road).toBeCloseTo(100, 5)
  })
  test('the next one not done, round the map, until none is left', () => {
    expect(nextChunk(C, 'D1').id).toBe('C2')
    expect(nextChunk(C, 'C2', { A1: 'ok' }).id).toBe('B1')
    expect(nextChunk(C, 'A1', { A1: 'ok', B1: 'ok', C1: 'fel', D1: 'ok', C2: 'ok' })).toBeNull()
  })
})
