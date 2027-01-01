// The switch between the first-person places: scenes of their own at 1:1 metres (the player's house, issue #416, and the
// levels), and the real map outside. story/places.js lists them, story/main.js gives the switch its steps. A place's module is
// imported, built and disposed of again on the way out, so that only one world is loaded at a time; but for those that the
// steps keep (the house and the map: story/keeper.js). No DOM, no three.js
// (tests/fpplaces.test.js).

// The switch between the map and the places. One switch at a time: a request made while one is under way waits for it
// (a place asked for while leaving one is entered after, the map asked for while entering is gone back to after).
// phase: 'map' (the map is on show), 'entering', 'place' (a place is on show), 'leaving'. Only in 'map' and 'place' is
// anything to be updated or drawn: in between the veil is up and the frame loop idles, so the build has the machine.
//
// steps (index.js), each may return a promise:
//   cover(text, to)    the veil up (opaque when it resolves), with text on it, on the way into to (null: out to the map)
//   uncover()          the veil down
//   mapOff()           the map put to rest: its camera, controls and sounds stopped, what it holds on the GPU let go of
//   build(id)          the place's module imported and built: resolves to the place
//   prepare(place)     its shaders compiled under its own lights, the camera's lens and the frame budget set for it
//   show(place, id)    it is the one drawn from now on
//   hide(place)        it is no longer drawn (it is disposed of by the switch right after, unless it is kept)
//   keep(place, id, to) whether it was put to sleep, to be used again, on the way from id to to (none: nothing is kept)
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
  // (to: the place gone to, or null)
  const drop = (to = null) => {
    const old = place, was = id
    place = null; id = null
    if (!old) return
    steps.hide(old)
    if (to && steps.keep?.(old, was, to)) return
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
          if (from === 'place') drop(to); else await steps.mapOff()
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
        await steps.cover(places[from].leaving, null)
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
