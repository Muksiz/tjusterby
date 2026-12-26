// The map's camera rules (issue #140), with no three.js, for the tests: where home is, which vehicle the follow
// chip's arrows go to next, and how the camera stays clear of the ground while keeping its look-at target grounded.

// Minimum height of the camera above the ground directly underneath it, and the rate (1/s) at which the look-at target
// glides along the camera's view ray onto the ground.
export const CAM_CLEARANCE = 2
export const GROUND_RATE = 10

// Keeps the camera safely above the ground beneath it, and slides `target` smoothly along the camera's view ray so it
// rests on the ground without moving `camera` vertically or changing the view angle. Both `camera` and `target` are
// `{ x, y, z }` mutated in place; `ground(x, z)` returns ground elevation; `range` ({ min, max }, optional) keeps the
// camera-target distance within OrbitControls/MapControls limits.
export function groundCamera(camera, target, ground, dt, range = null) {
  const floor = ground(camera.x, camera.z) + CAM_CLEARANCE
  if (camera.y < floor) {
    const lift = floor - camera.y
    camera.y += lift
    target.y += lift
  }
  const ox = camera.x - target.x, oy = camera.y - target.y, oz = camera.z - target.z
  const dist = Math.hypot(ox, oy, oz)
  if (dist < 1e-6 || oy <= 1e-4) return
  const minS = range?.min ? range.min / dist : 1e-4
  const maxS = range?.max ? range.max / dist : Infinity
  const f = s => (camera.y - s * oy) - ground(camera.x - s * ox, camera.z - s * oz)
  const f1 = f(1)
  let sStar = 1
  if (Math.abs(f1) > .01) {
    let lo = null, hi = null
    if (f1 < 0) {
      if (minS >= 1 || f(minS) <= 0) sStar = minS
      else { lo = minS; hi = 1 }
    } else if (maxS <= 1) {
      sStar = maxS
    } else {
      let step = Math.max(f1 / oy, .25)
      hi = Math.min(maxS, 1 + step)
      while (hi < maxS && step < 1e6 && f(hi) > 0) { step *= 2; hi = Math.min(maxS, 1 + step) }
      if (f(hi) >= 0) sStar = hi
      else lo = 1
    }
    if (lo != null) {
      for (let i = 0; i < 12; i++) {
        const mid = (lo + hi) * .5
        if (f(mid) > 0) lo = mid
        else hi = mid
      }
      sStar = (lo + hi) * .5
    }
  }
  const k = dt > 0 ? 1 - Math.exp(-GROUND_RATE * dt) : 1
  const s = Math.min(maxS, Math.max(minS, 1 + (sStar - 1) * k))
  if (Math.abs(s - 1) > 1e-6) {
    target.x = camera.x - ox * s
    target.y = camera.y - oy * s
    target.z = camera.z - oz * s
  }
}

// Stops MapControls from ever turning the view when the wheel zooms towards the cursor. With screenSpacePanning off (as a
// map pans, along the ground), three.js keeps the old target after such a zoom when the view is within 20 degrees of the
// horizon, and turns the camera to face it: with the cursor off to one side the whole view swung round. With it on, the
// target is put straight ahead of the moved camera instead (groundCamera then slides it to the ground). update() uses it
// for nothing else, so it is on only there and panning stays as it is. (The wheel's handler calls update() itself, so
// it is the controls' own update that is changed.)
export function steadyZoom(controls) {
  const update = controls.update
  controls.update = function (dt) {
    const pan = this.screenSpacePanning
    this.screenSpacePanning = true
    try { return update.call(this, dt) } finally { this.screenSpacePanning = pan }
  }
  return controls
}

// The order the follow chip's arrows go through the kinds of vehicle (as the old board has it: IFK's and Jokerit's dump
// trucks count as two kinds)
export const FOLLOW_ORDER = ['traktor', 'bonde', 'lastbil', 'dumper-ifk', 'dumper-jok', 'buss', 'tag', 'gods', 'lovisaGods', 'sopbil', 'flyg', 'cruise', 'ville', 'tanker', 'segelbåt', 'motorbåt', 'kanot', 'roddbåt']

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

// The camera following something at `at`, one frame: it moves as the followed thing does, and what is left between the
// thing and the middle of the view (`target`) glides to nothing at FOLLOW_GLIDE (1/s). So a fast one is centred as soon
// as a slow one, with no lag, and the view turns and zooms round it. st.last: where it was last frame (null: just
// begun). After a jump further than FOLLOW_JUMP (a train re-entering, say) the camera glides there instead of jumping
// along. `camera` and `target` ({ x, y, z }) are moved alike, in place.
export const FOLLOW_GLIDE = 4, FOLLOW_JUMP = 25
export function followStep(st, at, camera, target, dt) {
  const { last } = st
  const move = (x, y, z) => { for (const p of [camera, target]) { p.x += x; p.y += y; p.z += z } }
  if (last && Math.hypot(at.x - last.x, at.y - last.y, at.z - last.z) <= FOLLOW_JUMP) move(at.x - last.x, at.y - last.y, at.z - last.z)
  st.last = { x: at.x, y: at.y, z: at.z }
  const k = 1 - Math.exp(-FOLLOW_GLIDE * dt)
  move((at.x - target.x) * k, (at.y - target.y) * k, (at.z - target.z) * k)
}

// Whether a pointer pressed at `down` and now at `e` (a pointermove event) lets go of what is followed: a drag with the
// left mouse button (or a pen), which pans the map. Not a click that slips a little (CLICK_SLIP px), the right button or
// a finger, which turn the view, nor a left drag begun with Ctrl, Cmd or Shift, which MapControls turns the view with.
export const CLICK_SLIP = 6
export function dragLetsGo(down, e) {
  return !!down && down.button === 0 && !down.mod && e.pointerType !== 'touch' && (e.buttons & 1) === 1 && Math.hypot(e.clientX - down.x, e.clientY - down.y) > CLICK_SLIP
}

// The kinds of vehicle the camera follows by itself when one is bought
export const FOLLOW_KINDS = ['lastbil', 'dumper', 'buss', 'tag', 'traktor', 'flyg', 'gods', 'bonde', 'lovisaGods', 'cruise', 'ville']

// A vehicle just bought, to go and follow: the first of its kind on the map, or one with Jokerit's sticker. had: the
// vehicles there were before; all: those there are now (each { userData: { kind, jokerit } }); where: the board on show.
// Only on the main board, and only a kind in FOLLOW_KINDS. Returns the vehicle, or null.
export function boughtToFollow(had, all, where = 'main') {
  if (where !== 'main') return null
  const kinds = new Set([...had].map(o => o.userData.kind))
  const nu = all.filter(o => !had.has(o) && FOLLOW_KINDS.includes(o.userData.kind))
  return nu.find(o => o.userData.jokerit) ?? nu.find(o => !kinds.has(o.userData.kind)) ?? null
}

// Space with nothing followed: the vehicle nearest (x, z), within max. list: [{ x, z }]. Returns its index, or -1.
export function nearestIndex(list, x, z, max = 400) {
  let best = -1, bd = max * max
  list.forEach((v, i) => { const d = (v.x - x) ** 2 + (v.z - z) ** 2; if (d < bd) { bd = d; best = i } })
  return best
}

// The arrows while following: the next vehicle that way on the screen. at: where the one followed is ({ x, z });
// dir: the way on the ground the arrow points ([dx, dz], a unit vector: up the screen is away from the camera). Only
// one ahead that way within 60° of it and max away counts; the nearest wins, one off to the side counting as twice as
// far for how far off it is. list: [{ x, z }] (the one followed may be in it: it is skipped, being at at). Returns
// its index, or -1.
export function followDirIndex(list, at, dir, max = 400) {
  let best = -1, bs = Infinity
  list.forEach((v, i) => {
    const dx = v.x - at.x, dz = v.z - at.z, along = dx * dir[0] + dz * dir[1], side = Math.abs(dx * dir[1] - dz * dir[0])
    if (along < .5 || side > along * Math.sqrt(3) || Math.hypot(dx, dz) > max) return
    const s = Math.hypot(dx, dz) + 2 * side
    if (s < bs) { bs = s; best = i }
  })
  return best
}

// The arrow keys' ways on the ground for a camera at angle theta round the point it looks at (as world/keys.js:
// forward, away from the camera, is (-sin θ, -cos θ), right (cos θ, -sin θ))
export const ARROW_DIRS = { ArrowUp: t => [-Math.sin(t), -Math.cos(t)], ArrowDown: t => [Math.sin(t), Math.cos(t)], ArrowRight: t => [Math.cos(t), -Math.sin(t)], ArrowLeft: t => [-Math.cos(t), Math.sin(t)] }

// The sun's shadow camera centred on `target` ({ x, y, z }), moved onto its own texel grid: a shadow map drawn from a
// place a fraction of a texel off the last one makes every shadow's edge shimmer as the camera moves (fast, when
// driving). dir: the unit vector towards the sun (the shadow camera looks back along it, up +y, as three's lookAt
// turns it); texel: a shadow map texel's size in units. Writes out and returns it.
export function snapShadow(target, dir, texel, out) {
  // (the shadow camera's right: up × dir, flat; its up: dir × right)
  let rx = dir.z, rz = -dir.x
  const l = Math.hypot(rx, rz)
  if (!(l > 1e-6) || !(texel > 0)) { out.x = target.x; out.y = target.y; out.z = target.z; return out }
  rx /= l; rz /= l
  const ux = dir.y * rz, uy = dir.z * rx - dir.x * rz, uz = -dir.y * rx
  const a = Math.round((target.x * rx + target.z * rz) / texel) * texel
  const b = Math.round((target.x * ux + target.y * uy + target.z * uz) / texel) * texel
  const c = target.x * dir.x + target.y * dir.y + target.z * dir.z
  out.x = a * rx + b * ux + c * dir.x
  out.y = b * uy + c * dir.y
  out.z = a * rz + b * uz + c * dir.z
  return out
}

// A camera held still for pictures (index.js lookFrom, scripts/look.js): { x, y, z, yaw, pitch } (radians; yaw 0 looks
// north, up is positive), lifted to keep `clear` over the ground. Returns { eye, target }: the target is what it looks at
// on the ground, or a point on the way there when that is far off or it looks at the sky, since the detail, the shadows
// and the haze are worked out round the target and by how far off it is. hit(eye, dir, max): the ground met, or null
// With dist it stands that far back from (x, y, z) instead, looking at it.
export function heldPose({ x, y, z, yaw, pitch, dist = 0 }, ground, hit, clear = .4) {
  const c = Math.cos(pitch), dir = { x: -Math.sin(yaw) * c, y: Math.sin(pitch), z: -Math.cos(yaw) * c }
  if (dist > 0) {
    const eye = { x: x - dir.x * dist, y: y - dir.y * dist, z: z - dir.z * dist }
    eye.y = Math.max(eye.y, ground(eye.x, eye.z) + clear)
    return { eye, target: { x, y, z } }
  }
  const eye = { x, y: Math.max(y, ground(x, z) + clear), z }
  const most = Math.max(40, (eye.y - ground(x, z)) * 4), h = hit(eye, dir, most)
  const d = Math.max(8, h ? Math.hypot(h.x - x, h.y - eye.y, h.z - z) : most)
  return { eye, target: { x: x + dir.x * d, y: eye.y + dir.y * d, z: z + dir.z * d } }
}

// The camera is where this frame has it: its near and far planes, and its matrices worked out now. The renderer would only
// do that as it draws, and what is placed over the picture before then (the place names, the player's dot) would be put
// where it was a frame ago: off its place for as long as the camera moves.
export function settleCamera(camera, near, far) {
  camera.near = near; camera.far = far
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
}
