# Trailer 2: the four places (being made)

A second trailer, about the places one walks into in first person: Sköldvik's refinery, Borgå simhall, the cabin on Emsalö
and the data center ([story-mode.md](../../docs/story-mode.md)). One new scene from each is built, joined by black cards
with the missions' names. 62 seconds at 24 fps, with a synthesised sketch of the sound and no music. The rest of the
storyboard below is not built.

```sh
bun run storyboard --film trailer2
bun run inspect pelarsalen --film trailer2 --every 0.5
bun run preview-film stugan --film trailer2
bun run render-film --film trailer2
bun cinematics/render.js --film trailer2 --still 9,28.9,41,53
```

Nothing here is the game's own model: every set is remade for the camera, only at the places it is seen from.

## The idea

Everybody has just left, or is expected. No people do anything on screen: one sees what they leave behind. Three things tie
the places together:

- **The two flares.** They take turns, as in the game (`flares()` in `film.js`). They light the ring of helmets, and in the
  cabin the same two burn across the strait. The dark between them is when something changes.
- **The glass of water**, always full, from the data center's rooms. It stands in every scene (`glassOfWater` in `art/stage.js`).
- **Something waiting for you**: a helmet with no name, a towel, a letter, a chair.

## Built

| Start | Scene | What happens |
| ---: | --- | --- |
| 5.25 | `ringen` | Refinery. A white helmet with a blank name strip on a plinth. The camera backs away: a ring of helmets with names, candles, Pumphus 3 with its pump running. The flare goes out. When the other one lights, the night shift is standing there. |
| 19.00 | `pelarsalen` | Simhall. A towel, goggles, a glass. Wet footprints come over the tiles by themselves, go in at the steps, and a swimmer's wake goes off between the pillars, with no swimmer. |
| 31.75 | `stugan` | Emsalö. A letter in a typewriter stops in the middle of a word. The camera backs away: the coffee steams, the tape goes round, the rocking chair still rocks. The flares change over across the water. |
| 44.75 | `gemet` | Data center. Low over dunes of paper clips, past the machine that makes them, to a red chair and an old computer. It writes four lines and goes off. |

## Ideas for more scenes (not built)

1. **Glaset** (opening). Extreme close-up of the water in the glass, black behind. A ring for each beat of a pump far down.
   In the water, upside down, the flares. Each beat cuts to another place's glass.
2. **Kontrollrummet** (refinery). A wall of gauges and a shift log; the pen writes *In. Ut. In.* in time with the flares
   outside the window. The needle passes red as both go out.
3. **Aulan** (refinery). From behind, a full lecture hall of white helmets and one empty front seat with a sign. They turn
   round row by row as the camera comes down the aisle.
4. **Spegelytan** (simhall). Below the surface of Kupolen, looking up: round light, slow bubbles, a pair of goggles sinking
   past. The camera turns over and comes up in another room.
5. **Strömmen** (simhall). One yellow bathing cap carried round and round the ring-shaped river, through day, dusk and night
   in one take.
6. **Vinden** (Emsalö). A torch beam over the attic: sheets, skis, a cradle, a mirror. In the mirror the light comes from the
   other side.
7. **Bryggan** (Emsalö). Dawn mist, a rowing boat drifting in with its oars shipped and the cabin's lamp going out behind.
8. **Väntrummet** (data center). A long row of chairs with their backs to us. The light blinks, and they face us.
9. **Tjusterby, ur minnet** (data center). The village rebuilt indoors by something that has only heard of it: the sign spelt
   nearly right, trees all alike, the moon parked behind a house.
10. **Hissen** (ending). The lift's floor counter falls past the lowest floor. The doors open on each of the four places in
    turn, then on white.

Suggested order for a finished cut of about 90 s: Glaset, `ringen`, Kontrollrummet, `pelarsalen`, Spegelytan, `stugan`, Vinden,
Väntrummet, `gemet`, then quick cuts of the rest, Hissen, title.

## Not decided

- Music. The cut follows no beat yet; `film.js` is where to snap it to one.
- Whether the missions' names stay as cards. Only the first mission can be played so far.
- The letter's and the computer's words are placeholders (`TEXT` in `sets/stugan.js`, `LINES` in `sets/gemet.js`).

## How it is made

- `film.js` has the cut, the cards and the flares. `main.js` renders: scene, ambient occlusion, depth of field, bloom, then the
  first trailer's grade and letterbox (`../lib/picture.js`, `../intro/gfx/post.js`).
- **Light.** Each set photographs itself from its middle and is lit by the result, two or three times over (`bounce`), so
  colour spills from walls and floor. Shadows are drawn once and kept: a set where things that throw shadows move is `live`,
  or says when to draw them again (`shadows(s)`).
- `art/skin.js`: surfaces in GLSL, in metres (wood grain, rust, cloth, tiles), so close-ups stay sharp at any size.
- `art/fire.js`: flames, steam, the night sky, and the refinery as a skyline (`plant`).
- `art/stage.js`: camera, lamps, the glass.
- `sets/pelarsalen.js` works out the pool per pixel: each ray is bent at the surface and followed to the tiles, pillars and
  steps under it, so the bottom, the lane lines and the sunlight move with every ring.
- `sets/gemet.js`: real clips near the camera, clips drawn in the ground's shader (`heap`) beyond them.
- A set returns `{ scene, middle, pose(cam, u, s), … }`. `pose` puts everything where it is `s` seconds into the shot (`u` from
  0 to 1), so any frame can be drawn on its own.
- `sound.js` follows the same clocks: footsteps, flares, letters.
