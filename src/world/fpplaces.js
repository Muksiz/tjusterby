// First-person places (issue #418): scenes of their own at 1:1 metres (the player's house, issue #416, and the ones to
// come), entered on foot from a spot on the main map. Only one world is loaded at a time: in a place the map is put to
// rest and what it holds on the GPU is let go of, and the place's module is imported, built and disposed of again on the
// way out. No DOM, no three.js: index.js gives the switch its steps (tests/fpplaces.test.js).
import { bathDoor, bathEntryAt, bathExitPose } from './bathentry.js'
import { oilDoor, oilEntryAt, oilExitPose } from './oilentry.js'
import { homeEntryAt, playerHomeExitPose, homeLocalToWorld, PLAYER_HOME } from './playerhome.js'

// Each place: where its way in is on the main map (at, with reach: a cheap distance check before entryAt is asked),
// entryAt(x, z) → { near, enter } (near: show the prompt; enter: walked in), exitPose() → { x, z, yaw } (where the
// walker stands on the map coming out), the map's pick kind that takes the player in on a click, the texts on the
// way in and out, and load(): its builder, imported only when it is entered. The builder returns the place (see
// homeworld.js for the contract): { scene, fov, update, interact, standUp, hear, setQuality, setBudget, state, dispose }.
export const PLACES = {
  home: {
    at: homeLocalToWorld(PLAYER_HOME.door.u, PLAYER_HOME.door.v),
    reach: 12,
    pick: 'playerHome',
    prompt: 'Gå in i huset',
    entering: 'Går in i huset…',
    leaving: 'Går ut till Tjusterby…',
    entryAt: homeEntryAt,
    exitPose: playerHomeExitPose,
    load: () => import('./homeworld.js').then(m => m.buildHomeWorld),
  },
  // Borgå simhall (issue #427): small on the map, huge inside.
  simhall: {
    at: bathDoor(),
    reach: 12,
    pick: 'swim',
    prompt: 'Gå in i simhallen',
    entering: 'Går in i Borgå simhall…',
    leaving: 'Går ut till Borgå…',
    entryAt: bathEntryAt,
    exitPose: bathExitPose,
    load: () => import('./bathworld.js').then(m => m.buildBathWorld),
  },
  // Sköldvik's refinery: through its main gate, always night inside.
  raffinaderi: {
    at: oilDoor(),
    reach: 20,
    pick: 'refinery',
    prompt: 'Gå in på raffinaderiet',
    entering: 'Går in på Sköldviks raffinaderi…',
    leaving: 'Går ut till Sköldvik…',
    entryAt: oilEntryAt,
    exitPose: oilExitPose,
    load: () => import('./oilworld.js').then(m => m.buildOilWorld),
  },
}

// the place whose way in is at (x, z) on the main map: { id, near, enter }, or null
export function placeAt(x, z, places = PLACES) {
  for (const id in places) {
    const p = places[id]
    if (Math.hypot(x - p.at[0], z - p.at[1]) > p.reach) continue
    const e = p.entryAt(x, z)
    if (e.near || e.enter) return { id, near: !!e.near, enter: !!e.enter }
  }
  return null
}

// the place a click on the map's pick kind takes the player into, or null
export function placeOfKind(kind, places = PLACES) {
  for (const id in places) if (places[id].pick === kind) return id
  return null
}

// The switch between the map and the places. One switch at a time: a request made while one is under way waits for it
// (a place asked for while leaving one is entered after, the map asked for while entering is gone back to after).
// phase: 'map' (the map is on show), 'entering', 'place' (a place is on show), 'leaving'. Only in 'map' and 'place' is
// anything to be updated or drawn: in between the veil is up and the frame loop idles, so the build has the machine.
//
// steps (index.js), each may return a promise:
//   cover(text, to, from)  the veil up (opaque when it resolves), with text on it: into the place to, or (null) out of from
//   uncover()          the veil down
//   mapOff()           the map put to rest: its camera, controls and sounds stopped, what it holds on the GPU let go of
//   build(id)          the place's module imported and built: resolves to the place
//   prepare(place)     its shaders compiled under its own lights, the camera's lens and the frame budget set for it
//   show(place, id)    it is the one drawn from now on
//   hide(place)        it is no longer drawn (it is disposed of by the switch right after)
//   mapOn(from)        the map made ready, compiled and on show again; from: the place walked out of (the walker is
//                      put at its door), or null (back to the map's view)
//   settle(kind)       frames drawn behind the veil until the world on show ('place' or 'map') is built and sent
//   failed(err)        something went wrong: the switch has gone back to the map
export function createPlaceSwitch(places, steps) {
  let phase = 'map', id = null, place = null, queue = Promise.resolve(), pending = 0
  const run = job => {
    pending++
    const p = queue.then(job).finally(() => { pending-- })
    queue = p.catch(() => {})
    return p
  }
  const drop = () => {
    const old = place
    place = null; id = null
    if (!old) return
    steps.hide(old)
    try { old.dispose() } catch (err) { console.error(err) }
  }
  // back on the map after a failure: whatever was built let go of, and the map shown as it was left
  async function unwind(err) {
    drop()
    phase = 'leaving'
    try { await steps.mapOn(null) } catch (e) { console.error(e) }
    phase = 'map'
    steps.failed?.(err)
  }

  return {
    get phase() { return phase },
    // the place on show (its id), or null
    get id() { return phase === 'place' ? id : null },
    get place() { return phase === 'place' ? place : null },
    // the map is not on show: a place is, or the veil is up on the way to or from one
    get inside() { return phase !== 'map' },
    // a switch is under way or waiting
    get busy() { return pending > 0 },
    // into the place to (from the map, or straight from another place)
    enter(to) {
      if (!places[to]) return Promise.reject(new Error(`no place ${to}`))
      return run(async () => {
        if (phase === 'place' && id === to) return false
        const from = phase
        phase = 'entering'
        await steps.cover(places[to].entering, to)
        try {
          if (from === 'place') drop(); else await steps.mapOff()
          const built = await steps.build(to)
          place = built; id = to
          await steps.prepare(built)
          steps.show(built, to)
          phase = 'place'
          await steps.settle('place')
          return true
        } catch (err) {
          await unwind(err)
          return false
        } finally {
          steps.uncover()
        }
      })
    },
    // out of the place on show, to the map: walk: put the walker at its door (else the map's view as it was left)
    leave(walk = true) {
      return run(async () => {
        if (phase !== 'place') return false
        const from = id
        phase = 'leaving'
        await steps.cover(places[from].leaving, null, from)
        try {
          drop()
          await steps.mapOn(walk ? from : null)
          phase = 'map'
          await steps.settle('map')
          return true
        } catch (err) {
          phase = 'map'
          steps.failed?.(err)
          return false
        } finally {
          steps.uncover()
        }
      })
    },
  }
}
