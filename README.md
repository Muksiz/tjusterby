# Tjusterby Tycoon

A short incremental parody game (in Swedish) set in Tjusterby (Tyysteri), between Borgå (Porvoo)
and Sköldvik (Kilpilahti). Click the silage bale to sell hay, buy tractors, trucks on the E18,
buses, data centres and Östbanan trains, unlock projects, slip brown envelopes to the council for
building permits, and keep the angry locals at bay with sausage parties. Build the airport to win.
A full playthrough takes about 12–15 minutes.

The places are real; every person, newspaper and envelope is invented.

## Run

```sh
bun install
bun run dev      # dev server
bun run build    # production build into dist/
bun run preview  # serve the build
bun run sim      # simulate a playthrough to check pacing (optional: clicks per second)
```

Fonts (Rubik, Alfa Slab One) are self-hosted through `@fontsource` and bundled by Vite, so the
build makes no external requests.

## Layout

- `src/game.js` – the rules and all numbers (buildings, projects, costs); no DOM, used by the simulator
- `src/main.js` – UI: panel, clicker, news ticker, save/load, winning
- `src/map.js` – illustrated SVG map, buildings, moving vehicles
- `src/data.js` – map geography and labels
- `src/style.css` – styles
- `scripts/sim.js` – pacing simulator
