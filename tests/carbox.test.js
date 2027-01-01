// What the box about the car's keys says (src/story/carbox.js): keys that do what it says, and once only (state.js carTold)
import { describe, expect, test } from 'bun:test'
import { carKeys } from '../src/story/carbox.js'
import { CARS } from '../src/story/cars.js'
import { freshStory, restoreStory } from '../src/story/state.js'
import { KEY_ACTIONS } from '../src/world/keys.js'
import { createBox, driveKey } from '../src/world/m5drive.js'

const lettersOf = kind => new Set(carKeys(kind).groups.flatMap(([, rows]) => rows.flatMap(([keys]) => keys)).filter(k => k.length === 1))

describe('the car\'s keys', () => {
  for (const kind of new Set([...CARS, 'm5', 'supra'])) test(`${kind}: every key of the drivetrain and of driving is told of`, () => {
    const told = lettersOf(kind), letters = [...'ABCDEFGHIJKLMNOPQRSTUVWXYZ']
    const gears = letters.filter(l => driveKey(createBox(() => .5, kind), `Key${l}`))
    expect(gears.length).toBeGreaterThan(0)
    for (const l of gears) expect(told.has(l), l).toBe(true)
    for (const l of letters) if (['fwd', 'back', 'left', 'right'].includes(KEY_ACTIONS[`Key${l}`])) expect(told.has(l), l).toBe(true)
    for (const [code, arrow] of [['ArrowUp', '↑'], ['ArrowDown', '↓'], ['ArrowLeft', '←'], ['ArrowRight', '→']]) if (KEY_ACTIONS[code]) expect(told.has(arrow), arrow).toBe(true)
    // (the view and the way out: world/index.js)
    expect(told.has('C') && told.has('F')).toBe(true)
  })
  test('the stability control has the name it has in that car', () => {
    expect(JSON.stringify(carKeys('supra'))).toContain('VSC'); expect(JSON.stringify(carKeys('m5'))).toContain('DSC'); expect(JSON.stringify(carKeys('passat'))).toContain('ESC')
  })
  test('shown once: the save remembers it, a new or older one does not have it', () => {
    expect(freshStory().carTold).toBe(false)
    expect(restoreStory({ ...freshStory(), carTold: true }).carTold).toBe(true)
    const { carTold: _, ...older } = freshStory()
    expect(restoreStory(older).carTold).toBe(false)
  })
})
