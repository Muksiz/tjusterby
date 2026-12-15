import { test, expect } from 'bun:test'
import { Color } from 'three'
import { tankerCab, tankerTrailer } from '../src/assets-hd/lorry.js'
import * as cab from '../src/assets/vehicles/tanker-cab.js'
import * as trailer from '../src/assets/vehicles/tanker-cab-trailer.js'
import { M, checkModel, wheels, triangles, hasPoint, visibleLamps } from './hd-truck.js'

const tractor = tankerCab(M), tank = tankerTrailer(M), [pin, height] = cab.HINGE
test('tractor and tank fit the imports in the two articulated frames', () => {
  checkModel(tractor, cab)
  checkModel(tank, trailer, [pin, 0, 0])
  expect(triangles(tractor) + triangles(tank)).toBeLessThanOrEqual(25000)
  expect(hasPoint(tractor, pin, height, 0)).toBe(true)
  expect(hasPoint(tank, 0, .965, 0)).toBe(true)
  expect(hasPoint(tank, 0, 1.15, 0)).toBe(true)
})
test('tractor tyres and trailer tandem straddle the original steering axes', () => {
  for (const x of cab.AXLES) wheels(tractor, x, .497, 1.292)
  for (const offset of [-.611, .611]) wheels(tank, cab.TRAILER_AXLE - pin + offset, .497, 1.292)
})
test('original running lamps, indicators and beams stay exposed', () => {
  visibleLamps(tractor, cab)
  visibleLamps(tank, trailer, pin)
})

test('the gold crest and both Näste colours survive on either side of the HD truck', () => {
  for (const [part, colour] of [[tractor, 0xe1ad34], [tank, 0x009fd7], [tank, 0x46b749]]) {
    const { color, position } = part.rest.attributes
    const sides = new Set()
    const tint = new Color()
    for (let i = 0; i < color.count; i++) {
      if (tint.fromBufferAttribute(color, i).getHex() === colour) sides.add(Math.sign(position.getZ(i)))
    }
    expect(sides.has(-1) && sides.has(1)).toBe(true)
  }
})
