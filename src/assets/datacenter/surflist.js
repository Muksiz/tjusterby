// What the data center's things are made of: how big a painted square is (metres), how deep its relief, how rough and how
// metallic. surfaces.js paints them, in this order. No DOM, no three.js.
export const DSURF = {
  plain: { size: [1, 1], depth: .0005, rough: .55 },
  raised: { size: [1.2, 1.2], depth: .002, rough: .34 }, // the tiles of a raised floor
  vent: { size: [.6, .6], depth: .004, rough: .4, metal: .5 }, // the ones with holes in
  concrete: { size: [2.4, 2.4], depth: .006, rough: .86 },
  ceiling: { size: [1.2, 1.2], depth: .006, rough: .95 },
  carpet: { size: [.6, .6], depth: .005, rough: 1 },
  wood: { size: [1.8, .6], depth: .0014, rough: .45 },
  steel: { size: [.6, .6], depth: .0004, rough: .36, metal: .75 },
  panel: { size: [1.2, 2.4], depth: .003, rough: .42, metal: .35 },
  mesh: { size: [.09, .09], depth: .004, rough: .5, metal: .5 }, // a rack's door
  cable: { size: [.3, .3], depth: .008, rough: .6 },
  pcb: { size: [3, 3], depth: .004, rough: .3 },
  stone: { size: [2, 2], depth: .008, rough: .7 },
  grass: { size: [1.2, 1.2], depth: .03, rough: 1 },
  gravel: { size: [.8, .8], depth: .02, rough: .95 },
  boards: { size: [.8, 2.4], depth: .012, rough: .85 },
  clips: { size: [.5, .5], depth: .02, rough: .28, metal: .9 },
  grid: { size: [2, 2], depth: 0, rough: .6 }, // the grey squares of what isn't loaded
  terrazzo: { size: [1.6, 1.6], depth: .0004, rough: .14 },
  brick: { size: [.52, .52], depth: .011, rough: .9 },
  paper: { size: [.32, .32], depth: .004, rough: .92 }, // the edges of a stack
  velvet: { size: [.4, .4], depth: .003, rough: .95 },
  leaf: { size: [.5, .5], depth: .012, rough: .7 },
  tile: { size: [.4, .4], depth: .003, rough: .16 },
  rust: { size: [1.2, 1.2], depth: .006, rough: .8, metal: .3 },
}
export const SURF_NAMES = Object.keys(DSURF)
export const SURF_ID = Object.fromEntries(SURF_NAMES.map((k, i) => [k, i]))
