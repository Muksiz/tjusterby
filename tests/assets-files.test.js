// One file per asset (src/assets/<family>/<asset>.js): every file loads on its own and exports something, and the
// vehicle registry has one builder per kind from its own file.
import './canvas-stub.js'
import { test, expect } from 'bun:test'
import fs from 'fs'
import path from 'path'

const root = path.join(import.meta.dir, '../src/assets')
const files = fs.readdirSync(root, { withFileTypes: true }).filter(d => d.isDirectory()).flatMap(d => fs.readdirSync(path.join(root, d.name)).map(f => `${d.name}/${f}`))

test('the assets are in family folders, one file each, and each loads on its own', async () => {
  expect(fs.readdirSync(root).filter(f => f.endsWith('.js'))).toEqual([])
  expect(files.length).toBeGreaterThan(40)
  for (const f of files) expect(Object.keys(await import(path.join(root, f))).length).toBeGreaterThan(0)
})

test('the vehicle registry takes each kind from its own file', async () => {
  const { MODELS } = await import('../src/assets/vehicles/models.js')
  const { traktor } = await import('../src/assets/vehicles/tractor.js')
  const { buss } = await import('../src/assets/vehicles/bus.js')
  expect(Object.keys(MODELS)).toEqual(['traktor', 'lastbil', 'dumper', 'dragbil', 'lavett', 'digger', 'sopbil', 'buss', 'tagCar', 'freight', 'ville'])
  expect(MODELS.traktor).toBe(traktor)
  expect(MODELS.buss).toBe(buss)
})
