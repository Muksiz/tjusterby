// Minimal standalone film for trying the shared tools or starting a new cinematic.
import * as THREE from 'three'

export function init({ width, height, plan }) {
  const renderer = new THREE.WebGLRenderer({ preserveDrawingBuffer: true })
  renderer.setSize(width, height)
  const scene = new THREE.Scene()
  scene.background = new THREE.Color(0x142232)
  const cam = new THREE.PerspectiveCamera(42, width / height, .1, 100)
  cam.position.set(0, 1, 4)
  cam.lookAt(0, 0, 0)
  const block = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1, .6), new THREE.MeshNormalMaterial())
  scene.add(block)
  function pose(t) {
    block.rotation.set(.3, Math.PI * t, .2)
  }
  if (plan?.model) {
    pose(plan.frames[0].t)
    return { renderer, target: block }
  }
  function frame(t) {
    pose(t)
    renderer.render(scene, cam)
  }
  return { renderer, cam, frame }
}
