import * as THREE from 'three/webgpu'
import { standardMat } from '../../world/material.js'

// Finnish-Swedish pennant (finlandssvensk vimpel) texture from cinematics/trailer/art/kit.js:
// red (#d21034) with a yellow (#ffcc00) horizontal stripe along it and cross stripe near the hoist.
function makeVimpelTexture(small) {
  const cv = document.createElement('canvas')
  cv.width = small ? 256 : 1024; cv.height = small ? 24 : 96
  const g = cv.getContext('2d')
  g.fillStyle = '#d21034'
  g.fillRect(0, 0, cv.width, cv.height)
  g.fillStyle = '#ffcc00'
  g.fillRect(0, cv.height / 3, cv.width, cv.height / 3)
  g.fillRect(cv.width * 0.067, 0, cv.width * 0.033, cv.height)
  const tex = new THREE.CanvasTexture(cv)
  tex.colorSpace = THREE.SRGBColorSpace
  tex.anisotropy = 4
  return tex
}

export function vimpel(h, small = false) {
  // Flowing Finnish-Swedish vimpel ribbon (half the pole long, tapering cleanly toward the tail)
  const L = h * .48, W = L / 9.5, N = small ? 14 : 40
  const clothGeo = new THREE.PlaneGeometry(1, 1, N, 2)
  const clothTex = makeVimpelTexture(small)
  const clothMat = standardMat({ map: clothTex, roughness: 0.78, metalness: 0.02, side: THREE.DoubleSide })
  const cloth = new THREE.Mesh(clothGeo, clothMat)
  cloth.position.set(0.07, h - 0.08, 0)
  cloth.castShadow = !small
  clothGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), L + W)

  const at = clothGeo.attributes.position
  function wave(t) {
    let px = 0, py = -W / 2
    const gust = 0.55 + 0.45 * Math.sin(t * 0.85 + 0.7) + 0.2 * Math.sin(t * 2.1)
    for (let i = 0; i <= N; i++) {
      const k = i / N
      // Breezy lift with lively rippling waves travelling from hoist to tip!
      const droop = -(.83 - .32 * gust) * Math.min(1, k * 4.5)
      const tailLift = (.11 + .16 * gust) * k * k
      const ripple = (0.14 + 0.12 * gust) * Math.sin(k * 9.5 - t * 4.4) * k
      const a = droop + tailLift + ripple
      if (i) {
        px += (L / N) * Math.cos(a)
        py += (L / N) * Math.sin(a)
      }
      const wide = (W / 2) * (1 - 0.68 * k)
      const flutterZ = (0.18 + 0.14 * gust) * L * 0.42 * Math.sin(k * 10.5 - t * 5.1) * Math.pow(k, 0.85)
      for (let j = 0; j < 3; j++) {
        at.setXYZ(j * (N + 1) + i, px - (1 - j) * wide * Math.sin(a), py + (1 - j) * wide * Math.cos(a), flutterZ)
      }
    }
    at.needsUpdate = true
    clothGeo.computeVertexNormals()
  }
  wave(0)

  return {
    cloth,
    wave,
    dispose() { clothGeo.dispose(); clothTex.dispose(); clothMat.dispose() },
  }
}
