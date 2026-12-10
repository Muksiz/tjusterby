// Packs a build (dist/) for a host that serves only some file types and only so many files (the preview artifact):
// copies dist/ to the folder given (default dist-preview/), turns each board's height.bin into height.json ({ b64 }) and
// its tiles into one pack per tile column (p_<ix>.json), listed in meta.packs. src/map/store.js reads both
// (heightBytes, packed). Usage: bun run build && bun scripts/pack-preview.js [out]
import { cpSync, rmSync, readdirSync, readFileSync, writeFileSync, existsSync } from 'fs'
import { join } from 'path'

const OUT = process.argv[2] || 'dist-preview'
rmSync(OUT, { recursive: true, force: true })
cpSync('dist', OUT, { recursive: true })
for (const board of readdirSync(join(OUT, 'map'))) {
  const dir = join(OUT, 'map', board), metaF = join(dir, 'meta.json')
  if (!existsSync(metaF)) continue
  const meta = JSON.parse(readFileSync(metaF, 'utf8'))
  if (meta.height?.file?.endsWith('.bin')) {
    const bin = join(dir, meta.height.file), json = meta.height.file.replace(/\.bin$/, '.json')
    writeFileSync(join(dir, json), JSON.stringify({ b64: readFileSync(bin).toString('base64') }))
    rmSync(bin); meta.height.file = json
  }
  const cols = new Map()
  for (const f of readdirSync(dir)) {
    const m = /^t_(-?\d+)_-?\d+\.json$/.exec(f)
    if (!m) continue
    if (!cols.has(m[1])) cols.set(m[1], {})
    cols.get(m[1])[f] = JSON.parse(readFileSync(join(dir, f), 'utf8'))
    rmSync(join(dir, f))
  }
  meta.packs = {}
  for (const [ix, tiles] of cols) { const p = `p_${ix}.json`; writeFileSync(join(dir, p), JSON.stringify(tiles)); meta.packs[p] = Object.keys(tiles).sort() }
  writeFileSync(metaF, JSON.stringify(meta))
}
console.log(`packed into ${OUT}`)
