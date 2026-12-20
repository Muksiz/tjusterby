// The junction editor (Korsningsverktyg, index.html #jedlg): in developer mode's debug tools, for the junction they
// act on (the one followed, else the one nearest the middle of the view). It shows the junction from above as
// world/junctionplot.js draws it (asphalt, shoulders, kerb corners; the too tight ones magenta) and tunes it live
// (world.tuneJunction): how far its kerb corners reach round, all and each, and where it stands (moved a unit at a
// time, its roads bent along). Spara writes the tuning into src/world/junctiontune.json through the dev server
// (vite.config.js junctionSaver), where the game and the tests read it at load; elsewhere it shows the JSON to copy
// in by hand. A list of every corner still too tight on the map flies the view to each.
// ‹ › and the list step through every junction in K order (world.junctionList), the view flown to each; one picked
// that way stays the one edited until Hämta vald korsning. On its own page (index.html?dev&korsningar, main.js) it
// fills the screen beside the map, for going through the junctions one by one on a phone too.
const STEP = 1   // how far one press of an arrow moves the junction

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
  $('#jeclose').addEventListener('click', () => dlg.close())
  return {
    open() { if (!dev) return; say(''); fillList(); load(); listTight(); dlg.show() },
    // its own page: the first junction (or the one the URL names, korsningar=K12), the dialog the page's panel
    page(k) {
      document.body.classList.add('jedpage')
      $('#jepage').hidden = true; $('#jeback').hidden = false; $('#jeclose').hidden = true
      fillList(); listTight(); dlg.show()
      go((list.find(r => r.kid.toLowerCase() === String(k).toLowerCase()) ?? list[0])?.nid)
    },
    close() { dlg.close() },
  }
}
