// Pure state for the loading screen (progress, blueprint milestones and flavour notes).
// Kept DOM-free so it is tested directly in tests/loader.test.js.

export const LOAD_TIPS = [
  'Stadsstyrelsen sammanträder om detaljplanen…',
  'Mäter avståndet mellan Sköldvik och närmaste korvgrill…',
  'Kontrollerar att ingen byggt mitt i Borgå å…',
  'Räknar kuverten inför kommunalvalet…',
  'Jämnar ut grusvägen mot Hax så gott det går…',
  'Målar upp parkeringsrutorna vid Kungsporten…',
  'Kollar om färjan från Sköldvik har lagt till…',
]

const clamp01 = v => v < 0 ? 0 : v > 1 ? 1 : v

// Pin thresholds on the loading screen's blueprint map (Tjusterby, Borgå, Sköldvik)
export const PIN_AT = { tjusterby: .15, borga: .5, skoldvik: .8 }

export function createLoadState(rnd = Math.random) {
  let progress = 0
  let message = 'Bygger Tjusterby…'
  let done = false
  let error = false
  let tipIndex = Math.floor(clamp01(rnd()) * LOAD_TIPS.length) % LOAD_TIPS.length

  const snapshot = () => ({
    progress,
    pct: Math.round(progress * 100),
    message,
    done,
    error,
    tip: LOAD_TIPS[tipIndex],
    pins: {
      tjusterby: progress >= PIN_AT.tjusterby,
      borga: progress >= PIN_AT.borga,
      skoldvik: progress >= PIN_AT.skoldvik,
    },
  })

  return {
    snapshot,
    update(msg, pct) {
      if (typeof msg === 'string' && msg) message = msg
      if (typeof pct === 'number' && Number.isFinite(pct)) {
        progress = Math.max(progress, clamp01(pct))
      } else {
        // Callers that only pass a message still advance the bar smoothly
        progress = Math.max(progress, Math.min(.92, progress + .14))
      }
      return snapshot()
    },
    finish(msg = 'Välkommen till Tjusterby') {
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
    nextTip() {
      tipIndex = (tipIndex + 1) % LOAD_TIPS.length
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
