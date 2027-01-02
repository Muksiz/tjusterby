// The panel's section Leksaker (map.html #minesec): the cars and colour themes the player can buy for themselves. Its rules: extras.js;
// its themes' colours: panelthemes.css. main.js calls update() as often as it does the rest of the panel.
import './panelthemes.css'
import { buyCar, buyTheme, canBuyCar, canBuyTheme, carsShown, extrasOpen, hasTheme, nextTheme, themeOf, themesShown, wearTheme } from './extras.js'
import { PROJECTS } from './game.js'
import { eur } from './euro.js'
import { carPic } from './pictures.js'

// game(): Tycoon's save as it is now; have: the kinds of car the player has, a Set; changed(what, id): something was bought ('car',
// 'theme') or put on ('wear');
// wears: what else than the panel has the theme's look
export function createExtras(panel, { game, have, changed, wears = [] }) {
  const sec = panel.querySelector('#minesec'), cars = panel.querySelector('#minecars'), themes = panel.querySelector('#minethemes')
  let sig = ''
  function draw(S) {
    cars.innerHTML = carsShown(S, have).map(c => `<button class="row" data-car="${c.kind}" type="button">
      ${carPic(c.kind)}
      <span class="rt"><b>${c.n}</b><span>${c.d}</span></span><span class="rc"><span class="cost">${eur(c.cost)}</span></span></button>`).join('')
    const shown = themesShown(S), on = themeOf(S), own = shown.some(t => hasTheme(S, t.id)), next = shown.length ? nextTheme(S) : null
    // (the panel's own look is there to go back to once there is another)
    themes.innerHTML = [...own ? [{ id: '', n: 'Original' }] : [], ...shown].map(t => {
      const mine = !t.id || hasTheme(S, t.id)
      return `<button class="theme" data-theme-id="${t.id}" type="button"${mine ? ` aria-pressed="${(t.id || null) === on}"` : ''}>
        <span class="swatch" data-skin="${t.id}" aria-hidden="true"></span><b>${t.n}</b><span class="cost">${mine ? (t.id || null) === on ? 'På' : 'Använd' : eur(t.cost)}</span></button>`
    }).join('') + (next ? `<div class="theme locked"><span class="swatch" data-skin="${next.id}" aria-hidden="true"></span><b>${next.n}</b><span class="when">Öppnas efter ${PROJECTS.find(p => p.id === next.after).n}</span></div>` : '')
    themes.hidden = !shown.length
  }
  function update() {
    const S = game(), s = JSON.stringify([extrasOpen(S, have), carsShown(S, have).map(c => c.kind), themesShown(S).map(t => t.id), S.mine.themes, themeOf(S)])
    if (s !== sig) {
      sig = s
      const on = themeOf(S), open = extrasOpen(S, have)
      for (const el of [panel, ...wears]) if (on) el.dataset.skin = on; else delete el.dataset.skin
      sec.hidden = !open
      // (whoever bought it with the keyboard is still there)
      const at = document.activeElement?.dataset?.themeId
      if (open) draw(S)
      if (at !== undefined) themes.querySelector(`[data-theme-id="${at}"]`)?.focus()
    }
    if (sec.hidden) return
    for (const b of cars.children) { const off = !canBuyCar(S, have, b.dataset.car); if (b.disabled !== off) b.disabled = off }
    for (const b of themes.querySelectorAll('button')) { const id = b.dataset.themeId, off = !!id && !hasTheme(S, id) && !canBuyTheme(S, id); if (b.disabled !== off) b.disabled = off }
  }
  sec.addEventListener('click', e => {
    const car = e.target.closest('[data-car]')?.dataset.car, id = e.target.closest('[data-theme-id]')?.dataset.themeId, S = game()
    if (car) { if (buyCar(S, have, car)) changed('car', car) } else if (id !== undefined) {
      if (id && !hasTheme(S, id)) { if (buyTheme(S, id)) changed('theme', id) } else if (wearTheme(S, id || null)) changed('wear', id)
    }
  })
  return { update }
}
