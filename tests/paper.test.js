import { test, expect } from 'bun:test'
import { FLAGS, freshPaper, note, paper } from '../src/paper.js'
import { fresh } from '../src/game.js'

test('watcher sighting gets paper coverage when the flag is noted', () => {
  const P = freshPaper()
  const S = fresh()
  note(P, 'flags', 'watcher')
  const ed = paper(P, S, 1000)
  // the flag should be in the paper's flags list and should have generated some text
  expect(P.since.flags.length > 0 || ed.flags.length > 0).toBe(true)
  // check that the FLAGS map has the watcher key
  expect(FLAGS.watcher).toBeDefined()
})

test('paper flag note accumulates', () => {
  const P = freshPaper()
  note(P, 'flags', 'watcher')
  note(P, 'flags', 'watcher')
  expect(P.since.flags.length).toBe(2)
  note(P, 'flags', 'other')
  expect(P.since.flags.length).toBe(3)
})

test('paper lead selection includes watcher when flagged', () => {
  const P = freshPaper()
  const S = fresh()
  S.night = 1 // simulate night for watcher
  note(P, 'flags', 'watcher')
  // run the paper a few times to see if watcher appears
  let found = false
  for (let i = 0; i < 10; i++) {
    const ed = paper(P, S, 2000 + i * 100)
    // look for watcher in the edition
    const text = JSON.stringify(ed)
    if (text.includes('watcher') || text.includes('Hindhår') || text.includes('natt')) {
      found = true
      break
    }
  }
  expect(found).toBe(true)
})