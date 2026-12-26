// Renders a film: serves the cinematic with Vite, opens it in headless Chromium with ?render, takes
// every frame it posts (raw RGBA) into ffmpeg, and the soundtrack it renders offline, then muxes the two.
//
//   bun cinematics/render.js [--film name] [--song path/to/song] [--out file.mp4] [--w 1920 --h 1080 --fps 30]
//                                  [--from frame --to frame] [--still t1,t2,...] [--chrome path] [--gl vulkan|swiftshader]
//
// The song is read from where it lies and served to the page only: it is never copied into the repository.
// Size and frame rate are the film's own (film.js size, fps) unless given. A film the game plays has ship: the whole of it
// rendered, that copy is made too (SHIP below), ready for the build; --ship path makes it elsewhere.
// --still t1,t2,... writes a PNG of each moment (seconds) into out/ instead of a video, for checking shots.
import { loadFilm } from './lib/film.js'
import { audioInput } from './lib/review.js'
import { createServer } from 'vite'
import { spawn } from 'node:child_process'
import { existsSync, readdirSync, mkdirSync, readFileSync, writeFileSync, rmSync } from 'node:fs'
import { resolve, dirname, join } from 'node:path'
import { homedir, tmpdir } from 'node:os'

const args = process.argv.slice(2), opt = (k, d) => { const i = args.indexOf('--' + k); return i >= 0 ? args[i + 1] : d }
const ROOT = resolve(import.meta.dir, '..')
const film = await loadFilm(opt('film'))
const output = join(import.meta.dir, film.id, 'out')
const [filmW, filmH] = film.size ?? [1920, 1080], W = +opt('w', filmW), H = +opt('h', filmH), FPS = +opt('fps', film.fps)
const review = opt('review')
const still = opt('still', null) || review
const OUT = resolve(opt('out', still ? output : join(output, film.id + '.mp4')))
// A film can name its usual recording relative to the renderer's home directory. Only read it for scored video.
const local = film.localSong && !still && join(homedir(), film.localSong)
const SONG = opt('song', local && existsSync(local) ? local : null)
// the copy the game plays: even quality, at most some 12 Mbit/s, with bits kept for the dark (aq-mode 3), where a night sky
// would show in bands
const SHIP = opt('ship', film.ship && !still && !args.some(a => ['--from', '--to', '--w', '--h', '--fps', '--out'].includes(a)) ? join(ROOT, film.ship) : null)
const SHIP_AS = ['-c:v', 'libx264', '-preset', 'slow', '-crf', '17', '-maxrate', '12M', '-bufsize', '24M', '-tune', 'film', '-aq-mode', '3', '-pix_fmt', 'yuv420p', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart']
mkdirSync(still ? OUT : dirname(OUT), { recursive: true })
const work = join(tmpdir(), 'tjusterby-render-' + process.pid)
mkdirSync(work, { recursive: true })

function findChrome() {
  const c = opt('chrome', process.env.CHROME)
  if (c) return c
  const base = join(homedir(), '.cache/ms-playwright')
  if (existsSync(base)) for (const d of readdirSync(base).filter(d => d.startsWith('chromium-')).sort().reverse()) {
    const p = join(base, d, 'chrome-linux64/chrome')
    if (existsSync(p)) return p
  }
  for (const p of ['/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome']) if (existsSync(p)) return p
  throw new Error('no Chromium found: pass --chrome')
}

const body = req => new Promise((ok, no) => { const b = []; req.on('data', c => b.push(c)); req.on('end', () => ok(Buffer.concat(b))); req.on('error', no) })
let ffmpeg = null, frames = 0, finish
const done = new Promise(r => { finish = r })
const t0 = Date.now()

function startVideo() {
  if (still) return
  ffmpeg = spawn('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-r', String(FPS), '-i', '-',
    '-vf', 'vflip', '-c:v', 'libx264', '-preset', 'slow', '-crf', '14', '-tune', 'film', '-pix_fmt', 'yuv420p', join(work, 'video.mp4')], { stdio: ['pipe', 'inherit', 'inherit'] })
}

const bridge = {
  name: 'render-bridge',
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      const url = req.url ?? ''
      if (review && url === '/__plan') return res.end(review)
      if (review && url === '/__sheet') {
        const name = 'sheet-' + String(++frames).padStart(2, '0') + '.png'
        writeFileSync(join(OUT, name), await body(req))
        return res.end(name)
      }
      if (review && url === '/__report') {
        const report = JSON.parse((await body(req)).toString())
        writeFileSync(join(OUT, 'report.json'), JSON.stringify(report, null, 2))
        for (const f of report.frames) if (f.flags.length) console.warn(f.sheet, f.t, f.flags.join(', '))
        return res.end('ok')
      }
      if (url.startsWith('/__song')) {
        if (!SONG) { res.statusCode = 404; return res.end() }
        res.setHeader('content-type', 'application/octet-stream'); return res.end(readFileSync(SONG))
      }
      if (url.startsWith('/__fail')) { console.error('[page error]', (await body(req)).toString()); res.end('ok'); process.exitCode = 1; finish(); return }
      if (url.startsWith('/__log')) { console.log('[page]', (await body(req)).toString()); return res.end('ok') }
      if (url.startsWith('/__audio')) { writeFileSync(join(work, 'audio.wav'), await body(req)); console.log('soundtrack rendered'); return res.end('ok') }
      if (url.startsWith('/__frame')) {
        const px = await body(req)
        if (still) {
          const t = new URL(url, 'http://x').searchParams.get('t'), raw = join(work, 'still.rgba'); writeFileSync(raw, px)
          await run('ffmpeg', ['-y', '-loglevel', 'error', '-f', 'rawvideo', '-pix_fmt', 'rgba', '-s', `${W}x${H}`, '-i', raw, '-vf', 'vflip', '-frames:v', '1', join(OUT, `still-${t}.png`)])
          return res.end('ok')
        }
        if (!ffmpeg.stdin.write(px)) await new Promise(r => ffmpeg.stdin.once('drain', r))
        frames++
        if (frames % 30 === 0) process.stdout.write(`\rframe ${frames}  ${((Date.now() - t0) / 1000).toFixed(0)} s`)
        return res.end('ok')
      }
      if (url.startsWith('/__done')) { res.end('ok'); finish(); return }
      next()
    })
  },
}
const run = (cmd, a) => new Promise((ok, no) => spawn(cmd, a, { stdio: 'inherit' }).on('exit', c => c ? no(new Error(cmd + ' failed')) : ok()))

const server = await createServer({ configFile: false, root: ROOT, logLevel: 'warn', server: { hmr: false, port: 0, host: '127.0.0.1' }, plugins: [bridge] })
await server.listen()
const port = server.httpServer.address().port
startVideo()
const q = new URLSearchParams({ render: '', w: W, h: H, fps: FPS })
if (opt('from')) q.set('from', opt('from'))
if (review) q.set('review', '')
else if (still) { q.set('stills', still); q.set('noaudio', '') }
for (const kv of (opt('q', '') || '').split('&').filter(Boolean)) { const [k, v = ''] = kv.split('='); q.set(k, v) }
q.set('film', film.id)
q.set('to', opt('to', Math.ceil(film.duration * FPS)))
const url = `http://127.0.0.1:${port}/cinematics/render.html?${q}`
const chrome = spawn(findChrome(), [
  '--headless=new', '--no-first-run', '--no-default-browser-check', `--user-data-dir=${join(work, 'profile')}`,
  `--window-size=${W},${H}`, '--autoplay-policy=no-user-gesture-required', '--ignore-gpu-blocklist', '--enable-gpu',
  ...(opt('gl', 'vulkan') === 'swiftshader' ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'] : ['--use-angle=' + opt('gl', 'vulkan'), '--enable-features=Vulkan']),
  url,
], { stdio: ['ignore', 'ignore', process.env.DEBUG ? 'inherit' : 'ignore'] })
const quit = c => { console.error('Chromium quit early', c); process.exitCode = 1; finish() }
chrome.on('exit', quit)
chrome.on('error', quit)

await done
chrome.off('exit', quit)
chrome.kill()
await server.close()
if (!still) {
  ffmpeg.stdin.end()
  const code = await new Promise(r => ffmpeg.on('exit', r))
  if (code !== 0) process.exitCode = 1
}
if (!still && !process.exitCode) {
  const audio = join(work, 'audio.wav')
  if (existsSync(audio)) await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', join(work, 'video.mp4'), ...audioInput(audio, Number(opt('from', 0)), frames, FPS), '-c:v', 'copy', '-c:a', 'aac', '-b:a', '320k', '-movflags', '+faststart', OUT])
  else await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', join(work, 'video.mp4'), '-c', 'copy', OUT])
  console.log(`\n${frames} frames in ${((Date.now() - t0) / 1000).toFixed(0)} s -> ${OUT}`)
  if (SHIP) { mkdirSync(dirname(resolve(SHIP)), { recursive: true }); await run('ffmpeg', ['-y', '-loglevel', 'error', '-i', OUT, ...SHIP_AS, resolve(SHIP)]); console.log('the game\'s copy ->', resolve(SHIP)) }
} else if (!process.exitCode) console.log(review ? 'sheets ->' : 'stills ->', OUT)
rmSync(work, { recursive: true, force: true })
process.exit(process.exitCode ?? 0)
