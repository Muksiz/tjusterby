// How the simple map's roads and roofs look, for both that show it: the whole map (mapview.js) and the piece of it in the car
// (gps.js). No DOM.

// a kind of road, its edge and its middle, and from how close (px a unit) it is drawn, in the order they lie on each other
export const ROADS = [['grus', '#7b6a4a', '#dccaa0', .9], ['road', '#5d6358', '#f6f1e2', .22], ['ramp', '#8a5b1f', '#f3c069', .4], ['e18', '#7a4a16', '#f0a93c', 0]]
export const kindOf = r => r.kind === 'e18' || r.kind === 'ramp' ? r.kind : r.w < 6 ? 'grus' : 'road'
export const LANE = '#cdb98d', WATER = '#1b5265'
// a road is never drawn thinner than so many px
export const leastOf = kind => kind === 'e18' ? 4 : kind === 'road' ? 1.9 : 1.4
// a house's corners, from its middle, size and turn
export function cornersOf(x, z, w, d, a) {
  const c = Math.cos(a), s = Math.sin(a), q = (u, v) => [x + u * c + v * s, z - u * s + v * c]
  return [q(-w / 2, -d / 2), q(w / 2, -d / 2), q(w / 2, d / 2), q(-w / 2, d / 2)]
}
export const roofColor = c => '#' + c.toString(16).padStart(6, '0')
