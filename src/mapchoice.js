// Which map the game draws, from the page's ?map= (main.js): the simplified real map at about 1:6 (src/simple/, issue
// #136) by default; ?map=gammal the old board (src/world/index.js) while it is still here; ?map=ny1 the abandoned
// realistic-scale map (src/world2/, issue #89). ?map=ny, the simplified map's address while it was built, still works.
// No DOM, so it can be tested.
export function mapFor(q) {
  if (q === 'gammal' || q === 'old') return 'board'
  if (q === 'ny1') return 'world2'
  return 'simple'
}
