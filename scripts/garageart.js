// The pictures in the garage's catalogue (story/main.js openFleet): each of the player's vehicles seen from ahead to its left, on
// nothing, as public/garage/<kind>.webp. Taken with scripts/look.js's browser. Run again after a model changes:
//
//   bun scripts/garageart.js [kind...]    (cars.js CARS; none: all of them)
import { mkdirSync, writeFileSync } from 'fs'
import { join } from 'path'
import { CARS } from '../src/world/home/homelayout.js'

const ROOT = join(import.meta.dir, '..'), OUT = join(ROOT, 'public/garage'), kinds = process.argv.length > 2 ? process.argv.slice(2) : CARS

// (in the page, so nothing from outside it)
async function take(W, THREE, kind) {
  const [{ passatCar }, { playerCar }, { supraCar }, { avantCar }, { s1000rrBike }, { RIDES }] = await Promise.all(['passat', 'm5', 'supra', 'avant', 's1000rr', 'nasterides'].map(f => import(`/src/assets/vehicles/${f}.js`)))
  const [w, h] = [720, 480], renderer = new THREE.WebGPURenderer({ alpha: true, antialias: true, forceWebGL: true })
  await renderer.init()
  renderer.setSize(w, h, false); renderer.setClearColor(0, 0); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.outputColorSpace = THREE.SRGBColorSpace
  const scene = new THREE.Scene(), car = ({ passat: passatCar, m5: playerCar, supra: supraCar, avant: avantCar, s1000rr: s1000rrBike }[kind] ?? RIDES[kind])(), sun = new THREE.DirectionalLight(0xfff4e4, 3.4), side = new THREE.DirectionalLight(0xcfe2ff, 1.3)
  sun.position.set(5, 9, -4); side.position.set(8, 3, 6)
  scene.add(car, sun, side, new THREE.HemisphereLight(0xe8f1fa, 0x8d8a80, 2.2))
  for (const o of [...car.userData.beam ?? [], ...car.userData.flare ?? []]) o.visible = false
  // (the truck is so long that it is seen more from ahead; its trailer turned out a little)
  const long = kind === 'truck', a = long ? .62 : .72
  if (long) car.userData.haul.rotation.y = .16
  if (kind === 's1000rr') { car.userData.tilt({ lean: -.11, tip: 0, up: 0 }); car.userData.roll(0, .24, false) }
  const eye = new THREE.Vector3(Math.cos(a), .3, -Math.sin(a)).normalize(), camera = new THREE.PerspectiveCamera(16, w / h, .1, 400), box = new THREE.Box3()
  // as near as all of it is seen from, in the middle of the picture
  car.updateMatrixWorld(true)
  const pts = [], v = new THREE.Vector3()
  car.traverse(o => { if (o.isMesh && o.visible && o.material.visible !== false && !o.material.transparent) { const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i += 7) pts.push(v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).clone()) } })
  const mid = box.setFromPoints(pts).getCenter(new THREE.Vector3())
  let d = 60
  for (let n = 0; n < 12; n++) {
    camera.position.copy(mid).addScaledVector(eye, d); camera.lookAt(mid); camera.updateMatrixWorld()
    let x0 = 9, x1 = -9, y0 = 9, y1 = -9
    for (const p of pts) { v.copy(p).project(camera); x0 = Math.min(x0, v.x); x1 = Math.max(x1, v.x); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y) }
    const t = Math.tan(8 * Math.PI / 180) * d
    mid.addScaledVector(new THREE.Vector3(1, 0, 0).applyQuaternion(camera.quaternion), (x0 + x1) / 2 * t * w / h).addScaledVector(new THREE.Vector3(0, 1, 0).applyQuaternion(camera.quaternion), (y0 + y1) / 2 * t)
    d *= Math.max(x1 - x0, y1 - y0) / 2 / .96
  }
  // (what is loaded or made as it is first drawn is there the second time)
  for (let n = 0; n < 2; n++) { await renderer.renderAsync(scene, camera); await new Promise(r => setTimeout(r, 200)) }
  renderer.render(scene, camera)
  const c = Object.assign(document.createElement('canvas'), { width: w, height: h })
  c.getContext('2d').drawImage(renderer.domElement, 0, 0)
  renderer.dispose()
  return c.toDataURL('image/webp', .88).split(',')[1]
}

mkdirSync(OUT, { recursive: true })
for (const kind of kinds) {
  const p = Bun.spawnSync(['bun', join(ROOT, 'scripts/look.js'), 'eval', `return (${take})(W, THREE, ${JSON.stringify(kind)})`], { cwd: ROOT, stderr: 'pipe' }), out = p.stdout.toString(), at = out.match(/"([A-Za-z0-9+/=]{200,})"/)
  if (!at) { console.error(`${kind}: no picture\n${out.slice(0, 800)}${p.stderr}`); process.exit(1) }
  const file = Buffer.from(at[1], 'base64')
  writeFileSync(join(OUT, `${kind}.webp`), file)
  console.log(`public/garage/${kind}.webp  ${Math.round(file.length / 1024)} kB`)
}
