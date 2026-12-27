// The trailer behind Näste's truck, wherever that is driven: hinged at the tractor's kingpin and drawn after it on its own
// wheels, which can't go sideways, so it cuts the corners ahead and swings out astern. Used by oildrive.js. No DOM, no
// three.js (tests/oiltruckdrive.test.js).

// H, a trailer's measures in metres: pin, how far ahead of the tractor's own middle the kingpin is (behind it: under 0); axle,
// how far behind the kingpin its wheels run; nose and tail, how far ahead of and behind the kingpin it reaches; most, the
// sharpest angle there can be between the two (radians)
export const wrap = a => Math.atan2(Math.sin(a), Math.cos(a))
export const pinOf = (q, H, o) => { o.x = q.x + Math.cos(q.h) * H.pin; o.z = q.z - Math.sin(q.h) * H.pin; return o }
// a point of the trailer's, d behind its kingpin and lz to its right
export function behind(q, H, d, lz, o) {
  const px = q.x + Math.cos(q.h) * H.pin, pz = q.z - Math.sin(q.h) * H.pin, c = Math.cos(q.th), s = Math.sin(q.th)
  o.x = px - c * d + s * lz; o.z = pz + s * d + c * lz
  return o
}
// the angle at the kingpin, the tractor's nose to the left of the trailer's over 0
export const angleOf = q => wrap(q.h - q.th)

const _p = { x: 0, z: 0 }
// q { x, z, h, th, tx, tz: where the trailer's wheels are } has been moved: its trailer after it. Returns false where the two
// would fold up against each other while it backs (a truck that goes ahead drags its trailer round instead)
export function follow(q, H, back = false) {
  const was = Math.abs(angleOf(q)), ox = q.tx, oz = q.tz, oh = q.th
  pinOf(q, H, _p)
  q.th = Math.atan2(-(_p.z - q.tz), _p.x - q.tx)
  const a = angleOf(q)
  if (Math.abs(a) > H.most) {
    if (back && Math.abs(a) > was) { q.tx = ox; q.tz = oz; q.th = oh; return false }
    q.th = wrap(q.h - Math.sign(a) * H.most)
  }
  seat(q, H)
  return true
}
// the trailer's wheels where its heading has them; and the whole of it straight behind the tractor
export function seat(q, H) { behind(q, H, H.axle, 0, _p); q.tx = _p.x; q.tz = _p.z }
export function straight(q, H) { q.th = q.h; seat(q, H) }
