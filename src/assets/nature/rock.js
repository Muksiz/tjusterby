// A boulder: where they lie is world/nature.js.
import * as THREE from 'three'

// a boulder (unit size, squashed and turned per rock) and the greys it comes in
export const rockGeo = () => new THREE.DodecahedronGeometry(1, 0)
export const rockMat = () => new THREE.MeshStandardMaterial({ color: 0x8d8e89, roughness: .95, flatShading: true })
export const ROCK = [0x8d8e89, 0x9a9690, 0x7d7f7c, 0xa39c8f]
