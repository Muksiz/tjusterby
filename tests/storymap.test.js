import '../scripts/lib/canvas-stub.js'
import { expect, test } from 'bun:test'
import { completedRegions, freshStory, restoreStory } from '../src/story/state.js'
import { tycoonOpen } from '../src/story/regions.js'
import { GAMES } from '../src/story/swimgames.js'
import { storyShade } from '../src/story/shade.js'
import { goOutside } from '../src/story/outside.js'

test('Tycoon highlights completed levels independently of access on the pause map', () => {
  const S = freshStory()
  S.open.push('borga')
  expect(completedRegions(S)).toEqual([])
  // (nothing to build before the first level is finished)
  expect(tycoonOpen(completedRegions(S))).toBe(false)
  S.missions.naste.done = true
  S.missions.simmaren.cleared = GAMES.slice(1).map(g => g.id)
  expect(completedRegions(S)).toEqual(['vast', 'skoldvik'])
  expect(tycoonOpen(completedRegions(S))).toBe(true)
  S.missions.simmaren.cleared.push(GAMES[0].id)
  expect(completedRegions(restoreStory(S))).toEqual(['vast', 'skoldvik', 'borga'])
  expect(S.open).toEqual(['vast', 'borga'])
})

test('shading skips completed regions and does not intercept map clicks or write depth', () => {
  const shade = storyShade(['vast', 'skoldvik'])
  expect(shade.geometry.groups).toHaveLength(3)
  expect(shade.material.depthWrite).toBe(false)
  const hits = []
  shade.raycast({}, hits)
  expect(hits).toEqual([])
})

test('the house opens the map and the refinery returns to its door', () => {
  const entries = []
  const world = { host() {}, setCars() {}, enterWalk(...args) { entries.push(args) } }
  goOutside(world, new URLSearchParams('at=hem'))
  expect(entries).toHaveLength(0)
  goOutside(world, new URLSearchParams('at=hal'))
  expect(entries).toHaveLength(1)
})
