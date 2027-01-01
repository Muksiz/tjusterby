// The marker for where the player is, on the map as Tycoon shows it: a dot without words, a button over the canvas (world/index.js), pressed to
// go back to first person there. Shown only while the place itself is in view: out of the picture, or under the panel, there is none.

// Where it goes on the screen, or null while the place is not in view. p: the place projected (-1..1 over the canvas); w, h: the canvas;
// free: the part of it no panel covers (view.js freeRect); behind: the place is behind the camera (material.js inViewZ: the
// depth alone doesn't tell, it runs the other way with a reversed depth buffer)
export function markAt(p, w, h, free, behind = false) {
  const x = (p.x * .5 + .5) * w, y = (-p.y * .5 + .5) * h
  return !behind && x >= free.x && x <= free.x + free.w && y >= free.y && y <= free.y + free.h ? { x, y } : null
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
      const m = v && markAt(v, w, h, free, behind)
      if (!m !== !shown) { shown = !!m; el.hidden = !m }
      if (!m) return
      const tf = `translate(${m.x.toFixed(1)}px,${m.y.toFixed(1)}px)`
      // (written only when it moves: a camera standing still restyles nothing)
      if (tf !== was) el.style.transform = was = tf
    },
  }
}
