// Look round the game's 3D world: go somewhere, take a picture, change the code, take it again. For agents (and people).
//   bun scripts/look.js <place> [options]     a picture from there; prints its file, where the camera is and what it sees
//   bun scripts/look.js [options]             from where the last one was taken: turn, walk, wait, change the weather
//   bun scripts/look.js find <text>           places by name: towns, sites, streets, vehicles and buildings
//   bun scripts/look.js eval '<js>'           run code in the page (W: the world, src/world/index.js api) and print it
//   bun scripts/look.js stop                  close the browser (it also closes itself when left alone for 20 minutes)
// <place>: x,z in the map's units (north is -z, east +x; a unit is about 1.35 m), a name ("Borgå", "Haxvägen", "refinery"), a vehicle or building by
// its kind ("buss", "depot": find lists them), a junction (K66 or n155). In a first-person place: x,z or x,y,z in its metres.
// Indoors (--in home, --in simhall, --in raffinaderi, and the story's --in emsalo, --in datacenter and --in simmaren): a spot or room by name ("bed", "sauna", "Kupolen", "hall-lagoon": find lists them)
// or coordinates; --turn, --forward and the rest walk on from there, --up is the eyes' height over the floor, and
// walls don't stop you. The refinery is dark; --time day: as it is after its mission. --in map goes out again.
//   from    --dist 60 --heading 0 --pitch -30   that far back, facing the heading (compass degrees), looking down at it
//           --stand      on foot there instead, at eye height, looking level (--dist 0 --up 1.35)
//           --up n       that much over the ground   --fov degrees   --around n   n pictures round it on one sheet
//   moves   --turn --tilt (degrees)  --forward --right --rise (units), from the last picture
//   ride    --ride van:0 | truck:0 | bike:0   in the refinery: from the driver's seat of that one (--turn, --tilt: the head);
//           --outside    a van or truck from its camera behind it, as with C (--turn: round it)
//   world   --time morning|day|evening|night|cycle|0..1   --season summer|autumn|winter|spring|cycle
//           --weather clear|partly|overcast|mist|rain|storm|snow|auto   --board main|lovisa   --in home|simhall|raffinaderi|map
//           --built (every building and full fleets; stays until stop)   (all of these are kept until changed)
//   picture --size 1280x800   --out shots/look   --name file   --wait seconds (more, before it)
//           --fps   also let it run for two seconds and print the frame rate
//           --quality high|low   --renderer webgl|webgpu   --software (no GPU)   --rare bloodmoon|aurora|meteors|none   (these reload the game)
// The first call starts a dev server of its own (this checkout's code, a free port) and a headless Chromium, and leaves
// them running for the next ones. Before each picture the page is loaded again if a source file has changed. Errors and
// warnings in the console since the last call are printed. Between calls the world stands still and nothing is drawn, so an
// open browser costs no GPU; it moves on while a picture settles (mostly undrawn) and while eval's code runs. CHROMIUM=<path>: another browser.
import { chromium } from '@playwright/test'
import { createHash } from 'node:crypto'
import { existsSync, mkdirSync, openSync, readFileSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs'
import { homedir, tmpdir } from 'node:os'
import { dirname, isAbsolute, join, relative, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import { SPOTS } from './lib/lookspots.js'
import { frameGate } from './lib/lookframes.js'
import { placeId, parseArgs, namedPlaces, findPlaces, coords, nextPose, roundPoses, worldPose } from './lib/lookplan.js'

const SELF = fileURLToPath(import.meta.url), ROOT = resolve(dirname(SELF), '..')
const TAG = join(process.env.XDG_RUNTIME_DIR || tmpdir(), 'tjusterby-look-' + createHash('sha1').update(ROOT).digest('hex').slice(0, 10))
const SOCK = TAG + '.sock', LOG = TAG + '.log'
const IDLE = 20 * 60e3
// (the tool itself changed: a running one is replaced)
const VERSION = ['look.js', 'lib/lookplan.js', 'lib/lookframes.js', 'lib/lookspots.js', 'lib/bathviews.js'].map(f => statSync(join(ROOT, 'scripts', f)).mtimeMs).join()
const sleep = ms => new Promise(r => setTimeout(r, ms))

if (process.argv[2] === '--serve') await serve()
else await ask()

// ---------- the command ----------
async function ask() {
  let req
  try { req = parseArgs(process.argv.slice(2)) } catch (e) { console.error(`look: ${e.message} (--help lists them)`); process.exit(2) }
  if (req.opts.help) { console.log(readFileSync(SELF, 'utf8').split('\nimport ')[0].replace(/^\/\/ ?/gm, '')); return }
  const call = (path, body) => fetch(`http://look${path}`, { unix: SOCK, method: 'POST', body: JSON.stringify(body ?? {}), timeout: false }).then(r => r.json())
  const running = () => call('/version').catch(() => null)
  let up = await running()
  if (req.command === 'stop') { if (up) await call('/stop').catch(() => {}); console.log(up ? 'stopped' : 'not running'); return }
  if (up && up.version !== VERSION) { await call('/stop').catch(() => {}); while (await running()) await sleep(100); up = null }
  if (!up) {
    rmSync(SOCK, { force: true })
    const log = openSync(LOG, 'w')
    const child = Bun.spawn([process.execPath, SELF, '--serve'], { cwd: ROOT, stdin: 'ignore', stdout: log, stderr: log, detached: true })
    child.unref()
    for (let i = 0; !(up = await running()); i++) {
      if (child.exitCode != null || i > 300) { console.error(`look: could not start:\n${readFileSync(LOG, 'utf8').slice(-3000)}`); process.exit(1) }
      await sleep(100)
    }
  }
  if (req.opts.out) req.opts.out = resolve(req.opts.out)
  const r = await call('/do', req).catch(e => ({ error: `${e.message}; its log is ${LOG}` }))
  if (r.text) console.log(r.text)
  if (r.error) { console.error(`look: ${r.error}`); process.exit(1) }
}

// (in the page) the game's page (index.html) made to answer as the map's does (index.js api), for the places, which only it has
function storyWorld() {
  let up = null, held = null, drawn = null
  const st = () => window.__story, place = () => st().switcher.place
  // (three sets its counts back before the next frame: they are read as each picture is done)
  const count = () => { const r = st().renderer, f = r.render; if (drawn) return; drawn = { calls: 0, tris: 0 }; r.render = function (...a) { const out = f.apply(this, a), i = r.info.render; if (i.drawCalls > 1) drawn = { calls: i.drawCalls, tris: i.triangles }; return out } }
  const hold = p => { if (held === p) return; count(); held = p; const f = p.update; p.update = (c, dt, cam, sky) => { f(c, dt, cam, sky); if (up !== null) cam.position.y = p.state().y + up } }
  window.__world = {
    get ready() { return !!st()?.switcher.place && !document.querySelector('#veil').classList.contains('on') }, get place() { return st().switcher.id }, where: 'main', get drawn() { return st().frames },
    get noRender() { return st().noRender }, set noRender(v) { st().noRender = v },
    get info() { return { calls: drawn?.calls ?? 0, tris: drawn?.tris ?? 0, waiting: 0 } },
    get debug() { return { renderer: st().renderer, camera: st().camera, THREE: st().THREE, place } },
    lookFrom(p) { const P = place(); if (p) { const s = P.state(); hold(P); P.look(p.x ?? s.x, p.z ?? s.z, p.yaw ?? s.yaw, p.pitch ?? s.pitch, p.y ?? s.y); up = p.up ?? null; const c = st().camera; c.fov = p.fov ?? P.fov; c.updateProjectionMatrix() } return P.state() },
    leavePlace: async () => {}, enterPlace: id => st().go(id), travel: async () => {}, setTime() {}, setTimeOfDay(t) { st().hour = t },
    setSeason(s) { st().setSeason(s) },
    setWeather(w) { st().setWeather(w) },
  }
}

// ---------- the browser, kept open ----------
// (the browser Playwright wants, or else the newest one it has downloaded: any will do here)
function browserPath() {
  if (process.env.CHROMIUM) return process.env.CHROMIUM
  if (existsSync(chromium.executablePath())) return undefined
  const dir = process.env.PLAYWRIGHT_BROWSERS_PATH || (process.platform === 'darwin' ? join(homedir(), 'Library/Caches/ms-playwright') : join(homedir(), '.cache/ms-playwright'))
  const found = existsSync(dir) ? [...new Bun.Glob('chromium*/*/{chrome-headless-shell,chrome,headless_shell}').scanSync({ cwd: dir, absolute: true })] : []
  const age = f => +(/-(\d+)\//.exec(f)?.[1] ?? 0)
  const best = found.sort((a, b) => age(b) - age(a))[0]
  if (!best) throw new Error('no Chromium: run `bunx playwright install chromium`, or set CHROMIUM=<path>')
  return best
}

async function serve() {
  const { createServer } = await import('vite')
  // (its own cache, so it doesn't disturb a dev server running here; no hot reloads: the page is loaded again when asked)
  const vite = await createServer({ root: ROOT, cacheDir: 'node_modules/.vite-look', logLevel: 'error', server: { host: '127.0.0.1', port: 5300, strictPort: false, hmr: false, open: false } })
  await vite.listen()
  const base = vite.resolvedUrls.local[0]

  let browser = null, page = null, ctx = null, boot = null, loadedAt = 0, pose = null, lens = {}, last = Date.now(), nth = 0
  // (the conditions, kept from call to call)
  const world = { time: 'day', season: 'summer', weather: 'clear', board: 'main', in: 'map', built: false, size: '1280x800', quality: 'high', renderer: 'webgl', software: false, rare: 'none' }
  let set = '', there = false, messages = new Map()
  const note = t => { t = t.slice(0, 600); messages.set(t, (messages.get(t) ?? 0) + 1) }

  // when the newest file the game is made of was changed
  const newest = () => {
    let t = 0
    const walk = d => { for (const e of readdirSync(d, { withFileTypes: true })) { const p = join(d, e.name); if (e.isDirectory()) walk(p); else t = Math.max(t, statSync(p).mtimeMs) } }
    for (const d of ['src', 'public']) walk(join(ROOT, d))
    for (const f of ['index.html', 'map.html', 'vite.config.js', 'package.json']) t = Math.max(t, statSync(join(ROOT, f)).mtimeMs)
    return t
  }

  async function open() {
    const [w, h] = world.size.split('x').map(Number), kind = [world.quality, world.renderer, world.software, world.built, world.rare, placeId(world.in), placeId(world.in) === 'raffinaderi' && world.time === 'day'].join()
    const changed = newest() > loadedAt
    if (page && !page.isClosed() && boot === kind && !changed) { await page.setViewportSize({ width: w, height: h }); return }
    const gpu = world.software ? ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] : ['--enable-gpu', '--ignore-gpu-blocklist', ...(process.platform === 'linux' ? ['--use-angle=vulkan', '--enable-features=Vulkan'] : []), '--enable-unsafe-swiftshader']
    if (!browser?.isConnected() || browser.software !== world.software) {
      await browser?.close().catch(() => {})
      browser = await chromium.launch({ executablePath: browserPath(), args: [...gpu, '--enable-unsafe-webgpu', '--mute-audio'] })
      browser.software = world.software
      page = null; ctx = await browser.newContext()
    }
    // (the same context for the next page: it has the shaders and the map's files already)
    await page?.close().catch(() => {})
    if (changed) { await sleep(150); vite.moduleGraph.invalidateAll() }
    messages = new Map(); set = ''; loadedAt = Date.now(); boot = null
    page = await ctx.newPage()
    await page.setViewportSize({ width: w, height: h })
    page.on('pageerror', e => note(`error: ${e.stack || e.message}`))
    page.on('console', m => { if (['error', 'warning'].includes(m.type()) && !m.text().includes('GL Driver Message')) note(`${m.type()}: ${m.text()}`) })
    await page.addInitScript(([quality, renderer]) => { localStorage.clear(); localStorage.setItem('tjusterby-3d-prefs', JSON.stringify({ debug: false, autoFollow: false, quality, renderer })) }, [world.quality, world.renderer])
    await page.addInitScript(frameGate)
    const story = placeId(world.in)
    await page.goto(story ? `${base}?dev&nobudget&place=${story}${world.time === 'day' && story === 'raffinaderi' ? '&dag' : ''}` : `${base}map.html?dev&nobudget${world.rare === 'none' ? '' : `&${world.rare}`}`)
    if (story) await page.evaluate(storyWorld)
    // (nothing more is drawn once the loading screen fades)
    const loaded = () => { const W = window.__world, l = document.querySelector('#loader'); if (!W?.lookFrom) return false; if (l?.classList.contains('out')) W.noRender = true; return l?.hidden || W.ready }
    const t0 = Date.now()
    let stage = '', moved = t0
    while (!(await page.evaluate(loaded).catch(() => false))) {
      // (a busy machine loads slowly: it is given up only when it stands still)
      if (Date.now() - moved > (world.software ? 300e3 : 90e3)) throw new Error('the game never finished loading')
      if ([...messages.keys()].some(k => k.startsWith('error: SyntaxError') || k.includes('500 (Internal'))) throw new Error('the game does not load')
      const now = await page.evaluate(() => document.querySelector('#loader, #veilt')?.innerText.replace(/\s+/g, ' ')).catch(() => '')
      if (now !== stage) { moved = Date.now(); console.log(`${moved - t0} ms: ${stage = now}`) }
      await sleep(200)
    }
    // (the map only: every panel, chip and label hidden)
    await page.addStyleTag({ content: story ? 'body *:not(#view):not(#view *){visibility:hidden!important}' : 'body>*:not(main),main>*:not(.mapbox),.mapbox>*:not(canvas){display:none!important}' })
    // (every building bought and full fleets: what debug mode shows, without its marks and panels; the game syncs its world ten times a second)
    if (world.built) await page.evaluate(async () => { const { debugFleet } = await import('/src/devtools/debug.js'), W = window.__world, sync = W.sync; await new Promise(done => { W.sync = G => { sync(debugFleet(G)); done() } }) })
    boot = kind
    console.log(`loaded in ${Date.now() - loadedAt} ms`)
  }

  // the world as asked for: which board or place, the hour, the season and the weather
  async function conditions() {
    const key = [world.season, world.weather, world.time].join(), moved = await page.evaluate(async ({ board, place }) => {
      const W = window.__world, here = () => typeof W.place === 'string' ? W.place : 'map', now = here()
      if (now === place && (place !== 'map' || W.where === board)) return false
      // (the way there waits for frames of its own: they need not be drawn)
      W.noRender = true; window.__frames.run()
      if (now !== 'map') await W.leavePlace(false)
      const to = place === 'map' ? board : 'main'
      if (W.where !== to) await W.travel(to)
      if (place !== 'map') await W.enterPlace(place)
      if (here() !== place || (place === 'map' && W.where !== board)) throw new Error(`could not get to ${place === 'map' ? board : place}`)
      return true
    }, { board: world.board, place: placeId(world.in) ?? 'map' })
    await page.evaluate(({ time, season, weather }) => {
      const W = window.__world, tod = { morning: .032, day: .34, evening: .687, night: .85 }[time] ?? +time
      W.setSeason(season); W.setWeather(weather); W.setTime('cycle')
      // (set again each time, so the clock hasn't run on since; with 'cycle' it is left to)
      if (Number.isFinite(tod)) W.setTimeOfDay(tod)
    }, world)
    const fresh = key !== set
    set = key
    there = true
    // (the snow, the leaves and the ice take 2.5 s to come and go, the rain a moment to fall)
    return moved || fresh ? 3500 : 0
  }

  // the world's frames (lookframes.js): held between commands; n of them, drawn or only worked out; or running
  const hold = () => page.evaluate(() => window.__frames.hold())
  const step = (n, draw) => page.evaluate(([n, draw]) => { window.__world.noRender = !draw; return window.__frames.step(n) }, [n, draw])
  const go = draw => page.evaluate(draw => { window.__world.noRender = !draw; window.__frames.run() }, draw)
  const waiting = () => page.evaluate(() => window.__world.info.waiting)
  const canvas = () => page.locator(placeId(world.in) ? '#view canvas' : '#mapbox > canvas')
  // once the ground round the camera is built and two pictures in a row nearly match (the traffic moves a little; water,
  // rain and snow close to the camera more, so after a few tries less will do). Only the frames a picture is taken of are
  // drawn: the world moves on undrawn before them, and stands still while the picture is taken and compared
  async function settled(ms) {
    if (ms) { await go(false); await page.waitForTimeout(ms) }
    const t0 = Date.now(), most = world.software ? 90e3 : 15e3
    let was = null
    for (let tries = 0; ; tries++) {
      await step(24, false)
      await step(3, true)
      const png = await canvas().screenshot({ timeout: 90e3 }), busy = world.in === 'map' && await waiting() > 0
      const d = was ? await page.evaluate(async two => {
        const [a, b] = await Promise.all(two.map(async s => { const im = new Image(); im.src = 'data:image/png;base64,' + s; await im.decode(); const g = new OffscreenCanvas(160, 100).getContext('2d'); g.drawImage(im, 0, 0, 160, 100); return g.getImageData(0, 0, 160, 100).data }))
        let s = 0
        for (let i = 0; i < a.length; i++) s += Math.abs(a[i] - b[i])
        return s / (a.length * .75)
      }, [was.toString('base64'), png.toString('base64')]) : 99
      if (!busy && d < (tries > 2 ? 8 : 2)) return { png, still: true }
      if (Date.now() - t0 > most) return { png, still: false }
      was = png
    }
  }

  // what is in the middle of the picture, and how the frame was drawn
  const seen = () => page.evaluate(() => {
    const W = window.__world, D = W.debug, out = { calls: W.info.calls, tris: W.info.tris, by: D.renderer.backend.isWebGPUBackend ? 'WebGPU' : 'WebGL 2' }
    const { THREE, camera } = D, ray = new THREE.Raycaster(), hits = [], v = camera.view
    // (the camera's own middle: the canvas's, the panel's cover cleared)
    ray.setFromCamera(new THREE.Vector2(0, 0), camera); ray.far = v ? camera.far : Infinity
    const root = typeof W.place === 'string' ? D.place().scene : W.where === 'lovisa' ? D.lovisa().scene : D.scene
    const walk = o => { if (!o.visible) return; if (o.isMesh) { try { o.raycast(ray, hits) } catch { /* can't be hit */ } } for (const c of o.children) walk(c) }
    walk(root)
    const h = hits.filter(h => h.object.material?.side !== THREE.BackSide && h.distance > camera.near).sort((a, b) => a.distance - b.distance)[0]
    if (!h) return out
    const names = []
    for (let o = h.object; o && o !== root; o = o.parent) { const n = o.userData.kind || o.name; if (n && !names.includes(n)) names.unshift(n) }
    return { ...out, middle: { what: names.join(' / ') || 'something unnamed', away: h.distance, at: h.point.toArray() } }
  })

  // how many pictures a second it draws when let run (--fps)
  const rate = async () => {
    await go(true)
    const fps = await page.evaluate(async () => { const W = window.__world, n = W.drawn, t = performance.now(); await new Promise(r => setTimeout(r, 2000)); return Math.round((W.drawn - n) * 1000 / (performance.now() - t)) })
    await hold()
    return fps
  }

  const boardPlaces = board => { const f = n => JSON.parse(readFileSync(join(ROOT, 'public/map', board, n), 'utf8')); return namedPlaces(f('places.json'), f('roads.json')) }
  // the vehicles and buildings on show, by kind
  const things = () => page.evaluate(() => {
    const W = window.__world, D = W.debug, out = [], root = W.where === 'lovisa' ? D.lovisa().scene : D.scene, box = new D.THREE.Box3(), at = new D.THREE.Vector3()
    const walk = o => {
      if (!o.visible) return
      if (o.userData.kind) { box.setFromObject(o); if (!box.isEmpty()) { box.getCenter(at); out.push({ name: String(o.userData.kind), x: at.x, z: at.z, what: 'object', size: Math.max(box.max.x - box.min.x, box.max.y - box.min.y, box.max.z - box.min.z) }) } return }
      for (const c of o.children) walk(c)
    }
    root.updateMatrixWorld(); walk(root)
    return out
  })

  async function placeOf(text) {
    const c = coords(text)
    if (c) return { ...c, name: text }
    if (world.in !== 'map') {
      const spot = findPlaces(SPOTS[world.in], text)[0]
      if (!spot) throw new Error(`no spot called '${text}' in ${world.in} (find lists them; or x,z or x,y,z)`)
      return spot
    }
    if (/^[kn]\d+$/i.test(text)) {
      const j = await page.evaluate(t => {
        const W = window.__world, j = W.junctionList().find(r => r.kid.toLowerCase() === t || r.nid === t), n = j && W.L.net.N.nodes[j.nid]
        return n ? { x: n.x, z: n.z, name: `${j.kid} ${j.name}` } : null
      }, text.toLowerCase())
      if (j) return j
    }
    const list = findPlaces([...boardPlaces(world.board), ...await things()], text)
    if (!list.length) throw new Error(`no place called '${text}' on ${world.board} (try: find <part of the name>)`)
    return list[0]
  }

  // the pictures on one sheet, each with its heading on it
  const sheet = shots => page.evaluate(async shots => {
    const ims = await Promise.all(shots.map(async s => { const im = new Image(); im.src = 'data:image/png;base64,' + s.png; await im.decode(); return im }))
    const n = ims.length, cols = n < 4 ? n : n === 4 ? 2 : n <= 9 ? 3 : 4, w = Math.min(800, ims[0].width), h = Math.round(w * ims[0].height / ims[0].width)
    const c = document.createElement('canvas'); c.width = cols * w; c.height = Math.ceil(n / cols) * h
    const g = c.getContext('2d'); g.font = '600 18px sans-serif'
    ims.forEach((im, i) => { const x = i % cols * w, y = (i / cols | 0) * h; g.drawImage(im, x, y, w, h); g.fillStyle = '#fffd'; g.fillRect(x + 6, y + 6, g.measureText(shots[i].text).width + 12, 26); g.fillStyle = '#000'; g.fillText(shots[i].text, x + 12, y + 25) })
    return c.toDataURL('image/png').split(',')[1]
  }, shots.map(s => ({ png: s.png.toString('base64'), text: s.text })))

  const n1 = v => String(Math.round(v * 10) / 10)
  const compass = h => ['N', 'NE', 'E', 'SE', 'S', 'SW', 'W', 'NW'][Math.round(h / 45) % 8]

  async function shoot({ target, opts }) {
    const inside = world.in !== 'map'
    let wait = await conditions() + (opts.wait ?? 0) * 1000, eye = null, still = true
    const at = target ? await placeOf(target) : null
    let next
    if (inside) {
      // (the walker's own place and look, moved as asked)
      const s = await page.evaluate(() => window.__world.lookFrom(null)), rad = Math.PI / 180
      if (at) lens = {}
      // (the eyes' height and the lens: the place's own unless asked for)
      if (opts.up !== undefined || opts.rise) lens.up = (opts.up ?? lens.up ?? 1.62) + (opts.rise ?? 0)
      if (opts.fov !== undefined) lens.fov = opts.fov
      const from = { x: at?.x ?? s.x, z: at?.z ?? s.z, dist: 0, heading: at?.heading ?? -s.yaw / rad, pitch: at?.pitch ?? s.pitch / rad }
      next = { ...nextPose(from, null, { ...opts, stand: false, dist: 0, up: 0, rise: 0 }), y: at?.y ?? s.y, up: lens.up, fov: lens.fov }
    } else {
      // (a vehicle or building fills the picture, whatever its size)
      const o = at?.size && opts.dist === undefined && !opts.stand ? { ...opts, dist: Math.max(12, at.size * 1.6) } : opts
      next = nextPose(pose, at, o) ?? nextPose(null, (await placeOf('Tjusterby')), { dist: 300, ...opts })
      pose = next
    }
    const poses = opts.around ? roundPoses(next, opts.around) : [next], shots = []
    for (const p of poses) {
      const e = await page.evaluate(p => window.__world.lookFrom(p), worldPose(p))
      // (in the refinery: at the wheel of a van there, or on a bicycle, looking where asked)
      if (opts.ride) await page.evaluate(([kind, n, turn, pitch, outside]) => { const P = window.__world.debug.place(); if (!P.ride?.(kind, n)) throw new Error('nothing to ride: van:0, truck:0, bike:0... in the refinery'); if (outside && kind === 'bike') throw new Error('--outside: only of a van or a truck'); if (kind !== 'bike' && outside !== !!P.speedo) P.toggleView(); P.gaze(turn, pitch) }, [opts.ride.split(':')[0], +(opts.ride.split(':')[1] ?? 0), (opts.turn ?? 0) * -Math.PI / 180, (opts.tilt ?? 0) * Math.PI / 180, !!opts.outside])
      eye ??= e
      const t0 = Date.now(), r = await settled(wait)
      console.log(`settled in ${Date.now() - t0} ms`)
      wait = 0; still &&= r.still
      shots.push({ png: r.png, text: `${Math.round(p.heading)}° ${compass(p.heading)}` })
    }
    const info = await seen(), fps = opts.fps ? await rate() : null, dir = opts.out ?? join(ROOT, 'shots/look')
    mkdirSync(dir, { recursive: true })
    let file
    if (opts.name) file = join(dir, opts.name.replace(/\.png$/, '') + '.png')
    else do file = join(dir, `look-${String(++nth).padStart(3, '0')}.png`); while (existsSync(file))
    writeFileSync(file, shots.length > 1 ? Buffer.from(await sheet(shots), 'base64') : shots[0].png)
    const rel = relative(process.cwd(), file)
    const lines = [
      `picture  ${isAbsolute(rel) || rel.startsWith('..') ? file : rel}`,
      `camera   x ${n1(eye.x)}, z ${n1(eye.z)}, ${inside ? `floor ${n1(eye.y)}${eye.room ? `, room ${eye.room}` : ''}` : `${n1(eye.y - eye.ground)} over the ground`}, heading ${Math.round(next.heading)}° ${compass(next.heading)}, pitch ${Math.round(next.pitch)}°${at?.name && !coords(target) ? `, for ${at.name}` : ''}${!inside && next.dist ? ` at ${n1(next.x)},${n1(next.z)}, ${n1(next.dist)} off` : ''}`,
      `world    ${inside ? world.in : world.board}, ${world.time}, ${world.season}, ${world.weather}${world.built ? ', built' : ''}`,
      `drawn    ${info.calls} calls, ${Math.round(info.tris / 1000)}k triangles, ${fps === null ? '' : `${fps} fps, `}${info.by}`,
    ]
    if (info.middle && shots.length === 1) lines.push(`middle   ${info.middle.what}, ${n1(info.middle.away)} away at ${n1(info.middle.at[0])},${n1(info.middle.at[2])} (y ${n1(info.middle.at[1])})${info.middle.away < 2 ? ': right in front of the camera' : ''}`)
    if (!still) lines.push('note     still changing when the picture was taken')
    return lines.join('\n')
  }

  async function run({ command, target, opts }) {
    const was = { ...world }
    there = false
    for (const k in world) if (opts[k] !== undefined) world[k] = opts[k]
    // (the story's own hour there, unless asked for another)
    if (opts.in === 'emsalo' && was.in !== 'emsalo') { world.time = opts.time ?? '0.652'; world.season = opts.season ?? 'autumn'; world.weather = opts.weather ?? 'partly' }
    // (the refinery is the first mission's, at night; --time day: as it is afterwards)
    if (opts.in === 'raffinaderi' && was.in !== 'raffinaderi') world.time = opts.time ?? 'night'
    // (a place is on the main map; asking for the other board means leaving it)
    if (opts.board && opts.in === undefined) world.in = 'map'
    if (world.in !== 'map') world.board = 'main'
    try {
      await open()
      if (was.board !== world.board) pose = null
      if (was.in !== world.in) lens = {}
      if (command === 'eval') {
        await conditions()
        // (the code may wait for things to happen: the game runs, drawn, until it is done)
        await go(true)
        const v = await page.evaluate(async src => {
          const AsyncFunction = (async () => {}).constructor, W = window.__world
          let f
          try { f = new AsyncFunction('W', 'THREE', `return (${src}\n)`) } catch { f = new AsyncFunction('W', 'THREE', src) }
          const v = await f(W, W.debug.THREE)
          return v === undefined ? 'undefined' : JSON.stringify(v, null, 1) ?? String(v)
        }, target ?? '')
        return v
      }
      if (command === 'find') {
        await conditions()
        await step(6, false)
        const list = findPlaces(world.in === 'map' ? [...boardPlaces(world.board), ...await things()] : SPOTS[world.in], target ?? ''), most = 80
        return [...list.slice(0, most).map(p => `${p.name}  ${n1(p.x)},${n1(p.z)}  ${p.what}`), ...(list.length > most ? [`and ${list.length - most} more`] : []), ...(list.length ? [] : ['nothing by that name'])].join('\n')
      }
      return await shoot({ target, opts })
    } catch (e) { if (!there) Object.assign(world, { board: was.board, in: was.in }); throw e }
    // (whatever happened, nothing is drawn until the next command)
    finally { if (page && !page.isClosed()) await hold().catch(() => {}) }
  }

  let queue = Promise.resolve()
  // (the socket's file is left to the next one to start: by now it may be that one's)
  const end = async () => { server.stop(); await browser?.close().catch(() => {}); await vite.close().catch(() => {}); process.exit(0) }
  const server = Bun.serve({
    unix: SOCK,
    idleTimeout: 0,
    async fetch(r) {
      const path = new URL(r.url).pathname
      if (path === '/version') return Response.json({ version: VERSION })
      if (path === '/stop') { setTimeout(end, 50); return Response.json({}) }
      const req = await r.json()
      last = Infinity
      // (one at a time: they share the camera)
      const job = queue.then(async () => {
        let text = '', error
        try { text = await run(req) } catch (e) { error = e.message.split('\n').slice(0, 6).join('\n') }
        const said = [...messages].map(([t, n]) => `console  ${n > 1 ? `(${n} times) ` : ''}${t}`)
        messages.clear()
        return { text: [text, ...said].filter(Boolean).join('\n'), error }
      })
      queue = job
      const out = await job
      last = Date.now()
      return Response.json(out)
    },
  })
  setInterval(() => { if (Date.now() - last > IDLE) end() }, 30e3)
  for (const s of ['SIGTERM', 'SIGINT']) process.on(s, end)
}
