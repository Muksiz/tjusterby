# The game's intro film as a video

Renders the film the game starts with (`src/story/intro.js`: the 745 sliding through the turn at Tjusterby's sign on a winter night) to
the video the page plays, `public/intro/intro745.mp4`: the film's small map (`map/`, baked by `bun scripts/intromap.js`)
built for capture (`cinematics/drive745/film/world.js createFilmWorld` with `capture`: WebGL, one pixel a pixel, drawn one frame at a
time), the picture from `cinematics/drive745/film/scene.js` and the sound from `cinematics/drive745/film/soundtrack.js`, rendered offline on the film's
clock. The fades, the black and the two title cards (`cinematics/drive745/film/titles.js titleFrame`) are all in the video.

To tweak the film, look at it with `bun run storyboard --film drive745` or `bun run preview-film --film drive745`. Then render it again, on a computer with a GPU:

```sh
bun cinematics/render.js --film drive745
```

It renders 2560 × 1440 at 60 frames a second to `cinematics/drive745/out/drive745.mp4` (CRF 14, git-ignored) and from that
makes the copy the game ships, `public/intro/intro745.mp4` (at most some 12 Mbit/s). Neither is kept in git: it is rendered for
production (`bun run films`, [Films and production](../README.md#films-and-production)). It needs a GPU to be
quick; without one (`--gl swiftshader`) a frame takes several seconds.

`bun run storyboard --film drive745` and `bun cinematics/render.js --film drive745 --still 1,4,7 --w 640 --h 360` are
for checking shots.

Each frame is drawn once the ground and the trees round the camera are all built (the world's `waiting`); the frames in
between are updated but not drawn. `film.js` holds the film's length and shots, which follow `cinematics/drive745/film/route.js`
(`tests/film.test.js` checks they still match).
