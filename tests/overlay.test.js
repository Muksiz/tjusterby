// The place names over the map (src/world/overlay.js): there from above, gone in first person
import '../scripts/lib/canvas-stub.js'
import { expect, test } from 'bun:test'
import * as THREE from 'three/webgpu'
import { buildOverlay } from '../src/world/overlay.js'

const element = () => ({ style: {}, dataset: {}, children: [], hidden: false, appendChild(c) { this.children.push(c) }, remove() {} })

function overlayOf(LABELS) {
  const had = globalThis.document, root = element()
  globalThis.document = { createElement: element }
  try {
    const o = buildOverlay(root, { map: { LABELS }, height: () => 0 })
    o.label('station', 'Tjusterby C', 5, 0)
    o.label('dbgK1', 'K1', -5, 0, 'dbgk')
    const seen = () => root.children[0].children.filter(e => e.style.display !== 'none').map(e => e.textContent)
    return { o, seen }
  } finally { globalThis.document = had }
}

test('the place names show from above, are gone in first person and come back', () => {
  const { o, seen } = overlayOf([['Borgå', 0, 0, 'big', 'middle'], ['Åminsby', 10, 0, 'v', 'middle']])
  const camera = new THREE.PerspectiveCamera(50, 1.5, .1, 9000)
  camera.position.set(0, 60, 200); camera.lookAt(0, 0, 0); camera.updateMatrixWorld()
  const all = ['Borgå', 'Åminsby', 'Tjusterby C', 'K1']
  o.update(camera, 1200, 800, .016)
  expect(seen()).toEqual(all)
  o.update(camera, 1200, 800, .016, false)
  expect(seen()).toEqual(['K1']) // (debug mode's junction ids stay)
  o.update(camera, 1200, 800, .016, true)
  expect(seen()).toEqual(all)
})

test('names never yet drawn are hidden too when the game starts in first person', () => {
  const { o, seen } = overlayOf([['Borgå', 0, 0, 'big', 'middle']])
  o.update(new THREE.PerspectiveCamera(), 1200, 800, .016, false)
  expect(seen()).not.toContain('Borgå')
})
