// The asset editor as a page of its own (editor.html), for the preview and phones, where there is no dev server to
// read or write the source: bun run build:editor, into dist-editor/ (scripts/pack-preview.js puts it in the preview as
// editor/). Each part(…) call is tagged with where it is written (src/editor/sites.js), and the text of every file that
// calls one ships alongside (editor-sources.json), so the editor shows and edits the calls as on the dev server; it keeps
// the edits for copying, as it can't save them (src/editor/main.js).
import { defineConfig } from 'vite'
import { resolve, relative, sep } from 'node:path'
import { tagPartCalls } from './src/editor/sites.js'

function partSites() {
  const root = resolve('.'), sources = {}
  return {
    name: 'part-sites',
    enforce: 'pre',
    transform(code, id) {
      const path = id.split('?')[0]
      if (!path.endsWith('.js') || !path.startsWith(resolve('src') + sep) || path.endsWith(`${sep}world${sep}kit.js`)) return null
      const file = relative(root, path).split(sep).join('/'), out = tagPartCalls(code, file)
      if (out == null) return null
      sources[file] = code
      return { code: out, map: null }
    },
    generateBundle() {
      this.emitFile({ type: 'asset', fileName: 'editor-sources.json', source: JSON.stringify(sources) })
    },
  }
}

export default defineConfig({
  base: './',
  // (none of the game's own files: the map, the sounds)
  publicDir: false,
  build: {
    outDir: 'dist-editor',
    emptyOutDir: true,
    target: 'esnext',
    chunkSizeWarningLimit: 4000,
    rollupOptions: { input: { editor: resolve('editor.html') } },
  },
  plugins: [partSites()],
})
