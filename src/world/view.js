// The part of the map the UI leaves uncovered, and the camera view that frames it (no three.js, no DOM).
// The map fills the window and the panel floats over it (#101), so the camera frames the part the panel leaves free as if
// it were the whole canvas: the same field of view spans the free part's height, and its centre is the free part's centre.
// The canvas around it (under the panel's glass) shows more of the same view. index.js applies it with
// camera.aspect and camera.setViewOffset, which every projection, ray and label goes through.

// the free part never gets smaller than this share of the canvas, so a tiny window still frames something sensible
const MIN_SHARE = .25

const SIDES = ['left', 'top', 'right', 'bottom']

/**
 * The rectangle of the canvas (W × H px) left free when `cover` px are covered on each side
 * ({ left, top, right, bottom }, missing sides 0).
 */
export function freeRect(W, H, cover = {}) {
  const c = side => Math.max(0, +cover[side] || 0)
  let l = c('left'), r = c('right'), t = c('top'), b = c('bottom')
  // too much covered: shrink the cover on that axis evenly until the free part is MIN_SHARE of it
  const fit = (a, z, size) => {
    const most = size * (1 - MIN_SHARE)
    if (a + z <= most) return [a, z]
    const k = most / (a + z)
    return [a * k, z * k]
  }
  ;[l, r] = fit(l, r, W)
  ;[t, b] = fit(t, b, H)
  return { x: l, y: t, w: Math.max(1, W - l - r), h: Math.max(1, H - t - b) }
}

/**
 * The camera settings that frame the free part of the canvas: `aspect` for camera.aspect, `view` the arguments of
 * camera.setViewOffset (fullWidth, fullHeight, x, y, width, height) and `height` the px the field of view spans
 * (for point sizes).
 */
export function viewWindow(W, H, cover) {
  const f = freeRect(W, H, cover)
  return { aspect: f.w / f.h, view: [f.w, f.h, -f.x, -f.y, W, H], height: f.h, free: f }
}

/**
 * Eases `cur` towards `to` (both { left, top, right, bottom }) over `dt` s, the same at any frame rate; with
 * `reduce` (reduced motion) it jumps. Returns the new cover and whether it still moves.
 */
export function easeCover(cur, to, dt, reduce = false, rate = 9) {
  const k = reduce ? 1 : 1 - Math.exp(-rate * Math.max(0, dt))
  const out = {}
  let moving = false
  for (const s of SIDES) {
    const a = +cur[s] || 0, b = +to[s] || 0
    let v = a + (b - a) * k
    if (Math.abs(b - v) < .5) v = b
    else moving = true
    out[s] = v
  }
  return { cover: out, moving }
}

export const sameCover = (a, b) => SIDES.every(s => (+a[s] || 0) === (+b[s] || 0))
