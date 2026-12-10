// The asset editor (editor.html, on the dev server): the vehicles drawn by the game's own code, a part picked with a
// click, and moved, sized or recoloured by editing the call that made it in the source (source.js, written by the dev
// server: vite.config.js). Vite reloads the page with the change; the model, the part and the camera are kept.
// Every part is a part(…) call (world/kit.js); with __ASSET_TRACE set before the models load, each merged geometry
// knows which of its vertices came from which call (userData.parts: kit.js traceParts)
globalThis.__ASSET_TRACE = true

const THREE = await import('three')
const { OrbitControls } = await import('three/addons/controls/OrbitControls.js')
const { MODELS } = await import('../assets/vehicles/models.js')
const { carGeo } = await import('../assets/vehicles/car.js')
const { mesh } = await import('../world/kit.js')

// the models to edit: a name and how to build one (the builders' arguments where they take any)
const LIST = [
  ['Dump truck (IFK)', () => MODELS.dumper()], ['Tanker', () => MODELS.lastbil(0)], ['Tanker (2)', () => MODELS.lastbil(1)],
  ['Bus', () => MODELS.buss()], ['Rubbish truck', () => MODELS.sopbil()], ['Tractor', () => MODELS.traktor()],
  ['Low-loader', () => MODELS.lowboy()], ['Excavator', () => MODELS.digger()], ['Ville\'s taxi', () => MODELS.ville()],
  ['Car', () => { const g = new THREE.Group(); g.add(mesh(carGeo)); return g }],
  ['Train: locomotive', () => MODELS.tagCar(true, true)], ['Train: carriage', () => MODELS.tagCar(false)],
  ['Freight: locomotive', () => MODELS.freight(true)], ['Freight: tank wagon', () => MODELS.freight(false)],
]
const KEEP = 'tjusterby-asset-editor'
const kept = JSON.parse(sessionStorage.getItem(KEEP) || '{}')

// ---------- the view ----------
const $ = s => document.querySelector(s)
const view = $('#view')
const renderer = new THREE.WebGLRenderer({ antialias: true })
renderer.setPixelRatio(Math.min(devicePixelRatio, 2))
view.prepend(renderer.domElement)
const scene = new THREE.Scene()
scene.background = new THREE.Color(0x26332c)
scene.add(new THREE.HemisphereLight(0xffffff, 0x445544, 1.6))
const sun = new THREE.DirectionalLight(0xffffff, 1.6); sun.position.set(8, 14, 6); scene.add(sun)
const grid = new THREE.GridHelper(40, 40, 0x6f8a7a, 0x3a4a41); scene.add(grid)
// the axes: forward (+x) red, up (+y) green, right (+z) blue
scene.add(new THREE.AxesHelper(3))
const camera = new THREE.PerspectiveCamera(40, 1, .1, 500)
camera.position.set(...(kept.cam ?? [12, 8, 14]))
const controls = new OrbitControls(camera, renderer.domElement)
controls.target.set(...(kept.target ?? [0, 1.5, 0]))
controls.update()
function resize() {
  const w = view.clientWidth, h = view.clientHeight
  renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix()
}
addEventListener('resize', resize); resize()
renderer.setAnimationLoop(() => { controls.update(); renderer.render(scene, camera) })

// ---------- the model ----------
let model = null, modelName = null
const say = (t, ok = false) => { $('#msg').textContent = t; $('#msg').className = ok ? 'ok' : '' }
function show(name) {
  if (model) scene.remove(model)
  modelName = name
  const make = LIST.find(([n]) => n === name)?.[1] ?? LIST[0][1]
  model = make()
  scene.add(model)
  model.updateMatrixWorld(true)
  const b = new THREE.Box3().setFromObject(model), s = b.getSize(new THREE.Vector3())
  $('#dims').textContent = `${s.x.toFixed(2)} long × ${s.z.toFixed(2)} wide × ${s.y.toFixed(2)} tall`
  for (const el of document.querySelectorAll('#models button')) el.classList.toggle('on', el.textContent === name)
  pick(null)
}
for (const [name] of LIST) {
  const b = document.createElement('button')
  b.textContent = name
  b.addEventListener('click', () => { show(name); save() })
  $('#models').append(b)
}

// ---------- picking a part ----------
// sel: { src, mesh, ranges: the vertex ranges made by that call in that mesh }; drawn as boxes round each copy
let sel = null
const boxes = new THREE.Group(); scene.add(boxes)
const parts = o => o.geometry?.userData?.parts
function rangeBox(geo, { start, count }) {
  const p = geo.attributes.position, b = new THREE.Box3(), v = new THREE.Vector3()
  for (let i = start; i < start + count; i++) b.expandByPoint(v.fromBufferAttribute(p, i))
  return b
}
function pick(src, inMesh = null) {
  boxes.clear()
  sel = null
  $('#sel').hidden = !src; $('#none').hidden = !!src
  if (!src) return
  // (every copy that call made, in every mesh of the model: one call in a loop or a shared helper makes several)
  const found = []
  model.traverse(o => { for (const r of parts(o) ?? []) if (r.src === src) found.push([o, r]) })
  if (!found.length) { $('#sel').hidden = true; $('#none').hidden = false; return }
  const m = inMesh ?? found[0][0]
  sel = { src, mesh: m }
  for (const [o, r] of found) {
    // (the box in the world: round the part as the mesh places it)
    o.updateWorldMatrix(true, false)
    const h = new THREE.Box3Helper(rangeBox(o.geometry, r).applyMatrix4(o.matrixWorld), o === m ? 0xffe14d : 0xff9a3d)
    h.material.depthTest = false; h.renderOrder = 10
    boxes.add(h)
  }
  const [file, line, col] = src.split(/:(?=\d)/)
  $('#src').textContent = `${file} line ${line}`
  $('#shared').textContent = found.length > 1 ? `This call makes ${found.length} pieces (outlined): an edit changes them all.` : ''
  // (the colour: as the vertices have it, editable if the source writes it as a number)
  const [o, r] = found[0], c = o.geometry.attributes.color
  if (c) $('#color').value = '#' + new THREE.Color(c.getX(r.start), c.getY(r.start), c.getZ(r.start)).getHexString()
  $('#colorNote').textContent = ''
  api('info', { file, line: +line, col: +col }).then(i => {
    if (!sel || sel.src !== src) return
    $('#src').textContent = `${file} line ${line}\n${i.text}`
    $('#color').disabled = i.color == null
    $('#colorNote').textContent = i.color == null ? 'set elsewhere (a shared colour)' : ''
    if (i.color != null) $('#color').value = '#' + i.color.toString(16).padStart(6, '0')
    if (!i.opts) say('Its position is worked out elsewhere: move and size are off for this part')
  }).catch(e => say(e.message))
}
const ray = new THREE.Raycaster(), ndc = new THREE.Vector2()
let down = null
renderer.domElement.addEventListener('pointerdown', e => { down = [e.clientX, e.clientY] })
renderer.domElement.addEventListener('pointerup', e => {
  if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5 || e.button !== 0) return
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
})

// ---------- editing ----------
async function api(what, body) {
  const res = await fetch('/__asset/' + what, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) })
  const out = await res.json()
  if (!res.ok) throw new Error(out.error || res.statusText)
  return out
}
// (the page is reloaded by Vite once the file changes: keep the model, the part and the camera for it)
function save() {
  sessionStorage.setItem(KEEP, JSON.stringify({ model: modelName, src: sel?.src ?? null, cam: camera.position.toArray(), target: controls.target.toArray(), step: +$('#step').value }))
}
async function edit(e) {
  if (!sel) return
  const [file, line, col] = sel.src.split(/:(?=\d)/)
  save()
  try {
    const r = await api('edit', { file, line: +line, col: +col, edit: e })
    say(r.changed ? 'Saved to the source' : 'No change', true)
  } catch (err) { say(err.message) }
}
for (const b of document.querySelectorAll('[data-move]')) b.addEventListener('click', () => {
  const [axis, sign] = b.dataset.move.split(',').map(Number), m = [0, 0, 0]
  m[axis] = sign * (+$('#step').value || .1)
  edit({ move: m })
})
for (const b of document.querySelectorAll('[data-scale]')) b.addEventListener('click', () => {
  const [axis, sign] = b.dataset.scale.split(',').map(Number), k = [1, 1, 1]
  k[axis] = sign > 0 ? 1.1 : 1 / 1.1
  edit({ scale: k })
})
$('#color').addEventListener('change', () => edit({ color: parseInt($('#color').value.slice(1), 16) }))
$('#step').value = kept.step ?? .1
controls.addEventListener('end', save)

show(kept.model ?? LIST[0][0])
if (kept.src) pick(kept.src)
