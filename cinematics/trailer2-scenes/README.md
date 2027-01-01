# Trailer 2: a pool of scenes

Scenes to cut trailer 2 from. Each stands on its own: no song, no order, no motif. The film plays them one after another only
so that the review commands work. The earlier cut in `../trailer2/` is separate.

- `vagen` (12 s): the drive from the first 2D map to today, past pictures of the game at each stage. The land and the car
  go from card to simple model to film. `history/` holds the old pictures, taken by running the commits of those days.
- `staden` (8 s): a tower for each day of work, a lit window for each commit (to 1.1.2027; the numbers are `DAYS` in the set).
- `kartan` (8 s): the game's real roads draw themselves from Tjusterby, then land, woods and houses rise.

Planned, not built: `buggar` (real bugs on parade), `forradet` (a store of removed features), `wheelie` (S1000RR), `avant`
(sideways on snow), `garaget` (all vehicles), `parkour` (simhall), `karnan` (GEM-1's board game), `flykten` (the boat from
Emsalö), `borga` (Old Borgå from the river), `pressen` (Borgåbladet's press).

A new scene: a set in `sets/`, a row in `film.js` and an import in `main.js`, which explains what a set returns. Scenes drawn by
the game's own renderer go in `guests` there.

    bun run preview-film vagen --film trailer2-scenes
    bun run storyboard --film trailer2-scenes
