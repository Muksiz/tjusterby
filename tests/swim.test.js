// Access to the parkour hall on the map and in the save. See parkour.test.js for the run.
import { afterAll, describe, expect, test } from 'bun:test'
import { MISSIONS, freshStory, missionsOf, restoreStory } from '../src/story/state.js'
import { START, createOuting } from '../src/story/drive.js'
import { bathDoor, bathEntryAt } from '../src/world/bathentry.js'
import { regionAt } from '../src/story/regions.js'
import { mainMap, restoreMap } from '../scripts/lib/mainmap.js'
describe('the way there', () => {
  afterAll(restoreMap)
  test('by car from home to the hall’s doors on the real map, and out in front of them again', () => {
    mainMap()
    const o = createOuting({ job: false, swim: true }), [x, z] = bathDoor(), at = MISSIONS.simmaren.at
    expect(o.target).toEqual({ x, z })
    expect(o.placeAt(x, z)).toEqual({ id: 'simmaren', near: true, enter: true }); expect(o.placeAt(x + 60, z)).toBeNull(); expect(o.placeAt(START.hem.x, START.hem.z)?.id).not.toBe('simmaren')
    expect(bathEntryAt(START.simhall.x, START.simhall.z).enter).toBe(false); expect(Math.hypot(START.simhall.x - x, START.simhall.z - z)).toBeLessThan(10)
    // (the pin on the story's map, which knows nothing of the map's files)
    expect(Math.hypot(at[0] - x, at[1] - z)).toBeLessThan(12); expect(regionAt(...at).id).toBe('borga')
    // (out from it again the doors are still open, but nothing leads there)
    const back = createOuting({ job: false, swim: true, swum: true })
    expect(back.target).toBeNull(); expect(back.placeAt(x, z)?.id).toBe('simmaren')
    // the errand of the first mission is another
    expect(createOuting({ job: false }).placeAt(x, z)?.id).not.toBe('simmaren')
  })
})

describe('the save', () => {
  test('it is a mission from when the bag is taken, not before, and an older save gets it fresh', () => {
    const S = freshStory(); expect(missionsOf(S).map(m => m.id)).not.toContain('simmaren')
    S.missions.naste.done = S.missions.naste.slept = true; expect(missionsOf(S).map(m => m.id)).not.toContain('simmaren')
    S.missions.simmaren.out = true; expect(missionsOf(S).map(m => m.id)).toContain('simmaren'); expect(MISSIONS.simmaren.title).toBe('Simhallsparkour')
    const old = JSON.parse(JSON.stringify(S)); delete old.missions.simmaren
    expect(restoreStory(old).missions.simmaren).toEqual(freshStory().missions.simmaren)
  })
  test('only parkour progress survives migration from an older hall save', () => {
    const S = freshStory()
    Object.assign(S.missions.simmaren, { begun: true, step: 'fritt', games: { kapp: {} }, cleared: ['kapp'], best: 825, course: undefined })
    S.maps.seen.simmaren = ['kapp']
    S.follow.simmaren = 'kapp'
    const restored = restoreStory(S)
    expect(restored.maps.seen.simmaren).toBeUndefined()
    expect(restored.follow.simmaren).toBeUndefined()
    expect(restored.missions.simmaren).toEqual({ course: 2, begun: true, out: false, best: null, run: null, done: true, paid: false })
  })
})
