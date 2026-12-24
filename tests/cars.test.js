// Where the player's cars are (src/story/cars.js): home, left somewhere, called home, and what stands out on the map.
import { describe, expect, test } from 'bun:test'
import { DRIVEN_OFF, HOME_SLOTS, carHome, carsOut, comeHome, freshCars, place, recall } from '../src/story/cars.js'
import { PLAYER_HOME, homeWorldToLocal } from '../src/world/playerhome.js'
import { CHASE } from '../src/world/walk.js'
import { freshStory, restoreStory } from '../src/story/state.js'

const AWAY = { x: 860, z: 1745, h: 1, board: 'main' }
describe('the cars', () => {
  test('both are home to begin with, and whenever the page is loaded', () => {
    const S = freshStory()
    expect(carHome(S, 'm5') && carHome(S, 'supra')).toBe(true)
    place(S, 'm5', AWAY); place(S, 'supra', AWAY)
    expect(restoreStory(JSON.parse(JSON.stringify(S))).cars).toEqual(freshCars())
  })
  test('the BMW comes home with the player; the Supra stays until it is called home', () => {
    const S = freshStory()
    place(S, 'm5', AWAY); place(S, 'supra', { ...AWAY, board: 'lovisa' }); comeHome(S)
    expect(S.cars).toEqual({ m5: null, supra: { ...AWAY, board: 'lovisa' } })
    expect(recall(S, 'supra')).toBe(true); expect(recall(S, 'supra')).toBe(false); expect(carHome(S, 'supra')).toBe(true)
  })
  test('left on the plot at home it is home, and so is one with no place to it', () => {
    const S = freshStory()
    place(S, 'supra', { ...HOME_SLOTS.supra, x: HOME_SLOTS.supra.x + 2 }); expect(carHome(S, 'supra')).toBe(true)
    place(S, 'supra', { x: NaN, z: 1, h: 0 }); expect(carHome(S, 'supra')).toBe(true)
    place(S, 'supra', null); expect(carHome(S, 'supra')).toBe(true)
  })
  test('out on the map: the BMW on the drive, the Supra only when driven or left there', () => {
    const S = freshStory()
    expect(carsOut(S)).toEqual({ m5: HOME_SLOTS.m5, supra: null })
    expect(carsOut(S, 'supra')).toEqual({ m5: HOME_SLOTS.m5, supra: DRIVEN_OFF }); expect(carsOut(S, 'm5')).toEqual({ m5: DRIVEN_OFF, supra: null })
    // (the camera behind it clear of the garage)
    const v = homeWorldToLocal(DRIVEN_OFF.x, DRIVEN_OFF.z)[1], { garage } = PLAYER_HOME
    expect(v - CHASE.back).toBeGreaterThan(garage.v + garage.d / 2 + .4)
    expect(Math.hypot(HOME_SLOTS.m5.x - HOME_SLOTS.supra.x, HOME_SLOTS.m5.z - HOME_SLOTS.supra.z)).toBeGreaterThan(1.95)
    place(S, 'supra', AWAY); place(S, 'm5', AWAY)
    expect(carsOut(S)).toEqual({ m5: AWAY, supra: AWAY })
  })
})
