// Borgåbladet as it is read: an edition (paper.js) as a page. The player reads it over the map (main.js showPaper), or on
// the computer at home (story/computer.js) out of the Tycoon save, as the map is not loaded there. No DOM here: strings. The look is bladet.css.

// where the Tycoon game is saved (main.js writes it; '-dev' after it in developer mode)
export const TYCOON_SAVE = 'tjusterby-story-idle'

// the editions in a save (null: there is none yet), the newest first
export function editions(save) {
  const list = save?.paper?.list
  return Array.isArray(list) ? list.filter(ed => ed?.head && Array.isArray(ed.letters) && Array.isArray(ed.items)).reverse() : []
}
export const issueName = ed => ed.extra ? `Extranummer, nr ${ed.no}` : `Nr ${ed.no}`

// an edition as a page: laid out by bladet.css. Over the map it gets a cross (close) and links to the numbers before and after (nav)
export function paperPage(ed, { close = '', nav = '' } = {}) {
  const l = ed.letters[0]
  return `<div class="top"><div class="mast">Borgåbladet</div><span>${issueName(ed)}</span>${close}</div>
    <div class="front${ed.items.length ? '' : ' alone'}">
      <section><h2 id="ph">${ed.head}</h2><p class="lead">${ed.text}</p>${l ? `<blockquote><p>”${l.t}”</p><cite>${l.s}</cite></blockquote>` : ''}</section>
      ${ed.items.length ? `<ul>${ed.items.map(x => `<li><h3>${x.h}</h3><p>${x.t}</p></li>`).join('')}</ul>` : ''}
    </div>${nav}`
}
