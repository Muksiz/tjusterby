# Tjusterby Tycoon opening credits

The 745 slides past Tjusterby's sign on a winter night. The picture fades to black before the first note
of *Separate Ways (Worlds Apart)* and **Gupi Games Presents**. The cut runs 114 seconds at 30 fps.

## Edit

- `opening.js` runs the turn on the saved winter map. See [the route notes](../../docs/architecture/films.md)
  before changing it. The scene fades out by 8.76 seconds. Its diesel trails under the first card.
- `film/edit.js` maps cue times in the recording to film time. `film.js` supplies the shot ranges and storyboard.
  The music runs continuously from the studio card through the first chorus. The council stamp lands at 83.7 s.
- `film/e18.js` stages the Supra on a snowy stretch of the E18 between Borgå and Lovisa. The first camera runs
  alongside the car, the second looks back from ahead. `main.js` blends six exposures over half a frame for both
  angles and adds a fading 15 Hz exposure for the highlights.
- `film/optics.js` draws the credits. Claude rides with the 745, GPT looks down the stairwell and Gemini gets the
  two cars in the data centre. The moving silhouettes include Edvin's van, Jerry's hill, Jani's warehouse, Bensa,
  a map for OpenStreetMap contributors and a record for the music.
- `film/reel.js` changes sets on the cut. For Googol, the drive through four seasons and the other shots from the
  trailer, it uses the trailer's `sequence` including the sky, scenery, animals and their animation.
- `film/cast.js` uses Bensa's basket and control room from *Bensas dag* and the prize ceremony from *Under raffinaderiet*.
  In `film/family.js` the leader hands the player the note that pays for four tractors in `film/council.js`.
  Ville passes the tankers and the 745 jumps the blockade from a curved steel ramp in `film/projects.js`.
- `film/mix.js` mixes the diesel and song offline at 48 kHz. The renderer looks for
  `~/Music/Journey - Frontiers/01. Journey - Separate Ways (Worlds Apart).flac`. Use `--song` for another
  path to the same recording. Without it, the bundled instrumental `film/negative.mp3` fills the music cue.
  The local recording and finished video stay out of git.

## Review and render

Check the whole edit or a single shot first.

```sh
bun run storyboard --film game-intro
bun run preview-film edvin --film game-intro
bun cinematics/render.js --film game-intro --still 8,10,13,15.6,22,32,41,51,65,72,89,92.6,98,104,109,112 --w 640 --h 360
```

For a 720p working copy that the game plays at startup, run:

```sh
bun run preview-film --film game-intro --out public/films/game-intro.mp4
```

For production, `bun cinematics/render.js --film game-intro` renders the 1080p master into `out/` and makes the
delivery copy in `public/films/`. Both stay out of git. [The production build](../README.md#films-and-production)
includes this step in `bun run films`. Rendering the winter world is slow without a GPU. The game plays the finished
video while loading the house. Esc skips the film, and a missing video goes straight to the house.
