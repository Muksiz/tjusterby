// Long work a little a frame (src/world/slices.js).
import { test, expect } from 'bun:test'
import { finish, spread, createBreather } from '../src/world/slices.js'

function* sum(n) { let t = 0; for (let i = 1; i <= n; i++) { t += i; yield } return t }
test('gives the same answer straight through or spread out', async () => {
  expect(finish(sum(100))).toBe(5050)
  expect(await spread(sum(100), () => null)).toBe(5050)
})
test('waits for the next frame once this one\'s share is used, and only then', async () => {
  let t = 0, frames = 0, share = 4
  const breathe = createBreather(() => share, { now: () => t, frame: fn => { frames++; queueMicrotask(fn) } })
  function* work() { for (let i = 0; i < 100; i++) { t += 1; yield } return 'done' }
  expect(await spread(work(), breathe)).toBe('done')
  expect(frames).toBe(25)
  share = 50; frames = 0
  await spread(work(), breathe)
  expect(frames).toBe(2)
})
test('an error in the work comes out to whoever waits for it', async () => {
  function* bad() { yield; throw new Error('broken') }
  expect(spread(bad(), () => null)).rejects.toThrow('broken')
})
