# PORT_TEMP.md — What the New Map (`src/simple/`) Does Not Yet Have Compared to the Old Map (`src/world/`)

Comparison between the old diorama board (`src/world/`, `?map=gammal`) and the new 1:6 simplified real map (`src/simple/`, default).

---

## 1. Water, Sea Ice & Seasonal Effects

- [ ] **Custom water shader (sea & inland water)** — `src/world/terrain.js:141-262` vs `src/simple/terrain.js:236-241`, `src/simple/water.js`
  - `simple` uses a plain transparent `MeshStandardMaterial` (`0x2c86a0`) for both the sea plane and inland water sheets.
  - Missing: procedural tileable normal map with dual-layer scrolling ripples, vertex-matched depth map (`depthMap` + `refreshDepth` when Hammars floods), depth-based turquoise-to-deep-blue coloring, animated shoreline foam, and Fresnel sky reflection (`waterSky`).
- [ ] **Winter sea & lake freezing (`uIce`)** — `src/world/winter.js:193` vs `src/simple/terrain.js:238`
  - `buildWinter()` sets `water.material.userData.noSnow = true` and only freezes water via `water.material.userData.uIce`. Because `simple`'s plain water material has no `uIce` shader uniform, the sea and lakes remain unfrozen blue in winter (even while boats hide, snow falls, and the tanker draws an ice lane). Applies to both main and Lovisa boards.
- [ ] **Snäckviken perpetual winter Easter egg** — `src/world/winter.js:9-35, 107-163` vs `src/simple/index.js:436-437`
  - Explicitly disabled on `simple` (`spot: false`, `snowSpot(false)`). On the old map, Snäckviken bay stays permanently snowy/icy with its own sea-ice disc and falling snow column regardless of season (until GEM-1 stage >= 4).

---

## 2. Landmarks, Buildings & Nature

- [ ] **Tjusterby Manor** — `src/world/towns.js:134-139` (`src/assets/buildings/manor.js`) vs `src/simple/places.js`
  - `buildPlaces()` only places Borgå Cathedral and Kungsporten stores. `SITES.manor` is referenced by police cars and bribe envelopes (`kuvert`), but the manor building itself is not placed.
- [ ] **Shore & woodland boulders** — `src/world/nature.js:175-193` vs `src/simple/nature.js`
  - The old map scatters ~260 instanced coastal and forest boulders; `simple` has none.
- [ ] **Borgå Old Town red riverfront storehouses (*strandbodar*)** — `src/world/towns.js:286` vs `src/simple/nature.js`
  - Hand-placed row of red storehouses along Borgå å on the old map; on `simple`, Old Town buildings come solely from generic OSM footprints in `houses.json`.

---

## 3. Roads, Dynamic Road State & Railway

- [ ] **Road signs (E18 shields & place signs)** — `src/world/infra.js:361-375` vs `src/simple/roads.js`
  - Green E18 highway shields and blue place-name signs (`L.signs`) are not built on `simple`.
- [ ] **Dynamic Haxvägen paving (`infra.pave`) & gravel potholes (`haxBump`)** — `src/world/index.js:518` vs `src/simple/index.js:285`
  - `infra.pave()` is a no-op on `simple`. Purchasing `p_haxvag` updates `vehicles.hax.pave(G.haxPaved)`, but does not visually repave Haxvägen from gravel (`grus`) to asphalt (`vag`) or stop background car rattling/potholes.
- [ ] **Dynamic road cutting with cones & barriers (`infra.cutRoad`)** — `src/world/index.js:549, 565` vs `src/simple/index.js:285`
  - `infra.cutRoad()` is a no-op on `simple`:
    - When airport earthworks start (`airLevel >= 1`), Borgnäsvägen is not dynamically cut with cones & red/white barriers (plot roads are removed up front at load time by `clearPlot`).
    - When Hammars floods (`G.flood`), the road into Hammars is neither cut off with cones & barriers nor sunk below sea level (`buildFlood` receives `sunk: null` at `src/simple/index.js:318`).
- [ ] **Dynamic Biltema road reveal (`infra.showRoad`)** — `src/world/index.js:551` vs `src/simple/index.js:285`
  - `infra.showRoad()` is a no-op on `simple`; Biltema's access road is not hidden before Biltema is built.
- [ ] **Östbanan underground tunnel (Tjusterby C → Gammelbacka)** — `src/world/land.js:299, 576-595`, `src/world/infra.js:727-935` vs `src/simple/rail.js`
  - On the old map, Östbanan runs through a tunnel with concrete retaining-wall cuttings, headwalls, shader-cut terrain holes (`uCut`/`uCutR`), and a depth-only water mask. On `simple`, the railway stays entirely above ground on embankments and viaducts.

---

## 4. Picking, Tooltips, Camera & Road Editor Guards

- [ ] **Kungsporten & Airport picking / tooltips** — `src/world/index.js:387, 398` vs `src/simple/index.js:555-557`
  - `kungsporten` (`places.js:23`) is not tagged with `userData.kind = 'kungsporten'` or included in `pickables()`.
  - `airport` (`sites.airport.done` once `sites.airport.sock.visible`) is not handled in `pick()` or included in `pickables()`.
  - Both already have tooltip copy in `src/main.js:633, 650`.
- [ ] **Road editor input guards** — `src/world/index.js:405, 431` vs `src/simple/index.js:602, 618, 651, 661`
  - `typing()` does not ignore `ShiftLeft`/`ShiftRight` while `roadEd` is open (holding Shift to disable angle snapping in the road editor also descends the camera).
  - `pointerup`, `dblclick`, and `updateHover` do not bail out when `roadEd` is active (unlike `world/index.js:431`).
- [ ] **Camera fly-to & beacon parity in `sync(G)`** — `src/world/index.js:531-595` vs `src/simple/index.js:517-544`
  - **E18 blockade**: no camera fly-to when the tractor blockade starts (`world/index.js:571`).
  - **Stations (`station`, `krepSt`)**: omitted from the new-site beacon + `look()` loop (`world/index.js:587` vs `simple/index.js:528`).
  - **Kreppelby skyscrapers**: camera target is not elevated (`v.target[1] += 28`, `phi: 1.08` in `world/index.js:576`) when watching towers rise.
  - **Auto-follow on vehicle purchase**: `simple/index.js:517` does not check `where === 'main'` or filter by `FOLLOW_KINDS` (`world/index.js:531-533`), so buying a vehicle while in Lovisa can try to follow a main-board vehicle.

---

## 5. Lovisa Board Gaps (`src/simple/lovisa.js` & `src/simple/index.js`)

- [ ] **Manual season toggle sync to Lovisa** — `src/world/index.js:865` vs `src/simple/index.js:963, 700`
  - `api.setSeason(mode)` updates `winter.set(...)` on main only, not `lv?.winter.set(...)`. Since `winter.on` updates immediately, `frame()`'s `if (w !== winter.on)` check does not propagate manual season toggles to Lovisa.
- [ ] **Gull & vehicle picking/hovering while in Lovisa** — `src/world/index.js:438` vs `src/simple/index.js:624, 664`
  - `pointerup` and `updateHover` check main-board `followable` and main-board `gulls.near(...)` even when `where === 'lovisa'` instead of guarding `where === 'main'` (or using `followNow()`).

---

## 6. Dev / Debug API

- [ ] **`api.noRender` flag** — `src/world/index.js:757-758`
  - The old map checks `if (!api.noRender)` before `renderer.render(...)` to support dev fast-forward without rendering frames; `simple/index.js` does not check `api.noRender`.
