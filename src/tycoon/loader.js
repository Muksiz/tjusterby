// Pure state for the map's loading screen (src/tycoon/main.js; what is seen meanwhile: src/entry.js).
// Kept DOM-free so it is tested directly in tests/loader.test.js.

const clamp = (v, a, b) => v < a ? a : v > b ? b : v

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
