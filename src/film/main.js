// The intro film's page (intro.html): its small map loads (world.js), its progress on black; then the title cards; then
// the film, the old 745's winter night drive (scene.js) with its sound (soundtrack.js); then the game (index.html) and
// its own loading screen. "Hoppa över" (or Esc) goes straight to the game. cinematics/drive745/ renders the same film to
// a video.
import '@fontsource/inter/500.css'
import { createFilmWorld } from './world.js'
import { filmScene } from './scene.js'
import { filmSoundtrack } from './soundtrack.js'
import { engineAudio } from '../sound.js'
import { titleFrame, TITLE_TOTAL } from '../intro/state.js'

const $ = s => document.querySelector(s)
const titleText = $('#title-text'), titleScreen = $('#title-screen'), veil = $('#fade-veil'), loading = $('#loading')

// where the game is: index.html beside this page, or where a <meta name="tjusterby-game"> says (a build that serves
// the film as its own index.html)
const GAME = document.querySelector('meta[name="tjusterby-game"]')?.content || './'
let gone = false
// to the game: its own loading screen, then the game (the query kept: ?dev and the like)
function toGame() {
  if (gone) return
  gone = true
  veil.hidden = false; veil.style.opacity = '1'
  location.href = GAME + location.search
}
$('#skip').addEventListener('click', toGame)
addEventListener('keydown', e => { if (e.key === 'Escape') toGame() })
// (sound starts with the first click or key, sound.js; the button only says so)
const soundBtn = $('#sound')
soundBtn.addEventListener('click', () => { soundBtn.hidden = true })

// the title cards, once the map has loaded
let cardsDone = false
function cards() {
  const start = performance.now()
  ;(function step() {
    const t = (performance.now() - start) / 1000, f = titleFrame(t)
    titleText.textContent = f.text
    titleText.style.opacity = String(f.opacity)
    if (t < TITLE_TOTAL) requestAnimationFrame(step)
    else { titleText.textContent = ''; titleScreen.hidden = true; cardsDone = true }
  })()
}

// the film on its world: held on its first frame behind the cards (so the ground and trees round it are drawn by the
// time it shows), then played to its end
function play(world, film) {
  let f = 0, track = null
  if (import.meta.env.DEV) window.__film = Object.assign({ world }, film)
  world.cinematic(dt => {
    // (the dev server: __film.seek jumps to a time in the film and holds it there, for stills)
    const W = import.meta.env.DEV ? window.__film : null
    if (W?.seek != null) { f = W.seek; W.seek = null; W.hold = true }
    else if (!W?.hold && cardsDone) f += dt
    if (f >= film.end) toGame()
    const { view, fade } = film.frame(f, dt)
    if (gone) return view
    veil.style.opacity = String(fade)
    if (!fade && cardsDone) veil.hidden = true
    // (turned on once the engine has already died: nothing left to hear)
    const A = cardsDone && !track && engineAudio()
    if (A && !film.sound(f).broke) track = filmSoundtrack(A, film)
    track?.update(f)
    return view
  })
}

const percent = p => { loading.textContent = `Laddar kartan… ${Math.round(p * 100)} %` }
loading.hidden = false
percent(0)
;(async () => {
  const world = await createFilmWorld($('#stage'), { onProgress: percent })
  // (how the car sits on the road is worked out: scene.js rideOf)
  const making = filmScene(world)
  let r
  while (!(r = making.next()).done);
  play(world, r.value)
  await world.start()
  if (gone) return
  loading.hidden = true
  cards()
})().catch(err => { console.error(err); toGame() })
