// Takes the map check's text (Kopiera till Claude, src/devtools/mapcheck.js) into the map editor's file:
//   bun scripts/takeedits.js text.json [draft]
// (draft: made on the map with the new Borgå on, citydraft.js, as the game shows it: its edits go, as they are but the small
// roads' points thinned, into src/world/cityedits.json)
// Its road edits go last in src/world/mapedits.json as they are. Its house and small-road edits, often many to one
// house or road, become one each: how it ended up. The text's stamp goes in src/world/taken.json, so the browser it was
// made in drops the same edits (src/world/taken.js). Prints the marked problems, which are left to do by hand.
import { readFileSync, writeFileSync } from 'node:fs'
import { editLanes, editsOf, houseNear } from '../src/world/mapedit.js'
import { NEW_HOUSES } from '../src/world/buildingedit.js'
import { laneList, KINDS } from '../src/world/lanes.js'
import { nearestOn } from '../src/world/roadgraph.js'
import { stampOf } from '../src/world/taken.js'

const ROOT = new URL('..', import.meta.url).pathname, FILE = ROOT + 'src/world/mapedits.json', TAKEN = ROOT + 'src/world/taken.json'
const read = f => JSON.parse(readFileSync(f, 'utf8'))
const text = read(process.argv[2]), table = read(FILE), taken = read(TAKEN), stamp = stampOf(text)
if (taken.some(t => t.sum === stamp.sum)) throw new Error('That text is in the file already.')
const E = editsOf('main', text.ändringar), meta = read(ROOT + 'public/map/main/meta.json')

// (a line without the points that change it by less than TOL)
const TOL = .04
const thin = P => {
  const keep = new Set([0, P.length - 1])
  const cut = (a, b) => {
    let worst = TOL, k = -1
    for (let i = a + 1; i < b; i++) { const d = nearestOn([P[a], P[b]], P[i]).d; if (d > worst) { worst = d; k = i } }
    if (k > 0) { keep.add(k); cut(a, k); cut(k, b) }
  }
  cut(0, P.length - 1)
  return P.filter((_, i) => keep.has(i)).map(p => p.map(v => Math.round(v * 100) / 100))
}
if (process.argv[3] === 'draft') {
  for (const e of E.lanes) if (e.pts) e.pts = thin(e.pts)
  const D = ROOT + 'src/world/cityedits.json', have = editsOf('main', read(D)), line = l => l.map(e => '      ' + JSON.stringify(e)).join(',\n')
  writeFileSync(D, `{\n  "main": {\n${['roads', 'houses', 'lanes'].map(k => `    "${k}": [\n${line([...have[k], ...E[k]])}\n    ]`).join(',\n')}\n  }\n}\n`)
  writeFileSync(TAKEN, JSON.stringify([...taken, stamp], null, 1) + '\n')
  console.log(`draft: roads ${E.roads.length}, houses ${E.houses.length}, small roads ${E.lanes.length}`)
  for (const p of text.problem ?? []) console.log(`${p.nr} ${p.ruta} ${p.vid?.street ?? ''} ${JSON.stringify(p.punkter[0])}: ${p.text.trim()}`)
  process.exit()
}

// the houses: each one's first place, and where it ended; a one-off by its id, a new house as the edit that made it
const houses = []
{
  const at = []
  for (const e of E.houses) {
    if (e.add) { at.push({ x: e.at[0], z: e.at[1], old: !!NEW_HOUSES[e.add]?.old }); houses.push({ ...e }); continue }
    let i = e.id ? houses.findIndex(h => h.id === e.id) : houseNear(at.map(o => o && !!o.old === !!e.old ? o : { x: NaN, z: NaN }), e.at)
    if (i < 0) { i = at.length; at.push(e.id ? null : { x: e.at[0], z: e.at[1], old: !!e.old }); houses.push(e.id ? { id: e.id } : { at: e.at, ...(e.old && { old: true }) }) }
    const h = houses[i], old = at[i]?.old
    if (e.gone) { houses[i] = h.add ? null : h.id ? { id: h.id, gone: true } : { at: h.at, ...(h.old && { old: true }), gone: true }; if (!e.id) at[i] = null; continue }
    // (put back after it was taken away: only what the later edits say)
    delete h.gone
    if (e.to) { if (h.add) h.at = e.to; else h.to = e.to; if (!e.id) at[i] = { x: e.to[0], z: e.to[1], old } }
    if (Number.isFinite(e.a)) h.a = e.a
    if (e.s > 0) h.s = Math.round((h.s ?? 1) * e.s * 1000) / 1000
  }
}

// the small roads: the edits made on the map as it is, then what differs
const lanesFile = laneList(read(ROOT + 'public/map/main/' + meta.lanes))
editLanes(lanesFile, 'main', table)
const now = [...lanesFile], was = new Map(lanesFile.map(l => [l, { kind: l.kind, pts: JSON.stringify(l.pts) }]))
const missed = editLanes(now, 'main', text.ändringar)
if (missed.length) console.log(missed.length, 'small-road edits found nothing:', JSON.stringify(missed.map(e => ({ ...e, pts: e.pts?.length }))))
const lanes = [], state = lanesFile.map(l => ({ l, pts: JSON.parse(was.get(l).pts) }))
// (a point on lane k that is on no other: where an edit finds it)
const markOf = k => {
  const P = state[k].pts, pts = P.flatMap((p, i) => i ? [[(p[0] + P[i - 1][0]) / 2, (p[1] + P[i - 1][1]) / 2], p] : [p])
  let best = pts[0], bd = -1
  for (const p of pts) { const d = Math.min(9, ...state.map((s, i) => i === k ? 9 : nearestOn(s.pts, p).d)); if (d > bd) { bd = d; best = p } }
  if (bd < .02) console.log('no clear point on a small road at', best)
  return best.map(v => Math.round(v * 1000) / 1000)
}
for (let k = state.length - 1; k >= 0; k--) if (!now.includes(state[k].l)) { lanes.push({ at: markOf(k), gone: true }); state.splice(k, 1) }
state.forEach((s, k) => {
  const { l } = s, w = was.get(l), e = {}
  if (JSON.stringify(l.pts) !== w.pts) e.pts = thin(l.pts)
  if (l.kind !== w.kind) e.kind = KINDS[l.kind].name
  if (!e.pts && !e.kind) return
  lanes.push({ at: markOf(k), ...e })
  if (e.pts) s.pts = e.pts
})
for (const l of now) if (!was.has(l)) { const pts = thin(l.pts); lanes.push({ at: pts[0], add: true, kind: KINDS[l.kind].name, pts }) }

const M = table.main
const list = { roads: [...M.roads, ...E.roads], houses: [...M.houses, ...houses.filter(Boolean)], lanes: [...M.lanes, ...lanes] }
const lines = l => l.map(e => '      ' + JSON.stringify(e)).join(',\n')
writeFileSync(FILE, `{\n  "main": {\n${Object.entries(list).map(([k, l]) => `    "${k}": [\n${lines(l)}\n    ]`).join(',\n')}\n  }\n}\n`)
writeFileSync(TAKEN, JSON.stringify([...taken, stamp], null, 1) + '\n')
console.log(`roads ${E.roads.length}, houses ${E.houses.length} -> ${houses.filter(Boolean).length}, small roads ${E.lanes.length} -> ${lanes.length}`)
for (const p of text.problem ?? []) console.log(`${p.nr} ${p.ruta} ${p.vid?.street ?? ''} ${JSON.stringify(p.punkter[0])}: ${p.text.trim()}`)
