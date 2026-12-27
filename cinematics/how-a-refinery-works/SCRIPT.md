# Så funkar ett raffinaderi

One minute, in Three.js, about how crude oil becomes petrol and diesel. Jani's idea: an educational film that is simple and right,
and that follows one drop of oil. It plays once, by the distillation unit where the skybridge from warehouse 5 ends
(`src/story/unitfilm.js`), so that the furnace and the column the film ends on are the ones the player then stands before.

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
| 12–18 | The bath: showers, and salt falling off | Först ett bad. Vattnet tar med sig saltet. |
| 18–24 | The furnace's doors open. The drop goes back and forth over the flames and turns to vapour | Sedan bastu. 350 grader. |
| 24–27 | A pot in a kitchen. The lid lifts, with drops under it | Samma sak händer under ett kastrullock. |
| 27–41 | The tower opens like a doll's house. Each product stops on its own floor, with a toy that runs on it | Oljan blir ånga. Ångan stiger och svalnar. Varje sort blir flytande på sin egen våning. |
| 41–47 | The heavy one goes nervously to the cracker and becomes five light ones | Den tyngsta oljan är för stor för din bil. Så vi knäcker den. |
| 47–51 | Sulphur flies off them into a yellow heap | Till sist ryker svavlet. Det luktade ändå ägg. |
| 51–55 | A lorry to Snigel, and a car is filled | Sedan är det bara att tanka. |
| 55–60 | The car drives back along the whole model, coughs and stops in front of the tower, whose doors have shut | Den väntade i miljoner år. Nu är den slut. SLUT |

## Facts

- Crude is mixed with fresh water, which takes up its salt, before it is heated: [atmospheric distillation](https://en.wikipedia.org/wiki/Atmospheric_distillation_of_crude_oil).
- The furnace heats it to 350–360 °C (same source).
- Where the products leave the tower (same source): vapour at the top 120–130 °C, jet fuel (kerosene) 190–200 °C, diesel 280–300 °C, the heavy rest at the
  bottom 340–350 °C. The film's labels are these, rounded.
- The light products gather higher up than the heavy ones, and the heavy ones are cracked into lighter: [EIA](https://www.eia.gov/energyexplained/oil-and-petroleum-products/refining-crude-oil-the-refining-process.php).
- Sulphur is taken out of the fuels with hydrogen: [hydrodesulphurisation](https://en.wikipedia.org/wiki/Hydrodesulfurization). The smell of eggs is that of hydrogen sulphide, which it becomes on the way.

**Simplified:** the drop is already warm when it is washed, the petrol in a real refinery goes through more steps before a car can use it, petrol and diesel
have their own tanks in a lorry, and a cracker has no anvil.

## Where things are

`plan.js` has the times, lines, colours and floors. `main.js` moves the drops, the vehicles and the camera, and letters the picture. `table.js` is the model,
`pot.js` the kitchen, `drop.js` the drops, `kit.js` the materials and small helpers, and `studio.js` the light, the lens and the camera's curves.
Of the refinery films' kit it uses only the WAV writer (`arkivet-lib/sound.js`).

```sh
bun run storyboard --film how-a-refinery-works
bun cinematics/render.js --film how-a-refinery-works   # out/how-a-refinery-works.mp4 (2560 × 1440, 60 a second) and public/films/how-a-refinery-works.mp4
```
