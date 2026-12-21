# The game's intro film as a video

Renders the game's intro film (`intro.html`: the 745's winter night drive from Hindhår to the farm at Storkärr, its
engine seizing in the drive) to a video, from the same code: the film's small map built for capture
(`src/film/world.js createFilmWorld` with `capture`: WebGL, one pixel a pixel, drawn one frame at a time), the picture
from `src/film/scene.js` and the sound from `src/film/soundtrack.js`, rendered offline on the film's clock. The title
cards and the fade up from black are the page's, not in the video.

`intro.html` still plays the film live. Once the film is final it is to play this video instead, so that no map has to
load for it (issue #421).

```sh
bun run render-film --film drive745                       # 1920 × 1080, 30 fps -> cinematics/drive745/out/drive745.mp4 (CRF 14)
bun run render-film --film drive745 --gl swiftshader      # without a GPU (slow: several seconds a frame at 1080p)
ffmpeg -i cinematics/drive745/out/drive745.mp4 -c:v libx264 -preset slow -crf 23 -tune film -pix_fmt yuv420p \
  -c:a aac -b:a 160k -movflags +faststart public/intro/intro745.mp4
```

The ffmpeg step makes a copy small enough for the repository. `bun run storyboard --film
drive745` and `bun cinematics/render.js --film drive745 --still 3,15,36 --w 640 --h 360` are for checking shots.

Each frame is drawn once the ground and the trees round the camera are all built (the world's `waiting`); the frames in
between are updated but not drawn. `film.js` holds the film's length and shots, which follow `src/film/route.js`
(`tests/film.test.js` checks they still match).
