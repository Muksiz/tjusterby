# Tjusterby Tycoon

A parody tycoon game set in Tjusterby (Tyysteri), between Borgå (Porvoo) and Sköldvik (Kilpilahti).
Build Östbanan, an international airport and three data centres before the April 2029 municipal
election, by slipping brown envelopes to the planning council while keeping local anger and
suspicion below 100%.

The places are real; every politician, newspaper and envelope is invented.

## Run

```sh
bun install
bun run dev      # dev server
bun run build    # production build into dist/
bun run preview  # serve the build
```

Fonts (Rubik, Alfa Slab One) are self-hosted through `@fontsource` and bundled by Vite, so the
build makes no external requests.

## Layout

- `index.html` – page shell
- `src/data.js` – map geography, projects, politicians, actions and newspaper events
- `src/map.js` – illustrated SVG map, site sprites, train and plane animation
- `src/main.js` – game state, turn logic, UI panels and modals
- `src/style.css` – styles
