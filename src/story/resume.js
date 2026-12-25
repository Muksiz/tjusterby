// Where the player is, kept over a reload that a setting asks for (the pause menu's Ladda om and Utvecklarläge), so that
// the game goes on there and not from the start at home. It is for the page's very next load only: whoever closes the game
// and comes back starts at home, as ever. No DOM, no three.js (tests/resume.test.js).
//
// kept: { place (places.js), tod, cars (S.cars), at }. at is the place's own: what its keep() gave, which its back(at) takes
// (the first-person worlds), or for the map outside what outside.js keep() told, which goes to the new frame (outing.js)
export const RESUME = 'tjusterby-resume'

// whether it was kept
export function keepPlace(session, kept) {
  try { session.setItem(RESUME, JSON.stringify(kept)); return true } catch { return false } // (no storage)
}
// what was kept, once; places: those there are. null: nothing, or nothing to be used
export function takePlace(session, places) {
  let kept = null
  try { kept = JSON.parse(session.getItem(RESUME)); session.removeItem(RESUME) } catch { return null }
  return kept && typeof kept === 'object' && Object.hasOwn(places, kept.place) ? kept : null
}
// the place kept, without taking it (start.js, for its loading screens)
export function peekPlace(session) {
  try { return JSON.parse(session.getItem(RESUME))?.place ?? null } catch { return null }
}
