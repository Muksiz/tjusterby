// What Sista simmaren says over the picture (index.html #swim): the game of the room one is in, a question from the sauna, the
// swim pass with a stamp for every game, and a colour laid over it all (steam, dark, the light one wakes to).
import { GAMES } from './swimgames.js'
import { ROOMS } from '../world/bath/bathplan.js'

// cleared(): the ids of the games done; sfx(name)
export function createSwimHud({ cleared, sfx, timers }) {
  const $ = s => document.querySelector(s), box = $('#swim'), task = $('#task'), ask = $('#ask'), card = $('#card'), film = $('#film')
  let asked = null, timer = 0, on = false, last = null
  const text = (el, t) => { if (el.textContent !== t) el.textContent = t }
  function stamps() {
    const have = new Set(cleared())
    text($('#cardn'), `${have.size} av ${GAMES.length} stämplar`)
    $('#cards').replaceChildren(...GAMES.map(g => { const li = document.createElement('li'), b = document.createElement('b'), s = document.createElement('span'), done = have.has(g.id); b.textContent = done ? g.name : ROOMS[g.room].name; s.textContent = done ? ROOMS[g.room].name : ''; li.className = done ? 'done' : ''; li.append(b, s); return li }))
    card.classList.toggle('full', have.size === GAMES.length)
  }
  function answer(i) { if (!asked || i >= asked.answers.length) return; const q = asked; close(); sfx('key'); q.reply(i) }
  function close() { timers.cancel(timer); asked = null; ask.hidden = true }
  function flip() { if (!card.hidden) { card.hidden = true; return } stamps(); card.hidden = false; sfx('paper') }
  addEventListener('keydown', e => {
    if (!on || e.ctrlKey || e.metaKey || e.altKey || e.repeat) return
    if (asked && e.code === 'KeyX') { e.preventDefault(); const { never } = asked; close(); never?.(); return }
    if (asked && e.key >= '1' && e.key <= '9') { e.preventDefault(); answer(+e.key - 1) } else if (e.code === 'KeyB') { e.preventDefault(); flip() }
  })
  ask.addEventListener('click', e => { const b = e.target.closest('button'); if (b) { b.blur(); answer(+b.dataset.n) } })
  $('#cardkey').addEventListener('click', e => { e.currentTarget.blur(); flip() })
  card.addEventListener('click', flip)
  return {
    show(v) { on = v; box.hidden = !v; if (!v) { close(); card.hidden = true; this.task(null); this.overlay('0 0 0', 0) } else this.count() },
    count() { text($('#cardc'), `${cleared().length} av ${GAMES.length}`) },
    task(q) {
      task.hidden = !q
      // (one who walks away from a question has not answered it)
      if (asked && q?.id !== asked.at) { const { never } = asked; close(); never?.() }
      if (!q) { last = null; return }
      if (last !== q.id) { last = q.id; text($('#taskt'), q.name); text($('#taskh'), q.how) }
      text($('#tasks'), q.status); $('#tasks').hidden = !q.status; task.classList.toggle('done', q.done)
    },
    ask(question, answers, then, never) {
      close(); asked = { answers, reply: then, never, at: last }
      text($('#askt'), question + ' · X Avbryt')
      $('#asks').replaceChildren(...answers.map((a, i) => { const b = document.createElement('button'), k = document.createElement('kbd'); b.type = 'button'; b.dataset.n = i; k.textContent = i + 1; b.append(k, a); return b }))
      ask.hidden = false; timer = timers.after(() => { close(); never?.() }, 30e3)
    },
    overlay(colour, alpha) { film.style.background = `rgb(${colour})`; film.style.opacity = alpha },
    get asking() { return !!asked },
  }
}
