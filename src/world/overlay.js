// HTML on top of the canvas: place names, money pops, the hover tooltip.
import * as THREE from 'three'

const _v = new THREE.Vector3()

export function buildOverlay(root, L) {
  const layer = document.createElement('div')
  layer.className = 'ovl'
  root.appendChild(layer)
  const labels = []
  function addLabel(text, x, z, cls, anchor = 'middle', dy = 14) {
    const el = document.createElement('div')
    el.className = `lb3 ${cls} a-${anchor}`
    el.textContent = text
    layer.appendChild(el)
    const y = Math.max(0, L.height(x, z)) + dy
    const l = { el, pos: new THREE.Vector3(x, y, z), cls, shown: null }
    labels.push(l)
    return l
  }
  const LABELS = L.map.LABELS
  for (const [t, x, y, c, a] of LABELS) {
    if (c === 'sub') continue
    const sub = LABELS.find(l => l[3] === 'sub' && Math.abs(l[1] - x) < 6 && l[2] - y > 0 && l[2] - y < 20)
    const l = addLabel(t, x, y, c, a, c === 'big' ? 34 : c === 'sea' ? 2 : c === 'dir' ? 8 : 18)
    if (sub) { const s = document.createElement('span'); s.textContent = sub[0]; l.el.appendChild(s) }
  }
  const extra = {}
  const pops = []
  const tip = document.createElement('div')
  tip.className = 'tip3'
  tip.hidden = true
  root.appendChild(tip)
  // the tip's text and size, measured only when the text changes, so moving it with the pointer costs no layout
  let tipText = null, tipW = 0, tipH = 0, tipAt = null
  const placeTip = (x, y) => {
    const r = root.getBoundingClientRect()
    tip.style.transform = `translate(${Math.min(x - r.left + 14, r.width - tipW - 8)}px, ${Math.max(8, y - r.top - tipH - 10)}px)`
  }

  return {
    // only the map on show has its labels and tip on screen
    show(on) { layer.hidden = !on; if (!on) { tip.hidden = true; tipText = null } },
    label(id, text, x, z, cls = 'v') {
      if (extra[id]) return
      extra[id] = addLabel(text, x, z, cls, 'middle', 18)
    },
    unlabel(id) {
      const l = extra[id]
      if (!l) return
      l.el.remove(); labels.splice(labels.indexOf(l), 1); delete extra[id]
    },
    pop(pos, text, cls = '') {
      const el = document.createElement('div')
      el.className = 'pop3 ' + cls
      el.textContent = text
      layer.appendChild(el)
      pops.push({ el, pos: new THREE.Vector3(pos.x, pos.y + 5, pos.z), t: 0, life: cls.includes('big') ? 2.4 : 1.7 })
    },
    // set (or with no text hide) the hover tip; it is placed by the pointer at (x, y)
    tip(text, x, y) {
      if (!text) { tip.hidden = true; tipText = null; return }
      if (text !== tipText) {
        tip.hidden = false
        tip.innerHTML = tipText = text
        tipW = tip.offsetWidth; tipH = tip.offsetHeight
      }
      placeTip(x, y)
    },
    // follow the pointer between hover checks (once per frame at most)
    moveTip(x, y) {
      if (tipText === null) return
      if (!tipAt) requestAnimationFrame(() => { placeTip(tipAt.x, tipAt.y); tipAt = null })
      tipAt = { x, y }
    },
    update(camera, w, h, dt) {
      const camPos = camera.position
      for (const l of labels) {
        _v.copy(l.pos).project(camera)
        const d = camPos.distanceTo(l.pos)
        const far = l.cls === 'v' || l.cls === 'part' ? 760 : l.cls === 'isl' ? 620 : l.cls === 'sea' ? 1500 : 4000
        const show = _v.z < 1 && Math.abs(_v.x) < 1.1 && Math.abs(_v.y) < 1.1 && d < far
        if (show !== l.shown) { l.el.style.display = show ? '' : 'none'; l.shown = show }
        if (!show) continue
        const x = (_v.x * .5 + .5) * w, y = (-_v.y * .5 + .5) * h
        l.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`
        l.el.style.opacity = Math.min(1, (far - d) / 160).toFixed(2)
      }
      for (let i = pops.length - 1; i >= 0; i--) {
        const p = pops[i]
        p.t += dt
        if (p.t > p.life) { p.el.remove(); pops.splice(i, 1); continue }
        _v.copy(p.pos).project(camera)
        if (_v.z > 1) { p.el.style.display = 'none'; continue }
        p.el.style.display = ''
        const k = p.t / p.life
        const x = (_v.x * .5 + .5) * w, y = (-_v.y * .5 + .5) * h - k * 46
        p.el.style.transform = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px) scale(${(.8 + Math.min(1, p.t * 6) * .2).toFixed(2)})`
        p.el.style.opacity = (k < .7 ? 1 : (1 - k) / .3).toFixed(2)
      }
      if (pops.length > 40) pops.splice(0, pops.length - 40).forEach(p => p.el.remove())
    },
  }
}
