// The five councillors' faces in the council chamber (voteroom.js), in votes.js COUNCIL's order, as SVG strings. Each has every
// expression in it; voteroom.css shows the one that data-mood on the seat asks for (calm, think, yes, no). No DOM.
const INK = '#2a1c14'
const eyes = (y = 50, d = 13) => `<g class="eyes"><circle cx="${50 - d}" cy="${y}" r="3.1" fill="${INK}"/><circle cx="${50 + d}" cy="${y}" r="3.1" fill="${INK}"/></g>
  <g class="happy" fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"><path d="M${46 - d} ${y + 1}q4-6 8 0M${46 + d} ${y + 1}q4-6 8 0"/></g>`
const brows = (c, y = 41, d = 13) => `<g fill="none" stroke="${c}" stroke-width="3.2" stroke-linecap="round"><path class="calmb" d="M${44 - d} ${y}h12M${44 + d} ${y}h12"/><path class="thinkb" d="M${44 - d} ${y - 1}l12-4M${44 + d} ${y - 5}l12 4"/><path class="angry" d="M${44 - d} ${y - 3}l12 6M${44 + d} ${y + 3}l12-6"/></g>`
const mouth = (y = 69) => `<g fill="none" stroke="${INK}" stroke-width="2.8" stroke-linecap="round"><path class="calmm" d="M43 ${y}h14"/><path class="thinkm" d="M42 ${y}q4-4 8 0t8 0"/><path class="sad" d="M41 ${y + 4}q9-9 18 0"/></g><path class="smile" d="M39 ${y - 3}q11 15 22 0z" fill="#7c2420" stroke="${INK}" stroke-width="2"/>`
const sweat = '<path class="sweat" d="M77 34q5 8 0 11q-5-3 0-11z" fill="#8fd3f0"/>'
const body = (coat, shirt, more = '') => `<path d="M12 104q2-24 26-27h24q24 3 26 27z" fill="${coat}"/><path d="M38 77l12 17 12-17z" fill="${shirt}"/>${more}`
const head = (skin, rx = 25, ry = 29) => `<rect x="42" y="68" width="16" height="15" fill="${skin}" filter="brightness(.9)"/><ellipse cx="${50 - rx}" cy="53" rx="4" ry="6" fill="${skin}"/><ellipse cx="${50 + rx}" cy="53" rx="4" ry="6" fill="${skin}"/><ellipse cx="50" cy="51" rx="${rx}" ry="${ry}" fill="${skin}"/>`
const tie = c => `<path d="M47 80h6l2 20h-10z" fill="${c}"/>`

export const PORTRAITS = [
  // Bengt: bald on top, a red nose and a big moustache
  body('#4a3326', '#efe6d2', tie('#a5372b')) + head('#eeb592', 28, 29) + `<path d="M21 52q-3-18 7-24q-2 12-2 24zM79 52q3-18-7-24q2 12 2 24z" fill="#a9a196"/>` + eyes() + brows('#a9a196')
    + mouth(73) + `<path d="M30 67q10-9 20-2q10-7 20 2q-10 5-20 0q-10 5-20 0z" fill="#a9a196"/><circle cx="50" cy="58" r="6.5" fill="#d8604c"/>` + sweat,
  // Pirjo: a red bob, lipstick, pearls and a lobster on her lapel
  `<path d="M19 72q-7-54 31-56q38 2 31 56z" fill="#a33a22"/>` + body('#27506b', '#f3d9c4', '<g fill="#fff6e6"><circle cx="40" cy="81" r="2.4"/><circle cx="45" cy="85" r="2.4"/><circle cx="50" cy="87" r="2.4"/><circle cx="55" cy="85" r="2.4"/><circle cx="60" cy="81" r="2.4"/></g><path d="M73 86q4 4 0 10q-4-6 0-10M69 85q-3-4 1-5M77 85q3-4-1-5" fill="#e5482f" stroke="#e5482f" stroke-width="2"/>')
    + head('#f6cfae', 24, 28) + '<path d="M25 46q4-25 25-25t25 25q-16-3-25-14q-9 11-25 14z" fill="#a33a22"/>' + eyes(52) + brows('#7c2b19', 44) + `<path d="M50 54l-3 8h5" fill="none" stroke="#c98f6e" stroke-width="2"/>` + mouth(70) + sweat,
  // Ulf: thick glasses, a side parting and a railwayman's cap
  body('#2f4a38', '#dfe8ef', tie('#d8a53a')) + head('#f1c6a0', 23, 30) + '<path d="M27 42v10q-3-4-2-10zM73 42v10q3-4 2-10z" fill="#6b4a2b"/><path d="M24 34q2-17 26-17t26 17q-26-6-52 0z" fill="#1f3f6d"/><path d="M22 36q28-10 56 0q-8 5-28 4t-28-4z" fill="#132946"/><circle cx="50" cy="26" r="4" fill="#e4b45c"/>'
    + eyes(53) + brows('#6b4a2b', 44) + `<g fill="rgb(210 235 255 / .25)" stroke="${INK}" stroke-width="2.4"><circle cx="37" cy="53" r="9"/><circle cx="63" cy="53" r="9"/><path d="M46 52q4-3 8 0" fill="none"/></g>` + mouth(71) + sweat,
  // Rauno: slicked black hair, a gold chain and a thin moustache
  body('#5d2346', '#1d1a22', '<path d="M39 79q11 17 22 0" fill="none" stroke="#f0c24a" stroke-width="3"/><circle cx="50" cy="89" r="3.6" fill="#f0c24a"/>') + head('#d99c6c', 24, 29) + '<path d="M24 50q-4-31 26-32q30 1 26 32q-3-16-12-20q-14 5-31 1q-6 6-9 19z" fill="#17141a"/><path d="M34 23q14-5 29 1" stroke="#55506a" stroke-width="2.4" fill="none"/>'
    + eyes(51) + brows('#17141a', 42) + '<path d="M50 53l-3 9h6" fill="none" stroke="#a86d45" stroke-width="2"/><path d="M40 66q5-3 10 0q5-3 10 0" fill="none" stroke="#17141a" stroke-width="2.6"/>' + mouth(72) + sweat,
  // Greta: a grey bun, a green cardigan and a leaf
  '<circle cx="50" cy="14" r="10" fill="#c9cdca"/>' + body('#3f7a45', '#f4f1e4', '<path d="M70 84q10-2 9 9q-10 1-9-9z" fill="#a7d06f"/>') + head('#f3ccb0', 24, 28) + '<path d="M25 50q-3-30 25-31q28 1 25 31q-5-19-25-20q-20 1-25 20z" fill="#d9dcd9"/>' + eyes(52) + brows('#9da39f', 43)
    + `<g fill="none" stroke="#7a5b2a" stroke-width="1.8"><path d="M29 54h16q-1 7-8 7t-8-7zM55 54h16q-1 7-8 7t-8-7zM45 54h10"/></g>` + mouth(70) + sweat,
].map(s => `<svg viewBox="0 0 100 100" aria-hidden="true">${s.replaceAll(' filter="brightness(.9)"', '')}</svg>`)
