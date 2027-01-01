// The camera's glide down over Tjusterby, which the game opens with. It is one movement, and two things draw it: the last scene of
// the intro film (cinematics/game-intro/film/glide.js) has its first FILMED seconds, and the map goes on from where the film is
// (world/index.js land, tycoon/main.js) until the camera rests where the map begins. The film fades out over the map during its
// last MEET seconds, with both at the same place in the movement, so nothing is seen of the change. Without a film, or when it is skipped, the map has the same last part.
// No DOM, no three.js (tests/glide.test.js).

// in seconds from the scene's first picture: the film's last, where the map takes over, and where the camera rests
export const FILMED = 8.2, MEET = 1.1, REST = 11.6
export const TAKEOVER = FILMED - MEET
// how long before the rest the Tycoon menu slides in
export const MENU_AT = REST - 1.7
// Where it begins: high up over Kullo, looking north-west over the fields so that nothing that isn't open yet is in sight
// (story/regions.js), with a little of the sky
const FROM = { dx: -430, dz: 40, dist: 1080, phi: 1.3, theta: .74 }
// the film's own shape and how wide it sees, degrees up and down: as the map's camera (index.js)
export const SHAPE = 16 / 9, LENS = 36

const ease = k => { const e = Math.min(1, Math.max(0, k)); return e * e * (3 - 2 * e) }
const between = (a, b, k) => Object.fromEntries(Object.keys(b).map(n => [n, n === 'dist' ? Math.exp(Math.log(a[n]) + (Math.log(b[n]) - Math.log(a[n])) * k) : a[n] + (b[n] - a[n]) * k]))

// s: seconds from the scene's first picture. wide: where the map begins in a window of the film's shape; end: and in this one
// (camera.js homeView, { x, y, z, dist, phi, theta }, y the ground there). Returns a view of the same kind: what is looked at, and from where
export function glideAt(s, wide, end = wide) {
  const k = 1 - (1 - Math.min(1, Math.max(0, s / REST))) ** 2.4
  const from = { ...wide, x: wide.x + FROM.dx, z: wide.z + FROM.dz, dist: FROM.dist, phi: FROM.phi, theta: FROM.theta }
  return between(from, between(wide, end, ease((s - TAKEOVER) / (REST - TAKEOVER))), k)
}
// The map's lens meanwhile, degrees: a window less wide than the film shows the film smaller, with black over and under it. The map
// begins as large as that and draws in to its own. (Not on a phone held upright, where the two have little in common anyway)
export function lensAt(s, aspect) {
  const small = SHAPE / aspect
  if (small <= 1 || small > 1.5) return LENS
  return Math.atan(Math.tan(LENS * Math.PI / 360) * (small + (1 - small) * ease((s - TAKEOVER) / (REST - TAKEOVER)))) * 360 / Math.PI
}

// Back from the first mission: up from where the player came out of the refinery ({ x, z }), over the trees and home to where the map begins, in RISE
// seconds
export const RISE = 7.5, RISE_MENU_AT = RISE - .9
export function riseAt(s, me, end) {
  const k = ease(s / RISE), v = between({ ...end, x: me.x, z: me.z, dist: 150, phi: 1.05 }, end, k)
  // (higher in the middle of the way than at either end of it)
  v.dist *= 1 + .9 * Math.sin(Math.PI * k) ** 2
  return v
}
