// Pool of module Web Workers for chunked terrain and tree geometry generation (issue #205).
// Returns null when Web Workers are unavailable (e.g. headless tests) so callers fall back to synchronous builds.

function defaultCreateWorker() {
  return new Worker(new URL('./chunkworker.js', import.meta.url), { type: 'module' })
}

export function createChunkPool({ size, createWorker = defaultCreateWorker } = {}) {
  if (createWorker === defaultCreateWorker && typeof Worker === 'undefined') return null
  const n = size ?? Math.min(2, Math.max(1, (globalThis.navigator?.hardwareConcurrency || 2) - 1))
  const workers = []
  const pending = new Map() // id -> { slot, onDone }
  let nextId = 1
  let disposed = false

  const failSlot = slot => {
    const index = workers.indexOf(slot)
    if (index < 0) return
    workers.splice(index, 1)
    slot.worker.terminate?.()
    for (const [id, entry] of pending) {
      if (entry.slot !== slot) continue
      pending.delete(id)
      slot.busy = Math.max(0, slot.busy - 1)
      entry.onDone?.(null, new Error('chunk worker failed'))
    }
  }

  try {
    for (let i = 0; i < n; i++) {
      const worker = createWorker()
      const slot = { worker, busy: 0 }
      worker.onmessage = e => {
        const { id, buf } = e.data
        const entry = pending.get(id)
        if (!entry) return
        pending.delete(id)
        slot.busy = Math.max(0, slot.busy - 1)
        if (!disposed) entry.onDone?.(buf, null)
      }
      worker.onerror = worker.onmessageerror = () => failSlot(slot)
      workers.push(slot)
    }
  } catch {
    for (const s of workers) s.worker.terminate?.()
    return null
  }

  return {
    get size() { return workers.length },
    get pending() { return pending.size },
    submit(msg, transfer, onDone) {
      if (disposed || !workers.length) return 0
      let best = workers[0]
      for (let i = 1; i < workers.length; i++) if (workers[i].busy < best.busy) best = workers[i]
      const id = nextId++
      best.busy++
      pending.set(id, { slot: best, onDone })
      try {
        best.worker.postMessage({ ...msg, id }, transfer)
      } catch {
        pending.delete(id)
        failSlot(best)
        return 0 // caller builds synchronously
      }
      return id
    },
    cancel(id) {
      const entry = pending.get(id)
      if (entry) entry.onDone = null
    },
    dispose() {
      disposed = true
      pending.clear()
      for (const s of workers) { s.busy = 0; s.worker.terminate?.() }
      workers.length = 0
    },
  }
}
