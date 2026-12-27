// How an old van's body and a truck's rock on their springs, at the refinery (oil/oildrive.js) and out on the map (walk.js).
// No DOM, no three.js (tests/oilrides.test.js).
const clamp = (v, a, b) => v < a ? a : v > b ? b : v

// A van's springs, old and soft, their dampers long gone: it heels over out of a bend, swings back past the upright and rocks on
// a while, about once a second. A truck's: heavy, slow and stiffer. give: radians for each m/s² (dive: braking, sway: bends);
// stiff, damp: the spring; most: where it hits the stops. road: how hard an even road rocks it (rough: the grass), waves: in how
// many radians a metre
export const SPRINGS = {
  van: { dive: { give: .0066, stiff: 52, damp: 4, most: .12 }, sway: { give: .0145, stiff: 30, damp: 2.3, most: .2 }, road: .011, rough: 2.4, waves: [.31, .53, .97] },
  truck: { dive: { give: .0085, stiff: 24, damp: 5, most: .07 }, sway: { give: .011, stiff: 15, damp: 3.6, most: .09 }, road: .0035, rough: 2.6, waves: [.21, .37, .7] },
}

// q: { v, gone (m), dive, diveV, sway, swayV }: dive: the nose up, sway: the right side down, in radians
// a van's or a truck's (kind) body on its springs for dt: acc ahead and side to the left, in m/s²; off: in the grass; v: its speed in m/s
export function rock(q, acc, side, off, dt, v = Math.abs(q.v), kind = q.kind) {
  const { dive: D, sway: S, road, rough, waves: [a, b, c] } = SPRINGS[kind], n = Math.ceil(dt / .02), m = dt / n
  // (the road is never quite even: now one side is up, now the other)
  q.gone = (q.gone + v * dt) % 6283
  const g = q.gone, uneven = (Math.sin(g * a) + Math.sin(g * b + 1) + .7 * Math.sin(g * c + 2)) * road * (off ? rough : 1) * Math.min(1, v / 5)
  const nose = clamp(acc, -11, 6) * D.give, lean = clamp(side, -9, 9) * S.give + uneven
  for (let i = 0; i < n; i++) {
    q.diveV += ((nose - q.dive) * D.stiff - q.diveV * D.damp) * m; q.dive += q.diveV * m
    q.swayV += ((lean - q.sway) * S.stiff - q.swayV * S.damp) * m; q.sway += q.swayV * m
    if (Math.abs(q.dive) > D.most) { q.dive = Math.sign(q.dive) * D.most; q.diveV *= -.2 }
    if (Math.abs(q.sway) > S.most) { q.sway = Math.sign(q.sway) * S.most; q.swayV *= -.2 }
  }
}
