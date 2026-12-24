// Lovisa's board as the game builds it (src/world/lovisa.js buildLovisa), headless: its files read from
// public/map/lovisa/ in place of fetch, its ground picture decoded in place of the browser's image and canvas.
import '../scripts/lib/canvas-stub.js'
import { readFileSync } from 'node:fs'
import { decodePNG } from '../scripts/worldmap/png.js'
import { setBoard } from '../src/world/geo.js'
import { MAPS } from '../src/world/scale.js'

export const ROOT = new URL('..', import.meta.url).pathname.replace(/^\/([A-Za-z]:)/, '$1')

// run fn with the browser's loading stubbed, and everything put back after
export async function withBoardFiles(fn) {
  const keep = { Worker: globalThis.Worker, fetch: globalThis.fetch, Image: globalThis.Image, create: document.createElement }
  const pathOf = url => ROOT + 'public/' + String(url).replace(/^.*?map\//, 'map/')
  // (no worker: its data worked out here)
  globalThis.Worker = undefined
  globalThis.fetch = async url => new Response(readFileSync(pathOf(url)))
  globalThis.Image = class { set src(url) { this.png = decodePNG(readFileSync(pathOf(url))); this.width = this.png.w; this.height = this.png.h; queueMicrotask(() => this.onload()) } }
  document.createElement = tag => {
    const c = keep.create.call(document, tag), ctx = c.getContext()
    c.append = c.appendChild = c.remove = () => {}
    c.classList = { add() {}, remove() {}, toggle() {} }
    c.setAttribute = () => {}
    c.dataset = {}
    let image = null
    const own = { drawImage(im) { if (im?.png) image = im.png }, getImageData: (x, y, w, h) => image ? { width: w, height: h, data: new Uint8ClampedArray(image.px) } : ctx.getImageData(x, y, w, h) }
    const g = new Proxy(ctx, { get: (t, k) => own[k] ?? t[k] })
    c.getContext = () => g
    return c
  }
  try { return await fn() } finally { globalThis.Worker = keep.Worker; globalThis.fetch = keep.fetch; globalThis.Image = keep.Image; document.createElement = keep.create }
}

const element = () => ({ appendChild() {}, append() {}, getBoundingClientRect: () => ({ left: 0, top: 0, width: 800, height: 600 }) })
export function buildBoard(opts = {}) {
  setBoard(MAPS.lovisa)
  return withBoardFiles(async () => {
    const { buildLovisa } = await import('../src/world/lovisa.js')
    return buildLovisa(element(), { quality: 'high', reduce: false, winter: false, progress() {}, hooks: {}, ...opts })
  })
}
