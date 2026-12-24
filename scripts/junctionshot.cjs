// Pictures of a junction (or any place) in the game as it draws it, for checking road work by eye. Needs the dev
// server (bun run dev) and Playwright with a Chromium (not a dependency of the game; CHROMIUM=<path> for another).
//   node scripts/junctionshot.cjs <K66|n155|x,z> [--r 30] [--tilt 0] [--out shots] [--port 5173] [--phone]
// Two pictures of the same frame, in summer daylight:
//   <name>.png        clean: the map only, no panels or labels (for people)
//   <name>-debug.png  the junction plot (world/junctionplot.js: asphalt edges, kerb corners, tight ones magenta, the
//                     shoulders, K and node ids) drawn through the game's camera over the same picture, so where the
//                     drawn road strays from its shape shows
// It sets the camera itself (world.shotAt: straight over the place, north up, R units each way across the shorter
// side; --tilt degrees from straight down for a slanted view), turns off following, flights and auto-follow so
// nothing takes the view, and only saves once frames have been drawn since (world.drawn: never a picture left from
// before), two pictures a second apart nearly match (the ground and trees loaded; the traffic moves a little) and the
// place is in the middle of the picture (world.shotCheck). It fails, saving nothing, if either never holds.
const { chromium, devices } = require('playwright')
const fs = require('node:fs')
const path = require('node:path')

const args = process.argv.slice(2)
const opt = (k, d) => { const i = args.indexOf(`--${k}`); return i < 0 ? d : args[i + 1] }
const target = args.find((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'))
if (!target) { console.error('usage: node scripts/junctionshot.cjs <K66|n155|x,z> [--r 30] [--tilt 0] [--out shots] [--port 5173] [--phone]'); process.exit(1) }
const R = +opt('r', 30), tilt = +opt('tilt', 0), out = opt('out', 'shots'), port = opt('port', '5173'), phone = args.includes('--phone')

;(async () => {
  // (CHROMIUM=<path>: a browser other than the one this Playwright version downloads)
  const b = await chromium.launch({ executablePath: process.env.CHROMIUM || undefined, args: ['--use-gl=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'] })
  const ctx = await b.newContext(phone ? { ...devices['Pixel 7'] } : { viewport: { width: 1200, height: 900 }, deviceScaleFactor: 2 })
  const p = await ctx.newPage()
  const errs = []; p.on('pageerror', e => errs.push(e.message))
  await p.addInitScript(() => {
    localStorage.setItem('tjusterby-3d-prefs', JSON.stringify({ debug: false, autoFollow: false, quality: 'high', renderer: 'webgl' }))
  })
  await p.goto(`http://localhost:${port}/map.html?dev`)
  await p.waitForFunction(() => window.__world?.shotAt && document.querySelector('#loader')?.hidden, null, { timeout: 240000 })
  // (the map only: every panel, chip and label hidden)
  await p.addStyleTag({ content: 'body>*:not(main):not(#shotov),main>*:not(.mapbox),.mapbox>*:not(canvas:not(.loadbg)){display:none!important}' })
  const place = await p.evaluate(t => {
    const W = __world
    const list = W.junctionList()
    const j = /^k\d+$/i.test(t) ? list.find(r => r.kid.toLowerCase() === t.toLowerCase()) : list.find(r => r.nid === t)
    const nd = j && W.debugRoads().L.net.N.nodes[j.nid]
    if (nd) return { x: nd.x, z: nd.z, nid: j.nid, name: `${j.kid}-${j.nid}`, title: `${j.kid} ${j.name}` }
    const m = /^(-?[\d.]+),(-?[\d.]+)$/.exec(t)
    return m ? { x: +m[1], z: +m[2], nid: null, name: `at-${Math.round(m[1])}-${Math.round(m[2])}`, title: t } : null
  }, target)
  if (!place) { console.error(`no junction or place ${target}`); await b.close(); process.exit(1) }
  await p.evaluate(() => __world.setWeather('clear'))
  const drawn0 = await p.evaluate(([x, z, R, tilt]) => { __world.shotAt(x, z, R, tilt * Math.PI / 180); return __world.drawn }, [place.x, place.z, R, tilt])

  // wait for two matching frames a second apart (a mean colour difference under 1.5 of 255)
  const canvas = p.locator('#mapbox > canvas:not(.loadbg)')
  const diff = (a, c) => p.evaluate(async ([a, c]) => {
    const px = async s => { const im = new Image(); im.src = 'data:image/png;base64,' + s; await im.decode(); const cv = new OffscreenCanvas(160, 120), g = cv.getContext('2d'); g.drawImage(im, 0, 0, 160, 120); return g.getImageData(0, 0, 160, 120).data }
    const [A, C] = [await px(a), await px(c)]
    let d = 0
    for (let i = 0; i < A.length; i += 4) d += Math.abs(A[i] - C[i]) + Math.abs(A[i + 1] - C[i + 1]) + Math.abs(A[i + 2] - C[i + 2])
    return d / (A.length / 4 * 3)
  }, [a.toString('base64'), c.toString('base64')])
  let shot = await canvas.screenshot({ timeout: 90000 }), still = false, d = 0
  for (let k = 0; k < 40 && !still; k++) {
    await p.waitForTimeout(1000)
    const next = await canvas.screenshot({ timeout: 90000 })
    d = await diff(shot, next)
    still = d < 1.5
    shot = next
  }
  const check = await p.evaluate(([x, z]) => __world.shotCheck(x, z), [place.x, place.z])
  const off = Math.hypot(...check.at)
  const fail = [check.drawn < drawn0 + 30 && `only ${check.drawn - drawn0} frames drawn since the camera moved`, !still && `the picture never settled (last change ${d.toFixed(2)})`, off > .05 && `the place is ${off.toFixed(2)} off the middle`,
    check.following && 'something is followed', check.flying && 'the camera is flying', check.cine && 'a film is playing', check.where !== 'main' && `on ${check.where}`].filter(Boolean)
  if (fail.length) { console.error(`${place.title}: not saved: ${fail.join('; ')}`); await b.close(); process.exit(1) }

  fs.mkdirSync(out, { recursive: true })
  const clean = path.join(out, `${place.name}.png`), dbg = path.join(out, `${place.name}-debug.png`)
  fs.writeFileSync(clean, shot)
  if (place.nid) {
    const box = await canvas.boundingBox()
    await p.evaluate(([nid, R, w, h, title]) => {
      const o = document.createElement('div')
      o.id = 'shotov'
      o.style.cssText = `position:fixed;left:0;top:0;width:${w}px;height:${h}px;z-index:99;pointer-events:none;opacity:.85`
      o.innerHTML = __world.shotOverlay(nid, R, w, h) + `<div style="position:absolute;left:8px;top:8px;padding:3px 7px;background:#fffd;color:#000;font:13px sans-serif">${title}</div>`
      document.body.append(o)
    }, [place.nid, R, box.width, box.height, place.title])
    await p.screenshot({ path: dbg, timeout: 90000 })
  }
  console.log(`${place.title}: ${clean}${place.nid ? ` and ${dbg}` : ''} (settled, ${off.toFixed(3)} off the middle)`)
  if (errs.length) console.log('page errors:\n' + errs.slice(0, 3).join('\n'))
  await b.close()
})()
