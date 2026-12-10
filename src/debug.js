// Debug mode (Felsökningsläge): a switch in the settings that exists only in developer mode. It puts every vehicle the
// map can hold on it (debugFleet), draws the roads and the fleets' routes, marks each vehicle that is held up with the
// colour of why (REASONS), and for the vehicle followed (a click on it, a background car too) its way ahead, its goal and
// what it is doing, in a readout in the corner (debugLines) that can be folded away.
// No DOM or three.js here, so it can be tested; main.js draws the readout and world/index.js, debugview.js the map's part.
import { STRESS_MAX } from './caps.js'

// debug mode is on when the player switched it on (prefs.debug) and the game runs in developer mode
export const debugOn = (dev, prefs) => Boolean(dev && prefs?.debug)

// every vehicle there is, as many as the map holds (each fleet has its own cap, caps.js MAP_CAP, times the stress test's
// factor, stressOf; world/vehicles.js keeps the count down to it), and what they need on the map: the depot, Box Schakt, the bus stops and the railway. Only what is
// drawn changes: the game itself (the save, the income) does not
export const MANY = 99
// the stress test's factor (prefs.debugStress): 1 (normal play's caps, caps.js MAP_CAP) to STRESS_MAX
export const stressOf = prefs => Math.min(STRESS_MAX, Math.max(1, Math.round(+prefs?.debugStress || 1)))
export function debugFleet(G) {
  return {
    ...G,
    traktor: MANY, lastbil: MANY, dumper: MANY, buss: MANY, tag: MANY, grav: Math.max(G.grav || 0, 1),
    depot: true, busStops: true, rail: true, freight: 2, dumpMode: 'work',
    lovisa: { ...G.lovisa, sopbil: MANY },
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
  'j:turn': ['Väntar på sin tur i korsningen', 'yield'],
}
export const REASON_COLORS = { light: 0xff3b30, yield: 0xffcc00, queue: 0x3a8dff, block: 0xb04dff, park: 0x8e8e93 }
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
  const lines = [`${st.fps ?? 0} fps`, `Bilar: ${st.cars ?? 0}`]
  for (const [name, f] of Object.entries(st.fleets ?? {})) {
    if (!f?.n) continue
    lines.push(`${name}: ${f.n}${f.held ? ` (${f.held} står)` : ''}`)
  }
  const held = Object.entries(st.held ?? {}).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1])
  if (held.length) {
    lines.push('', 'Väntar:')
    for (const [code, n] of held) lines.push(`  ${n} × ${reasonText(code)}`)
  }
  // (the junctions with the most waiting near them since the log started: st.hot, from src/debuglog.js hotspots)
  const hot = (st.hot ?? []).filter(h => h.held > 0)
  if (hot.length) {
    lines.push('', `Värst köat (${Math.round(st.span ?? 0)} s logg):`)
    for (const h of hot) lines.push(`  ${h.node} ${h.name}: ${h.held} s${h.jams ? `, ${h.jams} köer` : ''}`)
  }
  lines.push('', ...selLines(sel))
  return lines
}

// the vehicle followed: what it is, what it does and why, where it is going and by which roads
export function selLines(sel) {
  if (!sel) return ['Klicka på ett fordon för att följa det']
  const lines = [`${sel.name ?? sel.kind ?? 'Fordon'}${sel.id && sel.id !== sel.kind ? ` · ${sel.id}` : ''}`]
  let doing = sel.why ? reasonText(sel.why) : STATES[sel.state] ?? sel.state ?? ''
  if (sel.why && sel.wt >= 1) doing += ` (${Math.round(sel.wt)} s)`
  if (sel.boss) doing += ', tar sig fram'
  if (sel.ghost) doing += ', kör igenom'
  if (doing) lines.push(`  ${doing}`)
  if (sel.speed != null) lines.push(`  ${Math.round(sel.speed * 3.6)} km/h`)
  if (sel.goal) lines.push(`  Mål: ${sel.goal}`)
  if (sel.route) lines.push(`  Rutt: ${sel.route}`)
  if (sel.junction) lines.push(`  Korsning: ${sel.junction}`)
  if (sel.by) lines.push(`  Står bakom: ${sel.by}`)
  if (sel.roads?.length) lines.push(`  Väg: ${sel.roads.join(' → ')}`)
  return lines
}
