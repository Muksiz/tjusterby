// The red book on the desk at home, once all of Arkivet 1975 is seen (docs/story-mode.md, Side missions): a page for each film with
// its paragraph (side.js PAGES), two at a time. A click on a page plays its film again; where the video isn't there nothing
// happens, and nothing says so. The book as a thing is assets/home/redbook.js. Loaded when it is opened.
import '@fontsource/caveat/latin-600.css'
import './redbook.css'
import { PAGES as SHOWS, filmOf } from './side.js'

// how long a film may take to be found, after a click (ms)
const FOUND = 6000
const PAW = '<svg viewBox="0 0 60 56" aria-label="Ett tassavtryck" role="img"><ellipse cx="30" cy="38" rx="15" ry="12.5"/><ellipse cx="9" cy="24" rx="6" ry="8" transform="rotate(-24 9 24)"/><ellipse cx="22" cy="11" rx="6" ry="8.5" transform="rotate(-8 22 11)"/><ellipse cx="39" cy="11" rx="6" ry="8.5" transform="rotate(8 39 11)"/><ellipse cx="51" cy="24" rx="6" ry="8" transform="rotate(24 51 24)"/></svg>'
const page = (n, i) => { const f = { ...filmOf(n), ...filmOf(n).leaf }; return `<button type="button" class="leaf" data-n="${i}" style="--hand:${i}"><b>${f.year}</b><strong>${f.title}</strong><span>${f.text.map((t, k) => `<span${f.loud === k ? ' class="loud"' : ''}>${t}</span>${f.paw && !k ? PAW : ''}`).join('')}</span><i>${i + 1} av ${SHOWS.length}</i></button>` }

// dlg: the dialog; films: films.js's; closed(): the player has shut it
export function createRedBook(dlg, { films, closed, sound = () => {} }) {
  let at = 0, asked = 0, playing = false
  const PAGES = SHOWS.length, q = s => dlg.querySelector(s)
  dlg.innerHTML = `<div class="leaves" tabindex="-1" autofocus>${SHOWS.map(page).join('')}</div><button type="button" class="turn" data-by="-2" aria-label="Föregående uppslag"></button><button type="button" class="turn" data-by="2" aria-label="Nästa uppslag"></button>`
  function draw() {
    for (const el of dlg.querySelectorAll('.leaf')) el.hidden = +el.dataset.n >> 1 !== at >> 1
    q('[data-by="-2"]').disabled = at < 2; q('[data-by="2"]').disabled = at + 2 >= PAGES
    // (the page or the arrow that had the keyboard may be gone: the book keeps it)
    const a = document.activeElement; if (dlg.open && (a === document.body || a.hidden || a.disabled)) q('.leaves').focus()
  }
  function turn(by) { const to = at + by; if (to < 0 || to >= PAGES) return; at = to; asked++; sound('paper'); draw() }
  async function play(i) {
    const n = SHOWS[i]
    // (another page clicked, or the book shut, while this one was looked for)
    const mine = ++asked, state = await films.known(n, FOUND)
    if (mine !== asked || !dlg.open || state !== 'finns') return
    playing = true; dlg.close()
    try { await films.play(n) } catch (err) { console.error(err) }
    playing = false; dlg.showModal()
  }
  dlg.addEventListener('click', e => {
    if (e.target === dlg) return dlg.close()
    const leaf = e.target.closest('.leaf'), to = e.target.closest('.turn')
    if (leaf) play(+leaf.dataset.n); else if (to) turn(+to.dataset.by)
  })
  // (Esc that ended the film is still down as the book opens again: it goes on saying so)
  dlg.addEventListener('keydown', e => { if (e.key === 'Escape' && e.repeat) return e.preventDefault(); const by = { ArrowLeft: -2, ArrowRight: 2, KeyA: -2, KeyD: 2 }[e.code]; if (by) { e.preventDefault(); turn(by) } })
  dlg.addEventListener('close', () => { if (playing) return; asked++; films.drop(); closed() })
  return { open() { at = 0; draw(); if (!dlg.open) dlg.showModal() }, get playing() { return playing } }
}
