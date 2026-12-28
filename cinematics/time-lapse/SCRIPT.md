# Tidsresan

59.9 seconds, from the first felled spruce in 1963 until today: every part of the refinery is built up from the ground, while the
old yard grows old. It is on the camcorder in the old office in the old part. It replaces Arkivet 1975's
fifth film, *Gamla delen*, whose set and falling column it keeps. No people, no story, nothing of the cult; the only words are the years.

## The shots

The old yard is seen from the same place three times, and the new parts are built between them.

| From | Year | What |
| --- | --- | --- |
| 0:00 | 1963 | The forest falls. Tanks, column, Pumphus 3, basin and pipe bridge are built in the old yard |
| 0:07 | 1965 | The jetty is laid out into the water, the first tanker comes in |
| 0:12 | 1966 | The north line along the pipe rack: process units, stacks, crude distillation |
| 0:20 | 1969 | The tank farm by the shore |
| 0:25 | 1972 | The old yard: first autumn, first rust, first weeds |
| 0:30 | 1974 | Lager 5, the skybridge, the distillation unit at its end and the harbour's flare |
| 0:35 | 1978 | The control building, head office, gate, terminal, the south line and its flare |
| 0:40 | 1987, 2005 | The old yard is given up. The roof falls in, the forest comes back, and one November night the column falls |
| 0:55 | Idag | The camera rises from the ruins until all of it is in view, at dusk with the flares lit |

The years follow what the game says: the pump house is silent since 1987, and column 7 fell a November night.

## How it is made

- **The refinery is the game's.** [refinery.js](refinery.js) takes the geometry from `buildPlan` in `src/world/oil/oilplan.js`: what stands in
  the game is what is built in the film, and a part added to the plan is in the film the next time it is rendered. This is an
  exception to [the rule](../ARKIVET.md#what-to-copy-from) of not importing from `src/`, as Bensa's location shots are: every part has to be recognised.
- **[schedule.js](schedule.js)** says when each piece of the plan (`site.chunk`) is built, by its name. One without a line there is built with
  the shot that covers its corner of the site. Interiors and the story's own things are left out.
- **[build.js](build.js)** splits a mesh into its parts and gives each its own moment: small ones are lowered into place, tall ones rise from
  their foot, long ones are laid from end to end, in red lead until the paint is dry.
- **[land.js](land.js)** is the ground, the sea and the first forest, felled just before something is built on the spot. [cranes.js](cranes.js) has the cranes.
- **The old yard** is a set of its own, [decay.js](decay.js): [pumphus.js](pumphus.js) (the roof and walls giving way), [forest.js](forest.js) (the trees),
  [patina.js](patina.js) (rust), [pipebridge.js](pipebridge.js) (the leaning trestles). `ageAt` and `season` in it say how old the yard is and which season it is.
- **The fall** in [impact.js](impact.js) starts 4.2 seconds before `impact`. The column pivots on the edge of its base, crushes the galleries and sheds its head.
  Clods and loose iron skip across the ground while finer spray drifts away. The camera shudders briefly on contact.
- **[plan.js](plan.js)** has the cut, the years and the music cue. Dire Straits’ *Telegraph Road* starts at 0:57 in the local recording.
  The music recedes as the column falls and returns at 1:51.94 in the recording as the camera rises over the refinery.
  [sound.js](sound.js) adds hammering, storm and the fall, and works without the song. The steel groan and clatter in `steel.ogg`
  came from Sound. The first heavy knock at 4.625 seconds lines up with `impact`, the ground thud and the crunch of the fittings.

Check 1.6, 4, 12.8, 20.3, 26, 35, 41, 47, 48.2, 51.5 and 58.5 seconds after a change to the refinery's plan.
