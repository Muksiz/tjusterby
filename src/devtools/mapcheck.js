// The map check (Kartgenomgång, map.html #mckdlg, its own page map.html?dev&karta): the main map gone through
// square by square (world/mapchunks.js), each seen from straight above and ticked off as fine or as having problems.
// What is wrong is either marked on the map, a pin or a drawn line with a note (Märk problem), or put right by hand with
// the map editor's tools (world/mapdrag.js: Vägar, Ny väg, Vägtyp, Höjd, Ta bort, Hus, Nytt hus; its edits kept as the junction editor keeps them,
// junctionedit.js MAP_EDITS). It is all kept in the browser (KEPT) and exported as one text for whoever fixes the rest:
// { rutor: { id: 'ok' | 'fel' }, problem: [{ nr, ruta, vid, punkter, text }], ändringar: the edits }.
import { HELP, newRoadRow, roadTypeRow, houseRow } from './junctionedit.js'
import { chunkAt, nextChunk } from '../world/mapchunks.js'
import { marksLeft } from '../world/taken.js'
import TAKEN from '../world/taken.json'

const KEPT = 'tjusterby-kartgenomgang'
const METRE = 1.35   // a map unit in metres
const HELPS = { ...HELP, '': 'Kamera: dra för att flytta kartan, höger musknapp för att vrida och luta, hjulet för att zooma.',
  mark: 'Märk problem: klicka där något är fel, eller dra för att rita hur vägen borde gå. Skriv sedan vad som är fel.' }

export function mapCheck({ $, world }) {
  const dlg = $('#mckdlg')
  let kept = { at: null, done: {}, marks: [] }, chunks = [], at = null
  try { kept = { ...kept, ...JSON.parse(localStorage.getItem(KEPT) || '{}') } } catch { /* nothing kept */ }
  // (the problems put right since)
  kept.marks = marksLeft(kept.marks, TAKEN)
  const say = t => { $('#mckmsg').textContent = t }
  const keep = () => { try { localStorage.setItem(KEPT, JSON.stringify(kept)) } catch { say('Webbläsaren kunde inte spara. Kopiera texten innan du stänger sidan.') } }
  const el = (tag, props = {}, ...kids) => { const o = Object.assign(document.createElement(tag), props); o.append(...kids); return o }

  // the overview: every square over the roads, coloured by how it went
  function drawMap() {
    const SVG = 'http://www.w3.org/2000/svg', x0 = Math.min(...chunks.map(c => c.x0)), z0 = Math.min(...chunks.map(c => c.z0)), x1 = Math.max(...chunks.map(c => c.x1)), z1 = Math.max(...chunks.map(c => c.z1))
    const svg = document.createElementNS(SVG, 'svg'), add = (tag, a) => { const o = document.createElementNS(SVG, tag); for (const [k, v] of Object.entries(a)) o.setAttribute(k, v); svg.append(o); return o }
    svg.setAttribute('viewBox', `${x0} ${z0} ${x1 - x0} ${z1 - z0}`)
    for (const s of world().mapRoads()) add('polyline', { class: s.type === 'motorvag' ? 'big' : '', points: s.pts.filter((_, i) => i % 6 === 0 || i === s.pts.length - 1).map(p => `${p[0].toFixed(0)},${p[1].toFixed(0)}`).join(' ') })
    for (const c of chunks) if (c.check) {
      const r = add('rect', { x: c.x0, y: c.z0, width: c.x1 - c.x0, height: c.z1 - c.z0, 'data-id': c.id })
      r.append(Object.assign(document.createElementNS(SVG, 'title'), { textContent: c.id }))
    }
    $('#mckmap').replaceChildren(svg)
  }
  function show() {
    const todo = chunks.filter(c => c.check), n = todo.filter(c => kept.done[c.id]).length
    $('#mckdone').textContent = `${n} av ${todo.length} rutor kollade`
    $('#mckname').textContent = at ? `Ruta ${at.id}${kept.done[at.id] === 'ok' ? ' · klar' : kept.done[at.id] === 'fel' ? ' · har problem' : ''}` : '–'
    $('#mckreset').disabled = !at || !kept.done[at.id]
    for (const r of $('#mckmap').querySelectorAll('rect')) r.setAttribute('class', `${kept.done[r.dataset.id] ?? ''}${r.dataset.id === at?.id ? ' at' : ''}`)
    const edits = world()?.mapEditsLocal?.()?.main, m = edits ? edits.roads.length + edits.houses.length + edits.lanes.length : 0
    $('#mckmarksh').textContent = `Märkta problem (${kept.marks.length}), egna ändringar (${m})`
    $('#mckundo').disabled = !world()?.mapEditUndoable?.()
    $('#mckcopy').disabled = $('#mckdl').disabled = !kept.marks.length && !m && !n
  }
  function drawMarks(focus = null) {
    let writing = null
    world().mapMarks(kept.marks)
    $('#mckmarks').replaceChildren(...kept.marks.map(k => {
      const text = el('textarea', { rows: 2, value: k.text, placeholder: k.pts.length > 1 ? 'Vad ska linjen visa?' : 'Vad är fel här?' })
      text.setAttribute('aria-label', `Problem ${k.n}`)
      text.addEventListener('input', () => { k.text = text.value; keep() })
      const go = el('button', { type: 'button', textContent: 'Visa' }), gone = el('button', { type: 'button', textContent: 'Ta bort' })
      go.addEventListener('click', () => world().mapFly(k.pts[k.pts.length >> 1]))
      gone.addEventListener('click', () => { kept.marks.splice(kept.marks.indexOf(k), 1); keep(); drawMarks(); show() })
      const li = el('li', {}, el('div', { className: 'jerow' }, el('strong', { textContent: `${k.n}` }), el('span', { className: 'jenote', textContent: [k.ruta && `ruta ${k.ruta}`, k.vid.k, k.pts.length > 1 && 'linje'].filter(Boolean).join(' · ') }), go, gone), text)
      if (k.n === focus) writing = text
      return li
    }))
    // (at once: a key typed before would steer the camera)
    if (writing) { writing.scrollIntoView({ block: 'nearest' }); writing.focus() }
  }
  function go(c, now = false) {
    if (!c) return
    at = c
    kept.at = c.id
    keep(); say(''); show()
    world().mapSquare(c, now)
  }
  const step = d => { const list = chunks.filter(c => c.check), i = list.indexOf(at); go(list[(i + d + list.length) % list.length]) }
  function tick(how) {
    if (!at) return
    if (how) kept.done[at.id] = how
    else delete kept.done[at.id]
    keep()
    const next = how && nextChunk(chunks, at.id, kept.done)
    if (next) go(next)
    else { show(); if (how) say('Alla rutor är kollade. Kopiera texten till Claude.') }
  }
  const fresh = newRoadRow(world, t => say(t))
  const types = roadTypeRow(world)
  const building = houseRow(world)
  $('#mckhelp').before(fresh.row, types.row, building.row)
  function mode(m) {
    if (!world().mapEditMode(m)) return
    for (const b of dlg.querySelectorAll('[data-mc]')) b.setAttribute('aria-pressed', String(b.dataset.mc === m))
    $('#mckhelp').textContent = HELPS[m]
    fresh.show(m === 'new'); types.show(m === 'type'); building.show(m)
  }
  const undo = () => { world()?.mapEditUndo?.(); show() }
  const text = () => JSON.stringify({ rutor: kept.done, problem: kept.marks.map(k => ({ nr: k.n, ruta: k.ruta, vid: k.vid, punkter: k.pts, text: k.text })), ändringar: world().mapEditsLocal() })

  $('#mckback').href = './?dev'
  $('#mckprev').addEventListener('click', () => step(-1))
  $('#mcknext').addEventListener('click', () => step(1))
  $('#mckview').addEventListener('click', () => go(at))
  $('#mckok').addEventListener('click', () => tick('ok'))
  $('#mckbad').addEventListener('click', () => tick('fel'))
  $('#mckreset').addEventListener('click', () => tick(null))
  $('#mckmap').addEventListener('click', e => { const id = e.target.closest?.('rect')?.dataset.id; if (id) go(chunks.find(c => c.id === id)) })
  for (const b of dlg.querySelectorAll('[data-mc]')) b.addEventListener('click', () => mode(b.dataset.mc))
  $('#mckundo').addEventListener('click', undo)
  $('#mcktrees').addEventListener('change', () => world().mapTrees($('#mcktrees').checked))
  window.addEventListener('keydown', e => {
    if (!dlg.open || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z' || e.target.closest?.('input, textarea')) return
    e.preventDefault(); undo()
  })
  $('#mckcopy').addEventListener('click', async () => {
    const ta = $('#mckjson')
    ta.hidden = false; ta.value = text()
    let ok = false
    try { await navigator.clipboard.writeText(ta.value); ok = true } catch { ta.focus(); ta.select(); try { ok = document.execCommand('copy') } catch { /* selected, to copy by hand */ } }
    say(ok ? 'Kopierat. Klistra in det i chatten med Claude.' : 'Kunde inte kopiera. Texten är markerad: kopiera den för hand.')
  })
  $('#mckdl').addEventListener('click', () => {
    const a = el('a', { href: URL.createObjectURL(new Blob([text()], { type: 'application/json' })), download: 'kartgenomgang.json' })
    a.click()
    setTimeout(() => URL.revokeObjectURL(a.href), 1000)
  })
  return {
    page() {
      document.body.classList.add('jedpage')
      world().mapStill()
      chunks = world().mapChunks()
      dlg.show()
      drawMap(); drawMarks(); mode('')
      go(chunks.find(c => c.id === kept.at) ?? chunks.find(c => c.check), true)
      const missed = world().mapEditsMissed().length
      if (missed) say(`${missed} av dina ändringar hittade inte sin väg när kartan laddades. De finns kvar i texten till Claude.`)
    },
    // (the world: a mark put on the map, an edit made, a road being raised by dy)
    marked(pts) {
      if (!dlg.open) return
      const mid = pts[pts.length >> 1], n = Math.max(0, ...kept.marks.map(k => k.n)) + 1
      kept.marks.push({ n, ruta: chunkAt(chunks, ...mid)?.id ?? null, vid: world().mapWhere(mid), pts, text: '' })
      keep(); drawMarks(n); show()
    },
    changed() { if (dlg.open) { show(); drawMap(); show() } },
    drawn(s) { if (dlg.open) fresh.drawn(s) },
    chosen(t) { if (dlg.open) building.chosen(t) },
    says(t) { if (dlg.open) say(t) },
    lift(dy) { if (dlg.open) say(dy == null ? '' : `${dy > 0 ? '+' : ''}${(dy * METRE).toFixed(1).replace('.', ',')} m`) },
  }
}
