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
  const L = h * .48, W = L / 9.5, N = small ? 14 : 40, M = small ? 2 : 6
  const clothGeo = new THREE.PlaneGeometry(1, 1, N, M)
  const clothTex = makeVimpelTexture(small)
  const clothMat = standardMat({ map: clothTex, roughness: 0.78, metalness: 0.02, side: THREE.DoubleSide })
  const cloth = new THREE.Mesh(clothGeo, clothMat)
  // (at the halyard, outside the pole: all of the cloth stays on this side of it, x >= 0)
  cloth.position.set(h * .0125, h - 0.08, 0)
  cloth.castShadow = !small
  clothGeo.boundingSphere = new THREE.Sphere(new THREE.Vector3(), L + W)

  const at = clothGeo.attributes.position
  // Hanging straight down along the pole in a calm. From the hoist the cloth turns down about its lower corner, and
  // gathers in a couple of soft pleats; a breath of wind sways its tail a little and runs down it in slow folds
  function wave(t) {
    const breath = .5 + .32 * Math.sin(t * .31 + .7) + .18 * Math.sin(t * .53 + 2), TURN = W * 1.15
    for (let i = 0; i <= N; i++) {
      const k = i / N, s = k * L, turned = Math.min(1, s / TURN), a = turned * turned * (3 - 2 * turned) * Math.PI / 2, down = Math.max(0, s - TURN * .55)
      const wide = W * (1 - .68 * k) * (1 - .3 * turned), low = k * k
      // the edge along the pole, let out a hand's breadth by the wind far down
      const out = low * L * (.012 + .022 * breath + .01 * Math.sin(t * .83 + k * 3)), side = low * L * (.028 * Math.sin(t * .47 + k * 1.4) + .012 * Math.sin(t * 1.1 + k * 5))
      for (let j = 0; j <= M; j++) {
        // (across: 1 the upper edge, 0 the lower one)
        const v = 1 - j / M, pleat = turned * W * (.13 * Math.sin(v * 7.5 + k * 5 - t * .55) + .07 * Math.sin(v * 3 - k * 13 + t * .8)), ripple = W * .05 * Math.sin(k * 16 - t * 1.2 + v) * Math.min(1, k * 6)
        at.setXYZ(j * (N + 1) + i, out + v * wide * Math.sin(a), -W - down + v * wide * Math.cos(a), side + pleat + ripple)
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
