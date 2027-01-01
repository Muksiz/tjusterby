// Web Worker for a board's data (boarddata.js): started for one job, when a map is loaded or the player sets off for Lovisa,
// and stopped when done.
import { boardJob } from './boarddata.js'

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = e => {
    const out = boardJob(e.data)
    self.postMessage(out, Object.values(out).map(a => a.buffer))
  }
}
