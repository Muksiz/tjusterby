# Through the sign

The game opens with a 62.5-second film at 30 fps. The 745 slides past Tjusterby's sign on a winter night. The camera goes
through the sign and the car lands on a strip of film. Four snapshots from Sköldvik lead into the Tycoon game, from a
small donation through the council vote and the E18 blockade to two possible futures. The sign comes back with the title.

## Edit

- `film/edit.js` lists each cut in seconds. Its times drive the storyboard, cameras, shutter and other sound cues.
  `film.js` supplies the renderer with the duration, shot ranges, storyboard beats, fade and delivery path.
- `opening.js` builds the winter map in `film/world.js` and runs the turn in `film/scene.js`. It waits for the trees
  and ground around the camera before each exposure. `map/` is the saved slice of the old map used by this drive.
  See [the route notes](../../docs/architecture/films.md) before changing it.
- `main.js` composites the sign over the turn from 7.4 s. At 8.5 s the winter world stops drawing. `film/optics.js`
  draws the credits and sign, cuts two new illustrated sheets in `prints/` into four exposures and winds them past the lens.
- `film/reel.js` keeps one three.js set at a time for the rest of the film. `motorway.js` runs the car along the negative,
  `council.js` stages the gift and the vote, and `projects.js` animates the lorries, blockade, flood, radio mast, Östbanan
  and Googol. They share models with the game and the summer trailer. Each shot takes its pose from the clock.
- `film/mix.js` mixes the diesel from `film/soundtrack.js`, an original instrumental made with Sound
  (`film/negative.mp3`) and synthesised effects in an offline 48 kHz stereo mix. No separate song file is needed.

## Review and render

Check the whole edit or a single shot first. For example, to see the transition, the jump and the last sign:

```sh
bun run storyboard --film game-intro
bun run preview-film jump --film game-intro
bun cinematics/render.js --film game-intro --still 7.5,8,36,59 --w 640 --h 360
```

For a 720p working copy that the game plays at startup, run:

```sh
bun run preview-film --film game-intro --out public/films/game-intro.mp4
```

For production, `bun cinematics/render.js --film game-intro` renders the 1080p master into `out/` and makes the
delivery copy in `public/films/`. Both stay out of git. [The production build](../README.md#films-and-production)
includes this step in `bun run films`. Rendering the winter world is slow without a GPU. The game plays the finished
video while loading the house. Esc skips the film, and a missing video goes straight to the house.
