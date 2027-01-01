// Where the player's vehicles are (src/story/cars.js): home, left somewhere, called home, what stands out on the map; and how
// Näste's are taken out through the gate, brought to Tjusterby and changed between.
import { describe, expect, test } from 'bun:test'
import { CAR, CARS, DRIVEN_OFF, HOME_SLOTS, arrive, carHome, carsOut, choose, freshCars, has, inTown, place, recall, take } from '../src/story/cars.js'
import { OIL_OUT, OIL_PARKED, oilDriveIn, oilParked } from '../src/world/oilentry.js'
import { onYard } from '../src/world/refineryplan.js'
import { PLAYER_HOME, homeWorldToLocal } from '../src/world/playerhome.js'
import { CHASE } from '../src/world/walk.js'
import { freshStory, restoreStory } from '../src/story/state.js'

const AWAY = { x: 860, z: 1745, h: 1, board: 'main' }, THERE = { x: 700, z: 1400, h: 2, board: 'main' }
const out = S => Object.keys(S).filter(k => S[k])
const again = S => restoreStory(JSON.parse(JSON.stringify(S)))
describe('the cars', () => {
  test('the player has the Supra, the Avant and the S1000RR: the Supra on the drive to begin with, and whenever the page is loaded', () => {
    expect(CAR).toBe('supra')
    const S = freshStory()
    expect(S.garage).toEqual({ owned: ['supra', 'avant', 's1000rr'], chosen: 'supra' })
    expect(carHome(S)).toBe(true)
    place(S, 'supra', AWAY); expect(carHome(S)).toBe(false)
    expect(again(S).cars).toEqual(freshCars())
  })
  test('left out on the map it stays there until it is called home, from the other board too', () => {
    const S = freshStory()
    place(S, 'supra', { ...AWAY, board: 'lovisa' })
    expect(S.cars).toEqual({ ...freshCars(), supra: { ...AWAY, board: 'lovisa' } })
    expect(recall(S)).toBe(true); expect(recall(S)).toBe(false); expect(carHome(S)).toBe(true)
  })
  test('left on the plot at home it is home, and so is one with no place to it', () => {
    const S = freshStory()
    place(S, 'supra', { ...HOME_SLOTS.supra, x: HOME_SLOTS.supra.x + 2 }); expect(carHome(S)).toBe(true)
    place(S, 'supra', { x: NaN, z: 1, h: 0 }); expect(carHome(S)).toBe(true)
    place(S, 'supra', null); expect(carHome(S)).toBe(true)
  })
  test('a car there is none of is not kept', () => {
    const S = freshStory()
    place(S, 'm5', AWAY); take(S, 'm5', AWAY); expect(arrive(S, 'm5')).toBe(false)
    expect(S.cars).toEqual(freshCars()); expect(S.garage).toEqual(freshStory().garage)
  })
  test('out on the map there is always one to get into: on the drive, driven off, or where it was left', () => {
    const S = freshStory(), none = freshCars()
    expect(carsOut(S)).toEqual({ ...none, supra: HOME_SLOTS.supra })
    expect(carsOut(S, 'supra')).toEqual({ ...none, supra: DRIVEN_OFF })
    // (the camera behind it clear of the garage)
    const v = homeWorldToLocal(DRIVEN_OFF.x, DRIVEN_OFF.z)[1], { garage } = PLAYER_HOME
    expect(v - CHASE.back).toBeGreaterThan(garage.v + garage.d / 2 + .4)
    place(S, 'supra', AWAY)
    expect(carsOut(S)).toEqual({ ...none, supra: AWAY })
  })
})

describe("Näste's vehicles", () => {
  const drivenOut = (kind = 'van') => { const S = freshStory(); place(S, 'supra', AWAY); take(S, kind, OIL_OUT); return S }
  test('driven out by the gate one stands out on the map beside the Supra, and is not the player\'s yet', () => {
    const S = drivenOut()
    expect(carsOut(S, 'van')).toEqual({ ...freshCars(), supra: AWAY, van: OIL_OUT })
    expect(has(S, 'van')).toBe(false); expect(choose(S, 'van')).toBe(false); expect(S.garage.chosen).toBe('supra')
    // (left on the way it stays there, also when the game is started again; the Supra is home then)
    place(S, 'van', THERE)
    expect(again(S).cars).toEqual({ ...freshCars(), van: THERE })
    // (but not from the bottom of the sea)
    place(S, 'van', { ...THERE, sunk: true }); expect(S.cars.van.sunk).toBe(true); expect(again(S).cars).toEqual(freshCars())
  })
  test('the button and coming home are about the player\'s own: the one on the way stays where it is', () => {
    const S = drivenOut()
    expect(recall(S)).toBe(true); expect(S.cars).toEqual({ ...freshCars(), van: OIL_OUT })
    expect(carsOut(S)).toEqual({ ...freshCars(), supra: HOME_SLOTS.supra, van: OIL_OUT })
  })
  test('one at a time on the way: another taken out sends the first back', () => {
    const S = drivenOut('van')
    take(S, 'bike', OIL_OUT)
    expect(S.cars).toEqual({ ...freshCars(), supra: AWAY, bike: OIL_OUT })
  })
  test('brought to Tjusterby it is the player\'s and the one that is driven; the other is away from wherever it was left', () => {
    const S = drivenOut()
    expect(arrive(S, 'van')).toBe(true)
    expect(S.garage).toEqual({ owned: ['supra', 'avant', 's1000rr', 'van'], chosen: 'van' })
    expect(carsOut(S)).toEqual({ ...freshCars(), van: HOME_SLOTS.van }); expect(carHome(S)).toBe(true)
    expect(again(S).garage).toEqual(S.garage)
    // (a second one of the same kind is no news)
    take(S, 'van', OIL_OUT); expect(S.cars.van).toEqual(OIL_OUT); expect(arrive(S, 'van')).toBe(false)
  })
  test('a truck keeps its colour: on the way, in Tjusterby and in the save, until another truck is taken', () => {
    const S = freshStory(); take(S, 'truck', OIL_OUT, 6)
    expect(carsOut(S).truck).toEqual({ ...OIL_OUT, paint: 6 }); expect(carsOut(again(S)).truck.paint).toBe(6)
    place(S, 'truck', THERE); arrive(S, 'truck'); take(S, 'van', OIL_OUT)
    expect(carsOut(again(S)).truck).toEqual({ ...HOME_SLOTS.truck, paint: 6 })
    take(S, 'truck', OIL_OUT, 3); expect(carsOut(S).truck.paint).toBe(3)
    // (one from a save before they had colours is the blue it was)
    delete S.garage.paint; expect(carsOut(again(S)).truck.paint).toBe(0)
  })
  test('left on the plot at home it has come all the way too', () => {
    const S = drivenOut('bike')
    place(S, 'bike', { ...HOME_SLOTS.bike, x: HOME_SLOTS.bike.x + 1 })
    expect(S.garage.chosen).toBe('bike'); expect(S.cars).toEqual(freshCars())
  })
  test('changed in the garage: one stands out at a time, the chosen one, at home; the button is about it', () => {
    const S = drivenOut(); arrive(S, 'van'); take(S, 'bike', OIL_OUT); arrive(S, 'bike')
    expect(S.garage.owned).toEqual(CARS.filter(k => k !== 'truck'))
    place(S, 'bike', AWAY)
    expect(choose(S, 'supra')).toBe(true); expect(choose(S, 'supra')).toBe(false)
    expect(out(carsOut(S))).toEqual(['supra']); expect(carHome(S)).toBe(true); expect(S.cars.bike).toBe(null)
    expect(choose(S, 'van')).toBe(true); place(S, 'van', AWAY); expect(carHome(S)).toBe(false)
    expect(recall(S)).toBe(true); expect(carsOut(S)).toEqual({ ...freshCars(), van: HOME_SLOTS.van })
  })
  test('a broken save, or one from before the Avant or S1000RR, has all starting vehicles all the same', () => {
    for (const garage of [undefined, null, 7, { owned: 'van' }, { owned: ['x'], chosen: 'x' }, { owned: [], chosen: 'van' }, { owned: ['supra'], chosen: 'supra' }]) expect(restoreStory({ ...freshStory(), garage }).garage).toEqual({ owned: ['supra', 'avant', 's1000rr'], chosen: 'supra' })
  })
  test('Tjusterby is round the player\'s house, on the main map, far from the refinery', () => {
    expect(inTown(HOME_SLOTS.van)).toBe(true); expect(inTown(OIL_OUT)).toBe(false); expect(inTown({ ...HOME_SLOTS.van, board: 'lovisa' })).toBe(false)
  })
  test('out through the gate it stands clear of the way in, on the forecourt; the car park has a bay for each', () => {
    expect(oilDriveIn(OIL_OUT.x, OIL_OUT.z, OIL_OUT.h)).toBe(false)
    expect(onYard(OIL_OUT.x + 1, OIL_OUT.z, 2)).toBe(true)
    expect(oilParked()).toEqual(OIL_PARKED); expect(oilParked([AWAY, null])).toEqual(OIL_PARKED)
    const next = oilParked([OIL_PARKED]); expect(Math.hypot(next.x - OIL_PARKED.x, next.z - OIL_PARKED.z)).toBeGreaterThan(2)
  })
})
