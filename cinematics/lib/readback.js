// For films drawn by the game's own worlds (game-intro, nightfall): each frame read back from the canvas as soon as it is
// drawn, chance the same in every render, and a pause.

// (a video's part rendered by itself, --from, goes on from the last)
export function seed(a) { Math.random = () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296 } }
export const sleep = ms => new Promise(r => setTimeout(r, ms))

// a renderer's picture: { px (RGBA, the bottom row first), grab() (the frame just drawn into px), fade(k) (px towards black:
// 1 all of it), renderer (what a film's init returns: the capture reads px through it) }
export function readback(from, width, height) {
  const gl = from.getContext(), px = new Uint8Array(width * height * 4)
  return {
    px,
    // (the renderer's own framebuffer bindings left as they were)
    grab() {
      const was = gl.getParameter(gl.READ_FRAMEBUFFER_BINDING)
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, null)
      gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, px)
      gl.bindFramebuffer(gl.READ_FRAMEBUFFER, was)
    },
    fade(k) { if (k > 0) for (let i = 0; i < px.length; i++) if (i % 4 !== 3) px[i] *= 1 - k },
    renderer: {
      domElement: from.domElement,
      getContext: () => ({ RGBA: gl.RGBA, UNSIGNED_BYTE: gl.UNSIGNED_BYTE, readPixels: (_x, _y, _w, _h, _f, _t, out) => out.set(px) }),
    },
  }
}
