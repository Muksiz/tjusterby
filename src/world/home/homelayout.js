// Where everything stands in the player's house, garden and garage: the only place that says so. Indoors and in the garden
// it is built from this in metres (homeplan.js, assets/home/); the small model on the map is the same plan divided by
// HOME_SCALE (playerhome.js, assets/buildings/playerHomeExterior.js). Data only: no imports.

// metres per map unit, as when walking and driving on the map
export const HOME_SCALE = 1.35

// The kinds of vehicle the player can have, each with its place in the layout. The first (OWN) is there from the start, the next
// (FOR_SALE) are bought for Tycoon's money (tycoon/extras.js), and the others are driven home from the refinery (story/cars.js); one at a
// time stands on the drive
export const OWN = ['passat'], FOR_SALE = ['avant', 'supra', 'm5', 's1000rr']
export const CARS = [...OWN, ...FOR_SALE, 'van', 'bike', 'truck']
// what each is called, as it stands in a sentence
export const CAR_NAMES = { passat: 'Passaten', avant: 'A4:an', s1000rr: 'S1000RR:en', supra: 'Supran', m5: 'M5:an', van: 'skåpbilen', bike: 'cykeln', truck: 'lastbilen' }

// House & yard metric layout (1 unit = 1 metre)
// +Z faces front (Tjusterbyvägen), -Z faces fenced backyard, +X is right (separate open garage), -X is left (skylights)
export const HOME_LAYOUT = {
  house: { x0: -4.8, x1: 4.8, z0: -5.8, z1: 5.8, floorY: 0.22, kneeY: 1.45, ridgeY: 7.25 },
  frontDeck: { x0: -4.8, x1: 4.8, z0: 5.8, z1: 7.6, y: 0.22 },
  backDeck: { x0: -4.8, x1: 4.8, z0: -8.2, z1: -5.8, y: 0.22 },
  // (the back deck's railing: its two runs along x on either side of the steps, h over the deck)
  railing: { z: -8.12, h: .92, runs: [[-4.75, -1.75], [1.75, 4.75]] },
  fence: { x0: -13.0, x1: 13.0, z0: -23.0, z1: 9.6, gateX0: -2.6, gateX1: -0.4, driveX0: 5.4 },
  // (window: the one in its left slope, t from the eave, 0, to the ridge, 1)
  garage: { x0: 6.4, x1: 12.0, z0: -1.2, z1: 6.0, h: 3.1, rise: 1.3, window: { t0: .3, t1: .76, z0: 1.55, z1: 4.45 } },
  greenhouse: { x0: -11.4, x1: -6.6, z0: -15.2, z1: -11.4, doorZ0: -13.9, doorZ1: -12.5 },
  swing: { x: 6.4, z: -12.8, ry: -0.35, pivotY: 2.38, chainL: 1.66, width: 2.25 },
  hammock: { x: -0.35, z: 0.55, ry: 0.42, pivotY: 2.05 },
  bed: { x: 2.42, z: -4.5, w: 1.95, d: 2.15 },
  nightstand: { x: 3.77, z: -5.36, w: .54, d: .36, h: .545 },
  painting: { x: 2.42, y: 2.13, z: -5.66, w: 1.66, h: 1.1 },
  sauna: { x0: -4.65, x1: -1.35, z0: -5.65, z1: -3.6, kiuas: { x: -4.05, z: -3.98 } },
  bathroom: { x0: -4.65, x1: -1.35, z0: -3.6, z1: -1.55 },
  beds: [
    { x: -2.0, z: -12.4, w: 2.6, d: 1.15 },
    { x: -2.0, z: -14.6, w: 2.6, d: 1.15 },
    { x: 1.8, z: -14.2, w: 2.2, d: 1.15 },
  ],
  trees: [
    { x: -9.8, z: -7.8, r: 0.35, s: 1.05 },
    { x: 10.2, z: -7.6, r: 0.35, s: 0.95 },
  ],
  // The nesting box on the first of them: the middle of its back against the trunk, and the way it looks (from +z towards +x)
  birdhouse: { x: -9.6, y: 1.22, z: -7.68, face: .95 },
  // The slate stones across the lawn and out through the gate, and the berry bushes along the fence: [x, z]
  stones: [
    [0, -9.2], [-.8, -10.1], [-1.9, -10.8], [-3.4, -11.4], [-4.8, -12.2], [-5.8, -13.0],
    [1.2, -9.8], [2.6, -10.6], [4.0, -11.4], [5.1, -12.0], [.05, -11.1], [-.05, -12.1], [.05, -13.1], [-.03, -14.1], [.1, -15.1], [.2, -16.1], [.28, -17.0], [-1.5, 8.55], [-1.5, 9.2], [-1.5, 9.9], [-1.5, 10.6],
  ],
  bushes: [
    [-11.8, -10.2], [-11.8, -6.2], [-11.8, -2.8], [-11.8, 1.5], [-11.8, 6.2],
    [-11.8, -18.4], [-11.6, -21.6], [-8.6, -22.1], [-5.4, -22.1], [6.6, -22.1], [9.6, -22.1], [11.8, -20.4], [11.8, -11.4], [11.8, -4.4],
  ],
  flagpole: { x: 9.8, z: -14.2, h: 9.5 },
  dogBed: { x: 2.1, z: -2.35, h: .1, r: .52 },
  // The loft over the lounge, and the steep stair up to its edge (z0 its foot, z1 its top): its sides are walls
  loft: { y: 3.16, x: 1.8, z0: 3.55, z1: 5.56 },
  stair: { x0: 0, x1: .78, z0: 1.93, z1: 3.55 },
  // (the lounge's rug, clear of the stair with its fringe, which is out to `fringe` past each end)
  rug: { x: 2.5, z: 3.25, w: 3.15, d: 2.75, fringe: .08 },
  beanbags: [{ x: -1.4, z: 4.5, face: .35 }, { x: -.45, z: 5.05, face: .05 }, { x: 1.45, z: 4.8, face: -.3 }],
  // The sauna's two benches, to jump up on: { z0, z1, top }
  benches: [{ z0: -4.81, z1: -4.34, top: .71 }, { z0: -5.56, z1: -4.81, top: 1.17 }],
  // The doorways that can be shut, and the glass screen of the shower
  // (z: where the leaf hangs. The front door's is flush with the wall's outside, and opens out over the deck)
  doors: { front: { x0: -2.25, x1: -.75, z: 5.91 }, sauna: { x0: -2.45, x1: -1.5, z: -3.6 } },
  // (the double doors to the back deck, always open)
  backDoor: { x0: -1.15, x1: 1.15 },
  screen: { x0: -4.55, x1: -3.24, z: -2.76 },
  window: { x0: .45, x1: 3.25, y0: .52, y1: 2.62 },
  // (the art catalogue on the nightstand, beside its lamp)
  catalog: { x: 3.635, z: -5.33 },
  // The jacuzzi on its deck at the far end of the garden: the tub's middle, half its width, its rim and its water
  spa: { x0: -2.6, x1: 4.4, z0: -21.8, z1: -17.3, y: .18, tub: { x: .3, z: -19.7, half: 1.15, rim: .94, water: .82 } },
  bowl: { x: 1.83, z: -1.14 },
  // (the desk against the bath's wall, its top over the floor, and the computer's screen facing +x)
  desk: { x: -1.02, z: -4.3, w: 1.5, d: .62, top: .74, screen: { x: -1.1, y: 1.3, w: .608, h: .38 } },
  // (the red book on the desk, once the story has put it there: its middle, w by l, turned a little)
  book: { x: -.9, z: -4.83, w: .19, l: .265, turn: -.12 },
  // (the swimming bag by the front door, once the story has put it there)
  bag: { x: .6, z: 5.1 },
  // (GEM-1's board game on the coffee table, between the books and the bowl: its middle, y over the floor, its long side; the story puts it there too)
  board: { x: 2.7, y: .43, z: 3.268, w: .42, turn: -.03 },
  // (the wardrobe in the garage, against its right wall between the workbench and the winter tyres, its doors towards
  // the car's place; y: the slab it stands on)
  wardrobe: { x: 11.44, z: .84, w: 1.12, d: .56, h: 1.9, y: .07 },
  // (the bicycle leaning on the garage's right wall: where its wheels stand, and how long it is)
  bicycle: { x: 11.36, z: 3.4, d: 1.8 },
  // (the lawn mower along the garage's left wall, between the shelves and the opening)
  mower: { x: 7.02, z: 4.98, w: .62, d: 1.5 },
  // (the player's own on the gravel before the garage, its nose towards the road; w: across, d: along)
  passat: { x: 9.15, y: .02, z: 9.05, w: 1.86, d: 4.77 },
  m5: { x: 9.15, y: .02, z: 9.22, w: 2.0, d: 5.1 },
  supra: { x: 9.15, y: .02, z: 8.95, w: 1.86, d: 4.36 },
  avant: { x: 9.15, y: .02, z: 8.9, w: 1.74, d: 4.48 },
  s1000rr: { x: 9.15, y: .02, z: 8.1, w: .85, d: 2.08 },
  // (and in its place Näste's van, bicycle or truck, whichever the player drives. The truck stands out along the dirt road, its
  // trailer behind it; x, z: the middle of the whole of it, ahead: how far ahead of that the tractor's is, size: how big it is drawn)
  van: { x: 9.15, y: .02, z: 9.75, w: 2.02, d: 5.32 },
  bike: { x: 9.15, y: .02, z: 7.9, w: .6, d: 1.8 },
  truck: { x: 9.15, y: .02, z: 13.2, w: 2, d: 10.8, ahead: 3.17, size: .576 },
  // (the button on the garage's right wall that brings the player's vehicle back, by the opening)
  recall: { x: 11.72, y: 1.3, z: 5.45 },
  // (and beside it the clipboard with the player's vehicles, to change between them)
  fleet: { x: 11.735, y: 1.42, z: 4.78 },
  // (the firewood in its lean-to against the garage's left wall, and how far outside the fence one can walk before being
  // asked whether to leave)
  woodpile: { x0: 5.8, x1: 6.4, z0: .7, z1: 3.1 },
  roam: 5,
}
