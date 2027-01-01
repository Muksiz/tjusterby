// Debug mode (Felsökningsläge): a switch in the settings that exists only in developer mode. It puts every vehicle the
// map can hold on it (debugFleet), draws the roads and the fleets' routes, marks each vehicle that is held up with the
// colour of why (REASONS), and for the vehicle followed (a click on it, a background car too) its way ahead, its goal and
// what it is doing, in a readout in the corner (debugLines) that can be folded away.
// No DOM or three.js here, so it can be tested; main.js draws the readout and world/index.js, debugview.js the map's part.
import { STRESS_MAX } from '../tycoon/caps.js'
import { things } from '../tycoon/placed.js' // (its settle, for a copy)
import { PROJECTS } from '../tycoon/game.js'
import { DC_SPOTS } from '../world/land.js'
import { KMH } from '../world/speeds.js'

// the most Kreppelby towers and data centres there are (game.js, world/land.js DC_SPOTS)
const KREP_MAX = PROJECTS.filter(p => p.krep).length, DC_MAX = DC_SPOTS.length

// debug mode is on when the player switched it on (prefs.debug) and the game runs in developer mode
export const debugOn = (dev, prefs) => Boolean(dev && prefs?.debug)

// every vehicle there is, as many as the map holds (each fleet has its own cap, caps.js MAP_CAP, times the stress test's
// factor, stressOf; world/vehicles.js keeps the count down to it), and what they need on the map: the depot, Box Schakt, the bus stops and the railway. Only what is
// drawn changes: the game itself (the save, the income) does not
export const MANY = 99
// the stress test's factor (prefs.debugStress): 1 (normal play's caps, caps.js MAP_CAP) to STRESS_MAX
export const stressOf = prefs => Math.min(STRESS_MAX, Math.max(1, Math.round(+prefs?.debugStress || 1)))
// (and every building the board has a place for, bought: the depot, Box Schakt, Biltema, the crusher, the power line,
// the dam, the rink, the baths, the station, Kreppelby's towers and HQ, every data centre... Not the airport, the
// flood or the blockade: they close roads and the debug mode is for watching the traffic on them. animate: false,
// so switching it on does not fly the camera round each of them)
export function debugFleet(G) {
  // (what the player has put down stands where it does, and the rest at the game's own spots: placed.js)
  const T = { things: [...G.things ?? []], thingN: 1e6, own: { dc: Math.max(G.dc || 0, DC_MAX) }, done: { p_hockey: 1, p_benkku: 1, p_hk: 1, p_krep1: 1, p_krep2: 1, p_krep3: 1, p_krep4: 1 } }
  return {
    ...G, things: things(T), schakt: true,
    traktor: MANY, lastbil: MANY, dumper: MANY, buss: MANY, tag: MANY, grav: Math.max(G.grav || 0, 1),
    depot: true, busStops: true, rail: true, freight: 2, dumpMode: 'work',
    biltema: true, kross: true, strom: true, damm: true, haxPaved: true, station: true, rink: true, swim: true,
    krepSt: true, hq: true, krep: Math.max(G.krep || 0, KREP_MAX), dc: Math.max(G.dc || 0, DC_MAX),
    benkku: G.benkku ?? 'up', gupi: G.gupi ?? 'mast', animate: false,
    lovisa: { ...G.lovisa, sopbil: MANY, karn: true, sophamn: true },
  }
}

// why a vehicle is held up (vehicles.js: v.why for the player's fleets, c.why for the background cars), in Swedish, and
// the colour of its mark on the map by kind: red lights, giving way, queueing, the blockade, parked
export const REASONS = {
  light: ['Rött ljus', 'light'],
  giveway: ['Lämnar företräde vid utfarten', 'yield'],
  zone: ['Väntar på att platsen blir ledig', 'queue'],
  ring: ['Lämnar företräde i rondellen', 'yield'],
  junction: ['Lämnar företräde i korsningen', 'yield'],
  merge: ['Väntar på lucka på E18', 'yield'],
  bend: ['Väntar på mötande i en snäv kurva', 'yield'],
  ahead: ['I kö bakom ett fordon', 'queue'],
  path: ['Något står i vägen', 'queue'],
  box: ['Ingen plats efter korsningen', 'queue'],
  busout: ['Väntar på lucka från hållplatsen', 'yield'],
  queue: ['Väntar på sin tur', 'queue'],
  tipq: ['I kö till tippen', 'queue'],
  home: ['Väntar på lastplatsen', 'queue'],
  blockade: ['Blockaden', 'block'],
  park: ['Parkerad', 'park'],
  car: ['I kö bakom en bil', 'queue'],
  mover: ['I kö bakom en lastbil eller buss', 'queue'],
  'j:big': ['Väntar på ett stort fordon i korsningen', 'yield'],
  'j:main': ['Väjer för huvudleden', 'yield'],
  'j:oncoming': ['Väjer för mötande', 'yield'],
  'j:right': ['Högerregeln', 'yield'],
  'j:box': ['Korsningen är full', 'queue'],
  'j:ring': ['Lämnar företräde i rondellen', 'yield'],
  'j:exit': ['Ingen plats efter rondellen', 'queue'],
  'j:turn': ['Väntar på sin tur i korsningen', 'yield'],
  'j:merge': ['Väntar på lucka på E18', 'yield'],
  loop: ['Låst: kön går runt i en ring', 'stuck'],
}
export const REASON_COLORS = { light: 0xff3b30, yield: 0xffcc00, queue: 0x3a8dff, block: 0xb04dff, park: 0x8e8e93, stuck: 0xff2bd6 }
// One held behind another (FOLLOW) is in that one's queue: it takes the reason of the vehicle at the head of the queue
// (settle), so a queue at a red light reads as the red light and a queue behind a bus giving way as giving way. Every
// other reason is an ordinary wait. A wait is a problem (stuck) only when the queue runs round in a ring (each held by
// the next: a deadlock), or when it lasts far longer than any ordinary wait should (LONG_WAIT s)
export const FOLLOW = new Set(['car', 'mover', 'ahead', 'path'])
export const LONG_WAIT = 75
// list: [{ id, why, by (the id of what holds it up), … }] -> the same, those in a queue with why from its head (and
// behind: their own reason, head: the head's id), those in a ring with loop: true
export function settle(list) {
  const byId = new Map(list.map(h => [h.id, h]))
  return list.map(h => {
    if (!FOLLOW.has(h.why)) return h
    let cur = h
    const seen = new Set([h.id])
    while (FOLLOW.has(cur.why) && cur.by != null) {
      if (seen.has(cur.by)) return { ...h, loop: true }
      const next = byId.get(cur.by)
      if (!next) break
      seen.add(next.id); cur = next
    }
    return cur === h || FOLLOW.has(cur.why) ? h : { ...h, why: cur.why, behind: h.why, head: cur.id }
  })
}
// vehicles.debugHeld's rows ([x, y, z, why, id, by]) settled: [x, y, z, why, id, by, loop]
export const settleRows = rows => settle(rows.map(([x, y, z, why, id, by]) => ({ x, y, z, why, id, by })))
  .map(h => [h.x, h.y, h.z, h.loop ? 'loop' : h.why, h.id, h.by, !!h.loop])
// is a vehicle held for (s) like this stuck: in a ring for JAM_AFTER s, or held LONG_WAIT s whatever the reason, but a
// parked car is never stuck (one queued behind a car parking can be)
export const isStuck = (h, held, jamAfter = 15) => h.why === 'park' && !h.behind ? false : held >= (h.loop ? jamAfter : LONG_WAIT)

export const reasonText = code => REASONS[code]?.[0] ?? (code ? `Väntar (${code})` : null)
export const reasonColor = code => REASON_COLORS[REASONS[code]?.[1]] ?? 0xffffff

// what a vehicle is doing when it is not held up (debugInfo's state)
export const STATES = {
  moving: 'Kör', held: 'Står', parked: 'Parkerad', stuck: 'Fast', turn: 'Vänder', unload: 'Lossar', stop: 'Står vid hållplatsen',
  dwell: 'Väntar på avgång', tip: 'Tippar', site: 'Lastas på bygget', load: 'Lastas',
}

// a fleet's held count is how many of it have stood or crawled for more than HELD s
export const HELD = 10

// the readout's lines: the frame rate, the cars, each fleet on the road (fleets with none left out), the reasons
// vehicles are held up for right now (st.held: code -> how many), and the vehicle followed (sel: world.debugInfo)
export function debugLines(st, sel = null) {
  if (!st) return []
  const gpu = st.backend === 'webgpu' ? ' · WebGPU' : st.backend === 'webgl2' ? ' · WebGL 2' : ''
  const lines = [`${st.fps ?? 0} fps${gpu}`, `Bilar: ${st.cars ?? 0}`]
  for (const [name, f] of Object.entries(st.fleets ?? {})) {
    if (!f?.n) continue
    lines.push(`${name}: ${f.n}${f.held ? ` (${f.held} står)` : ''}`)
  }
  const held = Object.entries(st.held ?? {}).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])
  if (held.length) {
    lines.push('', 'Väntar:')
    for (const [code, n] of held) lines.push(`  ${n} × ${reasonText(code)}`)
  }
  // (the junctions with the most waiting near them since the log started: st.hot, from src/devtools/debuglog.js hotspots)
  // (only where something got stuck: an ordinary queue at a red light is no problem)
  const hot = (st.hot ?? []).filter(h => h.stuck > 0)
  if (hot.length) {
    lines.push('', `Fastnat (${Math.round(st.span ?? 0)} s logg):`)
    for (const h of hot) lines.push(`  ${h.node} ${h.name}: ${h.stuck} s${h.jams ? `, ${h.jams} gånger` : ''}`)
  }
  lines.push('', ...selLines(sel))
  return lines
}

// the vehicle followed: what it is, what it does and why, where it is going and by which roads
// a junction followed (sel.cross: world index.js): its id and name, its lights, and who waits there, longest first
export const CROSS_ROWS = 8
const CROSS_KIND = { rondell: 'rondell', ljus: 'trafikljus', korsning: 'korsning', möte: 'vägmöte' }
function crossLines(sel) {
  const lines = [`${sel.id} · ${sel.name}${CROSS_KIND[sel.kind] ? ` (${CROSS_KIND[sel.kind]})` : ''}`]
  if (sel.lights) lines.push(`  Ljus: ${sel.lights}`)
  const held = sel.held ?? [], stuck = held.filter(h => h.stuck).length
  lines.push(held.length ? `  Väntar här: ${held.length}${stuck ? `, fast: ${stuck}` : ''}` : '  Ingen väntar här')
  for (const h of held.slice(0, CROSS_ROWS)) lines.push(`  ${h.stuck ? '!' : '·'} ${h.id}: ${h.loop ? REASONS.loop[0] : reasonText(h.why)} (${Math.round(h.for)} s)${h.by ? `, bakom ${h.by}` : ''}`)
  if (held.length > CROSS_ROWS) lines.push(`  … och ${held.length - CROSS_ROWS} till`)
  return lines
}
// a speed in the map's units a second as whole km/h (speeds.js KMH)
export const kmhOf = v => Math.round((v || 0) / KMH)
// a vehicle's tag on the map, zoomed in (debugmode.js drawTags): its id, and its speed while it has one
export const tagText = i => i.speed > .5 ? `${i.id} · ${kmhOf(i.speed)}` : i.id
export function selLines(sel) {
  if (!sel) return ['Klicka på ett fordon eller en korsning (K-märket) för att följa den']
  if (sel.cross) return crossLines(sel)
  const lines = [`${sel.name ?? sel.kind ?? 'Fordon'}${sel.id && sel.id !== sel.kind ? ` · ${sel.id}` : ''}`]
  let doing = sel.why ? reasonText(sel.why) : STATES[sel.state] ?? sel.state ?? ''
  if (sel.why && sel.wt >= 1) doing += ` (${Math.round(sel.wt)} s)`
  if (sel.boss) doing += ', tar sig fram'
  if (sel.ghost) doing += ', kör igenom'
  if (doing) lines.push(`  ${doing}`)
  if (sel.speed != null) lines.push(`  ${kmhOf(sel.speed)} km/h`)
  if (sel.goal) lines.push(`  Mål: ${sel.goal}`)
  if (sel.route) lines.push(`  Rutt: ${sel.route}`)
  if (sel.junction) lines.push(`  Korsning: ${sel.junction}`)
  if (sel.by) lines.push(`  Står bakom: ${sel.by}${sel.head && sel.head !== sel.by ? `, kön börjar vid ${sel.head}` : ''}`)
  if (sel.loop) lines.push('  Låst: kön går runt i en ring')
  if (sel.roads?.length) lines.push(`  Väg: ${sel.roads.join(' → ')}`)
  return lines
}
