# I den här byn (a sketch)

A vertical short, 9:16 and 15.5 seconds, for the start of [trailer 2](../trailer2/README.md): an "In This Town" video about Tjusterby,
made by GEM-1, who has only heard of the place. It is filmed in trailer 2's `minnet` and is not cut into the trailer yet.

> I den här byn är alla lyckliga. Alla har sex, sju fingrar. Alla har ett eget datacenter. Till och med kon.
> Alla går ut och festar. Alla utom jag. Jag tränar. HUSS! HUSS! HUSS! … På dig.

It ends there. Under the picture runs a game, as under all such videos: the cow in three lanes between the data centers. When it hits
one, game, stickers and music are gone, and the village looks at us. GEM-1 misspells its first yellow word and corrects it.

```sh
bun cinematics/in-this-town/mix.js     # the sound, into out/mix.wav
bun cinematics/render.js --film in-this-town --w 720 --h 1280 --song cinematics/in-this-town/out/mix.wav
```

- `film.js`: the cut, the lines, the captions, the stickers and the breaths. `people.js`: the villagers and GEM-1. `main.js`: the shots.
  `course.js`: where everything is in the game. `runner.js`: the game. `mix.js`: the sound.
- **The sound is a placeholder**, in `out/` and never in git. The voice (`out/voice/`, named as in `LINES`) is Piper's
  `sv_SE-nst-medium`, pitched up: `asetrate=48000*1.42,aresample=48000,atempo=0.83`.
  The effects (`out/sfx/`) are taken from YouTube and **not cleared for publishing**: huss `nsVwZdUKEvQ`, funk `8yKohRBJGJk`, boom
  `Oc7Cin_87H4`, whoosh `1c1sd7s85fA`, moo `eGwnsdRzDv8`, scratch `gNHooTszyW4`, pop `sFVqJL5B9bE`, riser `Am4wYTiHHx8`,
  pipe `iDLmYZ5HqgM`, airhorn `UaUa_0qPPgc`, bong `umqA5IMx_2I`, ding `4Gk_ROalMXQ`, laser `yKtGpj7YHNk`, coin `mQSmVZU5EL4`,
  six-seven `fsSt3NHYLu4`.
- `bun run storyboard` and the other review commands draw 16:9 only: use `--still 1.5,7.5 --w 540 --h 960`.
