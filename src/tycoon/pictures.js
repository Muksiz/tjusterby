// The pictures in the panel (main.js), of what there is to build and the projects: public/menu/, drawn by scripts/menuart.js out of the
// game's own models. What stands on a tile has two: the scenery, and the thing itself over it with its shadow, which move apart
// when the tile is pointed at (style.css, .pic). A project has one. Strings, no DOM.
const at = f => `${import.meta.env?.BASE_URL ?? '/'}menu/${f}.webp`
const img = (f, kind) => `<img class="${kind}" src="${at(f)}" alt="" draggable="false">`
export const tilePic = id => img(id, 'bg') + img(`${id}-fg`, 'fg')
// (the fork in the road is half of each way)
export const projPic = id => `<span class="th${id === 'fork' ? ' both' : ''}">${id === 'fork' ? img('tag', '') + img('dc', '') : img(id, '')}</span>`
// one of the cars for sale (scripts/garageart.js), on the bus's road
export const carPic = kind => `<span class="th car">${img('buss', '')}<img class="fg" src="${import.meta.env?.BASE_URL ?? '/'}garage/${kind}.webp" alt="" draggable="false"></span>`
export const LOCK = '<svg class="lk" viewBox="0 0 24 24" aria-hidden="true"><rect x="5" y="11" width="14" height="10" rx="2" fill="currentColor"/><path d="M8 11V8a4 4 0 0 1 8 0v3" fill="none" stroke="currentColor" stroke-width="2.4"/></svg>'
