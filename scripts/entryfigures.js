// The loading screens' characters (scripts/entryart.js): silhouettes, seen from the knees or the waist up, each written as
// an SVG of its own into public/entry/. A figure is black with a thin light along one edge, the colour of the sky behind it.
// Drawn on 700 x 1000, the feet somewhere below; a head is about 135 high.

export const W = 700, H = 1000
const n = v => String(Math.round(v * 10) / 10)

// a closed smooth line through the points; [x, y, 1] is a sharp corner
export function blob(P) {
  const N = P.length, at = i => P[(i + N) % N]
  const tan = i => at(i)[2] ? [0, 0] : [(at(i + 1)[0] - at(i - 1)[0]) / 6, (at(i + 1)[1] - at(i - 1)[1]) / 6]
  let d = `M${n(P[0][0])} ${n(P[0][1])}`
  for (let i = 0; i < N; i++) {
    const a = at(i), b = at(i + 1), s = tan(i), t = tan(i + 1)
    d += `C${[a[0] + s[0], a[1] + s[1], b[0] - t[0], b[1] - t[1], b[0], b[1]].map(n).join(' ')}`
  }
  return d + 'Z'
}

// an arm, a leg, a strap: a smooth line through [x, y, radius] with round ends
export function limb(P, steps = 7) {
  const at = i => P[Math.max(0, Math.min(P.length - 1, i))], line = []
  for (let i = 0; i < P.length - 1; i++) for (let k = 0; k < steps; k++) {
    const t = k / steps, [a, b, c, d] = [at(i - 1), at(i), at(i + 1), at(i + 2)]
    line.push([0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t ** 3)))
  }
  line.push(P.at(-1))
  const side = s => line.map(([x, y, r], i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1
    return [x - (b[1] - a[1]) / l * r * s, y + (b[0] - a[0]) / l * r * s]
  })
  const L = side(1), R = side(-1).reverse(), r0 = P[0][2], r1 = P.at(-1)[2]
  const pts = q => q.map(p => p.map(n).join(' ')).join('L')
  return `M${pts(L)}A${n(r1)} ${n(r1)} 0 0 0 ${pts([R[0]])}L${pts(R.slice(1))}A${n(r0)} ${n(r0)} 0 0 0 ${pts([L[0]])}Z`
}

// a bent arm: the upper arm and the forearm, meeting in a round elbow
const arm = (upper, fore) => limb(upper) + limb([upper.at(-1), ...fore])

export const poly = P => `M${P.map(p => p.map(n).join(' ')).join('L')}Z`
const circle = (x, y, r, ry = r) => `M${n(x - r)} ${n(y)}a${n(r)} ${n(ry)} 0 1 0 ${n(2 * r)} 0a${n(r)} ${n(ry)} 0 1 0 ${n(-2 * r)} 0Z`
// points drawn on a box of 100 put where they belong: x, y the box's corner, k its size in hundreds, a turn about (50, 90)
const put = (P, x, y, k, turn = 0, flip = 1) => {
  const c = Math.cos(turn * Math.PI / 180), s = Math.sin(turn * Math.PI / 180)
  return P.map(([u, v, q]) => { const p = (u - 50) * flip, w = v - 90; return [x + (50 + p * c - w * s) * k, y + (90 + p * s + w * c) * k, q] })
}

// ---------- heads, 100 high, looking to the right ----------
const FACE = [[46, 0], [66, 4], [79, 15], [84, 30], [83, 39], [85, 46], [93, 57], [94, 61], [86, 65], [87, 69], [90, 73], [86, 77], [88, 81], [85, 86], [86, 93], [79, 100], [67, 98], [54, 92], [46, 90], [28, 84], [12, 68], [5, 48], [6, 27], [18, 9]]
const NECK = [[24, 68], [22, 92], [10, 126], [40, 142], [80, 134], [66, 112], [62, 94], [60, 80]]
const face = (x, y, k, turn, flip) => [blob(put(FACE, x, y, k, turn, flip)), blob(put(NECK, x, y, k, turn * .3, flip))]
// a loose fist (100 long), the wrist at the top
const FIST = [[34, 0], [66, 0], [74, 26], [84, 48], [82, 76], [68, 96], [42, 98], [24, 82], [20, 52], [28, 24]]
const fist = (x, y, k, turn = 0, flip = 1) => blob(put(FIST, x - 50 * k, y - 90 * k, k, turn, flip))

// the rescue ring: a circle with a hole
const RING = circle(178, 566, 134) + circle(178, 566, 74)

// ---------- the characters ----------
// each: dark (paths, the silhouette), lines (paths stroked a shade lighter: lapels, seams), props (paths with a colour of
// their own: { d, fill }), and light: which side the sky lights
export const FIGURES = {
  // the man with the envelope: a suit, a hand in his pocket
  kuvert: {
    light: -1,
    dark: [
      ...face(262, 62, 1.4, 0, 1),
      // (hair combed back)
      blob([[270, 150], [264, 108], [278, 70], [318, 50], [358, 54], [380, 76], [352, 84], [322, 104], [306, 134], [300, 170], [280, 176]]),
      // jacket
      blob([[296, 226], [240, 244], [196, 268], [186, 330], [204, 430], [212, 520], [198, 640], [190, 742, 1], [330, 760, 1], [352, 730, 1], [372, 762, 1], [500, 742, 1], [490, 640], [472, 520], [486, 420], [500, 330], [486, 262], [430, 242], [386, 226], [350, 246]]),
      // the arm with the envelope, held up
      arm([[466, 290, 44], [520, 392, 40], [560, 462, 35]], [[584, 390, 31], [592, 316, 21]]),
      fist(596, 246, .86, 184),
      // the arm in the pocket
      arm([[222, 292, 44], [176, 400, 40], [152, 486, 35]], [[184, 566, 31], [222, 626, 28]]),
      // trousers
      limb([[276, 720, 78], [266, 860, 66], [262, 1040, 58]]), limb([[414, 720, 78], [430, 860, 66], [440, 1040, 58]]),
    ],
    props: [{ d: poly([[528, 158], [668, 128], [688, 222], [548, 252]]), fill: '#e4b45c' }, { d: poly([[528, 158], [668, 128], [616, 200]]), fill: '#c4923a' }],
    over: [limb([[572, 268, 13], [590, 236, 13], [598, 212, 11]])],
    lines: ['M306 236L352 420L346 520', 'M392 236L356 420', 'M306 236L282 300L312 312L304 330L350 436', 'M392 236L420 296L392 310L400 328L358 436', 'M346 240L340 300L352 400L362 300L356 240', 'M348 520L344 740', 'M232 604L276 588', 'M424 590L468 604'],
  },
  // the farmer: a cap, a checked shirt's loose sleeves, a pitchfork
  bonde: {
    light: 1,
    dark: [
      ...face(300, 74, 1.36, 0, -1),
      // (the cap, its peak forward)
      blob([[448, 128], [444, 92], [414, 66], [366, 58], [324, 72], [308, 104], [306, 122], [262, 128], [238, 140], [240, 150], [288, 146], [340, 140], [400, 136]]),
      blob([[318, 176], [310, 196], [312, 222], [332, 236], [360, 226], [380, 200], [372, 182], [344, 190]]),
      blob([[330, 238], [266, 256], [220, 284], [218, 380], [236, 480], [232, 600], [230, 700], [480, 700], [478, 600], [476, 480], [498, 380], [500, 288], [452, 254], [400, 238]]),
      // the hand on the hip
      arm([[466, 304, 46], [540, 408, 42], [574, 480, 36]], [[532, 548, 31], [482, 588, 28]]),
      // the arm round the fork
      arm([[252, 306, 46], [186, 410, 42], [150, 480, 36]], [[136, 420, 32], [130, 360, 22]]),
      fist(128, 286, .86, 180, -1),
      limb([[128, 120, 7], [128, 1040, 7]], 2),
      limb([[70, 40, 4], [72, 118, 5], [100, 150, 6], [128, 154, 7], [156, 150, 6], [184, 118, 5], [186, 40, 4]]), limb([[109, 36, 4], [111, 152, 5]], 2), limb([[147, 36, 4], [145, 152, 5]], 2),
      limb([[296, 690, 74], [276, 850, 68], [268, 1040, 64]]), limb([[416, 690, 74], [440, 850, 68], [452, 1040, 64]]),
    ],
    lines: ['M298 262L292 420L296 560', 'M430 262L436 420L430 560', 'M296 420L434 420', 'M296 420L290 560L240 620', 'M434 420L438 560L480 620', 'M320 452L320 510L410 510L410 452', 'M352 716L358 1000'],
  },
  // the one on the phone, on the platform, a bag over the shoulder: a long coat and a scarf
  resenar: {
    light: -1,
    dark: [
      ...face(276, 60, 1.32, 4, 1),
      // (long hair in the wind)
      blob([[386, 92], [372, 62], [334, 44], [292, 52], [266, 82], [258, 130], [246, 180], [216, 214], [174, 226], [204, 244], [186, 268], [240, 266], [226, 292], [280, 272], [308, 232], [316, 180], [330, 130], [352, 104]]),
      // (the scarf)
      blob([[284, 212], [278, 244], [300, 266], [350, 274], [394, 256], [398, 230], [376, 212], [330, 222]]),
      blob([[292, 244], [240, 262], [208, 292], [212, 390], [234, 470], [226, 560], [196, 700], [166, 880], [150, 1040, 1], [520, 1040, 1], [502, 880], [472, 700], [450, 560], [444, 470], [462, 390], [466, 296], [432, 262], [380, 244]]),
      // the arm with the phone, at the ear
      arm([[430, 304, 42], [482, 392, 38], [510, 456, 33]], [[556, 392, 28], [584, 338, 20]]),
      fist(606, 276, .8, 204),
      limb([[588, 196, 7], [634, 300, 7]], 2),
      // the other holds the strap of a bag
      arm([[238, 304, 42], [186, 410, 38], [160, 500, 33]], [[168, 590, 28], [176, 640, 20]]),
      fist(178, 706, .78, 0),
      limb([[176, 700, 7], [130, 760, 6], [120, 800, 6]], 3), limb([[184, 690, 7], [226, 760, 6], [234, 800, 6]], 3),
      blob([[92, 796, 1], [262, 796, 1], [276, 940, 1], [266, 956], [88, 956], [78, 940, 1]]),
    ],
    glow: { d: poly([[578, 196], [584, 192], [628, 300], [622, 304]]), fill: '#dff3ff' },
    lines: ['M338 268L330 460L324 640L300 1000', 'M232 470L448 470', 'M230 494L446 494', 'M300 266L276 330L314 356L328 440', 'M384 262L400 330L356 356L332 440', 'M92 840L268 840', 'M392 600L430 610'],
  },
  // the moose hunter: a cap with a brim, a rifle over the shoulder, thick clothes
  jagare: {
    light: 1,
    dark: [
      ...face(292, 82, 1.32, 0, 1),
      blob([[288, 150], [284, 116], [300, 80], [340, 62], [386, 70], [408, 98], [414, 122], [450, 132], [466, 146], [440, 152], [400, 146], [340, 144]]),
      // (a full beard)
      blob([[372, 176], [408, 178], [414, 200], [404, 232], [378, 246], [348, 232], [340, 200], [350, 172]]),
      blob([[320, 238], [264, 254], [214, 284], [200, 380], [214, 500], [204, 640], [196, 768, 1], [500, 768, 1], [492, 640], [484, 500], [504, 380], [494, 286], [444, 254], [390, 240]]),
      // the rifle, its sling and the hand on it
      limb([[176, 40, 6], [238, 300, 7]], 2), limb([[238, 300, 13], [262, 400, 14], [286, 500, 17]], 3), blob([[272, 470], [304, 462], [340, 620], [352, 656], [306, 672], [300, 640]]), limb([[206, 236, 13], [226, 310, 13]], 2),
      arm([[240, 306, 48], [166, 412, 44], [132, 484, 38]], [[172, 428, 32], [208, 380, 27]]),
      fist(248, 326, .62, 218),
      // the other hangs, a glove in the hand
      limb([[462, 308, 48], [520, 430, 44], [540, 550, 38], [534, 640, 31], [530, 664, 24]]),
      fist(530, 738, .88, 0, -1),
      limb([[278, 750, 82], [262, 880, 76], [250, 1040, 72]]), limb([[418, 750, 82], [440, 880, 76], [456, 1040, 72]]),
    ],
    lines: ['M350 246L346 768', 'M206 560L490 560', 'M400 330L458 330L458 400L400 400Z', 'M400 350L458 350', 'M232 610L306 610L306 700L226 700', 'M390 610L464 610L470 700L390 700', 'M300 262L340 300L396 262'],
  },
  // the night shift: a hard hat, a vest, a big torch
  skift: {
    light: -1,
    dark: [
      ...face(280, 78, 1.34, 0, 1),
      // (the hard hat: a shell with a ridge and a brim)
      blob([[270, 134], [268, 96], [290, 60], [330, 42], [372, 46], [400, 72], [410, 108], [440, 120], [448, 132], [420, 136], [340, 136]]),
      limb([[290, 58, 8], [334, 36, 9], [380, 48, 8]]),
      blob([[262, 146], [256, 170], [268, 198], [292, 196], [300, 168], [292, 144]]),
      blob([[306, 234], [248, 252], [202, 280], [192, 380], [206, 490], [200, 620], [196, 720], [490, 720], [484, 620], [476, 490], [492, 380], [488, 282], [440, 252], [386, 236]]),
      // a wrench in the hanging hand
      limb([[228, 304, 46], [168, 424, 42], [140, 540, 36], [138, 630, 30], [140, 654, 23]]),
      fist(142, 728, .86, 0),
      limb([[146, 700, 9], [132, 860, 11]], 2), blob([[116, 850], [150, 850], [168, 884], [160, 920], [146, 926, 1], [146, 892, 1], [122, 888, 1], [116, 924, 1], [100, 912], [98, 878]]),
      // the torch, held up beside the head
      arm([[460, 304, 46], [520, 404, 42], [556, 464, 36]], [[562, 390, 31], [552, 320, 22]]),
      fist(542, 240, .86, 172),
      limb([[466, 272, 17], [592, 256, 17]], 2), poly([[588, 232], [644, 208], [654, 292], [592, 280]]),
      limb([[276, 710, 76], [262, 860, 70], [256, 1040, 64]]), limb([[410, 710, 76], [428, 860, 70], [438, 1040, 64]]),
    ],
    glow: { d: blob([[646, 206], [664, 246], [657, 294], [648, 250]]), fill: '#fff3c4' },
    bands: ['M200 470L478 470', 'M200 560L482 560', 'M268 250L262 470', 'M424 250L430 470'],
    lines: ['M344 246L342 720'],
  },
  // at the pool: a whistle, shorts, a rescue ring under the arm
  badvakt: {
    light: 1,
    dark: [
      ...face(292, 66, 1.32, 0, -1),
      // (a ponytail)
      blob([[302, 108], [316, 70], [358, 52], [402, 60], [430, 94], [440, 124], [474, 128], [500, 160], [502, 214], [482, 262], [474, 218], [452, 176], [424, 170], [412, 190], [396, 150], [360, 116], [330, 104]]),
      blob([[324, 230], [280, 250], [246, 278], [252, 370], [272, 450], [262, 540], [252, 620], [462, 620], [452, 540], [444, 450], [464, 370], [470, 280], [432, 250], [392, 232]]),
      // the ring, and the arm over it
      RING,
      arm([[270, 298, 38], [206, 390, 33], [156, 466, 28]], [[142, 560, 25], [146, 646, 19]]),
      fist(148, 716, .8, 0),
      arm([[446, 300, 38], [508, 396, 33], [538, 468, 28]], [[500, 534, 25], [462, 578, 22]]),
      blob([[256, 600], [246, 690], [232, 800, 1], [350, 806, 1], [356, 740], [364, 806, 1], [484, 800, 1], [470, 690], [458, 600]]),
      limb([[294, 780, 50], [288, 900, 45], [286, 1040, 38]]), limb([[424, 780, 50], [434, 900, 45], [440, 1040, 38]]),
    ],
    lines: ['M320 246L352 340L392 246', 'M352 340L352 366', 'M262 620L456 620', 'M356 640L356 730'],
    bands: ['M88 490A120 120 0 0 1 116 462', 'M242 466A120 120 0 0 1 268 494', 'M268 638A120 120 0 0 1 240 668', 'M114 668A120 120 0 0 1 88 640'],
  },
  // the journalist: a hood up, a camera at the chest, a rucksack
  journalist: {
    light: -1,
    dark: [
      ...face(286, 84, 1.26, 0, 1),
      blob([[388, 104], [372, 70], [334, 52], [292, 62], [264, 98], [254, 150], [256, 204], [276, 250], [330, 268], [384, 252], [372, 226], [350, 200], [344, 160], [358, 126]]),
      blob([[298, 240], [248, 258], [208, 288], [204, 390], [222, 490], [214, 610], [206, 700], [480, 700], [474, 610], [466, 490], [482, 390], [480, 292], [438, 258], [386, 242]]),
      // (the rucksack behind)
      blob([[228, 270], [176, 276], [142, 310], [130, 420], [136, 560], [168, 606], [230, 600]]),
      // both hands on the camera, held out in front
      arm([[250, 310, 42], [226, 420, 39], [244, 500, 34]], [[340, 486, 29], [470, 440, 23]]),
      arm([[452, 312, 42], [500, 400, 39], [530, 462, 34]], [[540, 420, 27]]),
      fist(500, 424, .7, 260), fist(538, 382, .74, 180),
      blob([[470, 340, 1], [506, 340, 1], [514, 320, 1], [556, 320, 1], [564, 340, 1], [590, 340, 1], [590, 424, 1], [470, 424, 1]]), poly([[590, 348], [650, 340], [656, 420], [590, 414]]),
      limb([[276, 690, 72], [262, 850, 66], [254, 1040, 62]]), limb([[408, 690, 72], [424, 850, 66], [432, 1040, 62]]),
    ],
    lines: ['M340 268L342 700', 'M316 262L310 330', 'M368 262L374 330', 'M262 264L258 400', 'M250 610L300 580L390 580L436 610', 'M486 360L510 360'],
  },
}

// the figure as an SVG file: rim the colour of the light behind it
export function figureSvg(name, rim) {
  const f = FIGURES[name], dark = f.dark.map(d => `<path d="${d}"${d === RING ? ' fill-rule="evenodd"' : ''}/>`).join(''), s = f.light * 5
  const stroke = (list, w, o, c = rim) => list?.length ? `<path d="${list.join('')}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round" opacity="${o}"/>` : ''
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}">` +
    // (the light: what of the shape the same shape, moved away from it and down, does not cover)
    `<defs><filter id="r" x="0" y="0" width="1" height="1" filterUnits="objectBoundingBox"><feOffset in="SourceAlpha" dx="${-s}" dy="5" result="o"/><feFlood flood-color="${rim}"/><feComposite in2="SourceAlpha" operator="in" result="c"/><feComposite in="c" in2="o" operator="out" result="e"/><feMerge><feMergeNode in="SourceGraphic"/><feMergeNode in="e"/></feMerge></filter></defs>` +
    (f.glow ? `<path d="${f.glow.d}" fill="${f.glow.fill}" />` : '') +
    `<g filter="url(#r)" fill="#0b0c14" >${dark}</g>` +
    stroke(f.lines, 2.5, .2) + stroke(f.bands, 15, .34) +
    (f.props ?? []).map(p => `<path d="${p.d}" fill="${p.fill}"/>`).join('') + (f.over ?? []).map(d => `<path d="${d}" fill="#0b0c14"/>`).join('') + '</svg>\n'
}
