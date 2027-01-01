// A board's heights, colours and shores worked out in two parts, with the game's changes to the ground in between
// (src/world/boarddata.js), as the main map's are while the player is at home.
import { expect, test } from 'bun:test'
import { boardData, boardJob } from '../src/world/boarddata.js'

const meta = { height: { x0: 0, z0: 0, step: 1, w: 17, d: 17 }, water: { x0: 0, z0: 0, w: 16, h: 16 }, ground: { x0: 0, z0: 0, w: 16, h: 16 } }
const board = () => ({ meta, height: Int16Array.from({ length: 289 }, (_, i) => i % 17 ? 0 : 3), wlev: new Int16Array(256).fill(-32768), idx: Uint8Array.from({ length: 256 }, (_, i) => i % 16 < 6 ? 27 : 0) })

test('in two parts it is the same as all at once', () => {
  const all = boardData(board()), { heights, colours } = boardJob({ part: 'heights', ...board() })
  expect(colours).toBeUndefined()
  expect(heights).toEqual(all.heights)
  expect(boardJob({ part: 'paint', meta, heights, idx: board().idx })).toEqual({ colours: all.colours, wet: all.wet })
})
test('the ground changed in between is what is painted', () => {
  const { heights } = boardJob({ part: 'heights', ...board() }), all = boardData(board()), idx = board().idx.fill(0)
  const dry = boardJob({ part: 'paint', meta, heights, idx })
  expect(Math.max(...all.wet)).toBeGreaterThan(0)
  expect(Math.max(...dry.wet)).toBe(0)
  expect(dry.colours).not.toEqual(all.colours)
})
