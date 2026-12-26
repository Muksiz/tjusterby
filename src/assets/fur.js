// How the game's furry animals are built: limbs lofted along their bones (tube) and coated in single hairs combed the way a
// coat lies (comb, hairAt). Only numbers, no three.js: the dog at home (home/dog.js) and Bensa the cat in the refinery
// (oil/cat.js) make their own geometry of them.
export const TAU = Math.PI * 2

// A limb along a line in the yz plane: secs [y, z, half its width, half its depth], smooth in between.
// at(u, a) → { p, n, t, w, slope }: the point at u (0..1) along it and a round it, the way out of it, the way along, how
// thick it is and how fast it thickens there
export function tube(secs, x0 = 0) {
  const n = secs.length - 1
  const mid = u => {
    const f = Math.min(n - 1e-6, Math.max(0, u * n)), i = Math.floor(f), t = f - i, g = k => secs[Math.min(n, Math.max(0, k))]
    return [0, 1, 2, 3].map(k => { const [a, b, c, d] = [g(i - 1)[k], g(i)[k], g(i + 1)[k], g(i + 2)[k]]; return .5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t * t * t) })
  }
  const at = (u, a) => {
    const [y, z, w, h] = mid(u), p = mid(Math.max(0, u - .01)), q = mid(Math.min(1, u + .01))
    let ty = q[0] - p[0], tz = q[1] - p[1]
    const l = Math.hypot(ty, tz) || 1, c = Math.cos(a), s = Math.sin(a)
    ty /= l; tz /= l
    const W = Math.max(.001, w), H = Math.max(.001, h), m = Math.hypot(c / W, s / H)
    return { p: [x0 + c * W, y + s * H * tz, z - s * H * ty], n: [c / W / m, s / H / m * tz, -s / H / m * ty], t: [0, ty, tz], w: W + H, slope: (q[2] + q[3] - p[2] - p[3]) / 2 / l }
  }
  return { at }
}

// Combs count hairs onto a limb: put(p, n, dir, len, wide, colour, shade) for each. r: seeded numbers; hue(u, n, p) → its
// colour, whatever put takes; len(u, n) → its length; flow: the way the coat is combed along the limb (-1 back towards its start,
// 1 on to its end); lift: how far it stands off; hang: how much it falls; bald(p): where none grows
export function comb(r, { at }, count, hue, len, put, { flow = -1, lift = .35, hang = .25, wide = .011, bald = null } = {}) {
  let most = 0
  for (let i = 0; i <= 10; i++) most = Math.max(most, at(i / 10, 0).w)
  for (let i = 0; i < count;) {
    const u = r(), a = r() * TAU, s = at(u, a)
    if (s.w < most * r() || bald?.(s.p)) continue
    i++
    const { p, n, t } = s, d = [0, 1, 2].map(k => t[k] * flow + n[k] * lift + r.range(-.16, .16))
    d[1] -= hang
    // (never into the skin)
    const into = d[0] * n[0] + d[1] * n[1] + d[2] * n[2]
    if (into < .12) for (let k = 0; k < 3; k++) d[k] += n[k] * (.12 - into)
    const l = Math.hypot(...d)
    put(p, n, d.map(v => v / l), len(u, n) * r.range(.7, 1.2), wide, hue(u, n, p), r.range(.82, 1.14))
  }
}

// A hair's three corners, a narrow triangle: two at the skin and the tip (flat to the skin: across is square to both the
// way it points and the way out)
export function hairAt([x, y, z], n, dir, len, wide) {
  let ax = dir[1] * n[2] - dir[2] * n[1], ay = dir[2] * n[0] - dir[0] * n[2], az = dir[0] * n[1] - dir[1] * n[0]
  const l = Math.hypot(ax, ay, az) || 1, w = wide / 2
  ax *= w / l; ay *= w / l; az *= w / l
  return [x - ax, y - ay, z - az, x + ax, y + ay, z + az, x + dir[0] * len, y + dir[1] * len, z + dir[2] * len]
}
