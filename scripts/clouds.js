// Bake the two CC0 Poly Haven Pure Sky radiance maps into two local data textures.
// Run from the repo root with bun scripts/clouds.js <kloofendal_48d_partly_cloudy_puresky_4k.hdr> <overcast_soil_puresky_4k.hdr>
// Requires ImageMagick. No HDR decoding or atmospheric separation in the game.
import { readFileSync } from 'node:fs'
import { execFileSync } from 'node:child_process'
import { FloatType } from 'three/webgpu'
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js'

const W = 4096, H = 384
function load(file) {
  const b = readFileSync(file)
  const { width, height, data } = new HDRLoader().setDataType(FloatType).parse(b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength))
  if (width !== W || height !== 2048) throw Error('Expected a 4K HDR panorama')
  return data
}
const clear = load(process.argv[2]), storm = load(process.argv[3])
// The overcast layer has a file of its own, in grey: lossy WebP keeps colour at a lower resolution, so layers packed
// into the channels of one picture leak into each other (the fair clouds' outlines showed as cracks in the storm).
const pixels = new Uint8ClampedArray(W * H * 3), deck = new Uint8ClampedArray(W * H)
for (let y = 0; y < H; y++) {
  // Estimate the blue of the clear air at this elevation from the bluest part of the row.
  const start = (1024 - y) * W * 4
  const ratios = new Float32Array(W)
  for (let x = 0; x < W; x++) ratios[x] = clear[start + x * 4] / clear[start + x * 4 + 2]
  const blue = ratios.sort()[Math.floor(W * .07)]
  for (let x = 0; x < W; x++) {
    const i = start + x * 4, k = ((H - y - 1) * W + x) * 3
    const ratio = clear[i] / clear[i + 2]
    const haze = Math.max(.18, .82 - blue)
    const sun = Math.max(0, Math.cos((x / W - .59) * 2 * Math.PI)) ** 4
    // Red: opacity after subtracting the blue sky. Green: cloud light with the original solar halo removed.
    pixels[k] = 255 * ((ratio - blue) / haze - .15 - .17 * sun) * 1.65
    pixels[k + 1] = 255 * (.49 + .54 * Math.log2(clear[i + 1] / (.42 + .48 * sun)))
    // The deck: relief of the storm clouds. Remove the increase in brightness towards the zenith.
    deck[k / 3] = 255 * (.46 + .74 * Math.log2(storm[i + 1] / (.71 + Math.max(0, y - 155) * .0032)))
  }
}
const bake = (raw, data, quality, file) => execFileSync('magick', ['-size', W + 'x' + H, '-depth', '8', raw, '-quality', quality, file], { input: data })
bake('rgb:-', pixels, '94', 'public/clouds.webp')
bake('gray:-', deck, '92', 'public/clouds-deck.webp')
