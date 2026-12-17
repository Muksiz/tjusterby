import { defineConfig } from 'vite'
import { readFileSync, writeFileSync } from 'node:fs'
import { resolve, sep } from 'node:path'
import { editPart, partInfo } from './src/editor/source.js'

// The asset editor (editor.html, on the dev server only): it reads a part's source and writes its edits back into the
// file (src/editor/source.js), and Vite reloads the page with the change. Only files under src/ are touched
function assetEditor() {
  const root = resolve('src') + sep
  const fileOf = f => { const p = resolve(f); if (!p.startsWith(root) || !p.endsWith('.js')) throw new Error('not a file under src/'); return p }
  const body = req => new Promise((ok, no) => { let b = ''; req.on('data', c => { b += c }); req.on('end', () => { try { ok(JSON.parse(b || '{}')) } catch (e) { no(e) } }) })
  return {
    name: 'asset-editor',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__asset', async (req, res) => {
        const send = (code, o) => { res.statusCode = code; res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(o)) }
        try {
          const { file, line, col, edit, srcs } = await body(req)
          // (many parts at once, by their 'file:line:col': the model's parts list)
          if (req.url.startsWith('/infos')) {
            const files = {}, read = f => files[f] ??= readFileSync(fileOf(f), 'utf8')
            return send(200, srcs.map(s => { const [f, l, c] = s.split(/:(?=\d)/); try { return partInfo(read(f), +l, +c, f) } catch (e) { return { error: e.message, label: s } } }))
          }
          const path = fileOf(file), src = readFileSync(path, 'utf8')
          if (req.url.startsWith('/info')) return send(200, partInfo(src, line, col, file))
          if (req.url.startsWith('/edit') && req.method === 'POST') {
            const out = editPart(src, line, col, edit)
            if (out !== src) writeFileSync(path, out)
            return send(200, { ok: true, changed: out !== src })
          }
          send(404, { error: 'no such action' })
        } catch (e) { send(400, { error: e.message }) }
      })
    },
  }
}

export default defineConfig({
  base: './',
  // three.js lives in its own lazily loaded chunk; intro.html builds as a separate standalone entry
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: {
        main: resolve('index.html'),
        intro: resolve('intro.html'),
      },
    },
  },
  plugins: [assetEditor()],
})
