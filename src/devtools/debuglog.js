// Debug mode's traffic log (Felsökningsläge, src/devtools/debug.js): ids and names for the junctions, and a record of congestion
// and jams that can be saved as a file (exportLog) with instructions for whoever reads it, a person or another agent.
// No DOM or three.js here, so it can be tested; world/index.js feeds it from vehicles.js and main.js saves the file.
import { settle, isStuck } from './debug.js'

// ---------- junction ids ----------
// Every node of the traffic graph (L.net.graph.nodes: where roads meet, a roundabout one node) gets an id, K1, K2, …,
// and a name from the roads that meet there ('r0×r2', 'Rondell r1/r9/r23'), with its kind: 'rondell', 'ljus' (traffic
// lights), 'korsning' (three or more arms) or 'möte' (two roads end to end). The ids follow the names in
// order, so the same network gives the same ids every time; a road built or bulldozed can shift them, which is why the
// log carries the names too. hasLights(node): is it a junction with traffic lights
const byRoad = (a, b) => {
  const [, pa = a, na = ''] = /^([a-z]+)(\d*)$/.exec(a) ?? [], [, pb = b, nb = ''] = /^([a-z]+)(\d*)$/.exec(b) ?? []
  return pa === pb ? (+na || 0) - (+nb || 0) : pa < pb ? -1 : 1
}
export function nameNodes(nodes, hasLights = () => false) {
  // (the ways in through a kerb, gateways.js, last, by names of their own: they shift no other's id)
  const ways = nodes.filter(n => n.way).map(node => ({ node, roads: node.m.map(m => m.id), kind: 'korsning', lights: false, name: node.way, id: node.way, x: Math.round(node.p[0]), z: Math.round(node.p[1]) }))
  const list = nodes.filter(n => !n.way).map(node => {
    const roads = [...new Set((node.m ?? []).map(m => m.id))].sort(byRoad)
    const lights = !!hasLights(node)
    // (its arms: a road that runs through is two, one that ends there one)
    const arms = (node.m ?? []).reduce((a, m) => a + (m.end == null ? 2 : 1), 0)
    const kind = node.ring ? 'rondell' : lights ? 'ljus' : arms >= 3 ? 'korsning' : 'möte'
    const name = node.ring ? `Rondell ${roads.join('/')}` : roads.join('×') || 'okänd'
    return { node, roads, kind, lights, name, x: Math.round(node.p[0]), z: Math.round(node.p[1]) }
  })
  list.sort((a, b) => a.name < b.name ? -1 : a.name > b.name ? 1 : a.x - b.x || a.z - b.z)
  const seen = new Map()
  list.forEach((n, i) => {
    n.id = `K${i + 1}`
    const k = seen.get(n.name) ?? 0
    seen.set(n.name, k + 1)
    if (k) n.name += ` #${k + 1}`
  })
  return list.concat(ways)
}
// the junction nearest (x, z) within r, or null
export function nearestNode(named, x, z, r = 30) {
  let best = null, bd = r
  for (const n of named) { const d = Math.hypot(n.node.p[0] - x, n.node.p[1] - z); if (d < bd) { bd = d; best = n } }
  return best
}

// ---------- the log ----------
// sample(t, dt, held): every so often (index.js: twice a second) with the vehicles held up right now, each
// { id, kind, why, node (a junction id or null), x, z, by (the id of what holds it up, or null) }. From that it keeps:
// The vehicles in a queue take the reason of the one at its head first (debug.js settle: a queue at a red light is the red
// light), and only a vehicle that is stuck counts as a jam (isStuck: in a ring of vehicles each waiting for the next for
// JAM_AFTER s, a deadlock; or held LONG_WAIT s whatever the reason)
// - per junction: vehicle-seconds held near it (held), of those stuck (stuck), the most held there at once (peak), how
//   many jams started there (jams), and the seconds by reason (reasons)
// - events: a jam starts once a vehicle is stuck (jam), and ends when it moves (jamEnd: with how long);
//   note(t, type, data) adds others ('ghost': one gave up waiting and drove through; 'boss': a big vehicle stalled took
//   the way)
// - samples: every SAMPLE_EVERY s, how many were held and for what
export const JAM_AFTER = 15, SAMPLE_EVERY = 10, MAX_EVENTS = 3000, MAX_SAMPLES = 2000
export function jamLog() {
  let open = new Map(), nodes = new Map(), events = [], samples = [], since = null, now = 0, nextSample = 0, heldNow = []
  const nodeOf = id => { if (!nodes.has(id)) nodes.set(id, { held: 0, stuck: 0, peak: 0, jams: 0, reasons: {} }); return nodes.get(id) }
  const push = e => { events.push(e); if (events.length > MAX_EVENTS) events.shift() }
  const r1 = v => Math.round(v * 10) / 10
  return {
    sample(t, dt, held) {
      since ??= t; now = t; held = settle(held); heldNow = held
      const at = new Map()
      for (const h of held) {
        const key = h.node ?? '-'
        const N = nodeOf(key)
        N.held += dt; N.reasons[h.why] = (N.reasons[h.why] ?? 0) + dt
        at.set(key, (at.get(key) ?? 0) + 1)
        let o = open.get(h.id)
        if (!o) { o = { t0: t, logged: false }; open.set(h.id, o) }
        Object.assign(o, h); o.loop = !!h.loop
        if (isStuck(h, t - o.t0, JAM_AFTER)) {
          N.stuck += dt
          if (!o.logged) {
            o.logged = true; N.jams++
            push({ t: r1(t), type: 'jam', id: h.id, kind: h.kind, why: h.why, node: h.node ?? null, x: Math.round(h.x), z: Math.round(h.z), by: h.by ?? null, ...(h.head ? { head: h.head, behind: h.behind } : {}), ...(h.loop ? { loop: true } : {}) })
          }
        }
      }
      for (const [k, n] of at) { const N = nodeOf(k); N.peak = Math.max(N.peak, n) }
      const still = new Set(held.map(h => h.id))
      for (const [id, o] of open) if (!still.has(id)) {
        if (o.logged) push({ t: r1(t), type: 'jamEnd', id, kind: o.kind, why: o.why, node: o.node ?? null, dur: r1(t - o.t0) })
        open.delete(id)
      }
      if (t >= nextSample) {
        nextSample = t + SAMPLE_EVERY
        const reasons = {}
        for (const h of held) reasons[h.why] = (reasons[h.why] ?? 0) + 1
        samples.push({ t: r1(t), held: held.length, reasons })
        if (samples.length > MAX_SAMPLES) samples.shift()
      }
    },
    note(t, type, data) { push({ t: r1(t), type, ...data }) },
    clear() { open = new Map(); nodes = new Map(); events = []; samples = []; since = null; nextSample = 0; heldNow = [] },
    // the junctions where most got stuck, then with the most held there, most first:
    // [{ node, stuck (s), held (s), peak, jams, reasons (s, most first) }]
    hotspots(n = 10) {
      return [...nodes].filter(([k]) => k !== '-').sort((a, b) => b[1].stuck - a[1].stuck || b[1].held - a[1].held).slice(0, n).map(([node, N]) => ({
        node, stuck: Math.round(N.stuck), held: Math.round(N.held), peak: N.peak, jams: N.jams,
        reasons: Object.fromEntries(Object.entries(N.reasons).sort((a, b) => b[1] - a[1]).map(([k, v]) => [k, Math.round(v)])),
      }))
    },
    // the vehicles held up longest right now: [{ id, kind, why, node, for (s), by }]
    longest(n = 5) {
      return [...open].map(([id, o]) => ({ id, kind: o.kind, why: o.why, node: o.node ?? null, for: r1(now - o.t0), by: o.by ?? null }))
        .sort((a, b) => b.for - a.for).slice(0, n)
    },
    // the vehicles held near junction node right now, longest first: [{ id, kind, why, for (s), stuck, by, head, loop }]
    heldAt(node) {
      return [...open].filter(([, o]) => o.node === node).map(([id, o]) => ({ id, kind: o.kind, why: o.why, for: r1(now - o.t0), stuck: isStuck(o, now - o.t0, JAM_AFTER), by: o.by ?? null, head: o.head ?? null, loop: !!o.loop }))
        .sort((a, b) => b.for - a.for)
    },
    // the vehicles stuck right now (isStuck): [{ id, by, head, node }]
    stuckNow() {
      return [...open].filter(([, o]) => isStuck(o, now - o.t0, JAM_AFTER)).map(([id, o]) => ({ id, by: o.by ?? null, head: o.head ?? null, node: o.node ?? null }))
    },
    get span() { return since == null ? 0 : r1(now - since) },
    get events() { return events },
    get samples() { return samples },
    get heldNow() { return heldNow },
  }
}

// ---------- the saved file ----------
// What is in it and how to use it, for whoever opens it (a person, or an agent asked to look into the traffic). Keep it
// in step with what exportLog writes.
export const LOG_README = [
  'Tjusterby Tycoon traffic debug log, saved from debug mode (Felsökningsläge).',
  'It holds only what is blocked, not the whole map: the junctions where something got stuck, and the one followed or looked at (details); the vehicles stuck when saved with what holds them up, those held at those junctions then, and the one followed; their routes, reasons and events. meta.stuckNow and meta.heldNow count all of them on the map.',
  'How it was made: run the dev server (bun run dev), open the game with ?dev and go out on the map, then in the pause menu (Esc) Utvecklarverktyg → Felsökningsläge → På. The log runs while debug mode is on; "Spara trafiklogg" in the same menu shows it to copy or download, "Nollställ trafikloggen" starts it again. From a script (Playwright) the same is window.__world.debugLog() on the dev server.',
  'Start with details: what the person who saved the log saw, in their own words (details.text, often in Swedish), the vehicle or junction they were following then (details.followed: a vehicle\'s id, why it waited, route, goal, junction and place; or a junction\'s id, name and the vehicles held there) and where the camera looked (details.camera, x y z). details.screenshot names the picture of the map saved with the log (a .jpg of the same name: the view as the person saw it, with the vehicles\' ids and the junctions\' K tags drawn in; ask for it if it did not come with the file). That is the problem to explain; the rest of the file is the evidence.',
  'Times (t, span) are seconds of the world clock since the log started. Positions (x, z) are world units on the board, as in src/world (land.js SITES, roads in the map data).',
  'Ids: junctions K1…Kn (junctions[]: name from the roads that meet, kind rondell/ljus/korsning/möte, position). The ids follow the names, so the same road network gives the same ids; if roads were built or bulldozed, match by name. Vehicles: TANK-n (tankers, Kullo åkeri), BUS-n, DUMP-n (dump trucks, Box Schakt), SOP-n (rubbish trucks), BIL-n (background cars), RAGG-n (raggare cars); n is the vehicle\'s place in its fleet, BIL-n in the car pool (a pool slot is reused by the next car). Routes: route ids in routes[] (TANK:snigel-1, BUS:Pellinge, BUS:Pellinge:hem, DUMP:hindhar, …) with their goal and roads; a car\'s route is its tour (TOUR-n), new each time it sets off.',
  'Why a vehicle is held (why): see reasons{} for the Swedish text of each code. Fleets (src/world/vehicles.js shuttle and roam, v.why): light, giveway, zone, ring, junction, merge, bend, ahead, path, busout, queue, tipq, home. Cars (updateCars, c.why): light, blockade, park, car (behind a car), mover (behind a truck or bus), j:<x> (at a junction: big, main, oncoming, right, box, ring, turn, merge). One queued behind another (car, mover, ahead, path) is logged with the reason of the vehicle at the head of its queue (src/devtools/debug.js settle), its own in behind and that vehicle in head: a car behind one at a red light is light. loop: the queue runs round in a ring, each waiting for the next (a deadlock).',
  'hotspots[]: the junctions in the file, by vehicle-seconds stuck near them (within 30 units; see events), then held, with the most held at once (peak), how many jams started there and the seconds by reason. "-" (not listed) is held away from any junction.',
  'events[]: jam (a vehicle stuck: in a loop for JAM_AFTER s, or held LONG_WAIT s whatever the reason, a parked car never; ordinary waits at red lights and junctions are not jams: who, why, where, held up by whom), jamEnd (it moved: how long it was held), ghost (one gave up waiting and drove through what held it: givesUp in vehicles.js), boss (a large vehicle stalled for STALL s took the way: stallStep). by is the id of what holds it up, when known.',
  'samples[]: the last ones, every SAMPLE_EVERY s, how many vehicles were held on the whole map and for which reasons. vehicles[]: the vehicles in the file (see above) when saved, with its state, reason, route, goal and next junction. longest[]: of those, the ones held longest when saved. events[] are those of the vehicles and junctions in the file, the last ones.',
  'Where to look in the code: right of way and yielding in vehicles.js (junctionYield, mergeYield, ringYield, junction(), stallStep, givesUp), the routes in infra.js (route, routes.*), the cars\' tours in traffic.js, junction ids in src/devtools/debuglog.js, the overlay in world/debugview.js. docs/architecture/traffic.md describes the traffic and docs/architecture/tools.md debug mode.',
  'A good first step: sort hotspots by held, read the jam events at the worst junction (why and by), follow one of those vehicles in debug mode (click it) and watch the reason and its way ahead.',
]
// the file: { readme, details, meta, reasons, junctions, routes, vehicles, hotspots, longest, events, samples }, only
// about what is blocked, not the whole map: the junctions where something got stuck (and those in focus: the one followed,
// the one the camera looks at), the vehicles stuck now with what holds them up (by, and the head of their queue), the
// ones held at those junctions now and the one followed; the routes, reasons and events of those, and the last samples
// details: what the person who saved it saw ({ text, followed, camera }: main.js asks before saving)
// focus: junction ids to keep whether or not anything got stuck there
export const LOG_EVENTS = 300, LOG_SAMPLES = 30
export function exportLog(log, { meta = {}, junctions = [], routes = [], vehicles = [], reasons = {}, details = null, focus = [] } = {}) {
  const hot = log.hotspots(Infinity), stuck = log.stuckNow()
  const nodes = new Set([...hot.filter(h => h.stuck > 0).map(h => h.node), ...focus, ...stuck.map(h => h.node)].filter(Boolean))
  const ids = new Set(stuck.flatMap(h => [h.id, h.by, h.head]).filter(Boolean))
  if (details?.followed?.id) ids.add(details.followed.id)
  // (the vehicles held at those junctions now)
  for (const h of log.heldNow) if (h.node && nodes.has(h.node)) ids.add(h.id)
  const vs = vehicles.filter(v => ids.has(v.id))
  for (const v of vs) if (v.junction && stuck.some(h => h.id === v.id)) nodes.add(v.junction)
  const evs = log.events.filter(e => ids.has(e.id) || (e.node && nodes.has(e.node))).slice(-LOG_EVENTS)
  const used = new Set([...vs.map(v => v.why), ...evs.map(e => e.why), ...evs.map(e => e.behind), ...hot.filter(h => nodes.has(h.node)).flatMap(h => Object.keys(h.reasons))].filter(Boolean))
  return {
    readme: LOG_README,
    details,
    meta: { ...meta, span: log.span, jamAfter: JAM_AFTER, sampleEvery: SAMPLE_EVERY, stuckNow: stuck.length, heldNow: log.heldNow.length },
    reasons: Object.fromEntries(Object.entries(reasons).filter(([k]) => used.has(k))),
    junctions: junctions.filter(j => nodes.has(j.id)).map(({ id, name, kind, x, z, roads }) => ({ id, name, kind, x, z, roads })),
    routes: routes.filter(r => vs.some(v => v.route === r.id || v.route?.startsWith(r.id + ':'))),
    vehicles: vs,
    hotspots: hot.filter(h => nodes.has(h.node)),
    longest: log.longest(10).filter(l => ids.has(l.id)),
    events: evs,
    samples: log.samples.slice(-LOG_SAMPLES),
  }
}
