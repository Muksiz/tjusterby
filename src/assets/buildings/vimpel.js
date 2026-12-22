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
  // Finnish-Swedish vimpel ribbon (half the pole long, tapering cleanly toward the tail)
  const L = h * .48, W = L / 9.5, N = small ? 14 : 40
  const clothGeo = new THREE.PlaneGeometry(1, 1, N, 2)
  const clothTex = makeVimpelTexture(small)
  const clothMat = standardMat({ map: clothTex, roughness: 0.78, metalness: 0.02, side: THREE.DoubleSide })
  const cloth = new THREE.Mesh(clothGeo, clothMat)
  cloth.position.set(0.07, h - 0.08, 0)
  cloth.castShadow = !small
  clothGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), L + W)

  const at = clothGeo.attributes.position
  // Hanging down along the pole in a calm: a breath of wind lifts it a little now and then, and slow folds run down it
  function wave(t) {
    let px = 0, py = -W / 2, pz = 0
    const breath = .5 + .32 * Math.sin(t * .31 + .7) + .18 * Math.sin(t * .53 + 2)
    for (let i = 0; i <= N; i++) {
      const k = i / N
      // (out from the pole at the hoist, over into its fall, the tail swaying furthest)
      const fall = Math.min(1, k * 7), a = -(1.38 - .16 * breath) * fall * (2 - fall) + (.05 + .05 * breath) * Math.sin(k * 7 - t * .9) * k
      if (i) { px += L / N * Math.cos(a); py += L / N * Math.sin(a) }
      const wide = (W / 2) * (1 - .68 * k), fold = (.3 + .1 * breath) * W * Math.sin(k * 11 - t * 1.05) * Math.min(1, k * 4)
      pz = fold + (.02 + .03 * breath) * L * Math.sin(t * .47 + k * 1.4) * k * k
      // (gathered: the cloth hangs in a fold down its middle, not spread flat)
      for (let j = 0; j < 3; j++) {
        const s = 1 - j
        at.setXYZ(j * (N + 1) + i, px - s * wide * Math.sin(a) * (1 - .3 * fall), py + s * wide * Math.cos(a), pz + (j === 1 ? .3 : -.12) * wide * fall)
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
