// The right mouse button held draws the view in, in everything seen in first person: on the map's walk and drive
// (firstperson.js) and in the first-person places (story/main.js). No DOM of its own, no three.js (tests/zoomhold.test.js).
//
// createZoom({ may, reduce, win }): may(): is there a first-person view to draw in now; reduce: at once, not eased; win:
// the window, whose mouse is listened to. → { on (held), in (how far in it is: 0..1), turn (how much slower the mouse turns the view: 1 when out),
// step(dt) (once a frame, before lens), lens(fov, to) (the lens to draw with, for a view whose own is fov; to: all the way
// in), hold(on) (a key held for it), drop() (let go: a menu opens), reset() (out at once: another view) }
const { atan, max, min, PI, tan } = Math
export const TIMES = 2.5, PACE = 9
// the lens that shows things `times` as large as fov does
export const drawnIn = (fov, times = TIMES) => atan(tan(fov * PI / 360) / times) * 360 / PI
// (for a view built without one: tests, the asset pictures)
export const NO_ZOOM = { on: false, in: 0, turn: 1, step() {}, lens: fov => fov, hold() {}, drop() {}, reset() {} }

export function createZoom({ may = () => true, reduce = false, win = globalThis } = {}) {
  let mouse = false, key = false, k = 0, turn = 1
  const drop = () => { mouse = key = false }
  // (mouse events, not pointer events: those tell only of the first button to go down)
  win.addEventListener('mousedown', e => { if (e.button === 2 && may()) mouse = true })
  win.addEventListener('mouseup', e => { if (e.button === 2) mouse = false })
  // (let go where nobody told us: outside the window, or over a menu of the browser's own)
  win.addEventListener('mousemove', e => { if (mouse && !(e.buttons & 2)) mouse = false })
  win.addEventListener('blur', drop)
  return {
    get on() { return mouse || key },
    get in() { return k },
    get turn() { return turn },
    step(dt) {
      const to = mouse || key ? 1 : 0
      if (k === to) return
      k += (to - k) * (reduce ? 1 : max(0, min(1, dt * PACE)))
      if (Math.abs(k - to) < .002) k = to
    },
    lens(fov, to = drawnIn(fov)) {
      if (!k) { turn = 1; return fov }
      const f = fov + (to - fov) * k
      turn = tan(f * PI / 360) / tan(fov * PI / 360)
      return f
    },
    hold(on) { key = on },
    drop,
    reset() { drop(); k = 0; turn = 1 },
  }
}
