# Pitfalls

Kinds of mistakes this code has really had, most of them found in the audit of December 2026, and what to do instead.
Read it before you write or review code; add a kind here when you fix one that is likely to come back. What only costs frames is
in [optimisations_tricks.md](optimisations_tricks.md).

## State that goes stale

- **Rooms that move.** A hole cut in terrain for a fixed floor plan shows sky when the room moves. In the simhall
  the course's rooms and their ground cutouts share one placement step. A box around all the rooms also cuts away
  the garden outside the narrower ones. Check the view through both sides of Långa kanalen.
- **A list taken from something that is rebuilt.** The road graph, the junctions and the town change while the player builds.
  A `const` worked out from them at the start (which nodes are roundabouts, which lots have platforms) is wrong after the
  first building. Work it out in the function that runs on every change (`retraffic()` in the traffic, `infra.refresh()`
  for the ground), or ask for it when it is needed.
- **Two paths to the same result.** What the first load does and what a refresh does must call the same function. The ground
  by Borgå's bus station lost its platforms when anything was built, because the refresh had its own shorter version.
  Borgå's lots and yards did the same after a road edit, and the land came up through them (`cityGround()` in `index.js`).
- **Module-level state shared by two boards.** The main map and Lovisa use the same modules, and their ids and coordinates
  overlap. Keep state per board (a factory such as `CELLS.apart()` in `roadsnow.js`), and hand over the live list, not a
  copy, when another part adds to it (`windowMats`).
- **State left over from last time.** `start()` sets every field again, also those only an odd ending leaves behind (the
  bowling's `stopped`, the feet and the lift in `standAt()`). Try: start, leave in the middle, start again.
- **A world that is kept has been somewhere before.** The map and the house are left and come back to without being built
  again (`src/story/keeper.js`). What is read once from `location.search` or taken as an option at the start is old by the
  second time: pass it along in `again`, or make it part of the key that has the world built anew.
- **A hidden frame hardly runs.** Firefox calls `requestAnimationFrame` about once a second in an iframe that isn't seen. Work
  to be done there counts the frames of the page around it (`pageFrame` in `src/tycoon/main.js`).
- **After an `await` the world has moved on.** The player may have left, closed the page or begun something else. Check
  again before opening, playing or moving anything, and let a failure release what was locked.
- **A placeholder texture of another kind.** A shader is written for the texture it is first compiled with: one with
  `NearestFilter` (a `DataTexture`'s own) is read without filtering or repeating, also after the real one is put in its place. Give the
  placeholder the same filters, wrapping and type (`skymirror.js` `EMPTY`).
- **A partly rendered picture.** If the view resets during a six-face reflection update, reset the pending room and
  face index along with the completed picture. Otherwise the next full capture can start in the middle and run past
  the last cube camera (`bathworld.js`, `look`).

- **Shared controls can still refer to a removed overlay.** When removing a HUD element, check its callers in the
  shared key and pointer lock handlers too. A missing swimming pass once broke Esc in every first-person place.

## Things nobody lets go of

- **Whatever is started has an end.** Listeners, timers, `requestAnimationFrame`, oscillators and `ResizeObserver`s: return
  a way to stop it, and call that when the place, the page or the tool closes. A looping oscillator plays on until `stop()`.
- **A looping sound past its fader.** A send to a reverb or a delay is taken after the gain that turns the sound down, not
  before it: the choir under the refinery hummed all over the level through the yard's reverb, with its own bed at zero.
- **A sound nobody hears.** The van's horn worked and had tests, but was 15 dB under the diesel it sits by, and passed for
  missing. Render a new sound next to what plays at the same time (an `OfflineAudioContext`) and compare their loudness.
- **A glide that begins in the past.** The audio thread is ahead of the clock a frame reads (`ctx.currentTime`), most in
  Firefox. What is changed every frame with `setTargetAtTime(v, currentTime)` then moves in steps and crackles: the cars'
  engines did. Schedule it a little ahead (`LEAD` in `enginebank.js`), and listen in Firefox too: Chromium hides it.
- **Input ends in more ways than `pointerup`.** Handle `pointercancel` and the window's `blur` too, or a drag or a held key
  goes on by itself.
- **The GPU's memory is not garbage collected.** See "Give back what the GPU holds" in optimisations_tricks.md. A place left for good goes
  through `emptyScene` or `freeSteps` (`unload.js`).

- **Instance colours before compilation.** The place switch compiles materials before the first update. Allocate
  instance colours with the mesh, even when its count starts at zero. Waiting for the first frame left all
  the simhall platforms white even though their colour buffer held the right values (`pontoons.js`).

## Numbers

- **A push held into a wall that brakes.** An air strafe adds speed until it goes one's way; a wall keeps taking that away, so
  the push never ends and eats the speed along the wall. Leave it out while it points into the wall (`scrape` in `parkour.js`).
- **A step longer than what it can hit.** A slow frame moves a runner further than a wall is thick. Split the movement into
  steps no longer than the body (`walkStep`).
- **A search smaller than the body.** A grid lookup in one cell misses what stands just across the cell's edge. Look in every
  cell the radius reaches.
- **Bound the tops of arch corners.** A wedge that fills a doorway ends at its lintel. An infinite top
  in `bathsolids.js` made a downstairs doorway block a runner in the steam room upstairs.
- **Height counts.** Something low does not stop a camera or a ball above it: pass `y` to `solidGrid.hit`.
- **Signs and directions.** Write in the comment which way a normal, a side or a heading points, and test both sides. Traffic
  was once knocked towards the car that hit it.
- **Division by zero.** A length, a speed or a sum of weights can be 0: guard it (`|| 1`). A `NaN` spreads to everything that
  reads it. In a shader, `normalize` of a zero vector is the same fault, and so is `pow` of a
  negative number: an interpolated `uv` can land just below 0 at a triangle's edge, so write `pow(max(h, 0.), 2.2)`. Bloom spreads
  one such pixel over the whole picture, which goes black. A software renderer may not show it: look on a real GPU.
- **One too many or too few.** "Blink n times" and the last segment of a line (`k < n - 1`) deserve a test that counts.
- **Texture array indices.** Round a layer ID after interpolation and before passing it to TSL's `.depth()`.
  Even with the same ID at every corner, a GPU can give the fragment 4.999999 for 5. The integer conversion
  then picks layer 4, which put wool on the plaster walls and wicker in the lawn at home.
- **Triangles facing in.** A hand-made mesh with its corners the wrong way round looks inside out: check that the normals
  point away from the middle. The same goes for a turned profile (`lathe`) listed from the wrong end.
- **Two surfaces in one plane.** They flicker as the camera moves. A thing that stands on, leans on or goes through another
  needs a few millimetres between them, and a wall that two rooms share is drawn by one of them on each side, never twice.
- **Walls that meet at a corner.** A wall of several layers ends in the next wall's outside: its inner layer's end then flickers
  through there. End the inner layers within the outer one, keep a ceiling's edge inside the wall, and start what stands on a roof
  over the ceiling's sheet, not at its underside. Two boxes side by side in one plane show a dotted line between them: build
  the wall in one piece there. `tests/oilcorners.test.js` looks for it with rays.
- **A glow through its wall.** A lamp's ball of light is drawn a little nearer than it is, so from indoors it reaches through the
  wall the lamp hangs on. Give a lamp on a wall its `way` (`S.lamp`, `oilkit.js`): it isn't drawn from behind it.
- **A wall is one sheet, seen from one side.** One that no room draws from this side is a hole into the next room, and it
  throws no shadow from behind unless its material has `shadowSide: THREE.DoubleSide`.
- **A guessed list of what can be seen.** Walls come and go when a room is missing from it. Let rays find it
  (`tests/cabinsight.test.js`).
- **Open ends.** `bar` in `oilkit.js` draws only a bar's long sides. One thick enough to be looked into at its end needs
  `cap: true`.
- **Two see-through things, one behind the other.** Without a depth of their own they are laid in `renderOrder`, not by
  distance: the nearer needs the higher number, or the farther is painted over it.

## Names and data

- **The same short name twice in one scope.** Short names are the habit here, so look for the name before you use it: an
  inner `k` or `s` that hides an outer one gives no error.
- **A save can hold anything.** Old versions lack fields, and a broken save has the wrong kinds. Go through `restore` and
  `prefsOf`, which check the kind of each value and fill in what is missing, also inside nested objects.
- **`null` is not `undefined`.** Default values only replace `undefined`; `typeof null` is `'object'`.

## Before you believe a report

A list of faults from a tool or another agent is a list of guesses. Reproduce each one, in a failing test or a picture,
before changing anything: in that audit some described code that does not exist, and one "fault" was
behaviour a test asks for.
