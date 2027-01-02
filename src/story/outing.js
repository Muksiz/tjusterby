// The story's page while the player is out on the map: the real game's world in a frame (map.html?story=ute, outside.js),
// as one of the page's places. It has its own renderer, keys and sounds; what goes on there it tells in messages.
//   While the player is at home the frame stays, hidden and standing still (keeper.js): sleep(), and again() as they come
// out the next time. It can also be built then, before the first time (ahead): a little a frame, pace() says how much.

import { climateOf } from '../climate.js'
import { carsOut } from './cars.js'
import { allOpen, mustSleep, openOf, told } from './state.js'

// how long the map may be silent before it is given up, ms: as it is built, and as a kept one is woken
const QUIET = 180e3, WAKE = 60e3

// what the frame is told of how the player comes out: at, drive, kept, come: as openOuting's
// (come: the sky is clear on the way there, and its weather begins after that)
export function outingQuery({ S, at, drive = null, kept = null, come = null, dev }) {
  const q = new URLSearchParams({ story: 'ute', tod: climateOf('ute', S.tod).tod, at, seen: +(S.missions.naste.seen && !S.missions.naste.done), done: +S.missions.naste.done, nightfall: +S.missions.naste.nightfall, job: +(S.missions.naste.done || !S.missions.simmaren.out), called: +told(S), all: +allOpen(S), gift: +(S.missions.naste.slept && !S.plus), night: +mustSleep(S), swim: +S.missions.simmaren.out, cabin: !S.mails.stugan?.read && !S.missions.emsalo.begun ? '' : S.missions.emsalo.done ? 'oppen' : 'hit', prizes: S.prizes, have: S.garage.owned.join(','), ...(S.boat && { boat: JSON.stringify(S.boat) }), clock: JSON.stringify(come ? { tod: S.clock.tod, year: S.clock.year } : S.clock), mine: S.garage.chosen, cars: JSON.stringify(carsOut(S, drive)), ...(drive && { drive }) })
  if (dev) q.set('dev', '')
  if (come) q.set('come', come)
  if (kept) q.set('kept', JSON.stringify(kept))
  return q
}
// what the map is built from and can't be changed in it: the regions open (keeper.js key)
export const outingKey = (S, dev) => JSON.stringify([!!dev, dev ? null : openOf(S)])

// The map's frame, and its world being built. box: where it goes; S: the story; at: where one comes out (drive.js START); drive:
// the car driven off from home, or null; progress(0..1); tell(message); kept: where the player was, if the page was loaded
// again (outside.js keep; resume.js); come: how the camera comes to the map seen from above, once land() says so: 'glide' as the
// game starts (tycoon/main.js land), or null; ahead: nobody is going there yet.
// Returns { place, ready: a promise of the place once it is built }
export function createFrame({ box, S, at, drive = null, kept = null, come = null, dev, progress = () => {}, tell = () => {}, ahead = false }) {
  const el = document.createElement('iframe'), q = outingQuery({ S, at, drive, kept, come, dev })
  if (ahead) q.set('ahead', '')
  // (the regions open: the rest of the map is black, but not in developer mode)
  if (!dev) el.dataset.open = openOf(S).join(',')
  el.src = `map.html?${q}`; el.title = 'Ute i Tjusterby'; el.allow = 'autoplay; fullscreen'
  const post = m => el.contentWindow?.postMessage(m, location.origin)
  // (asleep: nobody is there. What it says then is of no use, but for how the building goes)
  let quiet = 0, asleep = ahead, answer = null, done, fail, built = false, pct = 0
  const ready = new Promise((a, b) => { done = a; fail = b })
  // (hidden, but laid out all the same: the map has its size when it is wanted)
  const seen = on => { el.style.visibility = on ? '' : 'hidden'; el.inert = !on }
  const lost = err => { place.dispose(); fail(err) }
  const wait = () => { clearTimeout(quiet); quiet = setTimeout(() => lost(new Error('the map did not load')), QUIET) }
  const hear = e => {
    if (e.source !== el.contentWindow || e.origin !== location.origin || !e.data?.ute) return
    const m = e.data
    if (m.progress !== undefined) { if (built) return; wait(); pct = m.progress; if (!asleep) progress(pct) } else if (m.failed) { if (!built) lost(new Error('the map could not be built')); answer?.(false) } else if (m.ready) { clearTimeout(quiet); built = true; done(place) } else if (m.woken !== undefined) answer?.(m.woken)
    else if (!asleep) tell(m)
  }
  const place = {
    frame: true,
    // (esc: when the Esc that ended the pause went down, while it is held; escUp: it came up on this page)
    rest(on, esc = 0) { post({ story: on ? 'pause' : 'wake', esc }) },
    // the way the player comes (come) begins now, s seconds into it
    land(s) { post({ story: 'land', s }) },
    escUp() { post({ story: 'escup' }) },
    // the map seen from above, and back into first person from there
    above() { post({ story: 'above' }) },
    // one of developer mode's tools (devtools.js MAP_TOOLS, TRAFFIC_TOOLS)
    tool(id) { post({ story: 'tool', id }) },
    back() { post({ story: 'back' }) },
    focus() { el.focus(); el.contentWindow?.focus() },
    interact() {}, state: () => ({}),
    get built() { return built },
    // how much of a frame the building may take, ms (ahead; Infinity: all of it)
    pace(ms) { if (!built) post({ story: 'pace', ms }) },
    // the mouse given to the page while it has a panel up over the map (on), and back; and the vehicle chosen in that (cars.js)
    hands(on, esc = 0) { post({ story: 'hands', on, esc }) },
    setCar(kind, paint) { post({ story: 'car', kind, paint }) },
    // the player has gone home: it stands still, unseen and unheard, and the keys are the page's again
    sleep() { asleep = true; place.rest(true); seen(false); el.blur(); window.focus() },
    // the player comes out again, as openOuting's at and drive say. Whether the map could be used
    async again({ at, drive = null, progress: shown = () => {} }) {
      progress = shown
      if (!built) { progress(pct); place.pace(Infinity); asleep = false; seen(true); await ready; asleep = true }
      seen(true)
      const woken = new Promise(r => { answer = r; setTimeout(r, WAKE, false) })
      // (what it tells from here on is of this time out)
      asleep = false
      post({ story: 'again', q: String(outingQuery({ S, at, drive, dev })) })
      const ok = await woken
      answer = null
      return ok
    },
    dispose() { clearTimeout(quiet); removeEventListener('message', hear); el.remove(); answer?.(false) },
  }
  if (ahead) seen(false)
  ready.catch(() => {})
  addEventListener('message', hear); wait(); box.append(el)
  return { place, ready }
}
export const openOuting = o => createFrame(o).ready
