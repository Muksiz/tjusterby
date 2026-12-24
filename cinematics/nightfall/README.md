# The film in which night falls

48.5 seconds in the story's first mission ([story-mode.md](../../docs/story-mode.md)): up from the player's car by the hole in the
refinery's fence, where the men smoke, round the refinery and Eagle S as the sun goes down, a fox curling up to sleep in the
forest, round Tjusterby under turning stars, and down to the car again, the men gone. `src/story/nightfall.js` plays it from
`public/story/nightfall.mp4`, once in a game.

It is the game's own map (`src/world/index.js`), its frames made one at a time on the film's clock, so what changes there or by the
hole (`src/story/outside.js` `atHole`) is in the film the next time it is rendered.

- `plan.js`: the cameras, the hour, the fades and the fox at any time in it
- `main.js`: the world, and a frame of it
- `sound.js`: the game's soundscape as the film's camera hears it
- `fox.js`: the fox

It is 1920 × 1080 at 30 frames a second, as the intro. On a computer with a GPU, with the intro or by itself:

```sh
bun run films
bun cinematics/render.js --film nightfall
```

To look at it first: `bun run storyboard --film nightfall`, or `bun cinematics/render.js --film nightfall --still 2,14,30,40 --w 960 --h 540`
(also with `--gl swiftshader`, without a GPU: under a minute for a few pictures).
