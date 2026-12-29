# Tjusterby Tycoon opening credits

The 745 slides past Tjusterby's sign on a winter night. The picture fades to black before the first note
of *Separate Ways (Worlds Apart)* and **Gupi Games Presenterar**. The cut runs 127 seconds at 30 fps.

## Edit

- `opening.js` runs the turn on the saved winter map. See [the route notes](../../docs/architecture/films.md)
  before changing it. The scene fades out by 8.76 seconds. Its diesel trails under the first card.
- `film/edit.js` maps cue times in the recording to film time. `film.js` supplies the shot ranges and storyboard.
  The music runs continuously from the studio card past the first chorus through the closing title.
- `film/e18.js` stages the Supra on a snowy Finnish right-hand-traffic stretch of the E18, with two lanes per
  carriageway separated by a wide snowy median, oncoming traffic further away on the left, and a roadside `E18` sign
  on the right verge facing approaching drivers. `main.js` blends six exposures over half a frame for both angles and
  adds a fading 15 Hz exposure for the highlights.
- `film/claude.js` puts the Claude Code mascot inside a closed saloon climbing a steepening exponential hill before
  `optics.js` dissolves the hill and car into a drawn dot rocketing up an exponential curve. The flat approach blends
  into the exponential over eight metres. The heights under the two axles set the pitch and height of the car.
  The side-on camera and the dot share the same screen coordinates during the dissolve. Horizontal speed stays
  constant as the curve steepens until the cut to Googol.
- Cars facing +X have the driver and wheel on the left (−Z). The Googol approach has a general danger sign
  on the right shoulder (+Z) in `../trailer/dressing/land.js`.
- `film/optics.js` draws the studio card (*Gupi Games Presenterar*) and credits (*Jani · Berättelse*, *Edvin · Fordon*,
  *Jerry · Trafik*, *Erik · Karta*, *Claude · Ett spel av*, *GPT · Film*, *Gemini · Kod* with a quick multicolor
  *Googol* fade, plus *Musik · Journey*). Portrait credits open with a diagonal neon live-to-silhouette wipe, subtle
  scrolling Nordic diamond lattice inside the cutout, and neon-bloomed script labels. Moving cutouts include a coupled
  two-car TR Sm3 Pendolino train on catenary sleeper track over the Näste convoy, a Finnish traffic signal over highway
  flow, a folded map over the 3D Tjusterby diorama, a twin-reel 35 mm movie camera over the cosmic abyss, Lager 5 over
  the refinery, and a vinyl record for the music. `optics.js` also composites the `phoneNeon` double-exposure transition
  (live phone-lit figure into Kreppelby/Snigel/Radio Gupi neon silhouette) and the closing neon-rimmed `Tjusterby Tycoon`
  title reveal filling with a northern-lights and spruce-treeline gradient. Bensa and Ville appear uncredited.
- `film/reel.js` switches sets on each cut. The summer trailer supplies the Googol exterior, homestead, seasons,
  diorama, station, Eagle S, fish ladder, sailboat, boardroom, feast and traffic. Trailer 2 supplies
  the ring of helmets, auditorium, boat at dawn and cabin. Its sets can play a selected time range
  so the boat arrives before the jetty deal. Bensa at the console cuts straight to the family’s offer.
- `film/cast.js` brings back Bensa from *Bensas dag* and the abyss and award ceremony from *Under raffinaderiet*.
  In `film/council.js` and `film/family.js` the cult leader offers the 103 € note with both gloved hands. The family
  meets again over dinner, followed by the night shift turning to face the empty seat before *Årets företagare*.
- In `film/projects.js` two Volvos race through the Googol server hall, Ville passes the tankers and the 745 jumps
  the blockade on the divided motorway. `film/scenes_road.js` adds the winter snowplough, the wheel coming off at
  Hax and the midnight refuel at Snigel. `film/scenes_world.js` adds the house at dawn and the submerged Supra.
  `film/scenes_gta.js` stages the Sköldvik sunset, harbour flyby and lighthouse. `film/scenes_gta2.js` stages the
  jetty deal, phone call and Kervo prison yard. `film/spectacle.js` adds the takeoff at Hindhår International.
- `film/mix.js` and `film/vehiclesound.js` mix the winter diesel, the local Journey recording (or `film/negative.mp3`),
  and subtle background engine audio reused from `public/audio/` (Supra exterior bank with shift pops, Volvo D24 van/truck
  diesel, BMW M5 V8) plus synthesised hatch, train, twin-prop and jet takeoff cues.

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
