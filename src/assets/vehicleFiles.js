// Vehicle models drawn in a modelling tool (Tinkercad, Onshape, Blender, ...) and exported as glTF: the files in
// src/assets/vehicles/ (see the README there). `<kind>.glb` is a vehicle in one piece and `<kind>.json` its settings.
// loadVehicleFiles() reads them all (bundled by Vite, so the game makes no external requests) before the world builds
// its vehicles; vehicleFile(kind) then gives { scene, set } for a kind that has a file, and null for one that hasn't
// (that kind is built from the code, as before). How a file becomes a vehicle (its lights found by colour) is
// fromFile in vehicles.js.
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

// (import.meta.glob only exists under Vite: under bun test there are no files, and every kind comes from the code)
let urls = {}, sets = {}
try {
  urls = import.meta.glob('./vehicles/*.glb', { query: '?url', import: 'default', eager: true })
  sets = import.meta.glob('./vehicles/*.json', { import: 'default', eager: true })
} catch { /* not under Vite */ }

const files = {}
const kindOf = path => path.split('/').pop().replace(/\.(glb|json)$/, '')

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
  return Object.keys(files)
}

export const vehicleFile = kind => files[kind] ?? null
// (for tests and tools: a kind's model from a scene built or parsed elsewhere)
export function setVehicleFile(kind, scene, set = {}) { if (scene) files[kind] = { scene, set }; else delete files[kind] }
