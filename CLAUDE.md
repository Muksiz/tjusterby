# CLAUDE.md

Guidance for AI coding agents. AGENTS.md is a
symlink to this file: edit CLAUDE.md.

Tjusterby Tycoon: a parody game in Swedish: a first-person story and an incremental tycoon game in one, with a three.js map of the real place.
People open only two addresses, `/` (the game, `index.html`) and `/?dev` (developer mode, with its own save); every developer tool is
in Utvecklarverktyg in its pause menu. Agents and scripts may also use the addresses in
[docs/architecture.md](docs/architecture.md#addresses). `map.html` is the game's map, in a frame there; never send anyone to it. Plain
JavaScript (ES modules) built with Vite. README.md describes the game and the file layout. The old
board (before the map at 1:6) is in git history.

## Docs

Read the parts your task touches before you start:

- [docs/architecture.md](docs/architecture.md): how the code is built: which folder holds what, the addresses, the layers,
  the saves and the map files. It leads to a page for each area in `docs/architecture/` (places, map, roads, traffic, tools,
  films): read only the one you need. Update them when the code's structure changes.
- [docs/game-design.md](docs/game-design.md): how the game plays. Update it when gameplay changes.
- [docs/story-mode.md](docs/story-mode.md): the story: its plan, what is built and the first mission. Update it when the story changes.
- [docs/pitfalls.md](docs/pitfalls.md): kinds of mistakes this code has had (stale state, leaks, signs, saves) and how to avoid
  them. Read it before writing or reviewing code, and add to it when you fix a kind that may come back.
- [docs/optimisations_tricks.md](docs/optimisations_tricks.md): how to keep the frame rate up (main thread, three.js,
  GPU, data), and how to measure it. Read it before writing code that runs every frame or adds things to draw.

## Where new files go

- The rules and the panel in `src/tycoon/`, the story and the pause menu in `src/story/`, the 3D map in `src/world/`, a
  first-person place in its folder there (`home/`, `oil/`, `bath/`, `cabin/`, `datacenter/`), models in `src/assets/`,
  sound in `src/audio/`, developer tools in `src/devtools/`. Directly in `src/` only what both pages share.
- `scripts/` holds only commands to run. What they share, or share with the tests, goes in `scripts/lib/`. What only the films
  use goes in `cinematics/`.
- Before writing a helper, look for it: geometry in `src/world/geo.js`, model parts in `src/world/kit.js`, triangle buffers in
  `src/assets/buildings/meshbuf.js`. A thing is defined in one place and imported from there.
- Begin each file with a comment that says what it does and what else it goes with.

## Performance

Keep performance in mind in all new code: the game must run smoothly in every browser (Chromium with WebGPU, Firefox
and Safari on WebGL 2), on weak laptops and phones too. Code that runs every frame, for every vehicle or for every
object drawn is where frames go: no loops over every car inside per-vehicle work (use the grids), no garbage in the
frame loop, no layout reads after style writes, few draw calls and shadow casters, and nothing heavy at startup that
could be lazy. Follow [docs/optimisations_tricks.md](docs/optimisations_tricks.md). For a change that could cost
frames, you may suggest that the user runs `bun run benchmark` before and after (see Tests: don't run it yourself).

## Workflow

Several people and their agents work here at once, some in `Muksiz/tjusterby` itself and some from forks. In a fork's
clone, `origin` is usually the fork: wherever this file says `origin/main`, fetch and merge `main` from the remote that
points to `Muksiz/tjusterby` instead (often `upstream`; see `git remote -v`). Issues and pull requests belong in
`Muksiz/tjusterby`: add `-R Muksiz/tjusterby` to the `gh` commands there. Push only to your own fork.

- **Issues are optional.** You don't need to create one for any work: describe it in the pull request instead. Before you
  start, read the open issues on `Muksiz/tjusterby` (`gh issue list`, `gh issue list --label "in progress"`) and check
  that your task doesn't overlap someone else's.
- **Pull `main` first**, every time you start something: `git fetch origin`, then merge `origin/main` into your
  branch.
- **Keep the issue's state label current** if your work has one, one label at a time (`gh issue edit N --remove-label backlog --add-label
  "in progress"`):
  - `backlog`: no one has started.
  - `in progress`: assigned to whoever runs the agent. If it's someone else's already, ask before starting.
    Agents of the same person share a GitHub user, so also comment with your branch name when you claim an issue, and
    leave issues claimed from another branch alone.
  - `blocked`: with a comment saying what it waits on.
  - `in review`: a pull request is open and linked.
  - done: closed by the merged pull request (`Closes #N`).
  - Stopping partway: comment on what's done and what's left, and set it back to `backlog` or `blocked`. Not needed:
    close as not planned, with a comment saying why.
- **Branches and pull requests.** Never commit to `main`. Don't create a branch for each feature: each person has one
  personal branch (e.g. `jani-dev`), or one per agent if they run several at once (e.g. `jani-codex`). Commit only to the
  branch your directory has checked out; if that's `main`, ask which to use. If that branch has an open pull request
  (`gh pr list --head <branch>`), push to it; otherwise open one from the branch (unless your work is collected in
  another branch, see below). Add `Closes #N` for every issue it finishes. Don't merge unless the person you work for
  tells you to.
- **Several agents on one computer.** Each agent works in its own git worktree, on its own branch. Stay in your
  directory: don't switch its branch, and don't touch the other worktrees or their branches. Don't use `git stash`,
  which all worktrees share. Playwright's ports are fixed, so it can only run in one worktree at a time (humans run it:
  see Tests).
- **Collecting several agents' work.** If the person you work for collects their agents' work in one branch, commit to
  your own branch and don't open a pull request: the collecting branch gets one for everything. List the issues you
  finished so it can close them. The collecting agent runs the full test suite, not you
  (see Tests).
  - Jani's setup (only for agents working for Jani): `jani-dev` in `~/Cyan/tjusterby` collects `jani-codex` and
    `jani-antigravity`. Their worktrees are `~/Cyan/tjusterby-codex` and `-antigravity`.
- **Language.** Commit messages, code comments and pull request text in English; player-facing text in Swedish except for
  the in-car instrument displays (M5 and Supra), which use English.
- **Development films stay at 720p, 30 fps until further notice.** This includes every working copy in `public/films/`.
  Use `bun run preview-film --film <folder> --out public/films/<folder>.mp4` for a whole working copy.
  Keep shot previews in the film's `out/` folder. Reserve `bun run films` for production at 1080p, 30 fps.
- **Rendered films stay out of git.** The videos the game plays are rendered for production (`bun run films`, then `bun run
  build`; [cinematics/README.md](cinematics/README.md)). Where one is missing, the game must skip it without a word and go on to
  what comes after it.
- **Lovisa stays unloaded.** Lovisa (`src/world/lovisa.js`, `public/map/lovisa/`) is an afterthought separate from the
  main game: never preload, eagerly import, or allocate workers/data for it on startup — keep it completely unloaded
  until the player explicitly travels there: by train, or by driving out on the E18 past the main map's edge. The road
  between them (`src/world/trip.js`, `e18trip.js`) is loaded only when the player, in first person, comes near that edge.

## Tests

Prove your change works with headless tests in `tests/` (`*.test.js`, run by `bun run test`; copy `tests/game.test.js`).
Really small changes (removing a button, copy tweaks) don't need one.
The cinematics (`cinematics/`) don't need tests: don't write any for them.

Who runs them:

- **If your branch gets its own pull request**, from a fork or not, run the full suite before you open it.
- **Agents whose branch is collected** in another one (see Workflow) write tests and run only the test files for
  what they changed (`bun test tests/game.test.js --timeout 120000`), not the full suite unless specifically asked to.
  Say in your report which files you ran.
- **The collecting agent** doesn't run tests when it merges the branches in, but when the user wants to open a
  pull request into `main`: then it runs the full suite on the merged result.

How to run and write them:

- Run the full headless suite in parallel by file, on all the threads available to you but two: `$(($(nproc) - 2))` workers.
  Use fewer only if tests time out or memory is tight. Each map-heavy file loads its own data. Keep tests within a file
  sequential because some share map state.
  If Bun's parallel workers stall in a sandbox, use
  `printf '%s\n' tests/*.test.js | xargs -P "$(($(nproc) - 2))" -n 1 bun test --timeout 120000`.
- Test logic directly in the modules with no DOM or three.js (`src/tycoon/game.js`, `src/tycoon/paper.js`, most of `src/world/`:
  see [docs/architecture/](docs/architecture/)). `scripts/lib/mainmap.js` builds the real map from `public/map/main/` as the game does. If
  your logic can't be tested that way, move it into a module that can be, and keep the drawing separate.
- Cover the purpose, the edge cases and the features the change touches. A bug fix gets a test that fails without it.
- The main map's and Lovisa's layout (ground, trees, where houses and places stand) is finished: don't write tests that
  only check it. Test the code that runs on it.
- Keep tests fast and deterministic: pass a seeded `rnd` where the code takes one, and don't depend on timing.
  `Math.random` is seeded for every test file (`bunfig.toml`, `tests/seed.js`).
- Building the map, its traffic or a first-person place takes seconds, and that is where the suite's time goes. Build each
  once per file and share it: `mainMap()` is kept, `mainBoard({ on: mainMap() })` puts traffic on it. Build a new one
  only for a test that changes it for good.
- Don't write tests that can't fail, that repeat a constant, that look for words in the source code where the behaviour
  can be tested, that test three.js or Bun, or that check that something removed is still gone.

**Look at what you change.** `scripts/look.js` lets an agent stand anywhere in the 3D world, indoors too (the player's
home, the simhall and the refinery), and take pictures: use it as a feedback loop for anything that is seen. Take a picture, open the PNG
with your image reading tool, change the code, take it again. It is not a Playwright test, so agents run it freely.

- It needs no dev server: the first call starts its own from the checkout you are in, on a free port, and a headless
  browser that stays open (each worktree has its own). The first picture, and the first after a change to `src/` or
  `public/`, takes 40 to 60 s (the game loads); the next ones 3 to 10 s.
- `bun scripts/look.js --help` has every option. Without a place it goes on from the last picture (`--turn 90`,
  `--forward 5`, `--time night`), `--around 4` looks all the way round, `find <text>` lists places by name, and
  `eval '<js>'` runs code on the world (`W`).
- Between calls the world stands still and draws nothing, so an open browser costs no GPU. Traffic and weather move on only
  while a picture settles (`--wait 5` for more) or an `eval` runs; `--fps` measures the frame rate. Use `--size 640x400` when
  a small picture will do, and don't leave long `eval`s running: they draw all the time.
- It also prints console errors, draw calls and what is in the middle of the picture. Pictures go to `shots/look/`
  (git-ignored). Run `bun scripts/look.js stop` when you are done.

Playwright is slow. Agents maintain browser tests in `tests/browser/*.pw.js` but never run Playwright or the
benchmark themselves: leave execution to a human. Agents may suggest `bun run playwright` for regressions or
`bun run benchmark` for performance measurements if the user wants them, and must warn that they take a long time
(the benchmark about ten minutes). Both are optional. `bun run test` and the checks below are still for
agents to run, before a pull request. The benchmark uses the machine's own GPU (WebGPU in Chromium) with the frame rate
uncapped in both browsers, so fps on a fast GPU still show what a change gains.

## Before you open a pull request

Merge `origin/main` again, then check the merged result:

- `bun run test` passes.
- `bun run lint` passes (Oxlint, `.oxlintrc.json`): fix what it finds rather than silencing it, and prefix a
  deliberately unused name with `_`.
- `bun run build` succeeds and the build makes no external requests.
- For changes to the game's numbers or rules: run `bun run sim ostbanan` and `bun run sim googol`, and say in the
  pull request how the playthrough's length changed. Game rules stay in `src/tycoon/game.js`, with no DOM or three.js, so
  the simulator keeps working.
- The docs above are updated, and this file too if commands, conventions or workflow change.
- Try it in the game (`bun run dev`, with `?dev` for endless resources).

## Commands

```sh
bun install
bun run dev                        # Vite dev server; ?dev for endless resources; /editor.html is the asset editor
node scripts/trafficbench.cjs [seeds] [stress] [secs] [port]   # traffic score card on the dev server (needs Playwright)
bun scripts/junctionreview.js [all]  # junction shape review table (docs/intersection-review.md)
bun scripts/junctionplot.js K196 [radius] [out.svg]   # SVG plot of a junction; --tight [limit] lists tight kerb corners
CHROMIUM=<path> node scripts/junctionshot.cjs K66 [--r 30] [--tilt 0] [--out shots] [--port 5173] [--phone]   # clean + debug-overlay pictures of a junction (dev server)
bun scripts/look.js "Borgå" --stand --heading 200 --time evening   # look round the 3D world: a picture from anywhere (see Tests; --help)
bun scripts/look.js --in home bed --around 4   # indoors (the game's places): --in home, simhall or raffinaderi, a spot or room by name; --in map goes out
bun scripts/look.js gate --in raffinaderi --time day   # the refinery by day, as it is after the first mission (without --time: at night)
bun scripts/look.js --in raffinaderi --ride van:0   # at the wheel of a refinery van (or bike:0); --outside: from its follow camera
bun scripts/look.js stuga --in emsalo   # the story's cabin on Emsalö (rooms and yard by name)
bun scripts/look.js hall --in datacenter   # the story's data center (rooms by name)
bun scripts/look.js Kupolen --in simmaren   # the simhall as the story's second mission has it
bun run films                      # render the films the game plays into public/films/ (git-ignored, needs a GPU); before a production build
bun run build                      # production build into dist/
bun run build:editor               # static asset editor into dist-editor/ (scripts/pack-preview.js adds it as editor/)
bun run preview                    # serve the build
bun run sim [ostbanan|googol]   # headless playthrough, prints a timeline of purchases
bun run test --parallel="$(($(nproc) - 2))" --timeout 120000  # parallel by file, on all threads but two
bun run lint                       # Oxlint; warnings fail it
bun scripts/worldmap.js [main|lovisa]      # build the map into public/map/<board>/ from scripts/osm-tiles/ and the git-ignored scripts/.osm-cache/ (missing in a new checkout: run osm-import.js first); downloads elevation data that isn't cached
bun scripts/intromap.js                    # cut the intro film's small map (cinematics/game-intro/map/) out of the main one again (after the map or the route changes)
bun scripts/osm-import.js [main|lovisa] [--refetch]   # rebuild scripts/osm-tiles/ from OpenStreetMap; reuses scripts/.osm-cache/ unless --refetch
python3 scripts/m5audio.py ~/Downloads/bmw_m5_sound.m4a  # rebuild M5 audio with NumPy and FFmpeg
python3 scripts/supraaudio.py ~/Downloads/supra_sound.m4a ~/Downloads/supra_low.m4a  # rebuild GR Supra audio with NumPy and FFmpeg
python3 scripts/s1000rraudio.py <HkVkXrVagS0.m4a> <EpChRdlw_0Q.m4a>  # rebuild BMW S1000RR audio with NumPy and FFmpeg
python3 scripts/crashaudio.py <dir>        # rebuild public/audio/crashes.wav from crash clips (NumPy and FFmpeg)
python3 scripts/vanaudio.py                # rebuild the Näste van's cabin and exterior audio from the trailer's diesel (NumPy)
bun scripts/moon.js <jpg>          # bake public/moon.webp from NASA's lunar colour map (docs/architecture/map.md)
bun scripts/entryart.js [scene...] [--finish]   # take the loading screens' pictures into public/entry/ (docs/architecture.md, Loading screens); --finish: from the last ones taken
bun scripts/garageart.js [kind...]         # take the garage catalogue's pictures of the player's vehicles into public/garage/ (after a model changes; starts look.js's browser)
bun scripts/menuart.js [id...]             # draw the Tycoon menu's pictures of every building and project (traktor, p_press) into public/menu/ (after one of their models changes, or a project is added; all of them about 2 min)
bun scripts/memoryart.js [id...]           # take GEM-1's memories, the board game's pictures, into public/memories/ (after a place changes; starts look.js's browser; needs FFmpeg)
bun scripts/themescenes.js                 # draw the bought colour themes' pictures into src/tycoon/scenes/ (after changing the script)
bun scripts/storyview.js                   # bake what the story shows of the map into public/story/ (after the map changes; starts look.js's browser)
bun scripts/rehouse.js                     # lay out the main map's houses and small roads again (no elevation model needed)
bun scripts/rehouse.js --styles            # dress the existing plots by district and street again (scripts/worldmap/districts.js)
bun scripts/homefacts.js                   # look up the real homes' age, storeys, walls and roofs again (scripts/worldmap/homefacts.json; downloads about 110 MB once, needs FFmpeg), then rehouse.js --styles
bun scripts/reramp.js [main]               # rebuild only the motorway's ramps in public/map/<board>/roads.json
bun scripts/homelight.js [rays]             # bake the home's indirect light into public/home/light.bin (about 1.5 min; after moving walls, windows, lamps or big furniture)
bun scripts/bathlight.js [rays]             # bake the simhall's light into public/bath/light.bin (96 rays about 2.5 min; after changing its rooms, windows, lamps or big furniture)
bun scripts/cabinlight.js [rays]            # bake the Emsalö cabin's light into public/cabin/light.bin (64 rays about 2.5 min; after moving its walls, windows, lamps or big furniture)
bun scripts/tripedge.js                    # bake Lovisa's edge heights for the E18 from the main map (after worldmap.js lovisa)
bun scripts/model-import.js <obj> <mtl> --name <n> --length <units>   # Tinkercad model into src/assets/vehicles (its README)
# Shared film commands accept --film <folder> (default intro). See cinematics/README.md for new films.
bun run storyboard --film example  # sheets and report in cinematics/example/out/storyboard/
bun run inspect interior --every 0.25   # sample one section of the film
bun run inspect-model driver --time 14.8 --rig   # six views with arm targets
bun run preview-film [shot] --film <folder>  # 720p at 30 fps for in-game films
bun run render-film --song <file>  # full intro MP4
bun cinematics/render.js --film intro --still 4,21.8   # individual PNGs
```
