// One file per asset (src/assets/<family>/<asset>.js): every file loads on its own and exports something.
import '../scripts/lib/canvas-stub.js'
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
