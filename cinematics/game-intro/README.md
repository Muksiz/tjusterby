# Tjusterby Tycoon opening credits

The 745 slides past Tjusterby's sign on a winter night. The picture fades to black before the first note
of *Separate Ways (Worlds Apart)* and **Gupi Games Presents**. The cut runs 68.6 seconds at 30 fps.

## Edit

- `opening.js` runs the turn on the saved winter map. See [the route notes](../../docs/architecture/films.md)
  before changing it. The scene fades out by 8.76 seconds. Its diesel trails under the first card.
- `film/edit.js` maps cue times in the recording to film time. `film.js` supplies the shot ranges and storyboard.
  The vote lands on the cut from the opening instrumental into the chorus.
- `film/e18.js` stages the game’s Supra on a stylised night stretch of the E18. The first camera runs alongside
  the car, the second looks back from ahead. `main.js` blends six exposures over half a frame for both angles.
- `main.js` composites the frames. `film/optics.js` credits Claude, GPT and Gemini over the 745 and exposes moving
  footage inside the Näste van (Edvin), the Radio Gupi hill (Jerry) and Lager 5 (Jani).
- `film/reel.js` keeps one three.js set at a time. `film/cast.js` uses the trailer's drive past Googol, Bensa's
  mission rig and the prize ceremony from *Under raffinaderiet*. Ville passes the tankers in `film/projects.js`.
- `film/mix.js` mixes the diesel and song offline at 48 kHz. The renderer looks for
  `~/Music/Journey - Frontiers/01. Journey - Separate Ways (Worlds Apart).flac`. Use `--song` for another
  path to the same recording. Without it, the bundled instrumental `film/negative.mp3` fills the music cue.
  The local recording and finished video stay out of git.

## Review and render

Check the whole edit or a single shot first.

```sh
bun run storyboard --film game-intro
bun run preview-film edvin --film game-intro
bun cinematics/render.js --film game-intro --still 8,10,13,15.6,22,32,42,44,52,59,66 --w 640 --h 360
```

For a 720p working copy that the game plays at startup, run:

```sh
bun run preview-film --film game-intro --out public/films/game-intro.mp4
```

For production, `bun cinematics/render.js --film game-intro` renders the 1080p master into `out/` and makes the
delivery copy in `public/films/`. Both stay out of git. [The production build](../README.md#films-and-production)
includes this step in `bun run films`. Rendering the winter world is slow without a GPU. The game plays the finished
video while loading the house. Esc skips the film, and a missing video goes straight to the house.
