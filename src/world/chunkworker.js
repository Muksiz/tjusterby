// Web Worker for chunked terrain and tree geometry generation while panning/zooming (issue #205).
// Pure TypedArray packing: receives sampled heights or packed tree lists and transfers BufferGeometry arrays back.
import { buildRegionBuffers } from './terrain.js'
import { packTreeBuffers } from './treechunks.js'

export function handleChunkMessage(msg) {
  if (msg.type === 'terrain') {
    const buf = buildRegionBuffers(msg.x0, msg.z0, msg.w, msg.d, msg.q, msg.heights, msg.rect, msg.tex)
    return {
      reply: { id: msg.id, type: 'terrain', buf },
      transfer: [buf.pos.buffer, buf.uv.buffer, buf.nor.buffer, buf.idx.buffer],
    }
  }
  if (msg.type === 'trees') {
    const buf = packTreeBuffers(msg.packed, msg.lod, msg.opts)
    if (!buf) return { reply: { id: msg.id, type: 'trees', buf: null }, transfer: [] }
    const transfer = [buf.pos.buffer, buf.nor.buffer, buf.col.buffer, buf.idx.buffer]
    if (buf.sway) transfer.push(buf.sway.buffer)
    return {
      reply: { id: msg.id, type: 'trees', buf },
      transfer,
    }
  }
  throw new Error('unknown chunk worker message: ' + msg?.type)
}

if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) {
  self.onmessage = e => {
    const { reply, transfer } = handleChunkMessage(e.data)
    self.postMessage(reply, transfer)
  }
}
