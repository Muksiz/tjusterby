// The marker for where the player is, on the map as Tycoon shows it: a dot without words, a button over the canvas (world/index.js), pressed to
// go back to first person there. Always in sight: when the place is out of the picture it waits at the picture's edge, on
// the side the place is.

const EDGE = 34

// Where it goes on the screen. p: the place projected (-1..1 over the canvas); w, h: the canvas; free: the part of it no
// panel covers (view.js freeRect); behind: the place is behind the camera (material.js inViewZ: the depth alone doesn't
// tell, it runs the other way with a reversed depth buffer). { x, y, off: it is at the edge }
export function markAt(p, w, h, free, behind = false) {
  const x0 = free.x + EDGE, x1 = Math.max(x0, free.x + free.w - EDGE), y0 = free.y + EDGE, y1 = Math.max(y0, free.y + free.h - EDGE)
  let x = (p.x * .5 + .5) * w, y = (-p.y * .5 + .5) * h
  if (!behind && x >= x0 && x <= x1 && y >= y0 && y <= y1) return { x, y, off: false }
  // from the middle of the free part towards it, as far as the edge (what is behind projects mirrored)
  const cx = (x0 + x1) / 2, cy = (y0 + y1) / 2, dx = (behind ? -1 : 1) * (x - cx), dy = (behind ? -1 : 1) * (y - cy)
  const k = Math.min(dx ? (x1 - x0) / 2 / Math.abs(dx) : Infinity, dy ? (y1 - y0) / 2 / Math.abs(dy) : Infinity)
  return Number.isFinite(k) ? { x: cx + dx * k, y: cy + dy * k, off: true } : { x: cx, y: y1, off: true }
}

// root: the map's box; press(): it was pressed
export function createYouMark(root, press) {
  const el = document.createElement('button')
  el.type = 'button'; el.className = 'youmark placehud'; el.dataset.theme = 'ute'; el.hidden = true
  el.setAttribute('aria-label', 'Du är här. Tillbaka till första person')
  el.innerHTML = '<i></i>'
  el.addEventListener('click', () => { el.blur(); press() })
  root.append(el)
  let shown = false, was = ''
  return {
    // v: the place, projected (a Vector3), or null: no marker now
    update(v, w, h, free, behind) {
      if (!v !== !shown) { shown = !!v; el.hidden = !v }
      if (!v) return
      const m = markAt(v, w, h, free, behind), tf = `translate(${m.x.toFixed(1)}px,${m.y.toFixed(1)}px)`
      // (written only when it moves: a camera standing still restyles nothing)
      if (tf !== was) { el.style.transform = was = tf; el.classList.toggle('off', m.off) }
    },
  }
}
