// A canvas, and a texture from one, for the tabletop.
import * as THREE from 'three/webgpu'

const canvas = s => { const c = document.createElement('canvas'); c.width = c.height = s; return c }
const tex = (cv, aniso = 8) => { const t = new THREE.CanvasTexture(cv); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = aniso; return t }

export { canvas, tex }
