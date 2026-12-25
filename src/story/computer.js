// The computer at home: one window with three tabs: Post, Karta and Borgåbladet, the paper Tycoon fills
// (its editions are read out of that game's save: the map it runs on is not loaded at home).
import { issueName, paperPage } from '../tycoon/bladet.js'
import { createMapView } from './mapview.js'
import { MISSIONS, inbox, mailOf, missionsOf, readMail, unread } from './state.js'
import { PHOTOS } from './naste.js'

const TABS = ['post', 'map', 'bladet']
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c])
// a paragraph of a mail, its addresses as links that open in a new tab
const linked = p => esc(p).replace(/https:\/\/[^\s<]+/g, u => `<a href="${u}" target="_blank" rel="noopener noreferrer">${u}</a>`)

// story: () => S; issues: () => Borgåbladet's editions, the newest first (bladet.js); hooks: leave(), open() → the ids of the map's regions that are open, you() and onYou() (mapview.js), changed() (something was read), reduce, sfx(name)
export function createComputer(root, { story, issues, open: lit, leave, you, onYou, changed, sfx, reduce = false }) {
  const $ = s => root.querySelector(s), panes = { post: $('#post'), map: $('#map'), bladet: $('#bladet') }
  let tab = 'post', open = false, mail = null, closing = null
  const map = createMapView($('#mapbox'), { pins: () => missionsOf(story()), open: lit, onPin: id => card(id), you, onYou, reduce })

  // ---------- the post ----------
  function drawPost() {
    const S = story(), list = inbox(S)
    $('#mails').innerHTML = list.map(m => `<li><button type="button" data-mail="${m.id}" class="${S.mails[m.id].read ? '' : 'new'}"${m.id === mail ? ' aria-current="true"' : ''}><b>${esc(m.subject)}</b><span>${esc(m.from)}</span></button></li>`).join('')
    const m = mail && mailOf(mail), at = $('#letter')
    if (!m) { at.innerHTML = list.length ? '<p class="none">Välj ett mejl.</p>' : ''; return }
    const shots = m.mission === 'naste' ? photos(S) : ''
    at.innerHTML = `<h2>${esc(m.subject)}</h2><p class="who"><b>${esc(m.from)}</b> <span>&lt;${esc(m.address)}&gt;</span></p>${m.body.map(p => `<p>${linked(p)}</p>`).join('')}${shots}`
    at.scrollTop = 0
  }
  function photos(S) {
    const P = S.missions.naste.photos, have = PHOTOS.filter(c => P[c.id])
    return have.length ? `<h3>Dina bilder</h3><ul class="shots">${have.map(c => `<li><img src="${esc(P[c.id])}" alt=""><span>${esc(c.title)}</span></li>`).join('')}</ul>` : ''
  }
  function show(id) { mail = id; if (readMail(story(), id)) changed(); drawPost(); badge() }
  function badge() { const n = unread(story()), b = $('#unread'); b.hidden = !n; b.textContent = n; $('[data-tab=post]').setAttribute('aria-label', n ? `Post, ${n} olästa` : 'Post') }

  // ---------- Borgåbladet ----------
  let editions = [], issue = null // the number (ed.no) of the one being read
  function drawIssue() {
    const ed = editions.find(e => e.no === issue) ?? editions[0], at = $('#issue')
    issue = ed?.no ?? null
    $('#issues').innerHTML = editions.map(e => `<li><button type="button" data-issue="${e.no}"${e === ed ? ' aria-current="true"' : ''}><b>${esc(e.head)}</b><span>${esc(issueName(e))}</span></button></li>`).join('')
    at.innerHTML = ed ? paperPage(ed) : ''
    at.scrollTop = 0
  }
  const read = no => { issue = no; drawIssue() }

  // ---------- the map ----------
  function card(id) {
    const q = missionsOf(story()).find(m => m.id === id), c = panes.map.querySelector('#mapcard')
    c.hidden = !q
    if (!q) return
    c.innerHTML = `<b>${esc(q.title)}</b>${q.place ? `<span>${esc(q.place)}</span>` : ''}<p>${esc(MISSIONS[id].blurb)}</p>`
    map.look(q.at[0], q.at[1], Math.max(map.cam.to.s, 1.1))
  }

  // (a press on the map itself, not on a dot or the card, puts the card away)
  panes.map.querySelector('canvas').addEventListener('pointerdown', () => { panes.map.querySelector('#mapcard').hidden = true })

  function pick(to) {
    tab = to
    if (document.activeElement?.dataset?.tab) $(`[data-tab=${to}]`).focus({ preventScroll: true })
    for (const t of TABS) { panes[t].hidden = t !== to; $(`[data-tab=${t}]`).setAttribute('aria-selected', String(t === to)) }
    map.show(open && to === 'map')
    if (to === 'post') { if (!mail) mail = inbox(story()).find(m => !story().mails[m.id].read)?.id ?? inbox(story())[0]?.id ?? null; if (mail && open) show(mail); else drawPost() }
    if (to === 'map') $('#mapcard').hidden = true
    if (to === 'bladet') { editions = issues(); read(null) }
  }

  root.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b) return
    const d = b.dataset
    if (d.tab) { sfx('key'); pick(d.tab) } else if (d.mail) { sfx('key'); show(d.mail) } else if (d.issue) { sfx('page'); read(+d.issue) } else if (b.id === 'pcoff') leave()
  })
  addEventListener('keydown', e => {
    if (!open || e.ctrlKey || e.metaKey || e.altKey) return
    if (e.key === 'Escape') { e.preventDefault(); leave() } else if ('123'.includes(e.key) && e.key) { sfx('key'); pick(TABS[e.key - 1]) } else if (tab === 'post' && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      const list = inbox(story()), i = list.findIndex(m => m.id === mail) + (e.key === 'ArrowDown' ? 1 : -1)
      if (list[i]) { e.preventDefault(); show(list[i].id) }
    } else if (tab === 'bladet' && (e.key === 'ArrowDown' || e.key === 'ArrowUp')) {
      const next = editions[editions.findIndex(x => x.no === issue) + (e.key === 'ArrowDown' ? 1 : -1)]
      if (next) { e.preventDefault(); read(next.no) }
    }
  })

  // from where the screen is in the room (rect, 0..1 of the window) out over the whole window, or back
  const grow = (rect, back) => {
    if (reduce || !rect) return null
    const small = { transform: `translate(${rect.x * 100}vw,${rect.y * 100}vh) scale(${rect.w},${rect.h})`, borderRadius: '24px' }, big = { transform: 'none', borderRadius: '0' }
    return root.animate(back ? [big, small] : [small, big], { duration: back ? 240 : 320, easing: 'cubic-bezier(.3,.7,.2,1)' })
  }
  let from = null
  return {
    get open() { return open }, get tab() { return tab }, map, pick, show,
    // Lend the same map and camera to the pause menu while the computer is off.
    pauseMap(host) {
      panes.map.querySelector('#mapcard').hidden = true
      if (host) host.append(panes.map)
      else root.append(panes.map)
      panes.map.hidden = !host
      map.show(!!host)
      if (host) map.refresh()
    },
    turnOn(rect) { closing?.cancel(); open = true; from = rect; root.hidden = false; badge(); pick(tab === 'post' || unread(story()) ? 'post' : tab); const a = grow(rect, false); $(`[data-tab=${tab}]`).focus({ preventScroll: true }); return a?.finished },
    async turnOff() { if (!open) return; open = false; map.show(false); const a = closing = grow(from, true); await a?.finished.catch(() => {}); if (!open) root.hidden = true },
    arrived() { badge(); if (!open) return; map.refresh(); if (tab === 'post') drawPost() },
    refresh() { badge(); drawPost(); map.refresh() },
  }
}

// the picture on the computer's screen as it stands on the desk: S the story
export function drawScreen(g, w, h, S) {
  const n = unread(S), list = inbox(S), f = (px, b = 500) => { g.font = `${b} ${px}px Rubik, sans-serif` }
  g.fillStyle = '#e9ede9'; g.fillRect(0, 0, w, h); g.fillStyle = '#000'; g.fillRect(0, 0, w, h * .1)
  g.textBaseline = 'middle'; g.textAlign = 'left'; g.fillStyle = '#fff'; f(26, 600)
  ;['Post', 'Karta', 'Borgåbladet'].reduce((x, t, i) => { g.globalAlpha = i ? .6 : 1; g.fillText(t, x, h * .052); return x + g.measureText(t).width + 44 }, 28); g.globalAlpha = 1
  g.fillStyle = '#fff'; g.fillRect(w * .32, h * .1, w * .68, h * .9)
  list.slice(0, 5).forEach((m, i) => { const y = h * .1 + i * 84, fresh = !S.mails[m.id].read; if (fresh) { g.fillStyle = '#f7dfae'; g.fillRect(0, y, w * .32, 84) } g.fillStyle = '#16221d'; f(20, fresh ? 700 : 500); g.fillText(m.subject.slice(0, 28), 24, y + 30); g.fillStyle = '#5c6b64'; f(18, 400); g.fillText(m.from, 24, y + 58) })
  g.fillStyle = '#16221d'; f(n ? 46 : 38, 700); g.fillText(n ? `${n} ${n > 1 ? 'nya mejl' : 'nytt mejl'}` : 'Inga nya mejl', w * .37, h * .24)
  g.fillStyle = '#c9d1cc'; for (let i = 0; i < 7; i++) g.fillRect(w * .37, h * (.36 + i * .07), w * (.5 - (i * 37 % 5) * .035), 12)
}
