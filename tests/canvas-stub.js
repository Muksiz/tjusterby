// A stand-in for the browser's canvas, enough for the models that paint a texture (signs, stickers, lamp glows) to
// build under bun test: every drawing call does nothing, and image data comes back blank.
if (typeof globalThis.document === 'undefined') {
  const ctx = w => new Proxy({}, {
    get(_, k) {
      if (k === 'createLinearGradient' || k === 'createRadialGradient' || k === 'createPattern') return () => ({ addColorStop() {} })
      if (k === 'measureText') return t => ({ width: String(t).length * 10 })
      if (k === 'createImageData' || k === 'getImageData') return (a, b, c, d) => { const W = c ?? a, H = d ?? b; return { width: W, height: H, data: new Uint8ClampedArray(W * H * 4) } }
      if (k === 'canvas') return w
      return () => {}
    },
    set() { return true },
  })
  globalThis.document = {
    createElement() { const c = { width: 300, height: 150, style: {} }; const g = ctx(c); c.getContext = () => g; return c },
  }
}
