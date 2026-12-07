// The sea rises, but only in Hammars: on the Googol route the data centres warm the climate, and a dome of
// sea water swells up over the village (and nowhere else). Its edge sinks to sea level, so it meets the
// sea without a seam, and land higher than the water simply pokes through. A rowboat bobs between the roofs.
import * as THREE from 'three'
import { smooth } from './geo.js'
import { part, merge, box, MAT, mesh } from './kit.js'

export const HAMMARS = [556, 243]
const R = 58, H = 6.6

export function buildFlood(L, scene, { water, emit }) {
  const [cx, cz] = HAMMARS
  const geo = new THREE.RingGeometry(.01, R, 72, 28).rotateX(-Math.PI / 2)
  const pos = geo.attributes.position, n = pos.count
  const shape = new Float32Array(n), col = new Float32Array(n * 4)
  for (let i = 0; i < n; i++) {
    const d = Math.hypot(pos.getX(i), pos.getZ(i))
    shape[i] = 1 - smooth(R * .6, R, d)
    // fade out towards the edge so it melts into the sea
    col.set([1, 1, 1, smooth(R, R * .7, d)], i * 4)
  }
  geo.setAttribute('color', new THREE.BufferAttribute(col, 4))
  const wm = water.material
  const mat = new THREE.MeshStandardMaterial({
    color: wm.color.clone(), roughness: wm.roughness, metalness: wm.metalness, transparent: true, opacity: wm.opacity,
    normalMap: wm.normalMap, normalScale: wm.normalScale.clone(), envMapIntensity: wm.envMapIntensity, vertexColors: true, depthWrite: false,
  })
  mat.userData.noSnow = true
  const dome = new THREE.Mesh(geo, mat)
  dome.position.set(cx, 0, cz)
  dome.renderOrder = 2
  dome.receiveShadow = true
  dome.visible = false
  scene.add(dome)

  // a rowboat with someone in it, for the Hammars boat hire
  const boat = new THREE.Group()
  boat.add(mesh(merge([
    part(box(5, .8, 2), 0xb5452e), part(box(5.2, .25, 2.2), 0xf4f1ea, { y: .8 }), part(box(.4, .3, 2), 0x6b4a2a, { y: .7 }),
    part(box(.25, .25, 4.2), 0x8a6a4a, { x: .2, y: 1.1 }),
    part(box(.9, 1.4, .9), 0xe9c35a, { x: -.4, y: 1 }), part(new THREE.SphereGeometry(.45, 8, 6), 0xf0c8a0, { x: -.4, y: 2.1 }),
  ]), MAT.vc))
  boat.visible = false
  scene.add(boat)
  const boatAt = [cx - 14, cz - 6]

  let on = false, k = 0
  const setLevel = v => {
    for (let i = 0; i < n; i++) pos.setY(i, shape[i] * H * v - .06)
    pos.needsUpdate = true
    geo.computeBoundingSphere()
  }
  setLevel(0)

  return {
    // now: skip the rise (loading a saved game)
    set(v, now = false) {
      on = !!v
      if (now) { k = +on; setLevel(k) }
      dome.visible = k > 0 || on
    },
    get on() { return on },
    update(t, dt, reduce) {
      const to = +on
      if (k !== to) {
        // the sea takes its time: about 14 seconds to rise
        k = reduce ? to : Math.max(0, Math.min(1, k + (on ? dt : -dt * 3) / 14))
        setLevel(k)
        dome.visible = k > .001
        if (on && !reduce && Math.random() < dt * 6) {
          const a = Math.random() * 6.28, r = Math.random() * R * .55
          emit.puff(cx + Math.cos(a) * r, H * k, cz + Math.sin(a) * r, { color: 0xe8f4f8, size: 1.4, grow: 3, life: 1, rise: 1.5, alpha: .7 })
        }
      }
      // follow the sea's look (winter ice, night) by copying the sea's material
      mat.color.copy(wm.color); mat.opacity = wm.opacity; mat.roughness = wm.roughness; mat.normalScale.copy(wm.normalScale)
      boat.visible = k > .6 && wm.normalScale.x > .1
      if (boat.visible) {
        const bx = boatAt[0] + Math.sin(t * .13) * 6, bz = boatAt[1] + Math.cos(t * .11) * 4
        boat.position.set(bx, H * k - .45 + Math.sin(t * 1.7) * .12, bz)
        boat.rotation.set(Math.sin(t * 1.3) * .05, t * .12, Math.sin(t * 1.1) * .06)
      }
    },
  }
}
