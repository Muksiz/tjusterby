# Så funkar ett raffinaderi

One minute, in Three.js, about how crude oil becomes petrol and diesel. Jani's idea: an educational film that is simple and right,
and that follows one drop of oil. Its camcorder stands by the distillation unit where the skybridge from warehouse 5 ends
(`src/world/oil/oilcams.js`), so that the furnace and the column the film ends on are the ones the player then stands before.

**The look.** A painted model on a long table in a science museum of the 1970s: enamel, glass pipes, cotton-wool vapour, warm lamps and
striped wallpaper. It is one long take from left to right, the way the oil goes, but for three seconds in a kitchen. The hero is a black drop with two
eyes, and those it is split into have the products' colours. The same colours are on the pipes in the game (`plan.js` `ink`).

**The sound** is made in `sound.js`: a tune at 120 beats a minute, and noises. There is no recording in it, so no rights to settle.
No voice: all lines are in `plan.js` with their times, and can be spoken later.

| Seconds | What happens | Line |
| --- | --- | --- |
| 0–4 | The whole model, and the title | Så funkar ett raffinaderi |
| 4–10 | M/T Råola by the quay. The drop looks out of a hatch and hops into the loading arm | Det här är råolja. Den har väntat på dig i miljoner år. |
| 10–12 | Through the pipe | |
| 12–18 | Water washes the salt out. The camera pulls back to show the brine draining away. | Först ett bad. Vattnet tar med sig saltet. |
| 18–24 | The furnace doors open. The drop races through the coil above the burners. | Sedan bastu. Ungefär 350 grader. |
| 24–27 | A kitchen pot. The lid lifts, with drops under it. | På ett svalt lock blir ånga till droppar. |
| 27–32 | The column opens. The brown drop stays at the bottom while the others rise. | En del av oljan förångas. Ångan stiger. |
| 32–37 | Vapour passes the bubble caps. Beads of liquid run back down the sides. | Ju högre upp, desto svalare. |
| 37–41 | The whole column, with a toy for a possible use of each fraction. | Lätta ämnen kondenserar högre upp. |
| 41–44 | The heavy drop goes nervously to the cracker. A carbon chain appears. | Tung olja har långa molekyler. |
| 44–47 | The chain splits on the beat and five little drops bounce up from the anvil. | Vi knäcker dem till kortare bitar. |
| 47–51 | Hydrogen feeds the treatment drum. Pale beads turn yellow in the recovery unit. | Med vätgas får vi bort svavel. |
| 51–55 | The tanker at Snigel and the little red car at the pump. | Vi blandar till bensin. Dags att tanka! |
| 55–60 | The car drives back, coughs and stops in front of the closed tower. | Den väntade i miljoner år. Nu är den slut. SLUT |

## Facts

The model shows one possible route through a refinery. It does not reproduce the piping at Sköldvik.

- **Washing.** Warm crude mixes with wash water. Salts dissolve in the water, which separates from the oil and drains to wastewater treatment.
  The showers and open bowl stand in for mixing and settling in a closed desalter.
  See [OSHA, Petroleum Refining Process, Desalting](https://www.osha.gov/otm/section-4-safety-hazards/chapter-2).
- **Heating and separation.** The heater outlet is typically around 343–371 °C (650–700 °F). Part of the feed flashes into vapour.
  The heaviest material stays liquid. Rising vapour contacts liquid on many trays, with liquid overflowing to the tray below.
  The enlarged floors compress repeated evaporation and condensation into a single climb.
  See [OSHA, Atmospheric Distillation](https://www.osha.gov/otm/section-4-safety-hazards/chapter-2).
- **Temperatures.** The numbers are illustrative stream temperatures. Each fraction is a mixture with a boiling range.
  In [this example of atmospheric distillation](https://en.wikipedia.org/wiki/Atmospheric_distillation_of_crude_oil), the overhead gas and
  naphtha vapours leave at 120–130 °C, the kerosene cut at 190–200 °C, the diesel cut at 280–300 °C and the residue at 340–350 °C.
  The model gives naphtha its own floor to show what condenses when the overhead stream cools. It omits the external condenser and reflux drum.
- **Conversion.** Some heavy material can be converted to lighter molecules. The brown drop skips intermediate steps such as vacuum
  distillation to isolate gas oil for catalytic cracking. The hot grains represent catalyst. The anvil is a joke, the chain shows one
  carbon bond breaking and the five drops represent a mix of products. See [EIA, The refining process](https://www.eia.gov/energyexplained/oil-and-petroleum-products/refining-crude-oil-the-refining-process.php).
- **Treatment and recovery.** Hydrogen reacts with sulphur compounds over a catalyst, forming hydrogen sulphide (H₂S).
  A separate plant can recover elemental sulphur from that gas, commonly by the Claus process. The brass canister condenses gas
  separation and recovery into a single prop. See [OSHA, Catalytic Hydrotreating and Sulfur Recovery](https://www.osha.gov/otm/section-4-safety-hazards/chapter-2).
- **Fuel.** The Swedish tray names identify intermediate streams. The toys show what they can eventually contribute to.
  The film skips the reforming, other upgrading and testing that precede delivery. Petrol is blended from multiple components.
  The colours share a loading pipe in the model. Separate products travel in separate compartments.
  See [EIA, Crude oil distillation](https://www.eia.gov/todayinenergy/detail.php?id=6970) and [EIA, Blending](https://www.eia.gov/energyexplained/oil-and-petroleum-products/refining-crude-oil-the-refining-process.php).

## Where things are

`plan.js` has the times, lines, colours and floors. `main.js` moves the drops, the vehicles and the camera, and letters the picture. `table.js` is the model,
`fittings.js` builds its equipment, moving gauges, downcomers and cracking demonstration,
`pot.js` the kitchen, `drop.js` the drops, `kit.js` the materials and small helpers, and `studio.js` the light, the lens and the camera's curves.
Of the refinery films' kit it uses only the WAV writer (`arkivet-lib/sound.js`).

```sh
bun run storyboard --film how-a-refinery-works
# Working copy in the game, 720p at 30 fps. Omit --out for a separate preview.
bun run preview-film --film how-a-refinery-works --out public/films/how-a-refinery-works.mp4
# Production master and game copy, 1080p at 30 fps
bun cinematics/render.js --film how-a-refinery-works
```
