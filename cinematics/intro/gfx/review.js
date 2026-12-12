import * as THREE from 'three'
import { assess } from '../lib/review.js'

function recordReach(sample, side, hand, goal) {
  sample[side < 0 ? 'leftMissCm' : 'rightMissCm'] = +(100 * hand.distanceTo(goal)).toFixed(2)
}

export function modelView(renderer, plan, car, driver, animate) {
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x394252)
  const key = new THREE.DirectionalLight(0xfff5e8, 2.5)
  key.position.set(3, 5, 2)
  scene.add(key, new THREE.HemisphereLight(0xffffff, 0xc6d3ff, 1.8))
  const cam = new THREE.PerspectiveCamera(32, 16 / 9, .01, 100)
  const target = plan.model === 'car' ? car : driver
  const arms = []
  animate((side, shoulder, elbow, hand, goal) => {
    arms.push([shoulder, elbow, hand, goal])
    recordReach(plan, side, hand, goal)
  })
  scene.add(target)
  const bounds = new THREE.Box3()
  target.updateMatrixWorld(true)
  target.traverse(o => { if (o.isSprite || o.isLight) o.visible = false })
  target.traverseVisible(o => {
    if (o.isMesh) {
      o.geometry.computeBoundingBox()
      bounds.union(o.geometry.boundingBox.clone().applyMatrix4(o.matrixWorld))
    }
  })
  function view(label) {
    const center = bounds.getCenter(new THREE.Vector3())
    const directions = { Front: [1, .1, 0], 'Front right': [1, .4, 1], Right: [0, .1, 1], Rear: [-1, .1, 0], Left: [0, .1, -1], Above: [0, 1, .001] }
    cam.position.fromArray(directions[label]).normalize().add(center)
    cam.lookAt(center)
    cam.updateMatrixWorld()
    const size = bounds.clone().applyMatrix4(cam.matrixWorldInverse).getSize(new THREE.Vector3())
    const distance = size.z / 2 + .56 * Math.max(size.y, size.x / cam.aspect) / Math.tan(cam.fov * Math.PI / 360)
    cam.position.sub(center).multiplyScalar(distance).add(center)
    renderer.render(scene, cam)
  }
  function overlay(ctx, x, y) {
    ctx.lineWidth = 2
    for (const arm of arms) {
      const points = arm.map(v => {
        const p = driver.localToWorld(v.clone()).project(cam)
        return [x + (1 + p.x) * plan.width / 2, y + (1 - p.y) * plan.height / 2]
      })
      for (let i = 1; i < points.length; i++) {
        ctx.strokeStyle = i === 3 ? '#ff4242' : '#40ffff'
        ctx.beginPath()
        ctx.moveTo(...points[i - 1])
        ctx.lineTo(...points[i])
        ctx.stroke()
      }
    }
  }
  return { renderer, view, overlay: plan.rig ? overlay : null }
}

async function post(path, body) {
  const res = await fetch(path, { method: 'POST', body })
  if (!res.ok) throw Error(await res.text())
  return res.text()
}

export async function sheets(app, plan) {
  const { width, height, frames } = plan
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  const cols = Math.min(3, frames.length)
  const gap = 6, row = height + 32, bar = plan.model ? 0 : Math.ceil(.085 * height)
  canvas.width = cols * (width + gap) + gap
  let previous
  for (let start = 0; start < frames.length; start += 12) {
    const page = frames.slice(start, start + 12)
    canvas.height = Math.ceil(page.length / cols) * row + gap
    ctx.fillStyle = '#11151c'
    ctx.fillRect(0, 0, canvas.width, canvas.height)
    ctx.font = 'bold 14px monospace'
    for (const [i, f] of page.entries()) {
      if (plan.model) app.view(f.label)
      else {
        app.frame(f.t, (sd, _sh, _el, hand, goal) => recordReach(f, sd, hand, goal))
        f.camera = { position: app.cam.position.toArray(), quaternion: app.cam.quaternion.toArray(), fov: app.cam.fov }
      }
      const x = gap + (i % cols) * (width + gap), y = gap + Math.floor(i / cols) * row
      ctx.drawImage(app.renderer.domElement, x, y)
      const pixels = ctx.getImageData(x, y + bar, width, height - 2 * bar).data
      Object.assign(f, assess(pixels, previous, f.t))
      previous = pixels
      app.overlay?.(ctx, x, y)
      ctx.fillStyle = f.flags.length ? '#ffbd72' : '#c9e6ef'
      ctx.fillText(f.t.toFixed(3) + 's  ' + f.label + '  ' + f.flags.join(' '), x, y + height + 18, width)
    }
    const sheet = await post('/__sheet', await new Promise(resolve => canvas.toBlob(resolve)))
    for (const f of page) f.sheet = sheet
  }
  await post('/__report', JSON.stringify(plan))
}
