// The simhall's skins (issue #427): what each room's walls, floor, ceiling and pool are clad in, and the colour of its
// water. A tile is { c: colour, s: its size in centimetres, k: how it is laid (surfaces.js TILE: 'grid', 'bond', 'hex', 'penny', 'scale'), v: how much one
// differs from the next, r: roughness }; anything else is one of the painted surfaces (home/surfaces.js SURF): { c, surf, r }.
const t = (c, s = 10, r = .16, v = .12, k = 'grid') => ({ c, s, r, v, k })
const p = (c, surf = 'plaster', r) => ({ c, surf, r })

// colours: rgb of the light that comes back out of deep water, a: how fast it takes over (per metre)
export const MURK = {
  blue: [.10, .52, .78, .13], lagoon: [.08, .62, .68, .16], pale: [.32, .78, .86, .12], jade: [.16, .66, .52, .2], teal: [.10, .60, .62, .17],
  spring: [.24, .70, .60, .15], green: [.20, .60, .34, .24], mint: [.40, .82, .74, .14], amber: [.86, .46, .16, .3], turquoise: [.06, .66, .74, .15],
  dusk: [.56, .42, .82, .2], peach: [.95, .56, .42, .24],
  lake: [.2, .56, .4, .3],
  aero: [.04, .70, .92, .1],
  night: [.16, .22, .78, .22], rose: [.92, .34, .62, .3], ice: [.42, .76, .94, .13],
}

export const SKINS = {
  race: { basin: t(0xcfeaf2, 15, .14, .06), line: 0x123a66, curb: t(0xf2f6f4, 15, .3, .05) },
  lagoon: { basin: t(0x8fd6d2, 5, .16, .3), curb: t(0xe9dcc2, 20, .5, .14) },
  kids: { basin: t(0xa8e4ea, 5, .16, .25), curb: t(0xf7c65b, 10, .3, .1) },
  pearl: { basin: t(0xdceef0, 5, .12, .2, 'penny'), curb: t(0xf4efe4, 10, .25, .08) },
  jade: { basin: t(0x8fd2b6, 10, .14, .35, 'scale'), curb: t(0xe8f1e6, 10, .22, .08) },
  cream: { basin: t(0xe9dcc4, 10, .18, .08), curb: t(0xefe3cd, 10, .24, .07) },
  cool: { basin: t(0xcfe3df, 10, .16, .08), curb: t(0xe6ede8, 10, .22, .06) },
  white: { basin: t(0xeaf3f1, 10, .12, .05), curb: t(0xf5f6f2, 10, .16, .04) },
  sage: { basin: t(0x9fcfae, 10, .16, .35, 'scale'), curb: t(0xeadfcb, 20, .4, .12) },
  moss: { basin: t(0x79b577, 5, .15, .35), curb: t(0x8fc08a, 5, .18, .3) },
  sea: { basin: t(0x3f95c9, 5, .14, .35), curb: t(0x8fd0ea, 5, .2, .25) },
  ember: { basin: t(0xd98a52, 5, .18, .4, 'penny'), curb: t(0xc97a4a, 5, .26, .35) },
  azure: { basin: t(0x62cfd6, 5, .12, .2), curb: t(0x74d6da, 5, .14, .2) },
  night: { basin: t(0x3c55c4, 5, .12, .3), curb: t(0x4d6ad8, 5, .14, .25) },
  rose: { basin: t(0xf08cb8, 5, .14, .25), curb: t(0xf49cc3, 5, .16, .2) },
  ice: { basin: t(0xb4dcf0, 10, .1, .25, 'hex'), curb: t(0xe2f1f8, 10, .14, .08) },
  cobalt: { basin: t(0xdfeef6, 15, .12, .05), curb: t(0x2f62b8, 10, .14, .2) },
  sol: { basin: t(0x9adfd4, 5, .14, .25), curb: t(0xffc95e, 10, .2, .15) },
  lake: { basin: p(0xa8986c, 'soil', .9), curb: p(0x7d7462, 'stone', .85) },
  dusk: { basin: t(0xb7a2e0, 5, .13, .3, 'penny'), curb: t(0xd9b8e6, 5, .16, .2) },
  peach: { basin: t(0xf4b493, 5, .14, .28, 'penny'), curb: t(0xf7c9ac, 5, .18, .2) },
  aero: { basin: t(0xb4ecf4, 10, .06, .1), curb: p(0xfafefe, 'plain', .05) },
  steel: { basin: p(0xc9ced1, 'brushed', .3), curb: p(0xc9ced1, 'brushed', .3) },
}

const WHITE = p(0xf4f1ea, 'plaster', .85), PINE = p(0xd2a56f, 'wood', .5)
// each room's: floor, wall, ceil, dado (the lower wall, up to dadoTop over the floor), trim (round doors and windows)
export const ROOM_SKINS = {
  hall: { floor: t(0xe6dfd0, 20, .22, .1, 'hex'), wall: p(0xf1ece0, 'plaster', .8), dado: t(0xcfe6e4, 10, .16, .12), dadoTop: 2.4, ceil: PINE, trim: p(0xe9e4d8, 'plain', .4) },
  aula: { floor: t(0xd9cfbd, 60, .2, .08), wall: WHITE, ceil: PINE, trim: PINE },
  gang: { floor: t(0xd9cfbd, 60, .22, .08), wall: p(0xf3eadb, 'plaster', .85), ceil: p(0xf6f3ec, 'plain', .8), trim: PINE },
  dOmk: { floor: t(0xe3c9ad, 10, .3, .16, 'hex'), wall: p(0xf6e8dc, 'plaster', .85), dado: t(0xe9b79c, 10, .2, .14, 'bond'), dadoTop: 1.2, ceil: p(0xfaf4ec, 'plain', .8), trim: PINE },
  hOmk: { floor: t(0xb9c9c9, 20, .3, .12), wall: p(0xe9efed, 'plaster', .85), dado: t(0x86b5bb, 10, .2, .14, 'bond'), dadoTop: 1.2, ceil: p(0xf4f7f5, 'plain', .8), trim: PINE },
  dDusch: { floor: t(0xe2c2a6, 5, .24, .18, 'penny'), wall: t(0xf6ebe0, 10, .14, .06, 'bond'), dado: t(0xe7a98e, 10, .14, .16, 'bond'), dadoTop: 1.1, ceil: p(0xfaf4ec, 'plain', .7), trim: t(0xf4e2d2, 10) },
  hDusch: { floor: t(0x9fbcc0, 5, .24, .18, 'hex'), wall: t(0xeaf3f2, 10, .14, .06, 'bond'), dado: t(0x6fb0b8, 10, .14, .16, 'bond'), dadoTop: 1.1, ceil: p(0xf4f7f5, 'plain', .7), trim: t(0xdcebea, 10) },
  dBastu: { floor: t(0x8d8379, 20, .5, .12), wall: p(0xc8935a, 'wood', .6), ceil: p(0xc8935a, 'wood', .6), trim: p(0xb37d47, 'wood', .55) },
  hBastu: { floor: t(0x8d8379, 20, .5, .12), wall: p(0xc08a52, 'wood', .6), ceil: p(0xc08a52, 'wood', .6), trim: p(0xa87340, 'wood', .55) },
  dAnga: { floor: t(0x7fc0c4, 5, .2, .3, 'penny'), wall: t(0x5fb3bd, 8, .12, .4, 'scale'), ceil: t(0x74c1ca, 5, .16, .3), trim: t(0xd8b56a, 5, .2, .2) },
  hAnga: { floor: t(0x7fa6c4, 5, .2, .3, 'penny'), wall: t(0x4f8fbd, 8, .12, .4, 'hex'), ceil: t(0x6aa6cc, 5, .16, .3), trim: t(0xd8b56a, 5, .2, .2) },
  dom: { floor: t(0xdfeedd, 10, .16, .14, 'hex'), wall: t(0xf0f4ec, 10, .16, .06), dado: t(0x9fd6bd, 12, .12, .3, 'scale'), dadoTop: 1.5, ceil: p(0xf4f7f0, 'plaster', .8), trim: t(0x86c9ac, 10, .14, .12), dome: t(0xe8f4ea, 10, .16, .1), domeLow: 0x9ed6ba },
  trapp: { floor: t(0xf7ead2, 20, .14, .06), wall: t(0xfcf0da, 20, .2, .05), ceil: p(0xfff6e6, 'plaster', .8), trim: t(0xf0efe8, 20, .16, .04) },
  vinter: { floor: t(0xcf9f74, 20, .45, .3, 'hex'), wall: p(0xf5efdf, 'plaster', .9), dado: t(0x8fc39a, 12, .16, .4, 'scale'), dadoTop: 1, ceil: p(0xf4f1e6, 'plain', .5), trim: p(0xf4f1e6, 'plain', .4) },
  kolonnad: { floor: t(0xe9dcc4, 5, .16, .12, 'penny'), wall: t(0xf2e8d4, 10, .18, .05, 'bond'), ceil: p(0xf7efdf, 'plaster', .8), trim: t(0xe5d3b3, 10, .18, .06) },
  lutande: { floor: t(0xd3e4de, 10, .13, .12, 'hex'), wall: t(0xd6f0ea, 10, .16, .06), ceil: p(0xf3f6f0, 'plaster', .8), trim: t(0xcfe3dc, 10, .14, .06) },
  gron: { floor: t(0x8fc48a, 5, .14, .28), wall: t(0x9fce97, 5, .16, .28), ceil: p(0xe6f3da, 'plaster', .8), trim: t(0x6fae70, 5, .14, .3) },
  djungel: { floor: p(0x4d472a, 'soil', 1), wall: p(0x4f5f3e, 'stone', .9), ceil: p(0x4f5f3e, 'stone', .9), trim: p(0x7d7462, 'stone', .85) },
  labyrint: { floor: t(0xe6f1ee, 20, .12, .06), wall: t(0xf3f7f4, 15, .1, .05), dado: t(0x7cc9c4, 15, .1, .14), dadoTop: .9, ceil: t(0xf7faf8, 30, .2, .03), trim: t(0x4fb3b0, 15, .1, .12) },
  fot: { floor: t(0xe8d6be, 10, .24, .18, 'hex'), wall: t(0xf5ecdd, 10, .16, .06, 'bond'), ceil: p(0xd9b483, 'wood', .5), trim: t(0xe7c9a4, 10, .18, .1) },
  kanal: { floor: t(0xf2f4f1, 20, .13, .05), wall: t(0xf4f6f4, 10, .13, .05, 'bond'), dado: t(0x2f62b8, 10, .13, .25), dadoTop: .3, ceil: p(0xf7f8f5, 'plaster', .8), trim: t(0xe9eff3, 10, .13, .08) },
  strom: { floor: t(0xf7e4bd, 20, .2, .14, 'hex'), wall: t(0xfdf3dc, 10, .16, .06), dado: t(0xff9d6b, 10, .15, .2), dadoTop: 1.1, ceil: p(0xfcf6ea, 'plaster', .8), trim: t(0xffc95e, 10, .16, .14) },
  skymning: { floor: t(0xd9a58f, 10, .16, .22, 'hex'), wall: t(0xb08fc4, 12, .14, .34, 'scale'), dado: t(0xe09a86, 10, .15, .25), dadoTop: 1.1, ceil: p(0x8d74ad, 'plaster', .8), trim: t(0xf2c1a0, 5, .16, .2) },
  aero: { floor: t(0xf2fbfc, 60, .05, .02), wall: p(0xe4f6fb, 'plain', .1), dado: p(0x35b8e0, 'plain', .06), dadoTop: .5, ceil: p(0xf7fcff, 'plain', .25), trim: p(0xffffff, 'plain', .06) },
  spiral: { floor: t(0xdcefe8, 5, .14, .14, 'penny'), wall: t(0xcdf0e4, 10, .16, .08, 'bond'), ceil: p(0xf3f8f3, 'plaster', .8), trim: t(0xbfe2d5, 10, .14, .08) },
  lykta: { floor: p(0xd9b483, 'wood', .4), wall: p(0xf6f2e6, 'plain', .6), ceil: p(0xe0bd8c, 'wood', .5), trim: PINE },
  manet: { floor: t(0xbfe2f0, 20, .16, .2, 'hex'), wall: t(0x4a9fd2, 15, .14, .45, 'scale'), ceil: p(0x2f6fa8, 'plain', .6), trim: t(0x9fdcf2, 10, .16, .12) },
  grotta: { floor: t(0xc97f52, 10, .24, .4, 'hex'), wall: t(0xd08a5a, 5, .24, .4, 'penny'), ceil: t(0xc67c4e, 5, .55, .35), trim: t(0xe2a673, 5, .2, .3) },
  blakalla: { floor: t(0x7fdadd, 5, .12, .16), wall: t(0x86dee0, 5, .13, .14), ceil: t(0x9be4e4, 10, .2, .08), trim: t(0x4fc3cb, 5, .12, .2) },
  vita: { floor: t(0xf4f6f3, 10, .1, .03), wall: t(0xf6f8f5, 10, .1, .03), ceil: p(0xfafbf8, 'plain', .5), trim: t(0xf4f6f3, 10, .1, .03) },
  neon: { floor: t(0x4a63d2, 5, .12, .22), wall: t(0x5672dc, 5, .13, .22), ceil: p(0x4c66cc, 'plain', .5), trim: t(0xf27db4, 5, .14, .15) },
  rosa: { floor: t(0xf08cb8, 5, .13, .2), wall: t(0xf39cc4, 5, .13, .2), ceil: p(0xf6a8cc, 'plain', .5), trim: t(0xf6a8cc, 5, .13, .15) },
  is: { floor: t(0xdcedf6, 20, .1, .12, 'hex'), wall: t(0xd6eaf5, 10, .12, .1, 'hex'), ceil: p(0xeef6fb, 'plain', .5), trim: t(0xbcdcf0, 10, .12, .1) },
}
