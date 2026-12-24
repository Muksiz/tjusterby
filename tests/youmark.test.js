// Where the player is, shown on the map seen from above (src/world/youmark.js) and on the simple map (src/story/places.js):
// always in sight, clear of the panel, and at the right place; and the way out from home by car (src/story/drive.js)
import { describe, expect, test } from 'bun:test'
import { markAt } from '../src/world/youmark.js'
import { freeRect } from '../src/world/view.js'
import { PLACES } from '../src/story/places.js'
import { START, homeAt } from '../src/story/drive.js'
import { MISSIONS } from '../src/story/state.js'
import { RECT } from '../src/story/regions.js'
import { homeEntryAt, playerHomeSolids } from '../src/world/playerhome.js'
import { solidGrid } from '../src/world/walk.js'

const W = 1200, H = 800

describe('the marker on the map from above', () => {
  const free = freeRect(W, H)
  test('it stands on the place while that is in the picture', () => {
    expect(markAt({ x: 0, y: 0, z: .5 }, W, H, free)).toEqual({ x: 600, y: 400, off: false })
    expect(markAt({ x: .5, y: .5, z: .5 }, W, H, free)).toEqual({ x: 900, y: 200, off: false })
  })
  test('out of the picture it waits at the edge on the side the place is', () => {
    const right = markAt({ x: 5, y: 0, z: .5 }, W, H, free), up = markAt({ x: 0, y: 9, z: .5 }, W, H, free)
    expect(right.off && up.off).toBe(true)
    expect(right.x).toBeGreaterThan(W - 60); expect(right.y).toBeCloseTo(400); expect(up.y).toBeLessThan(60); expect(up.x).toBeCloseTo(600)
    // (behind the camera things project mirrored)
    expect(markAt({ x: 5, y: 0, z: 1.2 }, W, H, free).x).toBeLessThan(60)
  })
  test('it is always inside the part no panel covers', () => {
    const open = freeRect(W, H, { left: 400 })
    for (let x = -4; x <= 4; x += .5) for (let y = -4; y <= 4; y += .5) for (const z of [.5, 1.5]) {
      const m = markAt({ x, y, z }, W, H, open)
      expect(m.x).toBeGreaterThan(400); expect(m.x).toBeLessThan(W); expect(m.y).toBeGreaterThan(0); expect(m.y).toBeLessThan(H)
    }
  })
})

test('the simple map knows where the house and the levels are', () => {
  for (const [id, at] of [['home', homeAt[0]], ['raffinaderi', MISSIONS.naste.at], ['simmaren', MISSIONS.simmaren.at]]) expect(Math.hypot(PLACES[id].at[0] - at[0], PLACES[id].at[1] - at[1]), id).toBeLessThan(40)
  for (const { at } of Object.values(PLACES)) if (at) { expect(at[0]).toBeGreaterThan(RECT.x0); expect(at[0]).toBeLessThan(RECT.x1); expect(at[1]).toBeGreaterThan(RECT.z0); expect(at[1]).toBeLessThan(RECT.z1) }
})

test('driving off from home one starts by the garage, clear of its walls and not at the front door', () => {
  const { x, z, drive } = START.bil, solids = solidGrid(playerHomeSolids())
  expect(drive).toBe(true); expect(START.hem.drive).toBeUndefined()
  expect(Math.hypot(x - homeAt[0][0], z - homeAt[0][1])).toBeLessThan(15)
  expect(homeEntryAt(x, z).enter).toBe(false)
  expect(solids.count).toBeGreaterThan(5)
})
