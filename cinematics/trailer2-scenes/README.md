# Trailer 2: a pool of scenes

Scenes to cut trailer 2 from. Each stands on its own: no song, no order, no motif. The film plays them one after another only
so that the review commands work. The earlier cut in `../trailer2/` is separate.

The road here:

- `vagen` (12 s): the drive from the first 2D map to today, past pictures of the game at each stage. The land and the car
  go from card to simple model to film. `history/` holds the old pictures, taken by running the commits of those days.
- `historien` (12 s) shows full screens from six archived builds at 1280 × 720. The names in `history/` match
  the Git revisions. The newspaper is from `11de9c51`, the full-screen map from `72185a69`, the village, walk
  and blue coupé from `c22660dc` and the cockpit from `e2317de9`. The road views start at `enterWalk(941,529)`.
  The home is from `0925d1b9` and the pool from the bath review in `419be752`.
- `staden` (8 s): a tower for each day of work, a lit window for each commit (to 1.1.2027; the numbers are `DAYS` in the set).
- `kartan` (8 s): the game's real roads draw themselves from Tjusterby, then land, woods and houses rise.

- `buggar` (7.5 s): a museum of real bugs: wheels across the car, a mirrored sign with a tree through it, the guest in the
  sausage table, the sign that hung in the air. The dates are those of the commits that put them right.
- `forradet` (7 s): an endless store of what has been removed, and a golden bale that still shines.

The game:

- `wheelie` (5 s): the S1000RR on one wheel on the E18 at sunset.
- `avant` (5.5 s): the Avant sideways in new snow.
- `garaget` (7.5 s): everything one can drive, lit one after another, then all of it.
- `borga` (7 s): Old Borgå from the river, the houses where the game has them, with M/S J.L. Runeberg.
- `pressen` (6 s): Borgåbladet goes to press with the game's own headlines.

Drawn by the game's own renderer, in its own places (`guests` in `main.js`, `guest.js`):

- `parkour` (7.5 s): a real run through three rooms of the simhall: the game's physics, steered by a few lines of code.
- `karnan` (7 s): GEM-1's board game: the throw, the walk, and the core under the tile.
- `flykten` (7.5 s): out from Emsalö by boat at night, with the Family on the jetty.

For the [extended Slam cut](../trailer2/README.md#slam-rough-cut), four beats per 1.5 seconds of source footage.
The edit plays these moves at 174 bpm.

- `sets/aker.js` has the tractors in formation (`skorden`), a pyramid of bales (`balar`), the cow (`kon`) and
  the first train to Lovisa (`ostbanan`). The tractor returns to scatter the bales in `brytning`.
- `sets/valet.js` has the multiplying donation (`sedlar`, using the intro's banknote), the two launch keys and buttons
  (`valet`, cut in half for the two routes) and a half roll through the racks (`serverhallen`).
- `sets/racet.js` has the race on the E18, on the road of `sets/wheelie.js`: the traffic light (`signalen`), the M5 and
  Supra (`duellen`) and the police's speed camera (`fartkamera`), whose picture is the road drawn once more from its box.
  The bike passes both cars in `omkorning`.
- `sets/svall.js` launches the player's fishing boat over the wake of Eagle S.
- `sets/kuppen.js` covers the heist (`kuppen`), the lineup (`vittnet`) and the Radio Gupi party (`festen`).
- `sets/masken.js` stages the chase in the gravel pit (`masken`) and the collision (`smallen`). It borrows
  the mill from the game intro, the Näste van and the game's own damage model.

The [short teaser](../trailer2/README.md#slam-teaser) tracks the rear tyre under the E18 bridge in
`bakhjul` (`sets/wheelie.js`). In `fikat` (`sets/teaser.js`), two tremors cross the coffee at Box Schakt
before the worm surfaces. The dashboard close-up `varv` remains in the pool as an alternate.

A new scene: a set in `sets/`, a row in `film.js` and an import in `main.js`, which explains what a set returns. What several
scenes use is in `art.js`, and the S1000RR's rider in `rider.js`: the first trailer's driver, who passes the data centre there, in Crocs. `finebike.js` builds
the films' own S1000RR, traced from photos of the 2023 model, on the joints of the game's bike; both use the round shapes in
`shapes.js`. `road.js` is the E18's asphalt close up. Set a shot's last number in `film.js` above 1 for motion blur, where it moves fast.

    bun run preview-film vagen --film trailer2-scenes
    bun run storyboard --film trailer2-scenes
