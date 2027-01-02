// Borgåbladet as it is read: an edition (paper.js) as a page. The player reads it on the computer at home (story/computer.js)
// out of the Tycoon save, as the map is not loaded there; the map shows only the extra edition when Hammars goes under
// (main.js). No DOM here: strings. The look is bladet.css.

// where the Tycoon game is saved (main.js writes it; '-dev' after it in developer mode)
export const TYCOON_SAVE = 'tjusterby-story-idle'

// the editions in a save (null: there is none yet), the newest first
export function editions(save) {
  const list = save?.paper?.list
  return Array.isArray(list) ? list.filter(ed => ed?.head && ed.quote && ed.ad && Array.isArray(ed.letters) && Array.isArray(ed.items)).reverse() : []
}
export const issueName = ed => ed.extra ? `Extranummer, nr ${ed.no}` : `Nr ${ed.no}`

export const moodClass = m => m >= 60 ? 'nöjd' : m >= 30 ? 'avvaktande' : 'sur'
export function face(m, name) {
  const how = moodClass(m)
  const mouth = m >= 60 ? 'M-3.4 1.4Q0 5 3.4 1.4' : m >= 30 ? 'M-3 2.6H3' : 'M-3.4 4.2Q0 .6 3.4 4.2'
  const brows = m < 30 ? '<path d="M-4.6-4.6L-1.4-3M4.6-4.6L1.4-3" stroke="#3a2a1a" stroke-width="1.2" stroke-linecap="round"/>' : ''
  return `<span title="${name}: ${how}"><svg viewBox="-7 -7 14 14" aria-hidden="true"><circle r="6.3" fill="${m >= 60 ? '#f2c38f' : m >= 30 ? '#e3c29f' : '#f08a6c'}" stroke="#3a2a1a" stroke-width=".8"/>`
    + `<circle cx="-2.2" cy="-1.4" r=".9" fill="#3a2a1a"/><circle cx="2.2" cy="-1.4" r=".9" fill="#3a2a1a"/>${brows}`
    + `<path d="${mouth}" fill="none" stroke="#3a2a1a" stroke-width="1.1" stroke-linecap="round"/></svg></span>`
}
const MOODNUM = { nöjd: 80, avvaktande: 45, sur: 10 }
// a Hammarsbo, from under the water: blue, round-mouthed, with bubbles
const UNDER_FACE = `<span title="Hammarsbo"><svg viewBox="-7 -11 14 18" aria-hidden="true"><circle r="6.3" fill="#8fc3d6" stroke="#1d5268" stroke-width=".8"/><circle cx="-2.2" cy="-1.4" r=".9" fill="#1d5268"/><circle cx="2.2" cy="-1.4" r=".9" fill="#1d5268"/><circle cx="0" cy="2.6" r="1.3" fill="none" stroke="#1d5268" stroke-width="1"/><circle cx="2.6" cy="-8" r="1" fill="none" stroke="#2c86a0" stroke-width=".6"/><circle cx="4.4" cy="-10" r=".7" fill="none" stroke="#2c86a0" stroke-width=".5"/><circle cx="1.4" cy="-10.3" r=".5" fill="none" stroke="#2c86a0" stroke-width=".5"/></svg></span>`
const stop = t => /[.!?]$/.test(t) ? t : `${t}.`
// an edition as a page: laid out by bladet.css. close: what ends it, a button or nothing
export function paperPage(ed, close = '') {
  const q = ed.quote
  return `<div class="mast">Borgåbladet</div>
    ${ed.extra ? '<div class="kick">Extranummer</div>' : ''}
    <h2 id="ph">${ed.head}</h2>
    <p class="lead">${ed.text}</p>
    <div class="cols">
      <section><h3>Nyheter</h3>${ed.items.length ? `<ul>${ed.items.map(x => `<li><b>${stop(x.h)}</b> ${x.t}</li>`).join('')}</ul>` : '<p class="none">Inga fler nyheter.</p>'}${ed.poll ? `<p class="poll">${ed.poll}</p>` : ''}</section>
      <section><h3>Insändare</h3>${ed.letters.map(l => `<blockquote><p>${l.t}</p><cite>${l.s}</cite>${l.reply ? `<em>${l.reply}</em>` : ''}</blockquote>`).join('')}</section>
    </div>
    <figure class="pq${q.under ? ' under' : ''}">${q.under ? UNDER_FACE : face(MOODNUM[q.mood], q.who)}<blockquote>”${q.text}”</blockquote><figcaption>${q.who}, ${q.role || 'fullmäktige'}</figcaption></figure>
    <aside class="pad"><b>${stop(ed.ad.h)}</b> ${ed.ad.t}</aside>
    <p class="wx">Väder: ${ed.weather}</p>${close}`
}
