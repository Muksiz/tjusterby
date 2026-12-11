// Packs a build (dist/) for a host that serves only some file types and only so many files (the preview artifact):
// copies dist/ to the folder given (default dist-preview/) and turns each board's height.bin and water.bin into .json
// files ({ b64 }), which src/map/store.js heightBytes reads as well. Usage: bun run build && bun scripts/pack-preview.js [out]
import { cpSync, rmSync, readdirSync, readFileSync, writeFileSync, existsSync } from 'fs'
import { join } from 'path'

const OUT = process.argv[2] || 'dist-preview'
rmSync(OUT, { recursive: true, force: true })
cpSync('dist', OUT, { recursive: true })
for (const board of readdirSync(join(OUT, 'map'))) {
  const dir = join(OUT, 'map', board), metaF = join(dir, 'meta.json')
  if (!existsSync(metaF)) continue
  const meta = JSON.parse(readFileSync(metaF, 'utf8'))
  // (the height grid and the water: src/map/store.js heightBytes reads either)
  for (const g of [meta.height, meta.water]) if (g?.file?.endsWith('.bin')) {
    const bin = join(dir, g.file), json = g.file.replace(/\.bin$/, '.json')
    writeFileSync(join(dir, json), JSON.stringify({ b64: readFileSync(bin).toString('base64') }))
    rmSync(bin); g.file = json
  }
  writeFileSync(metaF, JSON.stringify(meta))
}
console.log(`packed into ${OUT}`)
