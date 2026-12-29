# Tjusterby Tycoon opening credits

The 745 slides past Tjusterby's sign on a winter night. The picture fades to black before the first note
of *Separate Ways (Worlds Apart)* and **Gupi Games Presenterar**. The cut runs 127 seconds at 30 fps.

## Edit

- `opening.js` runs the turn on the saved winter map. See [the route notes](../../docs/architecture/films.md)
  before changing it. The scene fades out by 8.76 seconds. Its diesel trails under the first card.
- `film/edit.js` maps cue times in the recording to film time. `film.js` supplies the shot ranges and storyboard.
  The music runs continuously from the studio card past the first chorus through the closing title. The council stamp
  lands at 83.7 s.
- `film/e18.js` stages the Supra on a snowy Finnish right-hand-traffic stretch of the E18, with two lanes per
  carriageway separated by a wide snowy median, oncoming traffic further away on the left, and a roadside `E18` sign
  on the right verge facing approaching drivers. `main.js` blends six exposures over half a frame for both angles and
  adds a fading 15 Hz exposure for the highlights.
- `film/claude.js` puts the Claude Code mascot inside a closed saloon climbing a steepening exponential hill before
  `optics.js` dissolves the hill and car into a drawn dot rocketing up an exponential curve.
- `film/optics.js` draws the studio card (*Gupi Games Presenterar*) and credits (*Jani · Berättelse*, *Edvin · Fordon*,
  *Jerry · Trafik*, *Erik · Karta*, *Claude · Ett spel av*, *GPT · Film*, *Gemini · Kod* with a quick multicolor
  *Googol* fade, plus *Musik · Journey*). Portrait credits open with a diagonal neon live-to-silhouette wipe, subtle
  scrolling Nordic diamond lattice inside the cutout, and neon-bloomed script labels. Moving cutouts include a coupled
  two-car TR Sm3 Pendolino train on catenary sleeper track over the Näste convoy, a Finnish traffic signal over highway
  flow, a folded map over the 3D Tjusterby diorama, a twin-reel 35 mm movie camera over the cosmic abyss, Lager 5 over
  the refinery, and a vinyl record for the music. `optics.js` also composites the `phoneNeon` double-exposure transition
  (live phone-lit figure into Kreppelby/Snigel/Radio Gupi neon silhouette) and the closing neon-rimmed `Tjusterby Tycoon`
  title reveal filling with a northern-lights and spruce-treeline gradient. Bensa and Ville appear uncredited.
- `film/reel.js` switches sets on the cut: trailer sets (`googol`, `diorama`, `rush`, `eagle`, `styrelse`, `elk`,
  seasons, town), Trailer 2 sets (`stugan`, `ringen`), `film/cast.js` (Bensa from *Bensas dag*, and the award ceremony
  and subterranean abyss from *Under raffinaderiet*), `film/spectacle.js` (Box Schakt tipping IFK dump truck and the
  Hindhår International airliner takeoff to Tel Aviv), `film/scenes_road.js` (IFK winter snowplough & salter in a
  blizzard, Kungsporten Biltema dawn pit stop, Hax gravel road axle snap, and Snigel midnight refuel with ticking fuel
  prices), `film/scenes_world.js` (Albert's Hästholmen nuclear sabotage with DV12 freight train, the player's house at
  dawn, and the submerged Supra at the bottom of Borgå å), `film/scenes_gta.js` (crimson sun behind Sköldvik refinery &
  E18 overpass, banked prop-plane cockpit flyby over Valkom/Sköldvik Tinkercad harbour cranes, and a sunlit Finnish
  skerries lighthouse), and `film/scenes_gta2.js` (Bensa on a dusk cottage porch, Borgå riverfront jetty briefcase
  handshake, 1980s living room sofa banter, phone-lit dark room for the neon double exposure, and the golden-hour
  *Kervo Fängelse* yard cut right after *Årets företagare*).
- In `film/family.js` the cult leader solemnly offers the 103 € note with both gloved hands (no grabbing hand), paying
  for four tractors in `film/council.js`. Ville passes the tankers and the 745 jumps the blockade on a divided two-lane
  Finnish motorway in `film/projects.js`.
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
