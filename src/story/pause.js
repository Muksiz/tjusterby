import { menuKey } from '../world/keys.js'

// the places whose pause menu has the colours bought in Tycoon
const SKINNED = ['home', 'ute']

// The pause menu. skin(): the theme the player wears there (tycoon/extras.js), or null. followed(): the id of what in the journal the footsteps lead to (wayfind.js), or null: there are none here; follow(id): it is to be that one. showMap(box, or null when it is put away; the id of an activity to open it at, activities.js): the map of where the player is, a level's own or the computer's (main.js).
export function createPause(dialog, { showMap, journal, followed = () => null, follow = null, resume, escaping, settings, change, reload, reset, newGame, above, below, skin = () => null, dev = null }) {
  const $ = s => dialog.querySelector(s)
  if (!dev) { $('#devTab').remove(); $('#devtools').remove() }
  const buttons = [...dialog.querySelectorAll('nav button')]
  const map = $('#pauseMap'), volume = $('#volume')
  // the volume as a row of bars, one for every 5 %, under a see-through slider
  const BARS = 20, bars = Array.from({ length: BARS + 1 }, (_, i) => { const b = document.createElement('i'); b.style.setProperty('--i', i); return b })
  $('#volumeBars').append(...bars)
  function drawVolume(v) {
    const at = v / 100 * BARS
    // (louder is taller, and they swell where the hand is)
    bars.forEach((b, i) => {
      b.style.height = `${(18 + 40 * i / BARS + 42 * Math.exp(-(((i - at) / 1.4) ** 2))).toFixed(1)}%`
      b.classList.toggle('on', v > 0 && i <= at)
      b.classList.toggle('at', i === Math.round(at))
    })
    dialog.querySelector('.sound').dataset.level = v === 0 ? 'off' : v < 50 ? 'low' : 'high'
  }
  // what journal() (journal.js) says there is to do. An entry unfolds to what it is about and a button to its place on the
  // level's map; only one is unfolded at a time. The one pressed last, the mission's own step too, is what the footsteps
  // lead to (T): it has a pair of them
  const el = (tag, cls, ...kids) => { const e = document.createElement(tag); if (cls) e.className = cls; e.append(...kids); return e }
  const struck = (text, done) => el(done ? 's' : 'span', '', text)
  function fold(name, open, cls, head, count, ...kids) {
    const d = el('details', cls, el('summary', '', head, ...(count ? [el('small', '', count)] : [])), ...kids)
    if (name) d.name = name
    d.open = open
    return d
  }
  function onMap(id) { const b = el('button', 'find', 'Visa på kartan'); b.type = 'button'; b.onclick = () => showAt(id); return b }
  // (led: what they lead to now; without it there are none to be had here)
  let led = null
  const pick = id => { follow(id); led = id; for (const e of dialog.querySelectorAll('#journal [data-way]')) e.classList.toggle('led', e.dataset.way === id) }
  // e can be followed: pressing on it is choosing it
  function choice(e, on, id, done) { if (led && id && !done) { e.dataset.way = id; e.classList.toggle('led', id === led); on.append(el('kbd', '', 'T')); on.addEventListener('click', () => pick(id)) } return e }
  function entry(e) {
    const d = fold('todo', false, 'todo', struck(e.title, e.done), e.done ? '' : e.progress, el('div', '', ...(e.where ? [el('small', '', e.where)] : []), ...(e.text ? [el('p', '', e.text)] : []), ...(e.at ? [onMap(e.at)] : [])))
    return el('li', '', choice(d, d.firstChild, e.at, e.done))
  }
  // a step of the mission: what to do now is a button where the footsteps can lead there
  function step({ text, done, progress }, at) {
    const words = struck(text, done), more = progress && !done ? [' ', el('small', '', progress)] : []
    if (!led || !at || done) return el('li', '', words, ...more)
    const b = el('button', 'pick', words, ...more); b.type = 'button'
    return choice(el('li', '', b), b, at, done)
  }
  function drawJournal() {
    led = followed()
    $('#journal').replaceChildren(...journal().map(({ title, items, at, groups = [] }) => el('section', '',
      el('h2', '', title), el('ul', 'steps', ...items.map(i => step(i, at))), ...(at ? [onMap(at)] : []),
      ...groups.map(g => fold('', g.open, 'group', el('h3', '', g.title), g.count, el('ul', '', ...g.entries.map(entry)))),
    )))
  }
  let panel = null
  // (which: 'reset', everything erased, or 'new', Tycoon begun again, or null: neither is asked about)
  let asked = null
  function confirm(which) {
    const was = asked
    asked = which
    $('#resetStory').hidden = !!which
    $('#newGame').hidden = !!which || !newGame.open()
    $('#confirmReset').hidden = which !== 'reset'
    $('#confirmNew').hidden = which !== 'new'
    if (which) $(which === 'new' ? '#cancelNew' : '#cancelReset').focus(); else if (was) $(was === 'new' ? '#newGame' : '#resetStory').focus()
  }
  // at: an activity's id: the map opened there
  function select(button, at) {
    const next = $('#' + button.dataset.panel)
    if (next === panel && !at) return
    if (panel === map) showMap(null)
    if (panel) panel.hidden = true
    asked = null; confirm(null)
    panel = next
    panel.hidden = false
    for (const b of buttons) b.setAttribute('aria-pressed', String(b === button))
    if (panel === map) showMap(map, at)
  }
  for (const button of buttons) {
    button.onpointerenter = e => {
      if (e.pointerType === 'touch') return
      button.focus({ preventScroll: true })
      select(button)
    }
    button.onclick = () => select(button)
  }
  // the map, opened at an activity (from the journal)
  const showAt = id => { buttons[0].focus({ preventScroll: true }); select(buttons[0], id) }
  function back() {
    if (asked) confirm(null)
    else if (!escaping()) resume()
  }
  dialog.oncancel = e => { e.preventDefault(); back() }
  const tabs = { map: buttons[0], journal: $('#journalTab') }, openAt = tab => { tab.focus({ preventScroll: true }); select(tab) }
  dialog.addEventListener('keydown', e => {
    e.stopPropagation()
    // (M opens the map and J the journal, here as in the game, and puts it away again)
    const tab = tabs[menuKey(e)]
    if (tab && !tab.hidden) { e.preventDefault(); if (!e.repeat) { if (panel === $('#' + tab.dataset.panel)) resume(); else openAt(tab) } return }
    if (e.key === 'Escape') { e.preventDefault(); if (!e.repeat) back(); return }
    const i = buttons.indexOf(e.target)
    if (i < 0 || !['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'].includes(e.key)) return
    e.preventDefault()
    const shown = buttons.filter(b => !b.hidden)
    const next = shown[(shown.indexOf(e.target) + (e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? -1 : 1) + shown.length) % shown.length]
    next.focus()
    select(next)
  })
  function sync() {
    const { noGpu, master, restart, ...chosen } = settings()
    for (const radio of dialog.querySelectorAll('input[type=radio]')) radio.checked = radio.value === chosen[radio.name]
    dialog.querySelector('[value=webgpu]').disabled = noGpu
    $('#noGpu').hidden = !noGpu
    volume.value = master
    drawVolume(master)
    $('output').value = master + ' %'
    $('#reloadStory').hidden = !restart
    if (dev) $('#traffic').hidden = chosen.debug !== 'on' || dialog.dataset.theme !== 'ute'
  }
  function update(name, value) {
    $('#settingsError').textContent = change(name, value) ? '' : 'Inställningarna kunde inte sparas.'
    sync()
  }
  dialog.onchange = e => { if (e.target.type === 'radio') update(e.target.name, e.target.value) }
  volume.oninput = () => update('master', volume.valueAsNumber)
  // (the page is loaded again, and the player is back where they are: resume.js)
  $('#reloadStory').onclick = reload
  // (by touch, where there is no Esc: touch.css)
  $('#resume').onclick = resume
  $('#above').onclick = () => { resume(); above() }
  $('#below').onclick = () => { resume(); below() }
  $('#resetStory').onclick = () => confirm('reset')
  $('#newGame').onclick = () => confirm('new')
  $('#cancelReset').onclick = $('#cancelNew').onclick = () => confirm(null)
  $('#startNew').onclick = () => {
    try { newGame.start() } catch { $('#settingsError').textContent = 'Ett nytt spel kunde inte börjas.' }
  }
  $('#eraseStory').onclick = () => {
    try { reset() } catch { $('#settingsError').textContent = 'Spelet kunde inte återställas.' }
  }
  // developer mode's tools (devtools.js): dev: { teleports, tools, climateRows (radio rows: settings and change have hold-<id>), storyTools, mapTools, trafficTools, go(id), does(id): whether there is anything for that story tool to do, do(id), use(id), open(tool): resolves to false if it isn't there }
  const jumps = [], stories = []
  if (dev) {
    const button = (box, name, onclick) => { const b = document.createElement('button'); b.type = 'button'; b.textContent = name; b.onclick = onclick; $(box).append(b); return b }
    for (const t of dev.teleports) jumps.push([t.id, button('#teleports', t.name, () => { resume(); dev.go(t.id) })])
    for (const t of dev.tools) button('#tools', t.name, async () => { $('#toolError').textContent = await dev.open(t) ? '' : `${t.name} finns inte i den här versionen.` })
    for (const t of dev.storyTools) stories.push([t.id, button('#tools', t.name, () => { resume(); dev.do(t.id) })])
    for (const { id, name, choices } of dev.climateRows) {
      const row = el('div', 'row', el('span', '', name), el('div', 'choices', ...Object.entries(choices).map(([value, text]) => {
        const radio = Object.assign(document.createElement('input'), { type: 'radio', name: `hold-${id}`, value })
        return el('label', '', radio, el('span', '', text))
      })))
      row.setAttribute('role', 'radiogroup'); row.setAttribute('aria-label', name)
      $('#climate').append(row)
    }
    for (const t of dev.mapTools) button('#tools', t.name, () => { resume(); dev.use(t.id) })
    for (const t of dev.trafficTools) button('#traffic', t.name, () => { resume(); dev.use(t.id) })
  }
  return {
    showAt,
    // place: where the player is: its colours (placethemes.css); to: where the button at the bottom leads: 'above', Tycoon, the map seen from above (from first person out on the map), 'below', back into first person from there, or null
    // tab: what it is opened at, 'map' or 'journal'
    show(place, to = null, tab = 'map') {
      tabs.map.hidden = place === 'simmaren'
      if (tabs[tab].hidden) tab = 'journal'
      dialog.dataset.theme = place
      // (the levels have their own colours; the map and home the theme bought in Tycoon)
      if (SKINNED.includes(place)) dialog.dataset.skin = skin() ?? ''; else delete dialog.dataset.skin
      for (const id of ['above', 'below']) $('#' + id).hidden = id !== to
      for (const [id, b] of jumps) b.disabled = id === place
      for (const [id, b] of stories) b.disabled = !dev.does(id)
      sync(); drawJournal(); dialog.showModal(); openAt(tabs[tab])
    },
    close() {
      if (panel === map) showMap(null)
      panel.hidden = true
      panel = null
      dialog.close()
    },
  }
}
