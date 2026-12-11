// A silage bale: a white wrapped cylinder lying on its side (axis along z), with green bands. Where they lie, and the
// squash when clicked, is world/towns.js (buildBales).
import * as THREE from 'three/webgpu'
import { standardMat } from '../../world/material.js'

export const BALE_R = 1.5
export const baleGeo = () => new THREE.CylinderGeometry(1.5, 1.5, 2.2, 18).rotateX(Math.PI / 2)
export function baleMat() {
  const cv = document.createElement('canvas'); cv.width = 64; cv.height = 64
  const g = cv.getContext('2d'); g.fillStyle = '#f6f7f3'; g.fillRect(0, 0, 64, 64)
  g.fillStyle = 'rgba(120,150,120,.25)'; for (let i = 0; i < 64; i += 9) g.fillRect(0, i, 64, 2)
  g.fillStyle = '#8fbf5b'; g.fillRect(20, 0, 3, 64); g.fillRect(40, 0, 3, 64)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace
  return standardMat({ map: t, roughness: .35, metalness: 0, color: 0xffffff })
}
