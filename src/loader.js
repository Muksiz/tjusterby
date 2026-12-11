// Pure state and preview-crop math for the loading screen (src/main.js).
// Kept DOM-free so it is tested directly in tests/loader.test.js.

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

export function createLoadState() {
  let progress = 0
  let message = 'Bygger Tjusterby…'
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
    finish(msg = 'Klar') {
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
    reset(msg = 'Bygger Tjusterby…') {
      progress = 0
      message = msg
      done = false
      error = false
      return snapshot()
    },
  }
}
