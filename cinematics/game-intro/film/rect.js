// The strip of the main map the intro film is built on (scripts/intromap.js bakes it, cinematics/game-intro/film/world.js builds it): the
// drive from Hindhår to Storkärr with some 200 units round it. Its corners are on the main map's pixels and height
// samples (5 units from its own corner, -227.27…).
const O = -5000 / 22
export const INTRO_RECT = { x0: O + 505, z0: O + 230, x1: O + 1430, z1: O + 1035 }
