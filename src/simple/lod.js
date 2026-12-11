// How finely the simplified map's ground is drawn (issue #136): no DOM, no three.js.
export const CHUNK = 128 // a chunk's side, units
export const TERRAIN_SUPER = CHUNK * 4 // 4 x 4 base chunks merged into a single coarse (q = 8) super-chunk
// the points' spacing in units for chunk (ci, cj) seen from cam ({ x, y, z }): a half close by (the height grid is 0.625
// apart; not on low quality), 1, 2, 4, then 8 far off
// (how far: from the camera to the chunk's nearest point, height included)
export function chunkLod(ci, cj, cam, low = false) {
  const x0 = ci * CHUNK, z0 = cj * CHUNK
  const dx = Math.max(x0 - cam.x, 0, cam.x - x0 - CHUNK), dz = Math.max(z0 - cam.z, 0, cam.z - z0 - CHUNK)
  const d = Math.hypot(dx, dz, Math.max(0, cam.y))
  if (low) return d < 160 ? 2 : d < 450 ? 4 : 8
  return d < 70 ? .5 : d < 160 ? 1 : d < 420 ? 2 : d < 1000 ? 4 : 8
}
