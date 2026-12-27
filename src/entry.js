// The game's loading screens, after Grand Theft Auto's "entry screens": scenes from the game, one after the other,
// each sliding slowly by. The only ones there are: shown on the game's veil (index.html: from its start, in and out of the
// house and the levels, and out on the map), over the map's fade (world/index.js: on the way to Lovisa and back) and while the
// map loads by itself (map.html, for tools). The pictures are public/entry/<scene>.webp, made by scripts/entryart.js.

// the Supra, and the map in all seasons: shown on the way to anywhere
export const ANYWHERE = [
  'supra-e18', 'supra-vinter', 'supra-var',
  'domkyrkan', 'strandbodar', 'borga-regn', 'borga-vinter', 'borga-natt', 'borga-blodmane', 'tjusterby-host', 'skog', 'skargard', 'skoldvik-vinter',
]
// a place's own (the ids of story/places.js, and the boards'): only on the way there. A place that has none gets those above
export const OWN = {
  home: ['hem', 'hem-vinter', 'hem-tradgard', 'hem-morgon'], simmaren: ['simhall', 'simhall-kupol'],
  raffinaderi: ['raffinaderi', 'raffinaderi-topp'], emsalo: ['emsalo-hav', 'emsalo-brygga', 'emsalo-stuga'],
}

// How often the first scene is one of the place's own; how many scenes a wait has at most, and for how long each is alone
const OWN_FIRST = .4, SCENES = 4, EACH_MS = 7000
// (the last ones shown, which wait their turn before they come back)
const recent = [], REMEMBER = 8

// The scenes on the way to a place (its id, or null: out on the map), in the order they come
export function scenesTo(to, rnd = Math.random, seen = recent) {
  const draw = (from, not) => {
    const fresh = from.filter(s => !not.includes(s) && !seen.includes(s)), left = fresh.length ? fresh : from.filter(s => !not.includes(s))
    return left[Math.floor(rnd() * left.length)]
  }
  const own = (OWN[to] ?? []).filter(s => s !== seen.at(-1)), out = []
  if (own.length && rnd() < OWN_FIRST) out.push(draw(own, out))
  while (out.length < SCENES) out.push(draw(ANYWHERE, out))
  return out
}
function remember(scene) {
  recent.push(scene)
  if (recent.length > REMEMBER) recent.shift()
}

const WAIT_MS = 1200, FADE_MS = 600
const timers = new WeakMap()

// The scenes in box, on the way to a place. Done when the first can be drawn, or after WAIT_MS: what is
// loaded next may hold up the page. The next one is laid over it, clear until its time, once it is here and not before,
// so a page that is held up keeps the picture it has.
export function showScenes(box, to, base = import.meta.env.BASE_URL) {
  clearTimeout(timers.get(box))
  const up = box.querySelector(':scope > .entry')
  // (asked for again on the same way: the ones up go on)
  if (up?.way === (to ?? '') && !up.going) return up.shown
  up?.remove()
  const entry = Object.assign(document.createElement('div'), { className: 'entry', way: to ?? '', going: false }), t0 = performance.now()
  entry.setAttribute('aria-hidden', 'true')
  box.prepend(entry)
  let up1 = 0 // (how many have come up)
  const add = async (scene, i) => {
    const img = Object.assign(new Image(), { alt: '', src: `${base}entry/${scene}.webp` })
    try { await img.decode() } catch { return } // (a picture that doesn't come is passed over)
    if (!entry.isConnected) return
    img.className = up1++ ? i % 2 ? 'back' : '' : 'first'
    img.style.setProperty('--wait', `${Math.max(0, i * EACH_MS - (performance.now() - t0))}ms`)
    // (the ones under it let go of once it covers them: they are big, and never seen again)
    img.addEventListener('animationend', e => { if (e.animationName === 'entryfade') while (img.previousSibling) img.previousSibling.remove() })
    entry.append(img)
    remember(scene)
  }
  const [first, ...rest] = scenesTo(to), shown = add(first, 0)
  shown.then(async () => { for (const [i, scene] of rest.entries()) { if (!entry.isConnected) return; await add(scene, i + 1) } })
  return entry.shown = Promise.race([shown, new Promise(r => setTimeout(r, WAIT_MS))])
}
// gone once the fade over them is: at rest nothing of them is drawn or kept. now: at once
export function dropScenes(box, now = false) {
  clearTimeout(timers.get(box))
  const entry = box.querySelector(':scope > .entry'), drop = () => entry?.remove()
  if (entry) entry.going = true
  if (now) drop(); else timers.set(box, setTimeout(drop, FADE_MS))
}
