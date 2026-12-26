// The junction editor (Korsningsverktyg, map.html #jedlg): in developer mode's debug tools, for the junction they
// act on (the one followed, else the one nearest the middle of the view). It shows the junction from above as
// world/junctionplot.js draws it (asphalt, shoulders, kerb corners; the too tight ones magenta) and tunes it live
// (world.tuneJunction): how far its kerb corners reach round, all and each, and where it stands (moved a unit at a
// time, its roads bent along). Spara writes the tuning into src/world/junctiontune.json through the dev server
// (vite.config.js junctionSaver), where the game and the tests read it at load; elsewhere it shows the JSON to copy
// in by hand. A list of every corner still too tight on the map flies the view to each.
// ‹ › and the list step through every junction in K order (world.junctionList), the view flown to each; one picked
// that way stays the one edited until Hämta vald korsning. On its own page (map.html?dev&korsningar, main.js) it
// fills the screen beside the map, for going through the junctions one by one on a phone too.
// Vägar and Hus (the map editor: world/mapdrag.js, mapedit.js) let the mouse drag roads and houses on the map, live;
// the edits are kept in the browser (MAP_EDITS, applied at every load) until Spara kartan writes them, with the file's,
// into src/world/mapedits.json through the dev server (vite.config.js mapEditSaver); elsewhere it shows them to copy.
import { NEW_HOUSES } from '../world/buildingedit.js'
import EDITS from '../world/mapedits.json'
import { joinEdits } from '../world/mapedit.js'

const STEP = 1   // how far one press of an arrow moves the junction
// the map editor's edits kept in the browser until saved (main.js passes them to the world at load)
export const MAP_EDITS = 'tjusterby-mapedits'
export const HELP = {
  '': 'Kamera: kartan rör sig som vanligt.',
  height: 'Höjd: dra en väg eller korsning uppåt eller nedåt på skärmen. Högt över marken blir vägen en bro. Luta vyn med höger musknapp för att se höjden. Ctrl+Z ångrar.',
  new: 'Ny väg: välj sort och klicka ut vägen, punkt för punkt; den blir en mjuk kurva genom punkterna. Den blir klar när du klickar på en annan väg, dubbelklickar eller trycker Enter. Backsteg tar bort sista punkten, Esc avbryter. En ramp ritas likadant, från motorvägen eller till den, och går på bro över vägar den korsar. Efteråt formar du vägen med de gula punkterna under Vägar. Ctrl+Z ångrar en byggd väg.',
  type: 'Vägtyp: välj sort och klicka på en väg för att göra om den, biten mellan två korsningar eller hela vägen. Det går också att göra en småväg till en stor väg och tvärtom. Ctrl+Z ångrar.',
  remove: 'Ta bort: klicka på en väg eller småväg för att ta bort den. Ctrl+Z ångrar.',
  roads: 'Vägar: dra en korsning eller ett vägslut för att flytta den. Dra en kurvas cyan punkt i en korsning för att runda den mer eller mindre. Dra en gul punkt för att forma vägen mellan punkterna bredvid, eller dra var som helst på vägen, även dess kant, för att böja den: båda kanterna följer med. Dra den orange punkten vid en vägs ände runt änden för att ändra vinkeln där: den blir blå när vägen går rakt fram eller i rät vinkel. Småvägar går också att dra, och deras ändar att flytta fram till en annan väg. Ctrl+Z ångrar.',
  houses: 'Hus: dra en byggnad för att flytta den, eller klicka på den för att välja den. Hjulet eller Q/E vrider, Shift+hjulet eller +/− ändrar storleken, Delete tar bort. Gäller alla hus, affärer och sevärdheter. Ctrl+Z ångrar.',
  place: 'Nytt hus: välj sort och klicka där huset ska stå. Hjulet eller Q/E vrider, Shift+hjulet eller +/− ändrar storleken, Ctrl+hjulet zoomar. Det lilla strecket visar framsidan. Ctrl+Z ångrar.',
}

// Ny väg's row of the panel: the kind of road, and the buttons for the one being drawn. { row (to put in the panel),
// show(on), drawn(state) (mapdrag.js onDraw's: the points so far, why it can't be built) }
const NEW_KINDS = { asfalt: 'Liten asfaltväg', grus: 'Liten grusväg', kullersten: 'Bullerstensväg', grand: 'Smal bullerstensväg', infart: 'Infart (grus)', uppfart: 'Infart (asfalt)', vag: 'Landsväg', grusvag: 'Bred grusväg', ramp: 'Ramp till motorvägen' }
export function newRoadRow(world, say) {
  const el = (tag, props, ...kids) => { const o = Object.assign(document.createElement(tag), props); o.append(...kids); return o }
  const kind = el('select', {}, ...Object.entries(NEW_KINDS).map(([value, textContent]) => el('option', { value, textContent })))
  kind.setAttribute('aria-label', 'Sorts väg')
  const button = (textContent, what) => { const b = el('button', { type: 'button', textContent, disabled: true }); b.addEventListener('click', () => world()?.mapDraw?.(what)); return b }
  const done = button('Klar', 'done'), back = button('Ta bort punkt', 'back'), stop = button('Avbryt', 'stop')
  const row = el('div', { className: 'jerow', hidden: true }, kind, done, back, stop)
  kind.addEventListener('change', () => world()?.mapNewKind?.(kind.value))
  const drawn = ({ n, error = null, built = false, over = false }) => {
    done.disabled = n < 2; back.disabled = stop.disabled = !n
    say(error ?? (built ? over ? 'Vägen är byggd. Östbanan går över den på en bro (syns när kartan laddats om).' : 'Vägen är byggd.' : ''))
  }
  return { row, drawn, show(on) { row.hidden = !on; drawn({ n: 0 }); if (on) world()?.mapNewKind?.(kind.value) } }
}

// Vägtyp's row: the kind a road clicked becomes, and whether its whole street does. { row, show(on) }
export function roadTypeRow(world) {
  const el = (tag, props, ...kids) => { const o = Object.assign(document.createElement(tag), props); o.append(...kids); return o }
  const kind = el('select', { value: 'grusvag' }, ...Object.entries(NEW_KINDS).filter(([k]) => k !== 'ramp').map(([value, textContent]) => el('option', { value, textContent, selected: value === 'grusvag' })))
  kind.setAttribute('aria-label', 'Vägen blir')
  const all = el('input', { type: 'checkbox' }), row = el('div', { className: 'jerow', hidden: true }, kind, el('label', {}, all, ' Hela vägen'))
  const tell = () => world()?.mapTypeTo?.(kind.value, all.checked)
  kind.addEventListener('change', tell); all.addEventListener('change', tell)
  return { row, show(on) { row.hidden = !on; if (on) tell() } }
}

// Hus's and Nytt hus's row: what is chosen (or the kind of house to put down), and the buttons that turn it, size it and
// take it away. { row, show(mode), chosen(what) (index.js onMapChoose's) }
export function houseRow(world, say = () => {}) {
  const el = (tag, props, ...kids) => { const o = Object.assign(document.createElement(tag), props); o.append(...kids); return o }
  const groups = Object.entries(Object.groupBy(Object.entries(NEW_HOUSES), ([, k]) => k.group))
  const kind = el('select', {}, ...groups.map(([label, list]) => el('optgroup', { label }, ...list.map(([value, k]) => el('option', { value, textContent: k.name })))))
  kind.setAttribute('aria-label', 'Sorts hus')
  const button = (textContent, what, label) => { const b = el('button', { type: 'button', textContent }); if (label) b.setAttribute('aria-label', label); b.addEventListener('click', () => world()?.mapAdjust?.(what)); return b }
  const left = button('↺', 'left', 'Vrid åt vänster'), right = button('↻', 'right', 'Vrid åt höger'), big = button('Större', 'bigger'), small = button('Mindre', 'smaller'), gone = button('Ta bort', 'gone')
  const name = el('p', { className: 'jenote' }), row = el('div', { hidden: true }, name, el('div', { className: 'jerow' }, kind, left, right, big, small, gone))
  let mode = '', what = null
  kind.addEventListener('change', () => world()?.mapHouseKind?.(kind.value))
  const draw = () => {
    row.hidden = mode !== 'houses' && mode !== 'place'
    kind.hidden = mode !== 'place'; gone.hidden = mode === 'place'; name.hidden = mode === 'place'
    const none = mode === 'houses' && !what
    for (const b of [left, right]) b.disabled = none
    for (const b of [big, small]) b.disabled = none || !!what?.fixed
    gone.disabled = none || !!what?.keep
    name.textContent = what ? `Vald: ${what.name}${what.road ? '. Vägen och parkeringen följer med när sidan laddas om.' : ''}` : 'Klicka på en byggnad för att välja den.'
  }
  return { row, chosen(t) { what = t; draw() }, show(m) { mode = m; what = null; draw(); if (m === 'place') world()?.mapHouseKind?.(kind.value); say('') } }
}

export function junctionEditor({ $, world, dev }) {
  const dlg = $('#jedlg')
  let j = null, pin = null, list = []
  const say = t => { $('#jemsg').textContent = t }
  const tuning = () => j && { round: +$('#jeround').value, corners: Object.fromEntries([...$('#jecorners').querySelectorAll('input')].filter(i => +i.value !== 1).map(i => [i.dataset.corner, +i.value])), move: [...j.move] }
  function draw() {
    if (!j) { $('#jeplot').textContent = ''; return }
    $('#jeplot').innerHTML = world().junctionPlot(j.nid, +$('#jezoom').value, 600)
  }
  // the junction's state as the world has it now: its name, its tuning in the controls, its corners and their radii
  function load() {
    j = world()?.junction?.(pin ?? undefined) ?? null
    $('#jejson').hidden = true
    $('#jelist').value = j?.nid ?? ''
    if (!j) { $('#jename').textContent = 'Ingen korsning vald: flytta vyn till en'; $('#jecorners').textContent = ''; draw(); return }
    $('#jename').textContent = `${j.kid} · ${j.nid} · ${j.name}`
    $('#jeround').value = j.round; $('#jeroundv').textContent = j.round.toFixed(2)
    $('#jemovev').textContent = j.move.join(', ')
    const box = $('#jecorners')
    box.textContent = ''
    for (const c of j.corners) {
      const row = document.createElement('label'), r = c.r === Infinity ? '∞' : c.r.toFixed(1)
      row.className = 'jerow'
      row.innerHTML = `<span>Hörn ${c.i} (${c.from}→${c.to}), radie ${r}</span><input type="range" min="0.5" max="2.5" step="0.05" data-corner="${c.i}" value="${j.cornerTunes[c.i] ?? 1}">`
      box.append(row)
    }
    draw()
  }
  function apply() {
    if (!j) return
    world().tuneJunction(j.nid, tuning())
    // (kept on the junction tuned even if it moved off the view's middle)
    pin = j.nid
    load()
  }
  // every junction in K order, in the list; go(nid): that one edited, the view flown to it
  function fillList() {
    list = world()?.junctionList?.() ?? []
    const sel = $('#jelist')
    sel.textContent = ''
    const none = document.createElement('option')
    none.value = ''; none.textContent = `Välj korsning (${list.length})`
    sel.append(none)
    for (const r of list) {
      const o = document.createElement('option')
      o.value = r.nid; o.textContent = `${r.kid} · ${r.name}`
      sel.append(o)
    }
  }
  function go(nid) {
    if (nid == null || nid === '') return
    pin = nid
    say('')
    world().junctionGo(nid)
    load()
  }
  function step(d) {
    if (!list.length) fillList()
    if (!list.length) return
    const i = list.findIndex(r => r.nid === j?.nid)
    go(list[i < 0 ? (d > 0 ? 0 : list.length - 1) : (i + d + list.length) % list.length].nid)
  }
  function listTight() {
    const rows = world()?.junctionTight?.() ?? [], ol = $('#jetight')
    $('#jetighth').textContent = `För snäva hörn (${rows.length})`
    ol.textContent = ''
    for (const r of rows.slice(0, 80)) {
      const li = document.createElement('li'), b = document.createElement('button')
      li.textContent = `${r.k || r.nid} hörn ${r.i}: ${r.what}`
      b.type = 'button'; b.textContent = 'Visa'
      b.addEventListener('click', () => go(r.nid))
      li.append(b); ol.append(li)
    }
  }
  async function save(remove = false) {
    if (!j) return
    const body = { board: 'main', key: j.key, tune: remove ? null : tuning() }
    try {
      const res = await fetch('/__junctions', { method: 'POST', body: JSON.stringify(body) })
      if (!res.ok) throw new Error((await res.json()).error)
      say(remove ? `${j.kid} återställd i junctiontune.json.` : `Sparat i src/world/junctiontune.json (${j.key}).`)
    } catch {
      // (no dev server: the entry to put in by hand)
      $('#jejson').hidden = false
      $('#jejson').value = JSON.stringify({ [j.key]: body.tune })
      say('Kunde inte spara (kräver bun run dev). Kopiera raden in i src/world/junctiontune.json under "main".')
    }
  }
  $('#jeround').addEventListener('input', () => { $('#jeroundv').textContent = (+$('#jeround').value).toFixed(2) })
  $('#jeround').addEventListener('change', apply)
  $('#jecorners').addEventListener('change', apply)
  $('#jezoom').addEventListener('input', draw)
  for (const b of dlg.querySelectorAll('[data-mv]')) b.addEventListener('click', () => {
    if (!j) return
    const [dx, dz] = b.dataset.mv.split(',').map(Number)
    j.move = [j.move[0] + dx * STEP, j.move[1] + dz * STEP]
    apply()
  })
  $('#jesave').addEventListener('click', () => save(false))
  $('#jereset').addEventListener('click', () => {
    if (!j) return
    $('#jeround').value = 1
    for (const i of $('#jecorners').querySelectorAll('input')) i.value = 1
    j.move = [0, 0]
    apply(); save(true)
  })
  $('#jefollow').addEventListener('click', () => { pin = null; say(''); load(); listTight() })
  $('#jeprev').addEventListener('click', () => step(-1))
  $('#jenext').addEventListener('click', () => step(1))
  $('#jelist').addEventListener('change', () => go($('#jelist').value))
  $('#jeclose').addEventListener('click', () => { world()?.mapEditMode?.(null); dlg.close() })
  // ----- the map editor -----
  const mapCount = () => {
    const l = world()?.mapEditsLocal?.()?.main ?? { roads: [], houses: [], lanes: [] }, n = l.roads.length + l.houses.length + l.lanes.length
    $('#mecount').textContent = n ? `${n} ändringar inte sparade i filen` : ''
    $('#mesave').disabled = !n
    $('#meundo').disabled = !world()?.mapEditUndoable?.()
  }
  const fresh = newRoadRow(world, say)
  const types = roadTypeRow(world)
  $('#mehelp').before(fresh.row, types.row)
  function mapMode(m) {
    if (!world()?.mapEditMode?.(m)) { say('Kartredigeraren finns bara på huvudkartan.'); return }
    for (const b of dlg.querySelectorAll('[data-me]')) b.setAttribute('aria-pressed', String(b.dataset.me === m))
    $('#mehelp').textContent = HELP[m]
    $('#meroadrow').hidden = m !== 'roads'
    fresh.show(m === 'new'); types.show(m === 'type')
    adding(false)
  }
  const adding = on => $('#meadd').setAttribute('aria-pressed', String(!!on))
  $('#meadd').addEventListener('click', () => adding(world()?.mapEditAdd?.($('#meadd').getAttribute('aria-pressed') !== 'true')))
  for (const b of dlg.querySelectorAll('[data-me]')) b.addEventListener('click', () => mapMode(b.dataset.me))
  $('#meundo').addEventListener('click', () => { world()?.mapEditUndo?.(); mapCount() })
  window.addEventListener('keydown', e => {
    if (!dlg.open || !(e.ctrlKey || e.metaKey) || e.key.toLowerCase() !== 'z' || e.target.closest?.('input, textarea')) return
    e.preventDefault()
    world()?.mapEditUndo?.(); mapCount()
  })
  $('#mesave').addEventListener('click', async () => {
    const all = joinEdits(EDITS, world()?.mapEditsLocal?.())
    try {
      const res = await fetch('/__mapedits', { method: 'POST', body: JSON.stringify(all) })
      if (!res.ok) throw new Error((await res.json()).error)
      localStorage.removeItem(MAP_EDITS)
      say('Sparat i src/world/mapedits.json. Sidan laddas om med kartan som den är nu.')
    } catch {
      $('#mejson').hidden = false
      $('#mejson').value = JSON.stringify(all)
      say('Kunde inte spara (kräver bun run dev). Ändringarna finns kvar i webbläsaren; kopiera texten till src/world/mapedits.json.')
    }
  })
  return {
    // (main.js: the world told of every edit)
    mapChanged() { mapCount() },
    // (the world: Lägg till punkt done or off)
    mapAdding(on) { adding(on) },
    // (and of the new road being drawn)
    mapDrawn(s) { if (dlg.open) fresh.drawn(s) },
    open() { if (!dev) return; say(''); fillList(); load(); listTight(); mapCount(); dlg.show() },
    // its own page: the first junction (or the one the URL names, korsningar=K12), the dialog the page's panel
    page(k) {
      document.body.classList.add('jedpage')
      $('#jepage').hidden = true; $('#jeback').hidden = false; $('#jeclose').hidden = true
      fillList(); listTight(); mapCount(); dlg.show()
      go((list.find(r => r.kid.toLowerCase() === String(k).toLowerCase()) ?? list[0])?.nid)
    },
    close() { world()?.mapEditMode?.(null); dlg.close() },
  }
}
