// The sky's pictures (clouds.webp, clouds-deck.webp, moon.webp in public/), loaded once and shared by the first-person places
// that show the map's own sky (world/sky.js): the home, Emsalö, the simhall, and the refinery by day (main.js, places.js).
import * as THREE from 'three/webgpu'

let maps = null
export function skyMaps() {
  if (!maps) { const load = f => new THREE.TextureLoader().load(import.meta.env.BASE_URL + f); maps = { clouds: load('clouds.webp'), deck: load('clouds-deck.webp'), moonMap: load('moon.webp') }; maps.moonMap.colorSpace = THREE.SRGBColorSpace }
  return maps
}
