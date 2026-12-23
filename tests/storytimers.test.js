import { expect, test } from 'bun:test'
import { storyTimers } from '../src/story/timers.js'

test('story timers count only active time and give new dialogue its full duration', () => {
  const timers = storyTimers(), events = []
  timers.after(() => {
    events.push('question')
    timers.after(() => events.push('answer'), 500)
  }, 1000)
  timers.step(800)
  timers.step(0)
  expect(events).toEqual([])
  timers.step(200)
  timers.step(499)
  expect(events).toEqual(['question'])
  timers.step(1)
  expect(events).toEqual(['question', 'answer'])
})

test('dismissed notes and events from a previous place stay cancelled', () => {
  const timers = storyTimers(), events = []
  const note = timers.after(() => events.push('note'), 50)
  timers.cancel(note)
  timers.after(() => events.push('mail'), 100)
  timers.step(60)
  timers.clear()
  timers.step(100)
  expect(events).toEqual([])
})
