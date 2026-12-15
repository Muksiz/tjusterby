import { test, expect } from 'bun:test'
import * as ifk from '../src/assets/vehicles/dumper-ifk.js'
import * as jok from '../src/assets/vehicles/dumper-jokerit.js'
import * as ifkBed from '../src/assets/vehicles/dumper-ifk-bed.js'
import * as jokBed from '../src/assets/vehicles/dumper-jokerit-bed.js'
import { dumperBed, dumperChassis } from '../src/assets-hd/dumper.js'
import { M, checkModel, wheels, triangles, hasPoint, visibleLamps } from './hd-truck.js'

const chassis = dumperChassis(M), bed = dumperBed(M)
test('tipper fits both sponsors with the bed mounted on the existing hinge', () => {
  for (const [truck, body] of [[ifk, ifkBed], [jok, jokBed]]) {
    checkModel(chassis, truck)
    checkModel(bed, body, truck.HINGE)
  }
  expect(triangles(chassis) + triangles(bed)).toBeLessThanOrEqual(25000)
})
test('hinge, trunnion and rod clevis align with the animated pins', () => {
  const [x, y] = ifk.HINGE, [fx, fy] = ifk.FRAME_PIVOT, [bx, by] = ifk.BED_PIVOT
  for (const s of [-1, 1]) {
    expect(hasPoint(chassis, x, y, s * .621)).toBe(true)
    expect(hasPoint(chassis, fx, fy, s * .61)).toBe(true)
    expect(hasPoint(bed, 0, 0, s * .423)).toBe(true)
    expect(hasPoint(bed, bx - x, by - y, s * .337)).toBe(true)
  }
})
test('tipper rolls on three axles and carries the fourth clear of the road', () => {
  for (const x of [...ifk.AXLES, -.731]) wheels(chassis, x, .501, 1.303)
  wheels(chassis, -3.338, .501, 1.282, .644)
})
test('both sponsors retain their original lamp openings', () => {
  for (const truck of [ifk, jok]) visibleLamps(chassis, truck)
})
