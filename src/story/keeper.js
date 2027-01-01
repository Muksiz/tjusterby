// The worlds kept loaded while the player is not in them: the house and the map outside, so that the way between the two is
// short (docs/architecture/places.md). One of each at most, asleep: hidden and standing still. Before anywhere else is
// entered all of them are let go of (main.js). No DOM, no three.js (tests/keeper.test.js).
//
// A world kept: { place, key }. key: what it was built from that can't be changed in it; asked for with another, it is let go of
// place.sleep(): the player has left it; place.dispose(): gone for good
export const STAYS = ['home', 'ute']

// Whether this device has the memory for both: not phones and tablets, nor computers that say they have little of it
// (navigator.deviceMemory, in GB, 8 at most; only Chromium says)
export const roomForBoth = ({ coarse = false, memory } = {}) => !coarse && (memory ?? 8) >= 8

// may(): whether anything is to be kept
export function createKeeper({ may = () => true } = {}) {
  const kept = new Map()
  const end = place => { try { place.dispose() } catch (err) { console.error(err) } }
  function drop(id) {
    const k = kept.get(id)
    kept.delete(id)
    if (k) end(k.place)
  }
  return {
    has: id => kept.has(id),
    peek: id => kept.get(id)?.place ?? null,
    // the player goes from the world id to the world to: whether it was put to sleep here (else the caller disposes of it)
    keep(id, place, key, to) {
      if (!may() || !STAYS.includes(id) || !STAYS.includes(to) || id === to) return false
      // (one that can't be put to sleep is not kept)
      try { place.sleep() } catch (err) { console.error(err); return false }
      if (kept.get(id)?.place !== place) drop(id)
      kept.set(id, { place, key })
      return true
    },
    // one built ahead, asleep from the start
    put(id, place, key) { drop(id); kept.set(id, { place, key }) },
    // the one kept, if it was built from the same: it is the caller's from here on. Else null, and it is let go of
    take(id, key) {
      const k = kept.get(id)
      if (!k) return null
      if (k.key !== key) { drop(id); return null }
      kept.delete(id)
      return k.place
    },
    // whether the one kept is still of use (none: true)
    fits: (id, key) => !kept.has(id) || kept.get(id).key === key,
    drop,
    clear() { STAYS.forEach(drop) },
  }
}
