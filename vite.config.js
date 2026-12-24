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

// The junction editor (src/junctionedit.js, on the dev server only): a junction's tuning written into
// src/world/junctiontune.json ({ board, key, tune }, tune null to take it out), kept sorted so a diff shows one line. The
// file is not watched: the editor has already applied the tuning live, and a reload would lose the view
const TUNES = resolve('src/world/junctiontune.json')
function junctionSaver() {
  const body = req => new Promise((ok, no) => { let b = ''; req.on('data', c => { b += c }); req.on('end', () => { try { ok(JSON.parse(b || '{}')) } catch (e) { no(e) } }) })
  const num = v => typeof v === 'number' && Number.isFinite(v) && Math.abs(v) < 100
  return {
    name: 'junction-saver',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__junctions', async (req, res) => {
        const send = (code, o) => { res.statusCode = code; res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(o)) }
        if (req.method !== 'POST') return send(405, { error: 'POST only' })
        try {
          const { board, key, tune } = await body(req)
          if (!['main', 'lovisa'].includes(board) || !/^-?\d+,-?\d+$/.test(key ?? '')) return send(400, { error: 'bad board or key' })
          const all = JSON.parse(readFileSync(TUNES, 'utf8')), t = all[board] ??= {}
          if (tune) {
            const round = num(tune.round) ? tune.round : 1, move = Array.isArray(tune.move) && tune.move.every(num) ? tune.move : [0, 0]
            const corners = Object.fromEntries(Object.entries(tune.corners ?? {}).filter(([i, v]) => /^\d+$/.test(i) && num(v) && v !== 1))
            t[key] = { ...(round !== 1 ? { round } : {}), ...(Object.keys(corners).length ? { corners } : {}), ...(move[0] || move[1] ? { move } : {}) }
            if (!Object.keys(t[key]).length) delete t[key]
          } else delete t[key]
          all[board] = Object.fromEntries(Object.entries(t).sort(([a], [b]) => a < b ? -1 : 1))
          writeFileSync(TUNES, JSON.stringify(all, null, 2).replace(/\[\s+(-?[\d.]+),\s+(-?[\d.]+)\s+\]/g, '[$1, $2]') + '\n')
          send(200, { ok: true })
        } catch (e) { send(400, { error: e.message }) }
      })
    },
  }
}

// The map editor (src/junctionedit.js Vägar and Hus, on the dev server only): the whole table of map edits written into
// src/world/mapedits.json ({ board: { roads: [], houses: [] } }), checked: points as [x, z], one edit per line
const MAP_EDITS = resolve('src/world/mapedits.json')
function mapEditSaver() {
  const body = req => new Promise((ok, no) => { let b = ''; req.on('data', c => { b += c }); req.on('end', () => { try { ok(JSON.parse(b || '{}')) } catch (e) { no(e) } }) })
  const pt = p => Array.isArray(p) && p.length === 2 && p.every(v => typeof v === 'number' && Number.isFinite(v))
  // (a line's points: [x, z] or [x, z, height])
  const line = (P, n = 2) => Array.isArray(P) && P.length >= n && P.every(p => Array.isArray(p) && (p.length === 2 || p.length === 3) && p.every(Number.isFinite))
  const road = e => e && pt(e.at) && (
    (['move', 'bend'].includes(e.op) && pt(e.to)) ||
    e.op === 'point' || e.op === 'straight' || (e.op === 'round' && e.r > 0) ||
    (e.op === 'corner' && Number.isInteger(e.i) && e.i >= 0 && Number.isFinite(e.f) && e.f > 0)
    || (e.op === 'gone') || e.op === 'remove' || (e.op === 'type' && ['vag', 'grus', 'sten', 'gata'].includes(e.type)) || (e.op === 'build' && ['vag', 'grus', 'ramp'].includes(e.type) && pt(e.to) && (e.via === undefined || line(e.via, 1))) || (e.op === 'lift' && Number.isFinite(e.dy)) || (e.op === 'merge' && pt(e.into)) || (e.op === 'join' && pt(e.end) && pt(e.to)) || (e.op === 'lay' && line(e.pts)) ||
    (e.op === 'ramp' && pt(e.from) && pt(e.to) && line(e.pts, 1)))
  const lane = e => e && pt(e.at) && (e.gone === true || line(e.pts) || (Array.isArray(e.cut) && e.cut.length === 2 && e.cut.every(pt)) || typeof e.kind === 'string')
  const house = e => e && pt(e.at) && (e.gone === true || pt(e.to) || Number.isFinite(e.a))
  return {
    name: 'map-edit-saver',
    apply: 'serve',
    configureServer(server) {
      server.middlewares.use('/__mapedits', async (req, res) => {
        const send = (code, o) => { res.statusCode = code; res.setHeader('content-type', 'application/json'); res.end(JSON.stringify(o)) }
        if (req.method !== 'POST') return send(405, { error: 'POST only' })
        try {
          const all = await body(req), out = {}
          for (const [board, t] of Object.entries(all)) {
            if (!['main', 'lovisa'].includes(board)) return send(400, { error: 'bad board' })
            if (![...(t.roads ?? [])].every(road) || ![...(t.houses ?? [])].every(house) || ![...(t.lanes ?? [])].every(lane)) return send(400, { error: 'bad edit' })
            out[board] = { roads: t.roads ?? [], houses: t.houses ?? [], lanes: t.lanes ?? [] }
          }
          const lines = o => o.length ? `[\n${o.map(e => '      ' + JSON.stringify(e)).join(',\n')}\n    ]` : '[]'
          writeFileSync(MAP_EDITS, '{\n' + Object.entries(out).map(([b, t]) => `  "${b}": {\n    "roads": ${lines(t.roads)},\n    "houses": ${lines(t.houses)},\n    "lanes": ${lines(t.lanes)}\n  }`).join(',\n') + '\n}\n')
          send(200, { ok: true })
        } catch (e) { send(400, { error: e.message }) }
      })
    },
  }
}

export default defineConfig({
  base: './',
  // three.js lives in its own lazily loaded chunk; story.html (the game's start: the story), intro.html (leads there) and intro-m5.html (the old playable intro) build as standalone entries
  build: {
    chunkSizeWarningLimit: 900,
    rollupOptions: {
      input: {
        main: resolve('index.html'),
        story: resolve('story.html'),
        intro: resolve('intro.html'),
        introM5: resolve('intro-m5.html'),
      },
    },
  },
  plugins: [assetEditor(), junctionSaver(), mapEditSaver()],
  server: { watch: { ignored: ['**/src/world/junctiontune.json'] } },
})
