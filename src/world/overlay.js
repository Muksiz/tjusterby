// HTML on top of the canvas: place names (only seen from above), money pops, the hover tooltip.
import * as THREE from 'three/webgpu'
import { inViewZ } from './material.js'

const _v = new THREE.Vector3()

// L.dark(x, z): a part of the map not found yet: nothing is written there
export function buildOverlay(root, L) {
  const layer = document.createElement('div')
  layer.className = 'ovl'
  root.appendChild(layer)
  const labels = []
  function addLabel(text, x, z, cls, anchor = 'middle', up = 0) {
    const el = document.createElement('div')
    el.className = `lb3 ${cls} a-${anchor}`
    el.textContent = text
    layer.appendChild(el)
    const y = Math.max(0, L.height(x, z)) + up
    const l = { el, name: text, pos: new THREE.Vector3(x, y, z), cls, shown: null, tf: null, op: null }
    labels.push(l)
    return l
  }
  const LABELS = L.map.LABELS
  // (a name stands on its place's own ground: hung in the air over it, it would slide over the map as the camera moves.
  // A sixth value: how high up what it names is, for a thing that tall: the snow globe)
  for (const [t, x, y, c, a, up] of LABELS) {
    if (c === 'sub') continue
    const sub = LABELS.find(l => l[3] === 'sub' && Math.abs(l[1] - x) < 6 && l[2] - y > 0 && l[2] - y < 20)
    const l = addLabel(t, x, y, c, a, up)
    if (sub) { const s = document.createElement('span'); s.textContent = sub[0]; l.el.appendChild(s) }
  }
  const extra = {}
  const pops = []
  // tags: small labels that move with what they name (debug mode: the vehicles' ids), from a pool of elements; set
  // with tags(list) as often as they move, placed each frame
  const tagEls = []
  let tagList = []
  const tip = document.createElement('div')
  // (its colours: placethemes.css, the ones of the map outside)
  tip.className = 'tip3 placehud'
  tip.dataset.theme = 'ute'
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
    dispose() { layer.remove(); tip.remove() },
    show(on) { layer.hidden = !on; if (!on) { tip.hidden = true; tipText = null } },
    label(id, text, x, z, cls = 'v') {
      if (extra[id]) return
      extra[id] = addLabel(text, x, z, cls)
    },
    unlabel(id) {
      const l = extra[id]
      if (!l) return
      l.el.remove(); labels.splice(labels.indexOf(l), 1); delete extra[id]
    },
    // how angry the villages are, by their names on the map: { name: 1 (they stand by the road) or 2 (they block it) }
    moods(by) {
      for (const l of labels) if (l.mood || by[l.name]) {
        const m = by[l.name] ?? 0
        if (m === (l.mood ?? 0)) continue
        l.mood = m
        l.el.classList.toggle('upset', m === 1); l.el.classList.toggle('angry', m === 2)
      }
    },
    // [{ text, x, y, z, cls }]: the tags on show now (an empty list hides them all)
    tags(list) {
      tagList = list
      while (tagEls.length < list.length) { const el = document.createElement('div'); el.className = 'lb3 tag3'; layer.appendChild(el); tagEls.push({ el, text: null, cls: null, shown: null, tf: null }) }
      tagEls.forEach((t, i) => {
        const it = list[i]
        if (!it) { if (t.text !== null) { t.el.style.display = 'none'; t.text = null; t.shown = false } return }
        if (t.text !== it.text) { t.el.textContent = t.text = it.text }
        if (t.cls !== (it.cls ?? '')) { t.cls = it.cls ?? ''; t.el.className = `lb3 tag3 ${t.cls}` }
      })
    },
    pop(pos, text, cls = '') {
      if (L.dark?.(pos.x, pos.z)) return
      const el = document.createElement('div')
      el.className = 'pop3 ' + cls
      el.textContent = text
      layer.appendChild(el)
      pops.push({ el, pos: new THREE.Vector3(pos.x, pos.y + 5, pos.z), t: 0, life: 1.7 })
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
    // names: false in first person, where no place name hangs in the air (debug mode's junction ids, dbgk, still do)
    // camera: its matrices are this frame's (camera.js settleCamera)
    update(camera, w, h, dt, names = true) {
      const camPos = camera.position
      for (const l of labels) {
        if (!names && l.cls !== 'dbgk') { if (l.shown !== false) { l.el.style.display = 'none'; l.shown = false } continue }
        _v.copy(l.pos).project(camera)
        const d = camPos.distanceTo(l.pos)
        const far = l.cls === 'v' || l.cls === 'part' ? 760 : l.cls === 'isl' ? 620 : l.cls === 'sea' ? 1500 : 4000
        const show = inViewZ(_v.z, camera) && Math.abs(_v.x) < 1.1 && Math.abs(_v.y) < 1.1 && d < far && !L.dark?.(l.pos.x, l.pos.z)
        if (show !== l.shown) { l.el.style.display = show ? '' : 'none'; l.shown = show }
        if (!show) continue
        const x = (_v.x * .5 + .5) * w, y = (-_v.y * .5 + .5) * h
        // (written only when changed: a camera standing still restyles nothing)
        const tf = `translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`, op = Math.min(1, (far - d) / 160).toFixed(2)
        if (tf !== l.tf) { l.el.style.transform = tf; l.tf = tf }
        if (op !== l.op) { l.el.style.opacity = op; l.op = op }
      }
      tagList.forEach((it, i) => {
        const t = tagEls[i], el = t.el
        _v.set(it.x, it.y, it.z).project(camera)
        const show = inViewZ(_v.z, camera) && Math.abs(_v.x) <= 1.1 && Math.abs(_v.y) <= 1.1
        if (show !== t.shown) { el.style.display = show ? '' : 'none'; t.shown = show }
        if (!show) return
        const tf = `translate(${((_v.x * .5 + .5) * w).toFixed(1)}px, ${((-_v.y * .5 + .5) * h).toFixed(1)}px)`
        if (tf !== t.tf) { el.style.transform = tf; t.tf = tf }
      })
      for (let i = pops.length - 1; i >= 0; i--) {
        const p = pops[i]
        p.t += dt
        if (p.t > p.life) { p.el.remove(); pops.splice(i, 1); continue }
        _v.copy(p.pos).project(camera)
        if (!inViewZ(_v.z, camera)) { p.el.style.display = 'none'; continue }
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
