// Dialogue, notes and timed questions advance only with the story.
export function storyTimers() {
  const pending = new Map()
  return {
    after(fn, ms) { pending.set(fn, ms); return fn },
    cancel(fn) { pending.delete(fn) },
    clear() { pending.clear() },
    step(ms) {
      if (!pending.size) return
      const batch = [...pending] // callbacks can schedule more work for the next tick
      for (const [fn, left] of batch) {
        if (!pending.has(fn)) continue
        if (left > ms) pending.set(fn, left - ms)
        else { pending.delete(fn); fn() }
      }
    },
  }
}
