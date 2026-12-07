# Tjusterby Tycoon

A short incremental parody game (in Swedish) set in Tjusterby (Tyysteri), between Borgå (Porvoo)
and Sköldvik (Kilpilahti). Click the silage bale to sell hay, buy tractors, trucks on the E18,
buses, data centres and Östbanan trains, unlock projects, slip brown envelopes to the council for
building permits, and keep the angry locals at bay with sausage parties. Build the airport to win.
A full playthrough takes about 12–15 minutes.

The map is a 3D model-railway diorama built with three.js: Borgå with its cathedral and red shore
storehouses, the Sköldvik refinery with a flaring stack and a tanker at the pier, forests, fields,
islands, boats and gulls. Everything you buy shows up on the model: tractors working the fields,
trucks and buses on the E18 (which climbs over the railway on a bridge), data centres rising out of
the forest, Östbanan being laid track by track, trains stopping at Tjusterby C, and finally the airport
with a plane flying circuits over the board. Day turns to night and the windows light up.

On the map: drag to pan, right-drag to rotate, scroll to zoom, double-click to zoom in on a spot.
Click silage bales to sell hay, click a vehicle to follow it, and look out for golden bales.
The tool buttons reset the view, switch the day cycle off and toggle between high and fast graphics.

The places are real; every person, newspaper and envelope is invented.

## Run

```sh
bun install
bun run dev      # dev server
bun run build    # production build into dist/
bun run preview  # serve the build
bun run sim      # simulate a playthrough to check pacing (optional: clicks per second)
```

The 3D map needs WebGL; without it the game still runs from the panel.

Fonts (Rubik, Alfa Slab One) are self-hosted through `@fontsource` and bundled by Vite, so the
build makes no external requests.

## Layout

- `src/game.js` – the rules and all numbers (buildings, projects, costs); no DOM, used by the simulator
- `src/main.js` – UI: panel, clicker, news ticker, save/load, winning; loads the 3D world lazily
- `src/data.js` – map geography and labels (map units are world units: x east, y south)
- `src/world/` – the three.js diorama
  - `index.js` – renderer, lights and day cycle, camera controls, picking, the API used by `main.js`
  - `land.js` – distance fields, terrain heights, fields and site positions (no three.js)
  - `terrain.js` – terrain mesh, painted ground texture, water, board sides, plinth and table
  - `towns.js` – Borgå, Tjusterby, villages, the refinery, silage bales
  - `nature.js` – trees, rocks, boats, gulls
  - `infra.js` – roads, the E18, bridges, Östbanan, vehicle routes
  - `vehicles.js` – vehicle models and their movement (shuttles, train timetable, plane circuit)
  - `sites.js` – data centres, airport, station, depot, rink, swimming hall, protesters, parties, envelopes
  - `particles.js`, `overlay.js`, `kit.js` – smoke and dust, HTML labels and pops, modelling helpers
- `src/style.css` – styles
- `scripts/sim.js` – pacing simulator
