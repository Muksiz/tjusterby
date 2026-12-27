// The films of the refinery on the screen, those of Arkivet 1975 and the main mission's own (docs/story-mode.md): one at a time
// is fetched, and played over the whole window by the intro's own code (intro.js showFilm: Esc, sound, a lost window). Which
// one is n: side.js filmOf. When is side.js createArchive's and tipster.js's in the refinery, and the red book's at home
// (redbook.js). The videos are rendered for production and not in git (cinematics/README.md): one that isn't there is found out before anything is seen of it.
import { lift, showFilm } from './intro.js'
import { filmOf } from './side.js'

// (some browsers, on phones, fetch no more than the head of a video before it is played: then so long after that it is taken as ready)
const HEAD = 2500, FADE = 350

// volume(): 0..1; stop(): the world behind stands still, and lets the mouse go; go(escAt): it goes on (as nightfall.js)
export function createFilms({ volume, stop, go, reduce = false, show = showFilm, off = lift, doc = globalThis.document, base = import.meta.env?.BASE_URL ?? '/' }) {
  let now = null, on = false
  function fetchFilm(n) {
    const box = doc.createElement('div'), video = doc.createElement('video'), line = doc.createElement('p'), f = { n, box, video, state: 'hamtas', told: [] }
    const is = state => { if (f.state !== 'hamtas') return; f.state = state; for (const t of f.told.splice(0)) t(state) }
    box.className = 'cinema'; line.textContent = 'Klicka på videon för ljud'; line.hidden = true; box.append(video, line)
    video.preload = 'auto'; video.playsInline = true; video.disablePictureInPicture = true; video.setAttribute('aria-label', filmOf(n).title)
    video.addEventListener('canplay', () => is('finns')); video.addEventListener('error', () => is('saknas'))
    video.addEventListener('loadedmetadata', () => setTimeout(() => is('finns'), HEAD))
    video.src = base + filmOf(n).file
    return f
  }
  // (a video goes on being fetched for as long as it has its address)
  function free(f) { f.video.removeAttribute('src'); f.video.load() }
  const F = {
    // from the film's first picture until the world goes on
    get on() { return on },
    // whether the nth can be shown: 'finns', 'saknas' or 'hamtas'. Asked for the first time it is fetched, and the last one let go of
    state(n) { if (now?.n !== n) { F.drop(); now = fetchFilm(n) } return now.state },
    // the same, once it is known; 'hamtas' if that takes longer than ms
    known(n, ms) { const s = F.state(n), f = now; return s !== 'hamtas' ? Promise.resolve(s) : new Promise(r => { f.told.push(r); setTimeout(() => r(f.state), ms) }) },
    drop() { if (on || !now) return; const f = now; now = null; f.state = 'saknas'; for (const t of f.told.splice(0)) t('saknas'); free(f) },
    // shows the nth, and is over when the world goes on, however it ended
    async play(n) {
      if (on) return
      F.state(n); on = true
      const { box, video } = now
      let film = null
      try {
        stop()
        doc.activeElement?.blur()
        doc.body.append(box)
        box.animate?.([{ opacity: 0 }, { opacity: 1 }], { duration: reduce ? 1 : FADE, easing: 'ease-in' })
        film = show(box, filmOf(n).file, volume())
        await film.over
      } finally {
        const old = now
        now = null; on = false
        go(film?.escAt ?? 0)
        // (its last picture goes, and then the video)
        Promise.resolve(off(box)).finally(() => { box.remove(); free(old) })
        video.pause()
      }
    },
  }
  return F
}
