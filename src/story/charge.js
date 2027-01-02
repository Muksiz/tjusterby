// The strength of a throw or a stroke, set by how long E or the left mouse button is held (bowling.js, pool.js): it grows while
// held, and sinks and grows again past its top. Letting go sends it off. A mere tap leaves it growing until the next one,
// so that it can also be played on a phone by touching the words. No DOM, no three.js (tests/bowling.test.js).
const TAP = .2

// rise: s from nothing to full; fire(): let go of for real
export function createCharge(rise, fire) {
  const C = {
    on: false, t: 0, tapped: false, power: 0,
    drop() { C.on = C.tapped = false; C.t = C.power = 0 },
    press() { if (C.on) { fire(); return } C.drop(); C.on = true },
    letGo() { if (!C.on || C.tapped) return; if (C.t < TAP) C.tapped = true; else fire() },
    step(dt) { if (!C.on) return; C.t += dt; const k = C.t / rise % 2; C.power = k > 1 ? 2 - k : k },
  }
  return C
}
