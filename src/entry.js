// The loading screens, after Grand Theft Auto's "entry screens": a painted scene from the game with a character in front
// of it, each drifting its own way. While the game starts, the START scenes follow each other (index.html shows them
// before any script of the game is here); on the way to a place, Lovisa or a mission there is one, of where one is going.
// The pictures are public/entry/<scene>.webp and <scene>-who.svg, made by scripts/entryart.js. A character is any picture
// on a transparent ground, 7:10 and cut at the bottom, so one of the game's own people can take a silhouette's place.

// where each scene's character stands
export const SIDES = {
  marknad: 'right', station: 'right', aker: 'left', skog: 'left', skoldvik: 'right',
  lovisa: 'right', hem: 'right', simhall: 'left', raffinaderi: 'right', emsalo: 'right', datacenter: 'left',
}
export const START = ['marknad', 'station', 'aker', 'skog', 'skoldvik']

// the scene on the way into a place (the ids of fpplaces.js and the story's places.js) or to a board, and out of a place
const INTO = { home: 'hem', simhall: 'simhall', raffinaderi: 'raffinaderi', emsalo: 'emsalo', datacenter: 'datacenter', lovisa: 'lovisa', main: 'station' }
const OUT_OF = { home: 'aker', simhall: 'marknad', raffinaderi: 'skoldvik' }
export const sceneInto = id => INTO[id] ?? START[0]
export const sceneOutOf = id => OUT_OF[id] ?? START[0]

const WAIT_MS = 1200, FADE_MS = 600
const timers = new WeakMap()

// The scene behind the text in box (the map's fade, the story's veil). Done when its pictures can be drawn, or after
// WAIT_MS: what is loaded next may hold up the page, and the drift goes on without it only once they are there.
export function showScene(box, id, base = import.meta.env.BASE_URL) {
  clearTimeout(timers.get(box))
  let entry = box.querySelector(':scope > .entry')
  if (entry?.dataset.scene === id) return entry.shown
  entry?.remove()
  entry = Object.assign(document.createElement('div'), { className: 'entry one' })
  entry.dataset.scene = id
  entry.setAttribute('aria-hidden', 'true')
  const slide = Object.assign(document.createElement('div'), { className: `slide ${SIDES[id]}` })
  const pictures = [['place', '.webp'], ['who', '-who.svg']].map(([className, end]) => Object.assign(new Image(), { className, alt: '', src: `${base}entry/${id}${end}` }))
  slide.append(...pictures); entry.append(slide); box.prepend(entry)
  // (a picture that doesn't come leaves the plain dark ground)
  entry.shown = Promise.race([
    Promise.all(pictures.map(p => p.decode().then(() => p.classList.add('in'), () => {}))),
    new Promise(r => setTimeout(r, WAIT_MS)),
  ])
  return entry.shown
}
// gone once the fade over it is: at rest nothing of it is drawn or kept. now: at once
export function dropScene(box, now = false) {
  clearTimeout(timers.get(box))
  const drop = () => box.querySelector(':scope > .entry')?.remove()
  if (now) drop(); else timers.set(box, setTimeout(drop, FADE_MS))
}
