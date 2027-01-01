# Trailer 2

## Slam teaser

`python3 -B cinematics/trailer2/slam/teaser.py` writes the clean 45.52-second teaser to
`cinematics/trailer2/out/trailer2-teaser.mp4` at 720p, 30 fps. It leaves the longer review cut below intact.
Both use the same local recording and dependencies. For the teaser alone, prepare these inputs from the repository root.

```sh
bun run preview-film presents --film trailer2 --q noaudio --width 1280 --fps 30 --out cinematics/trailer2/out/presents.mp4
bun run preview-film presents --film trailer2 --q 'noaudio&words=5.1.2027' --width 1280 --fps 30 --out cinematics/trailer2/out/date.mp4
for film in game-intro nightfall; do
  bun run preview-film --film "$film" --out "public/films/$film.mp4"
done
for shot in signalen duellen fartkamera svall smallen bakhjul wheelie avant valet ostbanan serverhallen flykten fikat masken; do
  bun run preview-film "$shot" --film trailer2-scenes --width 1280 --fps 30 \
    --out "cinematics/trailer2-scenes/out/$shot.mp4"
done
python3 -B cinematics/trailer2/slam/teaser.py
```

The first bar shows the original *Gupi Games Presents* card on black. The second opens on a red light over the E18.
It turns green on beat 7 with squealing tyres, the M5 passes the Supra, and the police's speed camera flashes on 12
and shows its picture (*240 km/h*) from 13. The fishing boat leaves the wake of Eagle S on 16,
the van hits the bollard on 20, and the Golf from the game intro jumps the red tractors on the way to the motorcycle on 24.
The music starts eight bars before the first drop. Cut from the rear tyre to the wide shot on the upshift.
The front wheel lifts on beat 32. In the bunker the launch key turns by 49, and the button goes down on 50. The shot of the trophy cuts to a coffee cup on beat 96, where the song skips to
its eight-beat break. The worm surfaces on 104. The last hit trails off over the hilltop title, and a card
with the date, 5.1.2027, follows in the first card's lettering.

## Slam rough cut

`sh cinematics/trailer2/slam/render.sh` writes `cinematics/trailer2/out/trailer2-slam.mp4` (2 min 39 s, 720p, 30 fps).
The **Nya scener** subtitle track numbers 39 scenes in playback order. The same numbers and start times
are on `out/trailer2-slam.jpg`. Switch the subtitles off for the clean picture.

The opening visits eight views of the December builds, including three views of the same road. The first
wheelie still hits beat 128. Later, the tractor breaks through the bales on 192, the fishing boat jumps the
wake on 224 and the rider comes through the middle of the race on 320. The 103 € robbery leads to a police
lineup and the award leads to the party. The quarry starts rumbling on 384. The worm surfaces on 392.

`slam/cut.py` lists each shot's last beat (exclusive) and source interval in seconds. It draws the moving credits
for Bensa, Familjen and Ville. A shot's `pick` caption puts it on the review sheet and subtitle track
(`slam/picks.py`). `slam/mix.py` uses the same clock, lining up beat 128 with the drop at 66.244 seconds
in the local recording. The song runs through beat 444, dipping under the van crash at 414½. The mix uses the game's
collision bank and the bass hit from `src/audio/crashsound.js`. The bug museum plays over effects alone. The input films contribute picture only.

Run from the repository root with dependencies installed, FFmpeg with libx264, Python 3, NumPy, Pillow with
WOFF2 support and the local recording at `~/Music/Pendulum - Hold Your Colour/02. Pendulum - Slam.flac`.
Keep the recording and all renders out of Git. Make any missing inputs first.

```sh
for film in game-intro nightfall bensas-day under-the-refinery; do
  bun run preview-film --film "$film" --out "public/films/$film.mp4"
done
for shot in vagen kartan borga pressen garaget wheelie avant parkour karnan flykten buggar staden forradet \
  skorden balar sedlar valet kon ostbanan serverhallen signalen duellen fartkamera \
  historien brytning svall omkorning kuppen vittnet festen masken smallen; do
  bun run preview-film "$shot" --film trailer2-scenes --width 1280 --fps 30 \
    --out "cinematics/trailer2-scenes/out/$shot.mp4"
done
sh cinematics/trailer2/slam/render.sh
```

## The four places (being made)

A second trailer, about the places one walks into in first person: Sköldvik's refinery, Borgå simhall, the cabin on Emsalö
and the data center ([story-mode.md](../../docs/story-mode.md)). Fourteen scenes, put together place by place after a black
card with the mission's name. 2 minutes 11 seconds at 24 fps, with a synthesised sketch of the sound and no music.

```sh
bun run storyboard --film trailer2
bun run inspect pelarsalen --film trailer2 --every 0.5
bun run preview-film stugan --film trailer2
bun run render-film --film trailer2
bun cinematics/render.js --film trailer2 --still 15.5,46,75,112
```

Nothing here is the game's own model: every set is remade for the camera, only at the places it is seen from.

## The idea

Everybody has just left, or is expected. One sees what people leave behind, hardly ever the people (`ringen` and `aulan` have the night shift). Three things tie
the places together:

- **The two flares.** They take turns, as in the game (`flares()` in `film.js`). They light the ring of helmets, and in the
  cabin the same two burn across the strait. The dark between them is when something changes.
- **The glass of water**, always full, from the data center's rooms. It stands in every scene (`glassOfWater` in `art/stage.js`).
- **Something waiting for you**: a helmet with no name, a towel, a letter, a chair.

## The scenes

| Start | Scene | What happens |
| ---: | --- | --- |
| 3.50 | `glaset` | The water in the glass, from very near. A pump beats far down, the water shakes, and with every beat the glass stands in another of the four places, which shows upside down in the water. |
| 11.75 | `ringen` | Refinery. A white helmet with a blank name strip on a plinth. The camera backs away: a ring of helmets with names, candles, Pumphus 3 with its pump running. The flare goes out. When the other one lights, the night shift is standing there. |
| 23.75 | `kontrollrummet` | Refinery. A pen keeps the shift's log by itself, *In.* and *Ut.* The camera backs away to a wall of dials with the flares in the window. Both go out, and every needle passes the red. |
| 30.25 | `aulan` | Refinery. A lecture hall full of white helmets from behind. They turn round, row by row, as we come down the aisle. One seat in front is free: *Reserverad, dig*. |
| 38.75 | `pelarsalen` | Simhall. A towel, goggles, a glass. Wet footprints come over the tiles by themselves, go in at the steps, and a swimmer's wake goes off between the pillars, with no swimmer. |
| 49.75 | `spegelytan` | Simhall. On one's back under the water in Kupolen: the round light, a pair of goggles sinking past. Up, turning over, and it is another room, at night, with the moon in a window. |
| 57.00 | `strommen` | Simhall. One yellow bathing cap goes round the ring-shaped river through morning, dusk and night, in one take. |
| 65.50 | `stugan` | Emsalö. A letter in a typewriter stops in the middle of a word. The camera backs away: the coffee steams, the tape goes round, the rocking chair still rocks. The flares change over across the water. |
| 76.50 | `vinden` | Emsalö. A torch over the attic: skis, sheets, a cradle that has not quite stopped. In the mirror the light comes from the other side, and finds us. |
| 83.50 | `bryggan` | Emsalö. Dawn mist. A rowing boat comes in by itself with its oars shipped, and the lamp in the cabin goes out. |
| 92.00 | `vantrummet` | Data center. Rows of chairs with their backs to us. The light blinks, and they face us. It blinks again, and they are nearer. |
| 98.50 | `minnet` | Data center. The village rebuilt indoors by something that has only heard of it: one house three times, the same cow, a name nearly right, the moon on a trolley with a cable. |
| 105.50 | `gemet` | Data center. Low over dunes of paper clips, past the machine that makes them, to a red chair and an old computer. It writes four lines and goes off. |
| 118.00 | `hissen` | A lift. The counter falls past the lowest floor. The doors open on each of the four places in turn, then on white. |

## Not decided

- Music. The cut follows no beat yet; `film.js` is where to snap it to one.
- The length. For a cut of about 90 seconds, the scenes that stand best on their own are `glaset`, `ringen`, `kontrollrummet`,
  `pelarsalen`, `spegelytan`, `stugan`, `vantrummet`, `gemet` and `hissen`.
- Whether the missions' names stay as cards. Only the first mission can be played so far.
- The words on things are placeholders: the letter (`TEXT` in `sets/stugan.js`), the computer (`LINES` in `sets/gemet.js`), the
  shift's log, the signs and the waiting room's number.

## How it is made

- `film.js` has the cut, the cards and the flares. `main.js` renders: scene, ambient occlusion, depth of field, bloom, then the
  first trailer's grade and letterbox (`../lib/picture.js`, `../intro/gfx/post.js`). The occlusion is three.js's old `GTAOPass`, kept in `../lib/gtao/` since 0.188
  removed it.
- **Light.** Each set photographs itself from its middle and is lit by the result, two or three times over (`bounce`), so
  colour spills from walls and floor. Shadows are drawn once and kept: a set where things that throw shadows move is `live`,
  or says when to draw them again (`shadows(s)`).
- `art/skin.js`: surfaces in GLSL, in metres (wood grain, rust, cloth, tiles), so close-ups stay sharp at any size.
- `art/fire.js`: flames, steam, the night sky, and the refinery as a skyline (`plant`).
- `art/stage.js`: camera, lamps, the glass.
- `art/rays.js`: sets that are not built but followed ray by ray in one shader (`glaset`, `spegelytan`, `strommen`), because
  nearly all one sees there is seen through moving water. Built things can stand in front (goggles, the glass).
- `art/many.js`: a thing built once and stood out many times (chairs, the audience), each one free to move.
- `sets/vinden.js`: the mirror is a hole in the gable with the attic built once more behind it, the other way round.
- `sets/hissen.js` asks for pictures of other sets (`views`); `main.js` builds, lights and photographs them when the lift loads.
- `sets/pelarsalen.js` works out the pool per pixel: each ray is bent at the surface and followed to the tiles, pillars and
  steps under it, so the bottom, the lane lines and the sunlight move with every ring.
- `sets/gemet.js`: real clips near the camera, clips drawn in the ground's shader (`heap`) beyond them.
- A set returns `{ scene, middle, pose(cam, u, s), … }`. `pose` puts everything where it is `s` seconds into the shot (`u` from
  0 to 1), so any frame can be drawn on its own.
- `sound.js` follows the same clocks: footsteps, flares, letters.
