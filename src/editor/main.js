// The asset editor (editor.html, on the dev server): the vehicles drawn by the game's own code, a part picked with a
// click or from the model's parts list, and moved (dragged by its arrows, nudged with the keys, or typed in), sized or
// recoloured by editing the call that made it in the source (source.js, written by the dev server: vite.config.js).
// Vite reloads the page with the change; the model, the part and the camera are kept.
// Built on its own (vite.editor.config.js: the preview, phones) there is no dev server: it reads the source from
// editor-sources.json, keeps its edits in the page, shows them on the model, and lists them to copy (STATIC).
// Every part is a part(…) call (world/kit.js); with __ASSET_TRACE set before the models load, each merged geometry
// knows which of its vertices came from which call (userData.parts: kit.js traceParts). The game's models stay as they
// are (merged geometries, one draw per material): the editor only reads that record, and the drag moves those vertices
// for the preview until the edit is written.
globalThis.__ASSET_TRACE = true

const THREE = await import('three/webgpu')
const { OrbitControls } = await import('three/addons/controls/OrbitControls.js')
const { TransformControls } = await import('three/addons/controls/TransformControls.js')
const { RoomEnvironment } = await import('three/addons/environments/RoomEnvironment.js')
const { MODELS } = await import('../assets/vehicles/models.js')
const { sopbil } = await import('../assets/vehicles/rubbishTruck.js')
const { carGeo, carRestGeo } = await import('../assets/vehicles/car.js')
const { mesh, MAT } = await import('../world/kit.js')
const { raggCar } = await import('../assets/vehicles/raggare.js')
const { cruiserBody, cruiserRest, cruiserLamps, cruiserAmber } = await import('../assets/vehicles/cruiser.js')
const { rng } = await import('../world/geo.js')
const { fmt, partInfo, editPart } = await import('./source.js')
// no dev server to read and write the source (the editor's own build: vite.editor.config.js)
const STATIC = !import.meta.env.DEV
// a phone or tablet: bigger drag arrows, the touch hints
const TOUCH = matchMedia('(pointer: coarse)').matches

// the models to edit: a name and how to build one (the builders' arguments where they take any)
const LIST = [
  ['Dump truck (IFK)', () => MODELS.dumper()], ['Tanker', () => MODELS.lastbil(0)],
  ['Bus', () => MODELS.buss()], ['Rubbish truck', () => sopbil()], ['Tractor', () => MODELS.traktor()],
  ['Tractor unit', () => MODELS.dragbil()], ['Low-loader', () => MODELS.lavett()], ['Excavator', () => MODELS.digger()], ['Ville\'s taxi', () => MODELS.ville()],
  ['Car', () => { const g = new THREE.Group(); g.add(mesh(carGeo), mesh(carRestGeo)); return g }],
  ['Train: Lok', () => MODELS.tagCar('lok', true)], ['Train: car with pantograph', () => MODELS.tagCar('vagnp')], ['Train: plain car', () => MODELS.tagCar('vagn')], ['Train: Bak', () => MODELS.tagCar('bak')],
  ['Train: freight car with pantograph', () => MODELS.tagCar('godsp')], ['Train: freight wagon', () => MODELS.tagCar('godsvagn')], ['Train: DV12 diesel', () => MODELS.tagCar('dv12', true)],
  // the raggare's yank (yank.js, from Tinkercad): at their meetups, and on the night cruise with its amber flashers
  ['Raggare: yank', () => raggCar('yank', rng(3))],
  ['Raggare: Volvo', () => raggCar('volvo', rng(3))],
  ['Raggare: Golf', () => raggCar('golf', rng(3))],
  ['Raggare: Lada', () => raggCar('lada', rng(3))],
  ['Raggare: Corolla', () => raggCar('corolla', rng(3))],
  // (the rear flashers are the tail lights)
  ['Night cruise: yank', () => { const g = new THREE.Group(), red = MAT.vcShiny.clone(); red.color.set(0xc8312a); g.add(mesh(cruiserBody, red), mesh(cruiserRest), mesh(cruiserLamps.front), mesh(cruiserLamps.rear)); const amber = MAT.vc.clone(); amber.color.set(0xffa020); g.add(mesh(cruiserAmber, amber)); return g }],
]
const KEEP = 'tjusterby-asset-editor'
const kept = JSON.parse(sessionStorage.getItem(KEEP) || '{}')
const opts = { shadows: kept.shadows ?? true, wire: kept.wire ?? false }

// ---------- the view: sharp (at least twice the pixels), lit as the game lights its vehicles, with soft shadows ----------
const $ = s => document.querySelector(s)
const view = $('#view')
const renderer = new THREE.WebGPURenderer({ antialias: true, reversedDepthBuffer: true })
await renderer.init()
renderer.setPixelRatio(TOUCH ? Math.min(devicePixelRatio, 2) : Math.min(Math.max(devicePixelRatio, 2), 3))
renderer.toneMapping = THREE.ACESFilmicToneMapping
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap
view.prepend(renderer.domElement)
const scene = new THREE.Scene()
scene.background = new THREE.Color(0x26332c)
scene.environment = new THREE.PMREMGenerator(renderer).fromScene(new RoomEnvironment(), .04).texture
scene.environmentIntensity = .5
scene.add(new THREE.HemisphereLight(0xffffff, 0x445544, 1.1))
const sun = new THREE.DirectionalLight(0xffffff, 2.2); sun.position.set(10, 18, 8)
sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -.0004; sun.shadow.normalBias = .02
Object.assign(sun.shadow.camera, { left: -12, right: 12, top: 12, bottom: -12, near: 1, far: 60 })
scene.add(sun)
const floor = new THREE.Mesh(new THREE.PlaneGeometry(80, 80).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ opacity: .35 }))
floor.receiveShadow = true; floor.position.y = -.01; scene.add(floor)
const grid = new THREE.GridHelper(40, 40, 0x6f8a7a, 0x3a4a41); scene.add(grid)
// the axes: forward (+x) red, up (+y) green, right (+z) blue
scene.add(new THREE.AxesHelper(3))
const camera = new THREE.PerspectiveCamera(35, 1, .05, 500)
camera.position.set(...(kept.cam ?? [12, 8, 14]))
const controls = new OrbitControls(camera, renderer.domElement)
controls.target.set(...(kept.target ?? [0, 1.5, 0]))
controls.minDistance = .5; controls.enableDamping = true; controls.dampingFactor = .15
controls.update()
function resize() {
  const w = view.clientWidth, h = view.clientHeight
  renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix()
}
addEventListener('resize', resize); new ResizeObserver(resize).observe(view); resize()
renderer.setAnimationLoop(() => { controls.update(); renderer.render(scene, camera) })

// ---------- the model ----------
let model = null, modelName = null
const say = (t, ok = false) => { $('#msg').textContent = t; $('#msg').className = ok ? 'ok' : '' }
const parts = o => o.geometry?.userData?.parts
function look() {
  if (!model) return
  model.traverse(o => {
    if (!o.isMesh) return
    o.castShadow = o.receiveShadow = opts.shadows
    for (const m of [o.material].flat()) if (m && 'wireframe' in m) m.wireframe = opts.wire
  })
  renderer.shadowMap.enabled = opts.shadows
  $('#shadows').classList.toggle('on', opts.shadows); $('#wire').classList.toggle('on', opts.wire)
}
// the camera on the whole model, from ahead, to its right and above
function frame() {
  const b = new THREE.Box3().setFromObject(model), c = b.getCenter(new THREE.Vector3()), r = b.getSize(new THREE.Vector3()).length() / 2
  const d = r / Math.sin(THREE.MathUtils.degToRad(camera.fov / 2)) * .85
  controls.target.copy(c); camera.position.copy(c).add(new THREE.Vector3(.55, .45, .7).normalize().multiplyScalar(d))
  controls.update(); save()
}
function show(name) {
  if (model) scene.remove(model)
  modelName = name
  const make = LIST.find(([n]) => n === name)?.[1] ?? LIST[0][1]
  model = make()
  scene.add(model)
  model.updateMatrixWorld(true)
  look()
  const b = new THREE.Box3().setFromObject(model), s = b.getSize(new THREE.Vector3())
  $('#dims').textContent = `${s.x.toFixed(2)} long × ${s.z.toFixed(2)} wide × ${s.y.toFixed(2)} tall`
  for (const el of document.querySelectorAll('#models button')) el.classList.toggle('on', el.textContent === name)
  pick(null)
  listParts()
}
for (const [name] of LIST) {
  const b = document.createElement('button')
  b.textContent = name
  b.addEventListener('click', () => { show(name); frame() })
  $('#models').append(b)
}

// ---------- the parts list: every call that made a piece of the model, by its short name (source.js partLabel) ----------
const labels = new Map() // src → label
async function listParts() {
  const srcs = [], count = new Map()
  model.traverse(o => { for (const r of parts(o) ?? []) if (r.src) { if (!count.has(r.src)) srcs.push(r.src); count.set(r.src, (count.get(r.src) ?? 0) + 1) } })
  const el = $('#parts'); el.textContent = ''
  $('#pcount').textContent = srcs.length ? `(${srcs.length})` : ''
  const buttons = srcs.map(src => {
    const b = document.createElement('button')
    b.dataset.src = src; b.title = src
    b.addEventListener('click', () => { pick(src); save() })
    b.addEventListener('mouseenter', () => hover(src)); b.addEventListener('mouseleave', () => hover(null))
    el.append(b)
    return b
  })
  // (each with a swatch of its colour; two calls with the same name, on one line, numbered: ·2)
  const swatch = src => { const [o, r] = piecesOf(src)[0], c = o.geometry.attributes.color; return c ? '#' + new THREE.Color(c.getX(r.start), c.getY(r.start), c.getZ(r.start)).getHexString() : '#888' }
  const put = () => {
    const seen = new Map()
    buttons.forEach((b, i) => {
      const src = srcs[i], n = count.get(src), name = labels.get(src) ?? src.split('/').at(-1), k = (seen.get(name) ?? 0) + 1
      seen.set(name, k)
      b.textContent = ''
      const sw = document.createElement('i'); sw.className = 'sw'; sw.style.background = swatch(src)
      b.append(sw, name + (k > 1 ? ` ·${k}` : ''))
      if (n > 1) { const t = document.createElement('span'); t.className = 'n'; t.textContent = ` ×${n}`; b.append(t) }
    })
  }
  put()
  const missing = srcs.filter(s => !labels.has(s))
  if (missing.length) {
    try {
      const out = await api('infos', { srcs: missing })
      out.forEach((i, k) => labels.set(missing[k], i.label))
      put()
    } catch (e) { say(e.message) }
  }
  markList()
}
const markList = () => { for (const b of document.querySelectorAll('#parts button')) b.classList.toggle('on', b.dataset.src === sel?.src) }

// ---------- picking a part ----------
// sel: { src, mesh, found: [[mesh, range]] every piece that call made, info: what the source says of it }; outlined
let sel = null
const boxes = new THREE.Group(); scene.add(boxes)
const hoverBoxes = new THREE.Group(); scene.add(hoverBoxes)
function rangeBox(geo, { start, count }) {
  const p = geo.attributes.position, b = new THREE.Box3(), v = new THREE.Vector3()
  for (let i = start; i < start + count; i++) b.expandByPoint(v.fromBufferAttribute(p, i))
  return b
}
const piecesOf = src => { const out = []; model.traverse(o => { for (const r of parts(o) ?? []) if (r.src === src) out.push([o, r]) }); return out }
// (taken away with their lines, or every one hovered would stay on the GPU)
function noBoxes(group) { for (const h of group.children) h.dispose(); group.clear() }
function outline(group, found, main, colors) {
  noBoxes(group)
  for (const [o, r] of found) {
    o.updateWorldMatrix(true, false)
    const h = new THREE.Box3Helper(rangeBox(o.geometry, r).applyMatrix4(o.matrixWorld), o === main ? colors[0] : colors[1])
    h.material.depthTest = false; h.renderOrder = 10
    group.add(h)
  }
}
const hover = src => { if (!src || src === sel?.src) noBoxes(hoverBoxes); else outline(hoverBoxes, piecesOf(src), null, [0x8fe3ff, 0x8fe3ff]) }
function pick(src, inMesh = null) {
  noBoxes(boxes); noBoxes(hoverBoxes)
  sel = null
  gizmo.detach()
  $('#sel').hidden = !src; $('#none').hidden = !!src
  markList()
  if (!src) return
  // (every copy that call made, in every mesh of the model: one call in a loop or a shared helper makes several)
  const found = piecesOf(src)
  if (!found.length) { $('#sel').hidden = true; $('#none').hidden = false; return }
  const m = inMesh ?? found[0][0]
  sel = { src, mesh: m, found, info: null }
  outline(boxes, found, m, [0xffe14d, 0xff9a3d])
  placePivot()
  markList()
  const [file, line, col] = src.split(/:(?=\d)/)
  $('#label').textContent = labels.get(src) ?? `${file.split('/').at(-1)}:${line}`
  $('#src').textContent = `${file} line ${line}`
  $('#shared').textContent = found.length > 1 ? `This call makes ${found.length} pieces (outlined): an edit changes them all.` : ''
  // (the colour: as the vertices have it, editable if the source writes it as a number)
  const [o, r] = found[0], c = o.geometry.attributes.color
  if (c) $('#color').value = '#' + new THREE.Color(c.getX(r.start), c.getY(r.start), c.getZ(r.start)).getHexString()
  $('#colorNote').textContent = ''
  for (const el of document.querySelectorAll('input.num')) { el.value = ''; el.disabled = true }
  api('info', { file, line: +line, col: +col }).then(i => {
    if (!sel || sel.src !== src) return
    sel.info = i
    labels.set(src, i.label)
    $('#label').textContent = i.label
    $('#src').textContent = `${file} line ${line}\n${i.text}`
    $('#color').disabled = i.color == null
    $('#colorNote').textContent = i.color == null ? 'set elsewhere (a shared colour)' : ''
    if (i.color != null) $('#color').value = '#' + i.color.toString(16).padStart(6, '0')
    for (const el of document.querySelectorAll('input.num')) {
      const v = i.values?.[el.dataset.k]
      el.disabled = !i.opts
      el.value = v == null ? '' : typeof v === 'number' ? fmt(v) : v
      el.classList.toggle('expr', typeof v === 'string')
    }
    if (!i.opts) { say('Its position is worked out elsewhere: move and size are off for this part'); gizmo.detach() }
  }).catch(e => say(e.message))
}

// ---------- dragging: the arrows on the part move a pivot; the part's vertices follow it for the preview (snapped to the
// step, in the part's own frame), and letting go writes the move ----------
const gizmo = new TransformControls(camera, renderer.domElement)
gizmo.setSize(TOUCH ? 1.3 : .8)
scene.add(gizmo.getHelper())
const pivot = new THREE.Object3D(); scene.add(pivot)
function placePivot() {
  const b = new THREE.Box3()
  for (const [o, r] of sel.found.filter(([o]) => o === sel.mesh)) b.union(rangeBox(o.geometry, r).applyMatrix4(o.matrixWorld))
  b.getCenter(pivot.position)
  gizmo.attach(pivot)
}
let drag = null, drag0 = false
const _a = new THREE.Vector3(), _b = new THREE.Vector3()
// the world move d as a move in the frame of mesh o's geometry
const localMove = (o, from, d) => { const inv = o.matrixWorld.clone().invert(); return _b.copy(from).add(d).applyMatrix4(inv).sub(_a.copy(from).applyMatrix4(inv)).clone() }
gizmo.addEventListener('dragging-changed', e => {
  controls.enabled = !e.value
  if (!sel) return
  if (e.value) {
    // (the vertices as they are, each piece once: a geometry may be in more than one mesh)
    const seen = new Set(), keep = []
    for (const [o, r] of sel.found) { const k = o.geometry.uuid + ':' + r.start; if (seen.has(k)) continue; seen.add(k); keep.push({ o, r, orig: o.geometry.attributes.position.array.slice(r.start * 3, (r.start + r.count) * 3) }) }
    drag = { from: pivot.position.clone(), keep, move: [0, 0, 0] }
    return
  }
  if (!drag) return
  const m = drag.move; drag = null
  if (m.some(v => v)) { drag0 = true; edit({ move: m }) }
  else { gizmo.detach(); placePivot() }
})
gizmo.addEventListener('objectChange', () => {
  if (!drag || !sel) return
  const step = +$('#step').value || .1
  const d = pivot.position.clone().sub(drag.from), lm = localMove(sel.mesh, drag.from, d)
  const m = [lm.x, lm.y, lm.z].map(v => Math.round(v / step) * step)
  drag.move = m.map(v => +fmt(v))
  for (const { o, r, orig } of drag.keep) {
    const p = o.geometry.attributes.position
    for (let i = 0; i < r.count; i++) p.setXYZ(r.start + i, orig[i * 3] + m[0], orig[i * 3 + 1] + m[1], orig[i * 3 + 2] + m[2])
    p.needsUpdate = true; o.geometry.computeBoundingSphere()
  }
  outline(boxes, sel.found, sel.mesh, [0xffe14d, 0xff9a3d])
  say(`move ${drag.move.map(fmt).join(', ')} (let go to save)`)
})

const ray = new THREE.Raycaster(), ndc = new THREE.Vector2()
let down = null
renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY] })
renderer.domElement.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5 || e.button !== 0 || gizmo.dragging || gizmo.axis) return
  const r = renderer.domElement.getBoundingClientRect()
  ndc.set((e.clientX - r.left) / r.width * 2 - 1, -(e.clientY - r.top) / r.height * 2 + 1)
  ray.setFromCamera(ndc, camera)
  const hit = ray.intersectObject(model, true).find(h => h.object.visible && parts(h.object) && h.faceIndex != null)
  if (!hit) { pick(null); save(); return }
  const g = hit.object.geometry, v = g.index ? g.index.getX(hit.faceIndex * 3) : hit.faceIndex * 3
  const p = parts(hit.object).find(q => v >= q.start && v < q.start + q.count)
  say('')
  if (!p?.src) { pick(null); say('That piece has no part(…) call behind it'); return }
  pick(p.src, hit.object); save()
  document.querySelector(`#parts button[data-src="${CSS.escape(p.src)}"]`)?.scrollIntoView({ block: 'nearest' })
})

// ---------- editing ----------
// (STATIC: the source as shipped, edited here; changed: each edited file's text as it was)
let sources = null
const changed = new Map()
async function api(what, body) {
  if (STATIC) return local(what, body)
  const res = await fetch('/__asset/' + what, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  const out = await res.json()
  if (!res.ok) throw new Error(out.error || res.statusText)
  return out
}
async function local(what, body) {
  sources ??= await (await fetch('./editor-sources.json')).json()
  const text = f => { if (!(f in sources)) throw new Error(`no source for ${f} in this build`); return sources[f] }
  if (what === 'infos') return body.srcs.map(s => { const [f, l, c] = s.split(/:(?=\d)/); try { return partInfo(text(f), +l, +c, f) } catch (e) { return { error: e.message, label: s } } })
  if (what === 'info') return partInfo(text(body.file), body.line, body.col, body.file)
  if (what === 'edit') {
    const src = text(body.file), out = editPart(src, body.line, body.col, body.edit)
    if (out !== src) { if (!changed.has(body.file)) changed.set(body.file, src); sources[body.file] = out; listChanges() }
    return { ok: true, changed: out !== src }
  }
  throw new Error('no such action')
}
// The edits made here, line by line, to copy: each changed line as it was and as it is (an edit never adds a line)
function changesText() {
  const out = []
  for (const [file, was] of changed) {
    const a = was.split('\n'), b = sources[file].split('\n')
    const lines = b.map((t, i) => t !== a[i] ? i : -1).filter(i => i >= 0)
    if (!lines.length) continue
    out.push(`--- ${file}`)
    for (const i of lines) out.push(`@@ line ${i + 1}`, `- ${a[i]}`, `+ ${b[i]}`)
  }
  return out.join('\n')
}
function listChanges() {
  const t = changesText()
  $('#changes').hidden = !t
  $('#diff').textContent = t
}
// (STATIC: an edit shown on the model at once, as the dev server's reload would: the part's vertices moved, sized about
// its place, or recoloured)
function preview(e) {
  const seen = new Set()
  const c = new THREE.Color(e.color ?? 0)
  const at = sel.info?.values, cen = new THREE.Vector3()
  for (const [o, r] of sel.found) {
    const k = o.geometry.uuid + ':' + r.start
    if (seen.has(k)) continue
    seen.add(k)
    const p = o.geometry.attributes.position
    if (e.scale) {
      // (about where the part is placed when that is written as numbers, else about its middle)
      if (at && [at.x, at.y, at.z].every(v => typeof v === 'number')) cen.set(at.x, at.y, at.z)
      else rangeBox(o.geometry, r).getCenter(cen)
    }
    for (let i = r.start; i < r.start + r.count; i++) {
      if (e.move) p.setXYZ(i, p.getX(i) + e.move[0], p.getY(i) + e.move[1], p.getZ(i) + e.move[2])
      if (e.scale) p.setXYZ(i, cen.x + (p.getX(i) - cen.x) * e.scale[0], cen.y + (p.getY(i) - cen.y) * e.scale[1], cen.z + (p.getZ(i) - cen.z) * e.scale[2])
      if (e.color != null) o.geometry.attributes.color?.setXYZ(i, c.r, c.g, c.b)
    }
    p.needsUpdate = true
    if (o.geometry.attributes.color) o.geometry.attributes.color.needsUpdate = true
    o.geometry.computeBoundingSphere(); o.geometry.computeBoundingBox()
  }
}

// (the page is reloaded by Vite once the file changes: keep the model, the part, the camera and the view for it)
function save() {
  sessionStorage.setItem(KEEP, JSON.stringify({ model: modelName, src: sel?.src ?? null, cam: camera.position.toArray(), target: controls.target.toArray(), step: +$('#step').value, ...opts }))
}
async function edit(e) {
  if (!sel) return
  const [file, line, col] = sel.src.split(/:(?=\d)/)
  save()
  try {
    const r = await api('edit', { file, line: +line, col: +col, edit: e })
    if (STATIC) {
      // (the drag has moved the vertices already)
      if (r.changed && !(drag0 && e.move)) preview(e)
      drag0 = false
      const keep = [sel.src, sel.mesh]
      pick(...keep)
      say(r.changed ? 'Changed here: copy it from Changes below to keep it' : 'No change', true)
      return
    }
    say(r.changed ? 'Saved to the source' : 'No change', true)
  } catch (err) { drag0 = false; say(err.message) }
}
const nudge = (axis, k) => { const m = [0, 0, 0]; m[axis] = k * (+$('#step').value || .1); edit({ move: m }) }
for (const b of document.querySelectorAll('[data-move]')) b.addEventListener('click', () => {
  const [axis, sign] = b.dataset.move.split(',').map(Number)
  nudge(axis, sign)
})
for (const b of document.querySelectorAll('[data-scale]')) b.addEventListener('click', () => {
  const [axis, sign] = b.dataset.scale.split(',').map(Number), k = [1, 1, 1]
  k[axis] = sign > 0 ? 1.1 : 1 / 1.1
  edit({ scale: k })
})
// (typed in: a number where the source has a number; where it has a sum (sd * 1.325) the field's number is added to it)
for (const el of document.querySelectorAll('input.num')) el.addEventListener('change', () => {
  const k = el.dataset.k, was = sel?.info?.values?.[k], v = +el.value
  if (!sel?.info || el.value.trim() === '' || !Number.isFinite(v)) return
  const axis = { x: 0, y: 1, z: 2, sx: 0, sy: 1, sz: 2 }[k]
  if (k.length === 1) { const m = [0, 0, 0]; m[axis] = typeof was === 'number' ? v - was : v; edit({ move: m }) }
  else { const s = [1, 1, 1]; s[axis] = typeof was === 'number' ? (was ? v / was : 1) : v; edit({ scale: s }) }
})
$('#copy').addEventListener('click', async () => {
  const t = changesText()
  try { await navigator.clipboard.writeText(t); say('Copied', true) } catch { getSelection().selectAllChildren($('#diff')); say('Select and copy the text below') }
})
$('#discard').addEventListener('click', () => { changed.clear(); sources = null; save(); location.reload() })
if (STATIC) $('#back').hidden = false
$('#color').addEventListener('change', () => edit({ color: parseInt($('#color').value.slice(1), 16) }))
$('#step').value = kept.step ?? .1
$('#step').addEventListener('change', save)
controls.addEventListener('end', save)
$('#frame').addEventListener('click', frame)
$('#shadows').addEventListener('click', () => { opts.shadows = !opts.shadows; look(); save() })
$('#wire').addEventListener('click', () => { opts.wire = !opts.wire; look(); save() })
// the keys: arrows move along x (left, right) and z (up, down: away, towards), PgUp/PgDn along y, by the step (Shift:
// ten steps); Esc lets go of the part, F frames the model
addEventListener('keydown', e => {
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(document.activeElement?.tagName ?? '')) return
  const k = e.shiftKey ? 10 : 1
  const keys = { ArrowLeft: [0, -1], ArrowRight: [0, 1], ArrowUp: [2, -1], ArrowDown: [2, 1], PageUp: [1, 1], PageDown: [1, -1] }
  if (keys[e.key] && sel?.info?.opts) { e.preventDefault(); nudge(keys[e.key][0], keys[e.key][1] * k) }
  else if (e.key === 'Escape') { pick(null); save() }
  else if (e.key === 'f' || e.key === 'F') frame()
})

show(kept.model ?? LIST[0][0])
if (kept.src) pick(kept.src)
if (!kept.cam) frame()
// (for scripts driving the editor, e.g. Playwright: where the drag arrows are)
window.__editor = { pivot, camera, renderer, get sel() { return sel } }
