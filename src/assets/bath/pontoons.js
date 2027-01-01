// Floating obstacle kit for the endurance run (story/parkour.js) and its trial with real momentum (story/surfrun.js). One set of
// instances follows the runner.
import * as T from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { moves } from '../../world/bath/obstacles.js'
import { parkourKit } from './parkourkit.js'
import { surfRamps } from './surfkit.js'
import { part } from '../../world/kit.js'
import { ROOMS } from '../../world/bath/bathplan.js'
import { SCALE, PASSAGE, HEAD, HALF_WIDTH } from '../../world/bath/courses.js'

// One inside-out sphere, including the horizon below the windows. The blue arcs give way to a star field.
function orbit(scene) {
  const canvas = document.createElement('canvas')
  canvas.width = 2048; canvas.height = 1024
  const g = canvas.getContext('2d')
  g.fillStyle = '#020519'; g.fillRect(0, 0, 2048, 1024)
  let seed = 7
  const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647
  for (let i = 0; i < 6900; i++) {
    const x = rnd() * 2048, y = rnd() * 1024, r = .38 + rnd() ** 8 * .92
    g.fillStyle = i % 3 ? '#c7e6ff' : '#ffe4ba'
    g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
  }
  for (const x of [256, 1280]) {
    const y = 754, r = 312
    const glow = g.createRadialGradient(x, y, r - 1, x, y, r + 47)
    glow.addColorStop(0, '#67bcff'); glow.addColorStop(.14, '#2673c999'); glow.addColorStop(1, '#11338800')
    g.fillStyle = glow; g.fillRect(x - 360, y - 360, 720, 720)
    const sea = g.createRadialGradient(x, y, 0, x, y, r)
    sea.addColorStop(0, '#060c24'); sea.addColorStop(.7, '#132e70'); sea.addColorStop(.94, '#147dcc'); sea.addColorStop(.99, '#75eaff'); sea.addColorStop(1, '#ffffff')
    g.fillStyle = sea; g.beginPath(); g.arc(x, y, r, 0, Math.PI * 2); g.fill()
    g.save(); g.clip()
    for (let i = 0; i < 900; i++) {
      const a = rnd() * 6.28, d = rnd() * r
      g.beginPath(); g.ellipse(x + Math.cos(a) * d, y + Math.sin(a) * d, 4 + rnd() * 35, .6 + rnd() * 4, a + 1.5, 0, Math.PI * 2)
      g.fillStyle = '#bbecff28'; g.fill()
    }
    g.restore()
  }
  const map = new T.CanvasTexture(canvas)
  map.colorSpace = T.SRGBColorSpace
  const sky = new T.Mesh(new T.SphereGeometry(1100, 48, 32), new T.MeshBasicMaterial({ map, side: T.BackSide, fog: false, toneMapped: false }))
  scene.add(sky)
  return sky
}

const colors = { '.': 0x13c5bf, '|': 0x9070fa, '!': 0xff5264, '~': 0x479cff, '^': 0xff9517, '+': 0x73df52, start: 0x14dfbf, finish: 0xffcd28, '*': 0xffc21f }
const giving = 0xff5a36 // a tile about to fall
const dark = 0x112749, white = 0xfffdfa
const count = 36
export function pontoons(scene, race, rooms) {
  const { sections } = race, ramps = race.ramps && surfRamps(scene, race.ramps)
  const shape = part(new RoundedBoxGeometry(1, 1, 1, 2, .105), white)
  const layout = new T.Object3D(), tint = new T.Color()
  function batch(geometry, capacity) {
    const mesh = new T.InstancedMesh(geometry, geometry === shape ? new T.MeshStandardMaterial({ vertexColors: true, roughness: .58, emissive: 0x101725 }) : new T.MeshBasicMaterial(), capacity)
    // main.js precompiles the scene before the first update, including the colour attribute.
    mesh.setColorAt(0, tint)
    mesh.instanceColor.setUsage(T.DynamicDrawUsage)
    mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
    mesh.frustumCulled = false
    scene.add(mesh)
    mesh.count = 0
    return mesh
  }
  const floats = batch(shape, count * 3), paint = batch(new T.BoxGeometry(), count * 21 + 150)
  const marker = batch(new T.TorusGeometry(1, .075, 6, 32), 1)
  const parts = [floats, paint, marker]
  const kit = parkourKit(scene, put, paint, count, race.reduced)
  function put(mesh, color, x, y, z, w, h, d, yaw, pitch = 0) {
    layout.position.set(x, y, z); layout.scale.set(w, h, d); layout.rotation.set(pitch, yaw, 0, 'YXZ')
    layout.updateMatrix()
    mesh.setMatrixAt(mesh.count, layout.matrix)
    mesh.setColorAt(mesh.count++, tint.setHex(color))
  }
  // The runner stays in course metres. Draw in the current room's original frame to
  // preserve the water, reflections, light probes and the view through the windows.
  function passage(r, origin) {
    const x = ROOMS[r.room].box[1] + r.dx - origin.dx + PASSAGE / 2
    const z = r.exit + r.dz - origin.dz, y = origin.y
    const tile = r.index >= 27 ? 0x523888 : r.index >= 19 ? 0x3a6699 : 0x539d9f
    const cream = r.index >= 27 ? 0x61eaff : r.index >= 19 ? 0xffc583 : 0xe9efe2
    for (const sign of [-1, 1]) {
      const wall = z + sign * (HALF_WIDTH + .05)
      put(paint, tile, x, y + HEAD / 2, wall, PASSAGE, HEAD, .1, 0)
      put(paint, dark, x, y + .62, wall, PASSAGE, .22, .11, 0)
      put(paint, cream, x, y + 1.53, wall, PASSAGE, .05, .11, 0)
      for (let j = -2; j <= 2; j++) put(paint, 0x397d83, x+j, y+HEAD/2, wall, .025, HEAD, .115, 0)
    }
    put(paint, dark, x, y - .05, z, PASSAGE, .1, HALF_WIDTH * 2, 0)
    put(paint, cream, x, y + HEAD + .05, z, PASSAGE, .1, HALF_WIDTH * 2, 0)
    for (const d of [-2, 0, 2]) {
      put(paint, dark, x+d, y+HEAD-.04, z, .24, .08, HALF_WIDTH * 2, 0)
      put(paint, 0xffe6aa, x+d, y+HEAD-.085, z, .14, .02, 1.4, 0)
    }
  }
  // Only the occupied room sits on its original site. Keep the town outside the
  // footprint of both neighbours and their connecting passages as well.
  const town = new T.ClippingGroup()
  town.clipIntersection = true
  const planes = town.clippingPlanes = [new T.Plane(), new T.Plane(), new T.Plane(), new T.Plane()]
  // The ground follows each wall separately. Centre x,z and half extents for
  // room, passage, room, passage, room. An unused slot has negative extents.
  const footprints = Array.from({ length: 5 }, () => new T.Vector4(0, 0, -2, -2))
  // A small hollow pace marker leaves the landing visible when the two runs converge.
  const ghost = batch(new T.TorusGeometry(1, .135, 5, 16), 3)
  const spray = batch(new T.OctahedronGeometry(1), 24)
  function wake(r) {
    const me = race.feet, intensity = race.spray
    spray.count = 0
    if (!intensity) return
    const c = Math.cos(me.yaw), s = Math.sin(me.yaw)
    for (let i = 0; i < 24; i++) {
      const t = (race.elapsed * 2.7 + i * .38197) % 1
      const d = 1.65 - t * 1.35, a = (i % 2 ? 1 : -1) * (.44 + .55*t + .04*(i%4))
      const h = (.28 + 3.2*t*(1-t)) * intensity
      const k = .019*(1 - t)*intensity
      put(spray, i%3 ? 0xcaf7ff : white, (me.x+c*a-s*d)/SCALE-r.dx, (me.y+h)/SCALE+r.y, (me.z-s*a-c*d)/SCALE-r.dz, k, k*1.6, k, me.yaw)
    }
    spray.instanceMatrix.needsUpdate = spray.instanceColor.needsUpdate = true
  }
  // Shift the scenery on the last landing inside the enclosed passage.
  // At the doorway the new room's windows are already in full view.
  function frame() {
    const r = race.frame ?? race.section
    if (race.frame) return r
    return race.at === r.end - 1 && r.exit !== null ? sections[r.index+1] : r
  }
  let sky, last = -1, placed, drawn
  function draw() {
    for (const mesh of parts) mesh.count = 0
    const { pads, at, next = at + 1 } = race
    const r = drawn = frame()
    ramps?.place(r)
    if (r.index) passage(sections[r.index - 1], r)
    if (r.exit !== null) passage(r, r)
    const first = Math.max(0, sections[r.index - 1]?.first ?? 0, at - 8)
    const end = Math.min(sections[r.index + 1]?.end ?? pads.length, at + count - 8)
    for (let i = first; i < end; i++) {
      const p = pads[i], { yaw, kind } = p
      if (p.gone) continue
      const x = p.cx / SCALE - r.dx, z = p.cz / SCALE - r.dz, w = p.w / SCALE, d = p.d / SCALE
      const y = p.top / SCALE + r.y, c = Math.cos(yaw), s = Math.sin(yaw), k = Math.min(w, d)
      if (p.move) kit.span(p, pads[i+1], r, i < at, i === at ? race.swing : null)
      const color = p.used || p.fall ? giving : i < at ? 0x507392 : kind === '.' && p.move ? moves[p.move][1] : colors[kind]
      const joint = p.move === pads[i-1]?.move && (p.move === 'rail' || p.move === 'ice' || p.move === 'slide' || p.move === 'wall')
      if (p.y >= .1 && !p.banked && (!joint || kind === '+')) {
        put(floats, dark, x, y - .23, z, w, .29, d, yaw)
        put(floats, color, x, y - .109, z, w, .155, d, yaw)
        put(floats, i === next ? 0xfff8d4 : white, x, y - .043, z, w * .89, .086, d * .89, yaw)
        if (kind === 'finish') {
          for (let a = -1; a <= 1; a += 2) {
            put(paint, dark, x + a * w * .45 * c, y + .49, z - a * w * .45 * s, .035, 1, .035, yaw)
          }
          for (let j = 0; j < 10; j++) for (let row = 0; row < 2; row++) {
            const u = (j - 4.5) * w * .09
            put(paint, (j + row) % 2 ? dark : white, x + c * u, y + .96 - row * w * .09, z - s * u, w * .091, w * .09, .04, yaw)
          }
        } else {
          const double = kind === '^'
          for (let j = 0; j <= +double; j++) for (let a = -1; a <= 1; a += 2) {
            const u = a * k * .13, v = double ? (j - .5) * k * .28 : 0
            put(paint, i === next ? 0xff6317 : dark, x + c * u + s * v, y + .006, z - s * u + c * v, k * .39, .012, k * .105, yaw - a * .64)
          }
          if (kind === '+') for (let a = -1; a <= 1; a += 2) {
            put(paint, color, x + a * w * .45 * c, y + .38, z - a * w * .45 * s, .085, .76, .085, yaw)
          }
        }
      }
      if (p.banked) {
        for (let a = -1; a <= 1; a+=2) put(paint, white, x+c*a*.065, y+.027, z-s*a*.065, .18, .018, .046, yaw-a*.61)
      }
      if (i === next) {
        const r = Math.min(.22, w * .21)
        put(marker, 0xffb514, x, y + r + .09, z, r, r, r, pads[at].yaw)
      }
    }
    kit.flush()
    for (const mesh of parts) {
      mesh.instanceMatrix.clearUpdateRanges()
      mesh.instanceMatrix.addUpdateRange(0, mesh.count * 16)
      mesh.instanceColor.clearUpdateRanges()
      mesh.instanceColor.addUpdateRange(0, mesh.count * 3)
      mesh.instanceMatrix.needsUpdate = true
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true
    }
  }
  return {
    town, footprints,
    get frame() { return frame() },
    show(seen, rects, fillRect) {
      seen.clear()
      const origin = frame()
      let west = Infinity, east = -Infinity, north = Infinity, south = -Infinity
      if (placed !== origin) for (const f of footprints) f.set(0, 0, -2, -2)
      for (let i = origin.index - 1; i <= origin.index + 1; i++) {
        const r = sections[i]
        if (!r) continue
        if (placed !== origin) {
          const x = r.dx - origin.dx, z = r.dz - origin.dz, box = ROOMS[r.room].box
          rooms[r.room].group.position.set(x, origin.y - r.y, z)
          const slot = 2 * (i - origin.index + 1)
          footprints[slot].set(x + (box[0]+box[1])/2, z + (box[2]+box[3])/2, (box[1]-box[0])/2, (box[3]-box[2])/2)
          if (slot < 4 && r.exit !== null) footprints[slot+1].set(x + box[1] + PASSAGE/2, z + r.exit, PASSAGE/2, HALF_WIDTH)
          west = Math.min(west, x + box[0]); east = Math.max(east, x + box[1])
          north = Math.min(north, z + box[2]); south = Math.max(south, z + box[3])
        }
        seen.add(r.room)
        fillRect(rects[r.room])
      }
      if (placed !== origin) {
        placed = origin
        planes[0].setComponents(-1, 0, 0, west - .4)
        planes[1].setComponents(1, 0, 0, -east - .4)
        planes[2].setComponents(0, 0, -1, north - .4)
        planes[3].setComponents(0, 0, 1, -south - .4)
      }
    },
    update() {
      if (race.space && !sky) sky = orbit(scene)
      if (sky) sky.visible = race.space
      if (race.at !== last || race.moving || drawn !== frame()) {
        draw(); last = race.at
      }
      marker.material.color.setRGB(1, 1 + .34*race.flash, 1 + 2*race.flash)
      wake(frame())
      const g = race.ghost
      ghost.count = 0
      if (g) {
        const r = frame()
        for (let i = 0; i < 3; i++) {
          const k = .095 + .038*i
          put(ghost, 0x86fff9, g.x/SCALE-r.dx, (g.y+.35+i*.32)/SCALE+r.y, g.z/SCALE-r.dz, k, k, k, 0, Math.PI/2)
        }
        ghost.instanceMatrix.needsUpdate = ghost.instanceColor.needsUpdate = true
      }
      return race.space
    },
    dispose() { sky?.material.map.dispose() },
  }
}
