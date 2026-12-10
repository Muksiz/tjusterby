// The simplified map's camera rules (issue #140), with no three.js, for the tests: where home is, and which vehicle the
// follow chip's arrows go to next.

// The order the follow chip's arrows go through the kinds of vehicle (as the old board has it: IFK's and Jokerit's dump
// trucks count as two kinds)
export const FOLLOW_ORDER = ['traktor', 'bonde', 'lastbil', 'dumper-ifk', 'dumper-jok', 'buss', 'tag', 'gods', 'lovisaGods', 'sopbil', 'flyg', 'cruise', 'ville']

// Home: Tjusterby at (x, z), from far enough to see the village and the E18 by it; a narrow free part of the window
// (a phone, or the panel over most of it) comes closer and looks more from above. free: world/view.js freeRect's.
export function homeView(x, z, free) {
  const narrow = free.w / free.h < 1.1
  return narrow ? { x, z, dist: 240, phi: .95, theta: .2 } : { x, z, dist: 360, phi: .9, theta: .2 }
}

// list: [{ o, kind, d }] the vehicles there are (d: how far from where the camera looks); kind: the one followed now
// (null for none); dir: 1 the next kind, -1 the previous. Returns the nearest vehicle of that kind, or null.
export function followNext(list, kind, dir) {
  const keys = FOLLOW_ORDER.filter(k => list.some(v => v.kind === k))
  if (!keys.length) return null
  // (from the kind followed now, or where it would be in the order if none of it is left)
  const at = kind != null && FOLLOW_ORDER.includes(kind) ? FOLLOW_ORDER.indexOf(kind) : dir > 0 ? -1 : FOLLOW_ORDER.length
  const k = dir > 0 ? keys.find(k => FOLLOW_ORDER.indexOf(k) > at) ?? keys[0] : keys.findLast(k => FOLLOW_ORDER.indexOf(k) < at) ?? keys.at(-1)
  return list.filter(v => v.kind === k).sort((a, b) => a.d - b.d)[0].o
}
