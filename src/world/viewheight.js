// How high a view is on the page, in CSS pixels, for the first-person places' shaders (what a pixel covers). The browser tells of
// it when it changes: asked for in a frame, it would have to lay the page out again after what the frame has written to it.
const known = new WeakMap()
export function viewHeight(el) {
  let k = known.get(el)
  if (!k) {
    known.set(el, k = { h: el.clientHeight })
    if (globalThis.ResizeObserver) new ResizeObserver(() => { k.h = el.clientHeight }).observe(el)
  }
  return Math.max(200, k.h || 800)
}
