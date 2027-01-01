// A level's own map in the pause menu, drawn on a canvas from its sheet (mapsheet.js) in the colours of the place's theme
// (placethemes.css), and only when something has changed. Drag, wheel, pinch, the arrows and + and - move it (mapcam.js), as
// the computer's map (mapview.js). Beside it the floors, where the sheet has any.
//
// What there is to do (activities.js) is a mark each, with a shape and a colour for its kind and a tick once done. No text stands by them:
// the line at the bottom is a key to them, and tells of the one that is pointed at or has been pressed.
import { createMapCam } from './mapcam.js'
import { KINDS } from './activities.js'
import { boardOf, placeNames, reach, reachOf, spread } from './mapsheet.js'

const FONT = 'Rubik, sans-serif', MARGIN = [74, 30, 46], KEYED = [74, 30, 104], GAP = 21
// (told apart by their shapes too, not only by colour)
const SHAPE = { main: '<path d="M12 1.5l3.1 6.9 7.4.8-5.5 5 1.5 7.4L12 17.9l-6.5 3.7 1.5-7.4-5.5-5 7.4-.8z"/>', game: '<path d="M12 3l9.5 16.5h-19z"/>', other: '<path d="M12 2l10 10-10 10L2 12z"/>', clue: '<path d="M12 2a7 7 0 0 1 4 12.7V18H8v-3.3A7 7 0 0 1 12 2zM8.5 19.5h7V22h-7z"/>' }
const TICK = '<path class="tick" d="M7.5 12.3l3.2 3.2 5.8-6.5"/>'
const icon = (kind, done) => `<svg class="sign ${kind}${done ? ' done' : ''}" viewBox="0 0 24 24" aria-hidden="true">${done ? `<circle cx="12" cy="12" r="9"/>${TICK}` : SHAPE[kind]}</svg>`
const rgb = h => { const s = h.trim().replace('#', ''), f = s.length < 6 ? s.slice(0, 3).split('').map(c => c + c).join('') : s; return [0, 2, 4].map(i => parseInt(f.slice(i, i + 2), 16)) }
const mix = (a, b, k) => `rgb(${rgb(a).map((v, i) => Math.round(v * k + rgb(b)[i] * (1 - k))).join(' ')})`

// onYou(): the player's dot was pressed. Pointed at, it says "Du" (story.css)
export function createLevelMap({ onYou, reduce = false }) {
  const root = document.createElement('div'), cv = document.createElement('canvas'), ctx = cv.getContext('2d', { alpha: false }), say = document.createElement('h2'), you = document.createElement('button'), pick = document.createElement('div'), marks = document.createElement('div'), about = document.createElement('div')
  root.className = 'levelmap'; cv.tabIndex = 0; cv.setAttribute('role', 'application'); say.setAttribute('role', 'status')
  you.type = 'button'; you.className = 'you'; you.innerHTML = '<i></i><b>Du</b>'; you.setAttribute('aria-label', 'Du. Tillbaka till första person'); you.onclick = () => onYou()
  pick.className = 'floors'; pick.setAttribute('role', 'group'); pick.setAttribute('aria-label', 'Våning')
  marks.className = 'todo'; about.className = 'about'; about.setAttribute('role', 'status')
  root.append(cv, say, marks, you, pick, about)
  const size = { w: 1, h: 1 }
  let read = null, sheet = null, cam = null, C = null, dpr = 1, raf = 0, last = 0, dirty = false, chosen = null, over = null, todo = []

  function colours() {
    const css = getComputedStyle(root), v = n => css.getPropertyValue('--' + n), base = v('base'), wash = v('wash'), map = v('map')
    C = { back: base, floor: mix(wash, base, .2), here: mix(map, base, .42), yard: mix(wash, base, .07), water: mix('#58a6e0', base, .4), green: mix(v('done'), base, .22), road: mix(wash, base, .15), thing: mix(wash, base, .4), wall: mix(wash, base, .7), hidden: mix(v('danger'), base, .35), edge: v('danger'), text: v('text'), sub: v('sub') }
  }
  function trace(q) { ctx.beginPath(); if (q.c) ctx.arc(q.c[0], q.c[1], q.c[2], 0, Math.PI * 2); else { q.p.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); if (q.s !== 'way' && q.s !== 'wall') ctx.closePath() } }
  function paint(q, here, s) {
    if (q.s === 'none') return
    if (q.s === 'way') {
      // (an opening: a little longer than the wall is thick, so that it goes through the lines on both sides)
      let p = q.p
      if (!q.path) { const [[ax, ay], [bx, by]] = p, l = Math.hypot(bx - ax, by - ay) || 1, e = 1.6 / s, ux = (bx - ax) / l * e, uy = (by - ay) / l * e; p = [[ax - ux, ay - uy], [bx + ux, by + uy]] }
      trace({ s: 'way', p }); ctx.lineCap = q.path ? 'round' : 'butt'; ctx.lineWidth = Math.max(q.w, 2 / s); ctx.strokeStyle = here ? C.here : q.path ? C.thing : C.floor; return ctx.stroke()
    }
    trace(q); ctx.lineCap = 'round'
    if (q.s === 'wall') { ctx.lineWidth = 1.2 / s; ctx.strokeStyle = C.wall; return ctx.stroke() }
    ctx.fillStyle = q.s === 'floor' && here ? C.here : C[q.s]; ctx.fill()
    if (q.s === 'hidden') { ctx.setLineDash([5 / s, 4 / s]); ctx.lineWidth = 1.6 / s; ctx.strokeStyle = C.edge; ctx.stroke(); ctx.setLineDash([]) } else if (q.s === 'floor' && !q.bare || q.s === 'yard') { ctx.lineWidth = (q.s === 'yard' ? 1 : 2) / s; ctx.strokeStyle = C.wall; ctx.stroke() }
  }
  function draw() {
    const { x, z, s } = cam.at, blank = !!sheet.blank
    ctx.setTransform(1, 0, 0, 1, 0, 0); ctx.fillStyle = blank ? '#fff' : C.back; ctx.fillRect(0, 0, cv.width, cv.height)
    ctx.setTransform(s * dpr, 0, 0, s * dpr, cv.width / 2 - x * s * dpr, cv.height / 2 - z * s * dpr); ctx.lineJoin = 'round'
    for (const q of sheet.under ?? []) paint(q, false, s)
    for (const a of sheet.areas) for (const q of a.shapes) paint(q, a.here, s)
    for (const q of sheet.over ?? []) paint(q, false, s)
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'
    const taken = [[0, 34 + say.offsetWidth, 0, say.textContent ? 60 : 0]]
    if (sheet.floors) taken.push([size.w - pick.offsetWidth - 24, size.w, 0, pick.offsetHeight + 24])
    you.hidden = !sheet.dot
    if (sheet.dot) { const [px, py] = cam.toScreen(...sheet.dot); you.style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`; if (!blank) taken.push([px - 11, px + 11, py - 11, py + 11]) }
    if (sheet.marks?.length) {
      taken.push([0, size.w, size.h - about.offsetHeight, size.h])
      spread(sheet.marks.map(m => cam.toScreen(...m.at)), GAP, sheet.dot && cam.toScreen(...sheet.dot)).forEach(([px, py], i) => { marks.children[i].style.transform = `translate(${px.toFixed(1)}px,${py.toFixed(1)}px)`; taken.push([px - 9, px + 9, py - 9, py + 9]) })
    }
    const list = sheet.areas.filter(a => a.name).map(a => { const [x0, x1, y0, y1] = reach(a.shapes), [px, py] = cam.toScreen(x0, y0), [qx, qy] = cam.toScreen(x1, y1); return { id: a.id, name: a.name, here: a.here, line: a.line, box: [px, qx, py, qy] } }).filter(q => q.box[1] > 0 && q.box[0] < size.w && q.box[3] > 0 && q.box[2] < size.h)
    ctx.textAlign = 'left'; ctx.fillStyle = C.sub; ctx.font = `400 13px ${FONT}`
    for (const t of sheet.titles ?? []) { const [tx, ty] = cam.toScreen(...t.at), y = ty - 12; ctx.fillText(t.name, tx, y); taken.push([tx, tx + ctx.measureText(t.name).width, y - 8, y + 8]) }
    ctx.textAlign = 'center'
    const wide = (t, px) => { ctx.font = `500 ${px}px ${FONT}`; return ctx.measureText(t).width }
    ctx.fillStyle = C.text; ctx.strokeStyle = C.back; ctx.lineWidth = 3
    for (const n of placeNames(list, { wide, size, taken, beside: !!sheet.beside })) {
      ctx.save(); ctx.translate(n.x, n.y); if (n.turned) ctx.rotate(-Math.PI / 2); ctx.font = `500 ${n.px}px ${FONT}`
      n.lines.forEach((t, i) => { const y = (i - (n.lines.length - 1) / 2) * n.px * 1.2; ctx.globalAlpha = .7; ctx.strokeText(t, 0, y); ctx.globalAlpha = 1; ctx.fillText(t, 0, y) })
      ctx.restore()
    }
  }
  function frame(now) {
    raf = 0
    if (!read || !cam) return
    const moving = cam.step(Math.min(.05, (now - last) / 1000)); last = now
    if (moving || dirty) { dirty = false; draw(); raf = requestAnimationFrame(frame) }
  }
  function touch() { dirty = true; if (!raf && read) { last = performance.now(); raf = requestAnimationFrame(frame) } }

  // all of the sheet in the window
  function fit() {
    if (!sheet || size.w < 2) return
    const board = boardOf(reachOf(sheet), size, sheet.marks?.length ? KEYED : MARGIN, sheet.least ?? 8)
    cam = createMapCam(board, size, board.s * 9)
    touch()
  }
  // closer, with the activity it was opened at in the middle
  let at = null
  function near() { const m = cam && at && sheet.marks?.find(q => q.id === at.id); if (m) { cam.look(...m.at, cam.at.s * 2.2, true); touch() } }
  function open(floor) {
    sheet = read(floor); text()
    pick.hidden = !sheet.floors
    pick.replaceChildren(...(sheet.floors ?? []).map(f => { const b = document.createElement('button'); b.type = 'button'; b.textContent = f.label; b.dataset.at = f.at; b.classList.toggle('mine', f.here); b.setAttribute('aria-pressed', String(f.at === sheet.floor)); if (f.here) b.setAttribute('aria-label', `${f.label}, där du är`); return b }))
    root.classList.toggle('blank', !!sheet.blank)
    marks.replaceChildren(...(sheet.marks ?? []).map(m => { const b = document.createElement('button'); b.type = 'button'; b.dataset.id = m.id; b.classList.toggle('faint', !!m.faint); b.innerHTML = icon(m.kind, m.done); b.setAttribute('aria-label', `${KINDS[m.kind]}: ${m.title}${m.done ? ', klart' : ''}`); return b }))
    if (!sheet.marks?.some(m => m.id === chosen)) chosen = null
    over = null; tell(); fit()
  }
  // the line at the bottom: the one pointed at or pressed, or else what the marks mean and how many of each are done
  function tell() {
    const list = sheet.marks ?? [], m = list.find(q => q.id === (over ?? chosen))
    about.hidden = !list.length
    for (const b of marks.children) { b.classList.toggle('on', b.dataset.id === m?.id); b.setAttribute('aria-pressed', String(b.dataset.id === chosen)) }
    if (m) {
      const t = document.createElement('b'), p = document.createElement('span')
      t.textContent = m.title; p.textContent = m.progress && !m.text.includes(m.progress) ? `${m.text.replace(/\.$/, '')}. ${m.progress}` : m.text
      about.innerHTML = icon(m.kind, m.done); about.append(t, p)
    } else about.replaceChildren(...Object.keys(KINDS).flatMap(kind => {
      const of = list.filter(q => q.kind === kind), q = document.createElement('span'), n = of.filter(a => a.done).length
      // (a main mission that is all over the place has no mark, so here it is said what it is)
      const all = kind === 'main' && todo.find(a => a.kind === kind && !a.at)
      if (!of.length && !all) return []
      q.className = 'key'; q.innerHTML = icon(kind); q.append(all ? all.text : kind === 'main' || kind === 'other' || kind === 'clue' ? KINDS[kind] : `${KINDS[kind]} ${n} av ${of.length}`)
      return [q]
    }))
    about.classList.toggle('one', !!m)
  }
  const choose = id => { chosen = id; over = null; tell() }
  marks.addEventListener('click', e => { const b = e.target.closest('button'); if (b) choose(b.dataset.id === chosen ? null : b.dataset.id) })
  const point = (e, on) => { const b = e.target.closest?.('button'); if (!b || !sheet || e.pointerType === 'touch') return; over = on ? b.dataset.id : null; tell() }
  marks.addEventListener('pointerover', e => point(e, true)); marks.addEventListener('pointerout', e => point(e, false))
  marks.addEventListener('focusin', e => { if (e.target.matches(':focus-visible')) point(e, true) }); marks.addEventListener('focusout', e => point(e, false))
  function text() { say.textContent = sheet.say ?? ''; cv.setAttribute('aria-label', ['Karta', ...new Set(sheet.areas.map(a => a.name).filter(Boolean))].join(', ')) }
  const turn = n => { at = null; open(n); pick.querySelector('[aria-pressed=true]')?.focus({ preventScroll: true }) }
  pick.addEventListener('click', e => { const b = e.target.closest('button'); if (b) turn(+b.dataset.at) })
  pick.addEventListener('keydown', e => {
    const to = { ArrowUp: 'previousElementSibling', ArrowDown: 'nextElementSibling' }[e.key]; if (!to) return
    e.preventDefault(); const b = e.target[to]; if (b) turn(+b.dataset.at)
  })

  // ---------- the hand ----------
  const held = new Map(); let trail = [], gap = 0, dragged = 0
  const zoom = (k, x, y) => { if (!cam) return; cam.zoom(k, x, y); if (reduce) Object.assign(cam.at, cam.to); touch() }
  cv.addEventListener('pointerdown', e => { if (e.button || !cam) return; cv.setPointerCapture(e.pointerId); held.set(e.pointerId, [e.offsetX, e.offsetY]); trail = []; gap = 0; if (held.size === 1) dragged = 0; else dragged = 99; cv.classList.add('held'); cam.look(cam.at.x, cam.at.z, cam.at.s, true) })
  cv.addEventListener('pointermove', e => {
    const was = held.get(e.pointerId); if (!was) return
    const p = [e.offsetX, e.offsetY]; held.set(e.pointerId, p); dragged += Math.hypot(p[0] - was[0], p[1] - was[1])
    if (held.size === 1) { cam.drag(p[0] - was[0], p[1] - was[1]); trail.push([e.timeStamp, ...p]); while (trail.length > 2 && e.timeStamp - trail[0][0] > 90) trail.shift() } else {
      const [a, b] = [...held.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1])
      if (gap) { cam.zoom(d / gap, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); Object.assign(cam.at, cam.to) }
      gap = d
    }
    touch()
  })
  const up = e => {
    if (!held.delete(e.pointerId)) return
    gap = 0
    if (held.size) return
    cv.classList.remove('held')
    // (pressed beside the marks: none of them)
    if (dragged < 6 && chosen && sheet) choose(null)
    const a = trail[0], b = trail.at(-1)
    if (!reduce && a && b && b[0] - a[0] > 15 && e.timeStamp - b[0] < 60) { const s = 1000 / (b[0] - a[0]); cam.fling((b[1] - a[1]) * s, (b[2] - a[2]) * s); touch() }
  }
  cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up)
  cv.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-Math.max(-120, Math.min(120, e.deltaY * (e.deltaMode === 1 ? 33 : 1))) * (e.ctrlKey ? .012 : .0028)), e.offsetX, e.offsetY) }, { passive: false })
  cv.addEventListener('dblclick', e => zoom(2, e.offsetX, e.offsetY))
  cv.addEventListener('keydown', e => {
    if (!cam) return
    const d = 120 / cam.to.s, go = { ArrowLeft: [-d, 0], ArrowRight: [d, 0], ArrowUp: [0, -d], ArrowDown: [0, d] }[e.key]
    if (go) { e.preventDefault(); cam.look(cam.to.x + go[0], cam.to.z + go[1]); touch() } else if (e.key === '+' || e.key === '=') zoom(1.6); else if (e.key === '-') zoom(1 / 1.6)
  })
  new ResizeObserver(() => {
    const w = root.clientWidth, h = root.clientHeight
    if (!w || !h) return
    dpr = Math.min(2, devicePixelRatio || 1); size.w = w; size.h = h; cv.width = Math.round(w * dpr); cv.height = Math.round(h * dpr)
    if (C) { fit(); if (at) near() }
  }).observe(root)

  return {
    // make(floor): the sheet, of the floor one is on when none is given. to: an activity to open it at; all: every one there
    // is, those without a place too
    show(box, make, to = null, all = []) { read = make; todo = all; at = to?.at ? to : null; chosen = at?.id ?? null; box.append(root); colours(); open(at?.at.floor ?? null); near() },
    hide() { read = sheet = cam = at = chosen = over = null; cancelAnimationFrame(raf); raf = 0; held.clear(); root.remove() },
  }
}
