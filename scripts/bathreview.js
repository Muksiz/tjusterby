// Look over the simhall's inside (issue #427): pictures of every room from set places (views below), what can be measured
// in them, and a sheet of them all to go through by eye. Run it, mend the worst, run it again.
//   bun run dev, then: CHROMIUM=<path> bun scripts/bathreview.js [view or room…] [--port 5173] [--out dir] [--size 960x540] [--low] [--gl] [--tod .5] [--scale 1]
// Flags what it can tell by itself: too dark, burnt out, flat (nothing to see), a wrong warmth for the room, errors in
// the console, and more drawn than a frame has room for. No Playwright: it talks to the browser itself.
import { mkdirSync, writeFileSync } from 'node:fs'
import { spawn } from 'node:child_process'
import { VIEWS, WARMTH, LIMITS } from './bathviews.js'

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i < 0 ? d : args.splice(i, 2)[1] }, flag = k => { const i = args.indexOf('--' + k); if (i >= 0) args.splice(i, 1); return i >= 0 }
const port = opt('port', '5173'), out = opt('out', 'shots/bath'), [w, h] = opt('size', '960x540').split('x').map(Number), tod = Number(opt('tod', 0)) || null, frames = Number(opt('frames', 9)), low = flag('low'), gl = flag('gl')
const views = Object.entries(VIEWS).filter(([k, v]) => !args.length || args.some(a => k === a || k.startsWith(a + '-') || v.room === a))
mkdirSync(out, { recursive: true })
const cdp = 9300 + Math.floor(Math.random() * 500)
const chrome = spawn(process.env.CHROMIUM ?? '/opt/pw-browsers/chromium', ['--headless=new', '--no-sandbox', '--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-proxy-server', ...(gl ? [] : ['--enable-unsafe-webgpu', '--use-webgpu-adapter=swiftshader']), `--remote-debugging-port=${cdp}`, `--window-size=${w},${h}`, `--user-data-dir=${out}/.profile`, 'about:blank'], { stdio: 'ignore' })
const sleep = ms => new Promise(r => setTimeout(r, ms))
let target
for (let i = 0; i < 60 && !target; i++) { await sleep(300); try { target = (await (await fetch(`http://127.0.0.1:${cdp}/json`)).json()).find(t => t.type === 'page') } catch { /* not up yet */ } }
const ws = new WebSocket(target.webSocketDebuggerUrl), waiting = new Map(), errors = new Map()
let id = 0
await new Promise(r => { ws.onopen = r })
const send = (method, params = {}) => new Promise(r => { waiting.set(++id, r); ws.send(JSON.stringify({ id, method, params })) })
ws.onmessage = e => {
  const m = JSON.parse(e.data)
  if (m.id) { waiting.get(m.id)?.(m.result ?? m.error); waiting.delete(m.id); return }
  const text = m.method === 'Runtime.exceptionThrown' ? m.params.exceptionDetails.exception?.description ?? m.params.exceptionDetails.text : m.method === 'Runtime.consoleAPICalled' && ['error', 'warning'].includes(m.params.type) ? m.params.args.map(a => a.value ?? a.description ?? '').join(' ') : m.method === 'Log.entryAdded' && m.params.entry.level !== 'info' && m.params.entry.level !== 'verbose' ? m.params.entry.text : null
  if (text) { const k = text.slice(0, 700); if (!errors.has(k)) console.log('! ' + k); errors.set(k, (errors.get(k) ?? 0) + 1) }
}
const run = async expression => { const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true }); if (r.exceptionDetails) throw new Error(r.exceptionDetails.exception?.description ?? r.exceptionDetails.text); return r.result?.value }
const quit = code => { ws.close(); chrome.kill(); process.exit(code) }
await send('Runtime.enable'); await send('Log.enable'); await send('Page.enable')
await send('Page.navigate', { url: `http://localhost:${port}/bathreview.html?w=${w}&h=${h}${low ? '&q=low' : ''}${gl ? '&gl' : ''}` })
const t0 = Date.now()
while (!(await run('!!window.ready').catch(() => false))) { await sleep(500); if (Date.now() - t0 > 240000 || [...errors.keys()].some(k => /^\w*Error/.test(k))) { console.log('never ready'); quit(1) } }
console.log(`built in ${await run('window.built')} ms (software drawing), ${await run('renderer.backend.isWebGPUBackend ? "WebGPU" : "WebGL 2"')}`)
const SHOOT = `async v => {
  const s = await shoot(v), src = await picture(), c = document.createElement('canvas'); c.width = src.width; c.height = src.height
  const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(src, 0, 0)
  const d = g.getImageData(0, 0, c.width, c.height).data, n = d.length / 4, L = new Float32Array(n); let sum = 0, r = 0, b = 0, burnt = 0, black = 0, sat = 0, edge = 0
  for (let i = 0; i < n; i++) { const p = i * 4, l = L[i] = d[p] * .3 + d[p + 1] * .59 + d[p + 2] * .11; sum += l; r += d[p]; b += d[p + 2]; if (Math.min(d[p], d[p + 1], d[p + 2]) > 250) burnt++; if (l < 7) black++; sat += Math.max(d[p], d[p + 1], d[p + 2]) - Math.min(d[p], d[p + 1], d[p + 2]) }
  for (let i = c.width; i < n; i++) edge += Math.abs(L[i] - L[i - 1]) + Math.abs(L[i] - L[i - c.width])
  return { ...s, light: sum / n, burnt: burnt / n * 100, black: black / n * 100, warm: (r - b) / n, sat: sat / n, detail: edge / n, png: c.toDataURL('image/jpeg', .93) }
}`
const done = []
for (const [name, v] of views) {
  try {
    const r = await run(`(${SHOOT})(${JSON.stringify({ frames, ...v, ...(tod ? { tod } : {}) })})`), png = r.png, room = v.room ?? r.room, flags = []
    delete r.png
    writeFileSync(`${out}/${name}.jpg`, Buffer.from(png.split(',')[1], 'base64'))
    const night = (v.tod ?? .5) > .8 || (v.tod ?? .5) < .2, [lo, hi] = WARMTH[room] ?? [-90, 90]
    if (r.light < (v.dim ?? (night ? 28 : LIMITS.dark))) flags.push('dark')
    if (r.light > LIMITS.pale) flags.push('pale'); if (r.burnt > LIMITS.burnt) flags.push('burnt'); if (r.black > LIMITS.black) flags.push('black'); if (r.detail < LIMITS.flat) flags.push('flat')
    if (!v.under && (r.warm < lo || r.warm > hi)) flags.push(r.warm < lo ? 'too cold' : 'too warm')
    if (r.calls > LIMITS.calls) flags.push('calls'); if (r.tris > LIMITS.tris) flags.push('triangles')
    done.push({ name, ...r, flags })
    console.log(`${name.padEnd(18)} light ${r.light.toFixed(0).padStart(3)} burnt ${r.burnt.toFixed(1).padStart(4)}% black ${r.black.toFixed(1).padStart(4)}% warm ${r.warm.toFixed(0).padStart(4)} detail ${r.detail.toFixed(1).padStart(4)} calls ${String(r.calls).padStart(3)} tris ${(r.tris / 1000).toFixed(0).padStart(4)}k exp ${r.exposure.toFixed(2)} mirror ${r.mirror} ${flags.length ? '<< ' + flags.join(', ') : ''}`)
  } catch (err) { console.log(name, 'failed:', String(err.message).slice(0, 400)); done.push({ name, flags: ['failed'] }) }
}
// the sheets: nine a page
const made = done.filter(d => !d.flags.includes('failed'))
for (let p = 0; p * 9 < made.length; p++) {
  const page = made.slice(p * 9, p * 9 + 9), pics = page.map(d => ({ name: d.name + (d.flags.length ? '  ! ' + d.flags.join(', ') : ''), src: 'data:image/jpeg;base64,' + Buffer.from(require('node:fs').readFileSync(`${out}/${d.name}.jpg`)).toString('base64') }))
  const url = await run(`(async pics => { const c = document.createElement('canvas'), W = 640, H = Math.round(640 * ${h} / ${w}); c.width = W * 3; c.height = H * Math.ceil(pics.length / 3); const g = c.getContext('2d'); for (const [i, p] of pics.entries()) { const m = new Image(); m.src = p.src; await m.decode(); const x = i % 3 * W, y = Math.floor(i / 3) * H; g.drawImage(m, x, y, W, H); g.fillStyle = '#000a'; g.fillRect(x, y, 14 + p.name.length * 9, 24); g.fillStyle = '#fff'; g.font = '15px sans-serif'; g.fillText(p.name, x + 7, y + 17) } return c.toDataURL('image/jpeg', .9) })(${JSON.stringify(pics)})`)
  writeFileSync(`${out}/sheet${p + 1}.jpg`, Buffer.from(url.split(',')[1], 'base64'))
}
const bad = done.filter(d => d.flags.length)
writeFileSync(`${out}/report.json`, JSON.stringify(done, null, 1))
console.log(`${done.length} views, ${bad.length} flagged, ${errors.size} kinds of complaint in the console, ${((Date.now() - t0) / 1000).toFixed(0)} s`)
quit(0)
