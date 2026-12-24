// The frame budget (world/budget.js): steps down when the frame rate stays low, the resolution only when the GPU is
// what is slow, back up when there is room, not again and again, and gives back a step that brings nothing.
import { test, expect, describe } from 'bun:test'
import { createBudget, mapSteps, stepsFor, RES_STEPS, STEPS, HOLD, WAIT, CHECK, MAX_WAIT } from '../src/world/budget.js'

// frames of ms each (the main thread's share cpu), for secs seconds; returns the steps it went through
function feed(b, ms, cpu, secs) {
  const seen = []
  for (let t = 0; t < secs; t += ms / 1000) if (b.frame(ms, cpu)) seen.push(b.step)
  return seen
}

test('with Dynamisk upplösning off nothing lowers the resolution, and the other steps stay', () => {
  for (const all of [STEPS, RES_STEPS]) {
    expect(stepsFor(all)).toBe(all)
    const steps = stepsFor(all, false), b = createBudget({ steps })
    expect(steps.every(s => s.res === 1)).toBe(true); expect(steps.at(-1)).toEqual({ ...all.at(-1), res: 1 })
    let ms = 40, most = 0
    for (let t = 0; t < 60; t += ms / 1000) { if (b.frame(ms, 6)) { most = Math.max(most, b.step); ms = Math.max(22, ms * .9) } expect(b.settings.res).toBe(1) }
    expect(most).toBeGreaterThan(0)
  }
})

describe('frame budget', () => {
  test('at 60 fps nothing is given up', () => {
    const b = createBudget()
    expect(feed(b, 16.7, 4, 30)).toEqual([])
    expect(b.step).toBe(0)
    expect(b.settings).toEqual(STEPS[0])
  })

  test('a slow GPU: one step at a time, down to the lowest resolution', () => {
    const b = createBudget()
    // (it never helps here: the frame rate is made up; each step is given time before the next)
    let ms = 33
    const seen = []
    for (let t = 0; t < 60; t += ms / 1000) {
      if (b.frame(ms, 6)) { seen.push(b.step); ms = Math.max(17, ms * .93) }
    }
    expect(seen.slice(0, 3)).toEqual([1, 2, 3])
    expect(Math.max(...seen)).toBeGreaterThanOrEqual(4)
    expect(STEPS[Math.max(...seen)].res).toBeLessThan(1)
  })

  test('a slow GPU can reach smaller shadows even when slowing the cars does nothing', () => {
    const b = createBudget()
    feed(b, 33, 4, 2)
    expect(b.step).toBe(1)
    expect(feed(b, 30, 4, 8)).toEqual([2, 1, 3])
    expect(b.settings.shadowSize).toBe(2048)
    expect(b.settings.think).toBe(30)
    // The smaller shadow map helps. Recover directly to step 1 when there is room.
    expect(feed(b, 18, 4, MAX_WAIT + 1)).toEqual([])
    expect(feed(b, 15, 4, WAIT + 1)).toEqual([1])
    expect(b.settings).toEqual(STEPS[1])
  })

  test('a slow GPU can try fewer pixels if the smaller shadow map also fails', () => {
    const b = createBudget()
    feed(b, 33, 4, 2)
    expect(feed(b, 30, 4, 12)).toEqual([2, 1, 3, 1, 4])
    expect(b.settings.res).toBe(.85)
    expect(b.settings.shadowSize).toBe(4096)
    expect(b.settings.think).toBe(30)
  })

  test('a slow main thread: no fewer pixels, they would not help', () => {
    const b = createBudget()
    let ms = 33
    for (let t = 0; t < 30; t += ms / 1000) if (b.frame(ms, ms * .9)) ms *= .85
    expect(STEPS[b.step].gpu).toBeUndefined()
    expect(b.step).toBe(STEPS.findLastIndex(s => !s.gpu))
    expect(b.settings.res).toBe(1)
  })

  test('the first step: the shadow map every second frame', () => {
    const b = createBudget()
    feed(b, 30, 5, HOLD + .5)
    expect(b.step).toBe(1)
    const drawn = []
    for (let i = 0; i < 6; i++) { b.frame(30, 5); drawn.push(b.shadowNow()) }
    expect(drawn.filter(Boolean).length).toBe(3)
  })

  test('while driving (keepShadows) the shadow map is never thinned, and the other steps are still taken', () => {
    const b = createBudget()
    b.keepShadows = true
    const seen = feed(b, 30, 5, HOLD + .5)
    expect(seen).toEqual([2])
    expect(b.settings.shadowEvery).toBe(1)
    expect(b.settings.think).toBe(15)
    // (a step already taken: drawn anyway when asked)
    const c = createBudget()
    feed(c, 30, 5, HOLD + .5)
    expect(c.step).toBe(1)
    expect([c.shadowNow(true), c.shadowNow(true), c.shadowNow(true)]).toEqual([true, true, true])
  })

  test('shadows alternate in Lovisa while main-board timing is paused, on either departure frame', () => {
    for (const frames of [60, 61]) {
      const b = createBudget()
      for (let i = 0; i < frames; i++) { b.shadowNow(); b.frame(30, 5) }
      expect(b.step).toBe(1)
      const first = b.shadowNow()
      expect([b.shadowNow(), b.shadowNow(), b.shadowNow()]).toEqual([!first, first, !first])
    }
  })

  test('back up once the frame rate has room again', () => {
    const b = createBudget()
    let ms = 30
    for (let t = 0; t < 5; t += ms / 1000) if (b.frame(ms, 5)) ms *= .7
    expect(b.step).toBeGreaterThan(0)
    feed(b, 10, 2, WAIT * 4 + 5)
    expect(b.step).toBe(0)
  })

  test('a step given back that brings the frame rate down: the next try waits longer', () => {
    const b = createBudget()
    // (fast at step 1, slow at 0: after each given back step it goes down again)
    const at = () => b.step === 0 ? 30 : 12
    const ups = []
    let t = 0
    for (; t < 200; t += at() / 1000) {
      const was = b.step
      if (b.frame(at(), 3) && b.step < was) ups.push(t)
    }
    expect(ups.length).toBeGreaterThan(2)
    const gaps = ups.slice(1).map((u, i) => u - ups[i])
    expect(gaps[gaps.length - 1]).toBeGreaterThan(gaps[0] * 1.8)
    expect(gaps.every(g => g < MAX_WAIT + 10)).toBe(true)
  })

  test('a step that brings nothing (a screen that shows 30 frames a second) is given back and not tried at once again', () => {
    const b = createBudget()
    const seen = feed(b, 33.3, 4, HOLD + CHECK + 1)
    expect(seen).toEqual([1, 0])
    // (nor any after it, for a while)
    expect(feed(b, 33.3, 4, MAX_WAIT - 10)).toEqual([])
    expect(b.step).toBe(0)
  })

  test('long frames (the tab coming back, a board built) are not counted', () => {
    const b = createBudget()
    expect(feed(b, 900, 900, 20)).toEqual([])
    expect(b.step).toBe(0)
  })

  // a slow GPU where the shadow map's steps bring nothing (the map on Låg, every first-person place): the frame is as long
  // as its pixels are many
  function shadowless(steps, cpu = 4, drive = false) {
    const b = createBudget({ steps }); b.keepShadows = drive
    for (let t = 0, ms; t < 40; t += ms / 1000) { ms = Math.max(16.7, 45 * b.settings.res ** 2); b.frame(ms, cpu) }
    return b
  }

  test('without shadows to thin, the resolution is lowered at once, also while driving', () => {
    // (with STEPS the first step, which brings nothing there, pauses the rest)
    expect(shadowless(STEPS).settings.res).toBe(1)
    for (const drive of [false, true]) {
      const b = shadowless(RES_STEPS, 4, drive)
      expect(b.settings.res).toBeLessThan(.75)
      expect(b.fps).toBeGreaterThan(45)
    }
  })

  test('there too the resolution stays when it is the main thread that is slow', () => {
    const b = createBudget({ steps: RES_STEPS }), seen = feed(b, 40, 38, 30)
    expect(b.settings.res).toBe(1)
    // (what the main thread can be spared is tried instead)
    expect(seen).toContain(4)
  })

  test('both qualities can come down to the same resolution', () => {
    expect(mapSteps('high')).toBe(STEPS); expect(mapSteps('low')).toBe(RES_STEPS)
    const least = steps => Math.min(...steps.map(s => s.res))
    expect(least(STEPS)).toBe(least(RES_STEPS)); expect(RES_STEPS[0]).toEqual(STEPS[0])
  })
})
