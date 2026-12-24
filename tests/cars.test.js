// Where the player's car is (src/story/cars.js): home, left somewhere, called home, and what stands out on the map.
import { describe, expect, test } from 'bun:test'
import { CAR, CARS, DRIVEN_OFF, HOME_SLOTS, carHome, carsOut, freshCars, place, recall } from '../src/story/cars.js'
import { PLAYER_HOME, homeWorldToLocal } from '../src/world/playerhome.js'
import { CHASE } from '../src/world/walk.js'
import { freshStory, restoreStory } from '../src/story/state.js'

const AWAY = { x: 860, z: 1745, h: 1, board: 'main' }
describe('the cars', () => {
  test('there is one, the Supra: home to begin with, and whenever the page is loaded', () => {
    expect(CARS).toEqual(['supra']); expect(CAR).toBe('supra')
    const S = freshStory()
    expect(carHome(S)).toBe(true)
    place(S, 'supra', AWAY); expect(carHome(S)).toBe(false)
    expect(restoreStory(JSON.parse(JSON.stringify(S))).cars).toEqual(freshCars())
  })
  test('left out on the map it stays there until it is called home, from the other board too', () => {
    const S = freshStory()
    place(S, 'supra', { ...AWAY, board: 'lovisa' })
    expect(S.cars).toEqual({ supra: { ...AWAY, board: 'lovisa' } })
    expect(recall(S)).toBe(true); expect(recall(S)).toBe(false); expect(carHome(S)).toBe(true)
  })
  test('left on the plot at home it is home, and so is one with no place to it', () => {
    const S = freshStory()
    place(S, 'supra', { ...HOME_SLOTS.supra, x: HOME_SLOTS.supra.x + 2 }); expect(carHome(S)).toBe(true)
    place(S, 'supra', { x: NaN, z: 1, h: 0 }); expect(carHome(S)).toBe(true)
    place(S, 'supra', null); expect(carHome(S)).toBe(true)
  })
  test('a car the player does not have is not kept', () => {
    const S = freshStory()
    place(S, 'm5', AWAY); expect(S.cars).toEqual(freshCars())
  })
  test('out on the map there is always one to get into: on the drive, driven off, or where it was left', () => {
    const S = freshStory()
    expect(carsOut(S)).toEqual({ supra: HOME_SLOTS.supra })
    expect(carsOut(S, 'supra')).toEqual({ supra: DRIVEN_OFF })
    // (the camera behind it clear of the garage)
    const v = homeWorldToLocal(DRIVEN_OFF.x, DRIVEN_OFF.z)[1], { garage } = PLAYER_HOME
    expect(v - CHASE.back).toBeGreaterThan(garage.v + garage.d / 2 + .4)
    place(S, 'supra', AWAY)
    expect(carsOut(S)).toEqual({ supra: AWAY })
  })
})
