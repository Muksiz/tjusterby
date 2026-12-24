// Traffic score card (issue #190): the main map's traffic, seeded and fast-forwarded, not drawn, so a change to how
// the traffic drives can be measured instead of judged by eye. Needs the dev server (bun run dev) and Playwright with
// a Chromium (not a dependency of the game: npx playwright install chromium, or one already on the machine).
//   node scripts/trafficbench.cjs [seeds=1,2,3] [stress=1] [secs=300] [port=5173]
// Per seed, after a minute's warm-up, sampled each second: the cars' and fleets' mean speed, the share of vehicle
// time held up (not at red lights, which counts apart), the vehicles held over 30 s, the share of car time on small
// streets, the ghost and boss events (vehicles.js: waits broken by force), and why and where they were held most
// (the junction ahead, its graph id), and why at the five worst junctions.
const { chromium } = require('playwright')
const [seedsArg = '1,2,3', stress = '1', secs = '300', port = '5173'] = process.argv.slice(2)
const seeds = seedsArg.split(',').map(Number)
;(async () => {
  const b = await chromium.launch()
  const all = []
  for (const seed of seeds) {
    const p = await b.newPage({ viewport: { width: 320, height: 240 } })
    const errs = []; p.on('pageerror', e => errs.push(e.message))
    await p.addInitScript(([seed, stress]) => {
      let a = seed * 2654435761 >>> 0
      Math.random = () => { a = (a + 0x6D2B79F5) >>> 0; let t = a; t = Math.imul(t ^ t >>> 15, t | 1); t ^= t + Math.imul(t ^ t >>> 7, t | 61); return ((t ^ t >>> 14) >>> 0) / 4294967296 }
      window.__startPaused = true
      localStorage.setItem('tjusterby-3d-prefs', JSON.stringify({ debug: true, debugStress: +stress, quality: 'low' }))
    }, [seed, stress])
    await p.goto(`http://localhost:${port}/map.html?dev`)
    await p.waitForFunction(() => window.__world?.debugLights, null, { timeout: 180000 })
    const r = await p.evaluate(secs => {
      const W = __world; W.noRender = true; W.paused = true
      const V = W.debugVehicles()
      W.debugStep(60)
      V.debugLog(true); V.debugEvents()
      const out = { samples: 0, move: { bil: 0, fleet: 0 }, n: { bil: 0, fleet: 0 }, held: {}, heldAt: {}, whyAt: {}, light: 0, long: 0, ev: {} }
      const longIds = new Set(), last = new Map()
      const Wy = W.debug.ways, { L } = W.debugRoads(), N = L.net.N, small = new Set(['unclassified', 'residential', 'service', 'track', 'living_street'])
      const cls = {}; for (const r of L.roads) { const c = r.segs.map(id => N.segs[id]?.cls).filter(Boolean); cls[r.id] = c.length && c.every(x => small.has(x)) ? 'small' : r.kind === 'e18' || c.length ? 'main' : 'small' }
      out.small = 0; out.carN = 0
      for (let t = 0; t < secs; t++) {
        W.debugStep(1)
        for (const i of V.debugList(true)) {
          const k = i.kind === 'bil' ? 'bil' : 'fleet'
          if (i.state === 'parked' || ['load', 'unload', 'dwell', 'tip', 'site', 'stop'].includes(i.state)) continue
          let sp = i.speed
          if (sp == null) { const q = last.get(i.id); sp = q ? Math.hypot(i.x - q[0], i.z - q[1]) : 0 }
          last.set(i.id, [i.x, i.z])
          out.n[k]++; out.move[k] += Math.min(sp, 40)
          if (k === 'bil' && t % 5 === 0) { const q = Wy.snap(i.x, i.z); if (q && q.d < 4) { out.carN++; if (cls[q.id] === 'small') out.small++ } }
          if (i.state === 'held' || (i.why && i.state === 'moving' && sp < .5)) {
            if (i.why === 'light') { out.light++; continue }
            const w = i.why || '?'; out.held[w] = (out.held[w] || 0) + 1
            const j = typeof i.next === 'object' && i.next ? i.next.nid : (i.next || '-'); out.heldAt[j] = (out.heldAt[j] || 0) + 1; const wa = out.whyAt[j] ??= {}; wa[w] = (wa[w] || 0) + 1
            if (i.wt > 30) longIds.add(i.id)
          }
        }
        for (const [type] of V.debugEvents()) out.ev[type] = (out.ev[type] || 0) + 1
      }
      out.long = longIds.size; out.cars = V.debugList(true).length
      return out
    }, +secs)
    r.errs = errs.length
    all.push(r)
    await p.close()
  }
  await b.close()
  const fmt = (o, n = 8) => Object.entries(o).sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, v]) => `${k}:${v}`).join(' ')
  for (const [i, r] of all.entries()) {
    const heldTot = Object.values(r.held).reduce((a, b) => a + b, 0)
    console.log(`seed ${seeds[i]}: car speed ${(r.move.bil / r.n.bil).toFixed(2)}  fleet speed ${(r.move.fleet / r.n.fleet).toFixed(2)}  held ${(100 * heldTot / (r.n.bil + r.n.fleet)).toFixed(1)}%  at lights ${(100 * r.light / (r.n.bil + r.n.fleet)).toFixed(1)}%  stuck>30s ${r.long}  vehicles ${r.cars}  cars on small streets ${(100 * r.small / r.carN).toFixed(1)}%  events ${fmt(r.ev)}  errors ${r.errs}`)
    console.log(`   why: ${fmt(r.held)}`)
    console.log(`   where: ${fmt(r.heldAt, 10)}`)
    for (const [j] of Object.entries(r.heldAt).filter(([j]) => j !== '-').sort((a, b) => b[1] - a[1]).slice(0, 5)) console.log(`     ${j}: ${fmt(r.whyAt[j], 5)}`)
  }
})()
