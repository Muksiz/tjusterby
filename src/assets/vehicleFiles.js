// Vehicle models drawn in a modelling tool (Tinkercad, Onshape, Blender, ...) and exported as glTF: the files in
// src/assets/vehicles/ (see the README there). `<kind>.glb` is a vehicle in one piece and `<kind>.json` its settings.
// loadVehicleFiles() reads them all (bundled by Vite, so the game makes no external requests) before the world builds
// its vehicles. A model can also be an OBJ (`<kind>.obj`, with or without its `.mtl`): Tinkercad's glTF export loses the
// colours, its OBJ keeps one material per colour (named color_<the colour as a number>). vehicleFile(kind) then gives { scene, set } for a kind that has a file, and null for one that hasn't
// (that kind is built from the code, as before). How a file becomes a vehicle (its lights found by colour) is
// fromFile in vehicles.js.
import * as THREE from 'three'
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js'

// (import.meta.glob only exists under Vite: under bun test there are no files, and every kind comes from the code)
let urls = {}, sets = {}, objs = {}, mtls = {}
try {
  urls = import.meta.glob('./vehicles/*.glb', { query: '?url', import: 'default', eager: true })
  sets = import.meta.glob('./vehicles/*.json', { import: 'default', eager: true })
  objs = import.meta.glob('./vehicles/*.obj', { query: '?raw', import: 'default', eager: true })
  mtls = import.meta.glob('./vehicles/*.mtl', { query: '?raw', import: 'default', eager: true })
} catch { /* not under Vite */ }

const files = {}
const kindOf = path => path.split('/').pop().replace(/\.(glb|json|obj|mtl)$/, '')

export async function loadVehicleFiles() {
  const loader = new GLTFLoader()
  await Promise.all(Object.entries(urls).map(async ([path, url]) => {
    const kind = kindOf(path)
    try {
      const gltf = await loader.loadAsync(url)
      files[kind] = { scene: gltf.scene, set: sets[path.replace(/\.glb$/, '.json')] ?? {} }
    } catch (e) {
      console.warn(`vehicle file ${kind}.glb could not be read; the code's model is used`, e)
    }
  }))
  for (const [path, text] of Object.entries(objs)) {
    const kind = kindOf(path)
    try {
      files[kind] = { scene: parseObj(text, mtls[path.replace(/\.obj$/, '.mtl')] ?? Object.values(mtls)[0]), set: { obj: true, ...(sets[path.replace(/\.obj$/, '.json')] ?? {}) } }
    } catch (e) {
      console.warn(`vehicle file ${kind}.obj could not be read; the code's model is used`, e)
    }
  }
  return Object.keys(files)
}

// an OBJ's meshes, each material in its colour: from the .mtl's Kd if there is one, else from a Tinkercad name
// (color_16711680 is #FF0000)
export function parseObj(text, mtl = '') {
  const kd = {}
  let name = null
  for (const line of (mtl || '').split(/\r?\n/)) {
    const w = line.trim().split(/\s+/)
    if (w[0] === 'newmtl') name = w[1]
    else if (w[0] === 'Kd' && name) kd[name] = new THREE.Color().setRGB(+w[1], +w[2], +w[3], THREE.SRGBColorSpace)
  }
  const scene = new OBJLoader().parse(text)
  const colorOf = n => kd[n] ?? (/^color_(\d+)$/.test(n ?? '') ? new THREE.Color(+n.slice(6)) : null)
  const fix = m => new THREE.MeshStandardMaterial({ color: colorOf(m.name) ?? m.color, name: m.name })
  // (a mesh in several materials is split into one mesh a material)
  const out = new THREE.Group()
  scene.updateMatrixWorld(true)
  scene.traverse(o => {
    if (!o.isMesh) return
    const mats = [].concat(o.material), g = o.geometry
    const groups = Array.isArray(o.material) && g.groups.length ? g.groups : [{ start: 0, count: g.attributes.position.count, materialIndex: 0 }]
    for (const { start, count, materialIndex } of groups) {
      const part = new THREE.BufferGeometry()
      for (const [k, a] of Object.entries(g.attributes)) part.setAttribute(k, new THREE.BufferAttribute(a.array.slice(start * a.itemSize, (start + count) * a.itemSize), a.itemSize))
      const m = new THREE.Mesh(part, fix(mats[materialIndex] ?? mats[0]))
      m.applyMatrix4(o.matrixWorld)
      out.add(m)
    }
  })
  return out
}

export const vehicleFile = kind => files[kind] ?? null
// (for tests and tools: a kind's model from a scene built or parsed elsewhere)
export function setVehicleFile(kind, scene, set = {}) { if (scene) files[kind] = { scene, set }; else delete files[kind] }
