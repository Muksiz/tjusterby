// Pure state and preview-crop math for the loading screen (src/tycoon/main.js).
// Kept DOM-free so it is tested directly in tests/loader.test.js.

import { MAPS } from '../world/scale.js'
import { paintColours } from '../world/paint.js'

const clamp = (v, a, b) => v < a ? a : v > b ? b : v

// Compute a source rectangle { sx, sy, sw, sh } on a painted 2D map canvas (srcW x srcH) that
// fills a viewport (dstW x dstH) without stretching, centred on focus [fx, fy] (0..1).
export function previewCrop(srcW, srcH, dstW, dstH, focus = [.5, .5], zoom = 1.45) {
  if (!(srcW > 0 && srcH > 0 && dstW > 0 && dstH > 0)) return { sx: 0, sy: 0, sw: Math.max(0, srcW), sh: Math.max(0, srcH) }
  const dstAspect = dstW / dstH
  const srcAspect = srcW / srcH
  // largest aspect-matched box that fits inside the source image
  let maxW = srcW, maxH = srcH
  if (dstAspect > srcAspect) maxH = srcW / dstAspect
  else maxW = srcH * dstAspect
  const k = Math.max(1, zoom)
  const sw = maxW / k
  const sh = maxH / k
  const cx = clamp(focus[0] ?? .5, 0, 1) * srcW
  const cy = clamp(focus[1] ?? .5, 0, 1) * srcH
  const sx = clamp(cx - sw / 2, 0, srcW - sw)
  const sy = clamp(cy - sh / 2, 0, srcH - sh)
  return { sx, sy, sw, sh }
}

// The map behind the compass, painted on its own before the world is loaded: the ground's picture of kinds
// (public/map/main/ground.png, src/world/paint.js) is all it needs. PREVIEW_AT: Tjusterby, which it is centred on.
export const PREVIEW_AT = [936.7, 505.7]
// the canvas for a w x h screen and the part of the picture (srcW x srcH, a pixel a unit) that goes on it
export function previewFrame(srcW, srcH, w, h) {
  const S = MAPS.main, k = Math.min(1, 1280 / w, 900 / h)
  const dw = Math.max(1, Math.round(w * k)), dh = Math.max(1, Math.round(h * k))
  return { w: dw, h: dh, ...previewCrop(srcW, srcH, dw, dh, [(PREVIEW_AT[0] - S.x0) / srcW, (PREVIEW_AT[1] - S.z0) / srcH]) }
}
// data: the RGBA of that part drawn on the canvas unsmoothed, its kinds in the red channel; coloured in place
// (the sea's bed as if 4 units deep everywhere: its depth is in the big height grid, which is not here yet)
export function paintPreview(data, f, winter = false, autumn = false, spring = false) {
  const S = MAPS.main, idx = new Uint8Array(f.w * f.h)
  for (let k = 0; k < idx.length; k++) idx[k] = data[k * 4]
  data.set(paintColours(idx, f.w, f.h, S.x0 + f.sx, S.z0 + f.sy, () => 4, f.sw / f.w))
  if (winter) snowifyPreview(data)
  if (autumn || spring) for (let i = 0; i < data.length; i += 4) {
    const g = data[i + 1]
    if (g > data[i] && g > data[i + 2] + 30) {
      data[i] = spring ? data[i] * .87 : g * 1.03
      data[i + 1] = g * (spring ? 1.08 : .85)
      data[i + 2] *= spring ? 1.2 : .83
    }
  }
}

// Tint a 2D map preview's RGBA pixel buffer for winter: land uses the same snow-mix tone as
// src/world/winter.js so fields go snowy white and forests stay cool grey-green; water freezes to sea ice.
export function snowifyPreview(data) {
  for (let i = 0; i < data.length; i += 4) {
    const r = data[i], g = data[i + 1], b = data[i + 2]
    const water = b > r + 14 && b >= g - 6
    if (water) {
      data[i] = Math.round(r * .38 + 166 * .62)
      data[i + 1] = Math.round(g * .38 + 196 * .62)
      data[i + 2] = Math.round(b * .38 + 214 * .62)
    } else {
      const l = (.3 * r + .59 * g + .11 * b) / 255
      const f = .88 + .3 * l
      const sr = Math.min(255, 194 * f)
      const sg = Math.min(255, 201 * f)
      const sb = Math.min(255, 212 * f)
      data[i] = Math.round(r * .15 + sr * .85)
      data[i + 1] = Math.round(g * .15 + sg * .85)
      data[i + 2] = Math.round(b * .15 + sb * .85)
    }
  }
  return data
}

export const isMapLoading = snap => !!snap && !snap.done && !snap.error

export function createLoadState() {
  let progress = 0
  let message = 'Laddar karta'
  let done = false
  let error = false

  const snapshot = () => ({
    progress,
    pct: Math.round(progress * 100),
    message,
    done,
    error,
  })

  return {
    snapshot,
    update(msg, pct) {
      if (typeof msg === 'string' && msg) message = msg
      if (typeof pct === 'number' && Number.isFinite(pct)) {
        progress = Math.max(progress, clamp(pct, 0, 1))
      } else {
        progress = Math.max(progress, Math.min(.92, progress + .14))
      }
      return snapshot()
    },
    finish(msg) {
      if (typeof msg === 'string' && msg) message = msg
      progress = 1
      done = true
      return snapshot()
    },
    fail(msg) {
      if (typeof msg === 'string' && msg) message = msg
      error = true
      return snapshot()
    },
    reset(msg = 'Laddar karta') {
      progress = 0
      message = msg
      done = false
      error = false
      return snapshot()
    },
  }
}
