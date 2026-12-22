# The game's intro film as a video

Renders the game's intro film (`intro.html`: the 745 sliding through the turn at Tjusterby's sign on a winter night) to
the video the page plays, `public/intro/intro745.mp4`: the film's small map (`map/`, baked by `bun scripts/intromap.js`)
built for capture (`src/film/world.js createFilmWorld` with `capture`: WebGL, one pixel a pixel, drawn one frame at a
time), the picture from `src/film/scene.js` and the sound from `src/film/soundtrack.js`, rendered offline on the film's
clock. The fades from and to black and the black at the end are in the video; the title cards are the page's.

To tweak the film, `bun run dev` and open `/intro.html?live`: it plays live (`src/film/live.js`). Then render it again:

```sh
# 1920 × 1080 at 60 frames a second, high quality (CRF 14) -> cinematics/drive745/out/drive745.mp4
# (without a GPU add --gl swiftshader: about 3.5 s a frame on two cores, 35 minutes in all)
bun cinematics/render.js --film drive745 --w 1920 --h 1080 --fps 60
# the copy the game ships
ffmpeg -i cinematics/drive745/out/drive745.mp4 -c:v libx264 -preset slow -crf 23 -tune film -pix_fmt yuv420p \
  -c:a aac -b:a 160k -movflags +faststart public/intro/intro745.mp4
```

`bun run storyboard --film drive745` and `bun cinematics/render.js --film drive745 --still 1,4,7 --w 640 --h 360` are
for checking shots.

Each frame is drawn once the ground and the trees round the camera are all built (the world's `waiting`); the frames in
between are updated but not drawn. `film.js` holds the film's length and shots, which follow `src/film/route.js`
(`tests/film.test.js` checks they still match).
