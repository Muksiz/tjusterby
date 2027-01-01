// The story's page while the player is out on the map: the real game's world in a frame (map.html?story=ute, outside.js),
// as one of the page's places. It has its own renderer, keys and sounds; what goes on there it tells in messages.

import { climateOf } from '../climate.js'
import { carsOut } from './cars.js'
import { levelsDone, openOf, tycoonOn } from './state.js'

// box: where the frame goes; S: the story; at: where one comes out (drive.js START); drive: the car driven off from home, or null; progress(0..1); tell(message); kept: where the player was, if the page was loaded again (outside.js keep; resume.js)
export function openOuting({ box, S, at, drive = null, kept = null, dev, progress, tell }) {
  const el = document.createElement('iframe'), q = new URLSearchParams({ story: 'ute', tod: climateOf('ute', S.tod).tod, at, seen: +(S.missions.naste.seen && !S.missions.naste.done), done: +S.missions.naste.done, nightfall: +S.missions.naste.nightfall, job: +(S.missions.naste.done || !!S.mails.naste && !S.missions.simmaren.out), swim: +S.missions.simmaren.out, cabin: !S.mails.stugan?.read && !S.missions.emsalo.begun ? '' : S.missions.emsalo.done ? 'oppen' : 'hit', levels: levelsDone(S).join(','), prizes: S.prizes, ...(S.boat && { boat: JSON.stringify(S.boat) }), ...(tycoonOn(S) && { tycoon: 1 }), ...(S.clock && { clock: `${S.clock.tod},${S.clock.year}` }), mine: S.garage.chosen, cars: JSON.stringify(carsOut(S, drive)), ...(drive && { drive }) })
  if (dev) q.set('dev', '')
  if (kept) q.set('kept', JSON.stringify(kept))
  // (the regions open: the rest of the map is black, but not in developer mode)
  if (!dev) el.dataset.open = openOf(S).join(',')
  el.src = `map.html?${q}`; el.title = 'Ute i Tjusterby'; el.allow = 'autoplay; fullscreen'
  return new Promise((done, fail) => {
    let quiet = 0
    const wait = () => { clearTimeout(quiet); quiet = setTimeout(() => { place.dispose(); fail(new Error('the map did not load')) }, 180e3) }
    const hear = e => {
      if (e.source !== el.contentWindow || e.origin !== location.origin || !e.data?.ute) return
      const m = e.data
      if (m.progress !== undefined) { wait(); progress(m.progress) } else if (m.failed) { clearTimeout(quiet); place.dispose(); fail(new Error('the map could not be built')) } else if (m.ready) { clearTimeout(quiet); done(place) } else tell(m)
    }
    const place = {
      frame: true,
      // (esc: when the Esc that ended the pause went down, while it is held; escUp: it came up on this page)
      rest(on, esc = 0) { el.contentWindow?.postMessage({ story: on ? 'pause' : 'wake', esc }, location.origin) },
      escUp() { el.contentWindow?.postMessage({ story: 'escup' }, location.origin) },
      // the map seen from above, and back into first person from there
      above() { el.contentWindow?.postMessage({ story: 'above' }, location.origin) },
      // one of developer mode's tools (devtools.js MAP_TOOLS, TRAFFIC_TOOLS)
      tool(id) { el.contentWindow?.postMessage({ story: 'tool', id }, location.origin) },
      back() { el.contentWindow?.postMessage({ story: 'back' }, location.origin) },
      focus() { el.focus(); el.contentWindow?.focus() },
      interact() {}, state: () => ({}),
      dispose() { clearTimeout(quiet); removeEventListener('message', hear); el.remove() },
    }
    addEventListener('message', hear); wait(); box.append(el)
  })
}
