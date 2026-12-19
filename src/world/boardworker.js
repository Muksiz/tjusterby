// Web Worker for one board's data (boarddata.js): started when the player sets off for Lovisa, and stopped when done.
import { boardData } from './boarddata.js'

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = e => {
    const out = boardData(e.data)
    self.postMessage(out, [out.heights.buffer, out.colours.buffer, out.wet.buffer])
  }
}
