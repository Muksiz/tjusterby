// An envelope.
import * as THREE from 'three/webgpu'
import { standardMat } from '../../world/material.js'

// ---------- envelope ----------
// (its shape and paper made once: every bribe sends one)
let geo = null, mats = null
function envelope() {
  if (!geo) make()
  const m = new THREE.Mesh(geo, mats)
  m.castShadow = true
  return m
}
function make() {
  const cv = document.createElement('canvas'); cv.width = 128; cv.height = 90
  const c = cv.getContext('2d')
  c.fillStyle = '#d9a95a'; c.fillRect(0, 0, 128, 90)
  c.strokeStyle = '#8a6420'; c.lineWidth = 4; c.beginPath(); c.moveTo(2, 4); c.lineTo(64, 52); c.lineTo(126, 4); c.stroke()
  c.fillStyle = '#b8862e'; c.fillRect(54, 44, 20, 14)
  const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace
  const paper = standardMat({ color: 0xc89a4c })
  geo = new THREE.BoxGeometry(6, .3, 4.2)
  mats = [paper, paper, standardMat({ map: t }), paper, paper, paper]
}

export { envelope }
