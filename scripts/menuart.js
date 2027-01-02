// The pictures in the Tycoon menu (src/tycoon/pictures.js): every building and project out of the game's own models, each in its
// surroundings, into public/menu/. What they show: scripts/lib/menuscene.js. Run again after one of the models changes, for a few
// of them or for all (about two minutes without a GPU):
//
//   bun scripts/menuart.js [id...]    (ids from src/tycoon/game.js: traktor, p_press; none: all of them)
import { existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'
import { createServer } from 'vite'
import { chromium } from '@playwright/test'

const ROOT = join(import.meta.dir, '..'), OUT = join(ROOT, 'public/menu'), LANES = 3
const vite = await createServer({ root: ROOT, cacheDir: 'node_modules/.vite-look', logLevel: 'error', server: { host: '127.0.0.1', port: 5320, hmr: false, open: false } })
await vite.listen()
const browser = await chromium.launch({ executablePath: process.env.CHROMIUM || (existsSync(chromium.executablePath()) ? undefined : '/opt/pw-browsers/chromium') })
let failed = false
try {
  // (an empty page of the server's own, so that it can load the models)
  const open = async () => {
    const page = await browser.newPage()
    await page.route('**/menuart.html', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><body></body>' }))
    await page.goto(vite.resolvedUrls.local[0] + 'menuart.html')
    return [page, await page.evaluate(async () => { const m = window.menu = await import('/scripts/lib/menuscene.js'); return [...m.TILES, ...m.THUMBS] })]
  }
  const first = await open(), asked = process.argv.slice(2), odd = asked.filter(id => !first[1].includes(id))
  if (odd.length) throw new Error(`no picture of ${odd.join(', ')}; there are ${first[1].join(', ')}`)
  const ids = asked.length ? asked : [...first[1]]
  mkdirSync(OUT, { recursive: true })
  await Promise.all(Array.from({ length: Math.min(LANES, ids.length) }, async (_, i) => {
    const [page] = i ? await open() : first
    for (let id; (id = ids.shift());) {
      const made = await page.evaluate(id => window.menu.draw(id), id)
      for (const [layer, data] of Object.entries(made)) {
        const file = Buffer.from(data, 'base64'), name = `${id}${layer === 'fg' ? '-fg' : ''}.webp`
        writeFileSync(join(OUT, name), file)
        console.log(`public/menu/${name}  ${Math.round(file.length / 1024)} kB`)
      }
    }
  }))
} catch (e) { console.error(e.message); failed = true }
await browser.close(); await vite.close()
process.exit(failed ? 1 : 0)
