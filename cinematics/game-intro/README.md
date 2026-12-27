# The game's intro film as a video

Renders the film the game starts with (`src/story/intro.js`: the 745 sliding through the turn at Tjusterby's sign on a winter night) to
the video the page plays, `public/films/game-intro.mp4`: the film's small map (`map/`, baked by `bun scripts/intromap.js`)
built for capture (`cinematics/game-intro/film/world.js createFilmWorld` with `capture`: WebGL, one pixel a pixel, drawn one frame at a
time), the picture from `cinematics/game-intro/film/scene.js` and the sound from `cinematics/game-intro/film/soundtrack.js`, rendered offline on the film's
clock. The fades, the black and the two title cards (`cinematics/game-intro/film/titles.js titleFrame`) are all in the video.

To tweak the film, look at it with `bun run storyboard --film game-intro` or `bun run preview-film --film game-intro`. Then render it again, on a computer with a GPU:

```sh
bun cinematics/render.js --film game-intro
```

It renders 1920 × 1080 at 30 frames a second to `cinematics/game-intro/out/game-intro.mp4` (CRF 14, git-ignored) and from that
makes the copy the game ships, `public/films/game-intro.mp4` (at most some 12 Mbit/s). Neither is kept in git: it is rendered for
production (`bun run films`, [Films and production](../README.md#films-and-production)). It needs a GPU to be
quick; without one (`--gl swiftshader`) a frame takes several seconds.

`bun run storyboard --film game-intro` and `bun cinematics/render.js --film game-intro --still 1,4,7 --w 640 --h 360` are
for checking shots.

Each frame is drawn once the ground and the trees round the camera are all built (the world's `waiting`); the frames in
between are updated but not drawn. `film.js` holds the film's length and shots, which follow `cinematics/game-intro/film/route.js`
(`tests/film.test.js` checks they still match).
