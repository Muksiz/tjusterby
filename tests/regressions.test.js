import { expect, test } from 'bun:test'
import { fresh, project, busyTrains, busySop } from '../src/tycoon/game.js'
import { vote } from '../src/tycoon/votes.js'
import { createChunkPool } from '../src/world/chunkpool.js'
import { visitPlot, onPlot, PLOT } from '../src/world/airport.js'
import { AIR } from '../src/world/data.js'

test('funds alone cannot bypass project prerequisites or change an existing route', () => {
  const s = fresh()
  s.money = 4e7
  s.passed.p_flyg = s.passed.p_googol = 1
  expect(project(s, 'p_flyg')).toBe(false)
  expect(project(s, 'missing')).toBe(false)
  s.own.buss = 2
  s.route = 'ostbanan'
  expect(project(s, 'p_googol')).toBe(false)
  expect(s.money).toBe(4e7)
})

test('the first flight releases outstanding jobs and precludes a prison ending', () => {
  const s = fresh()
  Object.assign(s, { route: 'ostbanan', money: 1e8, exposed: 2, heat: 1, passed: { p_flyg: 1 } })
  for (const id of ['p_station', 'p_godstag', 'p_dubbel', 'p_snabb', 'p_air0', 'p_air1', 'p_air2', 'p_air3', 'p_air4']) s.done[id] = true
  s.contract = { left: 70, n: 5 }
  s.gravel.job = { left: 4 }
  s.sop.job = { left: 5, n: 2 }
  expect(project(s, 'p_flyg')).toBe(true)
  expect(busyTrains(s)).toBe(0)
  expect(busySop(s)).toBe(0)
  expect(s.gravel.job).toBeNull()
  expect(vote(s, 'p_benkku')).toBe(null)
  expect(s.jailed).toBe(false)
})

test('failed workers retire and synchronous send failures do not strand jobs', () => {
  const first = {}, slots = [first, { postMessage() { throw new Error('failed') } }]
  const pool = createChunkPool({ size: 2, createWorker: () => slots.shift() })
  first.onerror()
  expect(pool.size).toBe(1)
  expect(pool.submit({}, [], () => {})).toBe(0)
  expect(pool.pending).toBe(0)
  expect(pool.size).toBe(0)
  pool.dispose()
})
test('bounded airport scan matches exhaustive sampling, including clipped grids', () => {
  for (const offset of [0, .5]) for (const dx of [-200, 0, 500]) {
    const grid = { x0: AIR.x + dx, z0: AIR.y - 120, w: 400, h: 220 }
    const expected = [], actual = []
    for (let j = 0; j < grid.h; j++) for (let i = 0; i < grid.w; i++) {
      if (onPlot(grid.x0 + i + offset, grid.z0 + j + offset, PLOT.blend / 2)) expected.push(j * grid.w + i)
    }
    visitPlot(grid, offset, k => actual.push(k))
    expect(actual).toEqual(expected)
  }
})
