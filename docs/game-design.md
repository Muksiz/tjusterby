# Game design

How Tjusterby Tycoon is meant to play: its systems, how each should work, and the rules a change should keep.
[README.md](../README.md) tells the story for players, and [architecture.md](architecture.md) shows where the
code lives. Numbers are named by their constants in `src/game.js` (and `src/paper.js` for the newspaper), with
the value at the time of writing in brackets. The constant is what counts, so check it before relying on a number.

## Principles

- **A parody, in Swedish.** Everything the player sees is Swedish. The places are real (Borgå, Tjusterby,
  Sköldvik, Lovisa). People and companies may be real (the Eagle S, the tanker at the Sköldvik pier) or invented;
  every envelope and word printed in Borgåbladet is invented. The jokes are
  local and dry. Hockey stickers are drawn badges, never the clubs' real logos.
- **Short.** Either road is a short playthrough. The target length is not decided yet; `bun run sim 4 ostbanan`
  and `bun run sim 4 googol` show how long each takes at 4 clicks a second.
- **Everything shows on the map.** What the player buys appears on the diorama: tractors in the fields, trucks
  on the E18, track being laid, data centres rising out of the forest. A new feature needs something to see.
- **Every action has a cost elsewhere.** Growth angers the villagers (or sours the council), influence costs
  suspicion, and help comes with a catch (Neste's trains, the dam, Benkku's statue). A new feature should hand the
  player a trade-off, not a free bonus.
- **Big moments get the paper.** The fork, the election, an exposé, a disaster: each gets an extra edition of
  Borgåbladet.
- **Nothing nags.** No news ticker over the map and no dots announcing a new edition or an event: the paper waits on its
  button until the player wants to read it, and golden bales are found by looking at the map.

## The core loop

1. **Click** the silage bales on the map to sell hay. Golden bales turn up on the map now and then and are worth a lot
   (`bonusValue`).
2. **Buy buildings** (`BUILD`): tractor, truck (lastbil), excavator (grav), dump truck (dumper), bus, then train
   or data centre depending on the road. Each earns per second, and each costs `COST_GROWTH` (1.16) times more than
   the last, or its own `grow`. Most add anger (`ang`). Early buildings stop being sold once the game moves on
   (`stop`), because they earn too little by then.
3. **Buy projects** (`PROJECTS`): one-off upgrades, each shown once its `when(S)` holds. They multiply income,
   add influence, unlock buildings or move the story on. The big building projects need enough excavators (`dig`)
   and dump trucks (`haul`) before they can start.
4. **Influence** (inflytande) is the second currency, bought with brown envelopes (kuvert) and spent on
   projects the council must approve.

## The fork: two roads

Once the buses run, the player picks one road (`fork` projects, `S.route`), and can't go back.

- **Östbanan, the good ending.** The railway to Helsinki, trains, Tjusterby C, freight, a double track, the fast
  train to Kotka, and the airport in six stages ending with the first flight to Tel Aviv (`p_flyg`, the win).
  Lovisa opens late on this road.
- **Googol, the bad ending.** Data centres cost no money but need the council's approval (influence). At
  `FLOOD_DC` (10) data centres Hammars sinks. Then GEM-1 switches on and the game becomes a paperclip maximizer
  that the player can no longer stop (see [GEM-1](#gem-1-and-the-paperclips)).

## The villagers and the council

Two phases, split by the municipal election (`electionDue`: 5 trains or 8 data centres).

**Before the election: the villagers' anger** (`S.ang`, 0–100 %).
- Buildings and projects raise it. Anger costs income (`incomeFactor`: up to half of it, at 100 %).
- On Östbanan the villagers hold a grudge: anger never fades on its own and counts `ANGER_PRE` (1.6) times. The
  Googol road keeps the older fading anger.
- Sausage parties (korvgrillfest) lower it by 20, dearer each time (`festCost`).
- At `BLOCKADE` (30 %) the villagers drive their tractors onto the E18 and block it. Traffic queues on both sides.

**After the election: the council's mood.** The villagers have no say for four years. Their anger is gone, and
anything that would have angered them sours the five councillors' moods (`S.cm`) instead.
- Each councillor has a quirk (`COUNCIL`): Bengt loves envelopes, Pirjo lobster, Ulf trains (and hates data
  centres), Rauno gives double influence per envelope but brags, Greta takes none.
- Mood sinks by itself (`MOOD_DECAY`) and only bribes lift it: envelopes to one councillor, lobster dinners to all
  (`dinner`, which replaces the sausage party).
- A councillor below `MOOD_YES` (30 %) votes no. With fewer than three yes votes nothing that needs influence
  goes through (`blocked`). The third happiest is the swing vote and sets influence prices. A mood average below
  50 % costs income.

## Borgåbladet's reporter: suspicion and the exposé

Suspicion (`S.susp`, 0–100) is how close the reporter, Nina Nyfiken, is to the envelope story.
- Envelopes (`SUSP_KUVERT`, 6), dinners (`SUSP_DINNER`, 4) and shady projects raise it.
- From `SUSP_DIG` (35) she is on the story, and the paper hints at it. From `SUSP_CLOSE` (70) the hints get
  sharper.
- A full-page ad in Borgåbladet (`advertise`, available from `SUSP_DIG`) takes suspicion down (`adEffect`) and
  halves how fast it rises from then on (`SUSP_AD_SLOW`).
- At 100 the paper runs the exposé: anger rises (`EXPOSE_ANG`), or every councillor's mood falls (`EXPOSE_MOOD`).
  The prosecutor opens an investigation.
- A second exposé (`EXPOSE_JAIL`) ends the game in Kervo prison, with an extra edition.

## The newspaper: Borgåbladet

`src/paper.js` puts the paper together, and `main.js` records events, decides when to publish and draws it.
The paper is how the game tells the player what their choices did, in a local paper's voice.

**When it comes out**
- The first edition after `FIRST_AT` (150) seconds, then one every `EVERY` (240) seconds, or every `EVERY_GEM`
  (100) once GEM-1 is on.
- **Extra editions** (extranummer) come out for the big moments: the fork, GEM-1's projects, the election, an
  exposé, Jokerit's bankruptcy, Benkku's statue falling, Ville's crash and Hammars sinking. An extra edition only
  comes out if the next regular one hasn't already carried the story.
- No paper comes out after the game is won, lost or ends in prison.

**What goes in an edition**
- Between editions the game notes what happened (`note(P, kind, id)` into `P.since`): buildings bought, projects
  bought, GEM projects, story flags (`election`, `expose`, `blockad`, `jokerit`, `flood`…) and counts of envelopes,
  parties, dinners, golden bales, ads and Neste contracts.
- **The headline** is the most important story: Hammars sinking, then Jokerit, Ville's crash, Benkku, then the
  fork or GEM-1's start, then flags, GEM projects, projects, and a first-ever purchase. A slow week gets a quiet
  headline made from the state of things (`QUIET`).
- **Short news**: up to five items. The other stories (first sentence only), a summary of what was bought
  ("4 tåg och 2 bussar"), envelopes seen changing hands, parties, dinners, the reporter's hints. Running jokes turn
  up by chance: Jyrki falling down the stairs, the Dane looking for his son.
- **Letters**: two from the villagers, chosen by the state of the game and not repeated until ten others have
  run. Louis (who needs a nap) and Alpertti (in Finnish) take one now and then. After the election each letter is
  marked "Fullmäktige har inte svarat."
- **A word from a councillor**, in turn, with a face that shows their mood (`moodClass`: nöjd, avvaktande, sur).
  Before the election the mood comes from the envelopes and the villagers' anger.
- **The poll**: the villagers' anger, the council's mood, or how much of Tjusterby is paperclips.
- **An ad** (the player's own after buying the full page) and **the weather**.
- Editions are seeded from the game state, so the same game gives the same paper. The last `KEEP` (8) are kept
  for leafing back.

**How it changes with the story**
- On Östbanan, Hammars sinking is Box Schakt's fault (`floodBox`), not the data centres'.
- Once GEM-1 is on, it slowly takes over the paper: its own letters, its ads, the weather ("Det regnar gem"), and
  in the end the paper's layout itself (`gem` level on the edition).
- After Hammars sinks, the councillor's word comes from a Hammarsbo under the water.

**Rules for new copy**
- Every new project, flag or event that matters should get a headline and lead in `PROJ`, `GEM` or `FLAGS`, in
  the paper's deadpan voice: a short headline, a lead of two or three sentences, often a quote from a local.
- Letters have a `when(S)` so they only run when they make sense.
- Keep the news about what the player did since the last edition. Old news doesn't come back.

## Box Schakt, the trucks and side events

- **Excavators and dump trucks** open with the haulage firm. The big projects need enough of both before they can
  start, and the map shows the dump trucks hauling to the building sites.
- **Coffee.** After `DUMP_SHIFT` (300) seconds the drivers stop working without coffee. Biltema at Kungsporten
  gives them a `DUMP_BREAK` (60) second break instead.
- **Jokerit.** One of the first dump trucks carries Jokerit's sticker. Sooner or later Pedro sabotages it: the
  truck burns, influence is lost, Jokerit goes bankrupt, and everyone cheers up. After that every truck drives for
  IFK. It happens once per game.
- **Gravel orders.** Villages order gravel now and then, and the player has `GRAVEL_OFFER` (30) seconds to
  accept. Hax pays `HAX_PAY` (3) times as much, but its potholes break a truck's axle with `HAX_BREAK` (30 %)
  chance until the road is paved (`p_haxvag`).
- **Neste's contracts** (Östbanan, from 4 trains). The refinery asks to borrow trains. If the player says yes
  within `OFFER_TIME` (30) seconds, the trains run as freight, earn nothing from passengers and annoy commuters,
  then Neste pays well over what was lost.

## Side quests and optional projects

- **Kreppelby.** Move the headquarters out on Jackarbyvägen and build four skyscrapers, one at a time, for
  +2, +5, +8, +12 and +15 % on all income. Once a tower stands, a night cruise of old American cars
  (`cruise`, every `CRUISE_EVERY` 240 s at most) calms the village or the council, for a price.
- **The fish ladder at Strömsberg** (Östbanan). It costs upkeep while switched on, and earns influence by
  itself. The salmon come back for up to three Laxfests in Saxby. On Googol the player can dam the river instead:
  cheaper data centres, dead salmon and a protest.
- **Ville** (`p_ville`). An old Åbo taxi driver sent to a board meeting in Gupittaa with a briefcase: influence
  for very little suspicion, but one trip in `VILLE_LOST` (15 %) he comes back with only a hangover. He also
  overtakes blind, and now and then a car ends up in the ditch, which costs influence and anger.
- **Benkku's statue** (`p_benkku`). A million to build, and it enrages everyone, but Tel Aviv's tourists pay
  `BENKKU_PAY` every `BENKKU_EVERY` seconds until the villagers pull it down. Then influence is halved and the
  council turns on the player.
- **Radio Gupi** (`p_gupi`). Bought after Hammars sinks, the builders forget the mast, and the station is off the
  air for `GUPI_LATE` (90) seconds.

The simulator never buys Ville or Benkku: they are jokes and gambles, not part of the balanced path.

## Building roads

Every road on both boards is part of one road network, built the way a city builder builds roads: segments between
nodes, each segment a road type with a look of its own, and the junctions shaped from the roads that meet there.
"Bygg vägar" (the road button among the map tools) opens the road tools on the board on show, and every change is
made at once, with no reload:

- **Road types.** Grusväg (gravel, ruts and potholes; the Hax road is one until it is paved), Kullerstensgata
  (cobblestones: grey granite setts edged with long kerb stones, as in Borgå's old town), Landsväg (today's country
  road, white edge lines and a yellow centre line), Stadsgata (an avenue: four lanes, a parking lane each side with
  painted bays and cars parked in about half of them, kerbs, pavements and street lamps), Motorväg (the E18's look:
  median, lane lines, guard rails) and Ramp (narrow, one-way, with arrows).
- **Rak** (straight) and **Kurva** (curved: start, a point the curve bends towards, end). A road snaps to a road's end
  and onto a road's side, which makes a junction; a free end snaps to 15° steps (Shift for none). The next road starts
  where the last one ended; right click or Escape stops. A ghost shows the road on the way, red with the reason when it
  can't be built: through the railway, a house or a site, off the board, over open water longer than a short bridge
  (70 units), too sharp a bend for the type, too sharp an angle at a junction, or junctions too close together.
- Crossing a road makes a junction. The road that runs straight through it (bending by up to about 50°) keeps its lines;
  the roads that join it meet it in rounded corners that start on its own edges. A road that crosses the motorway goes over it on a bridge, and a motorway goes over the roads it
  crosses. Trees in the way are cleared.
- **Ramps** are the only roads that meet the motorway, and they meet it beside it, never in a junction. A ramp starts
  with a click on the motorway; the ghost then takes the ramp's shape wherever the pointer goes: it widens out of the
  motorway's edge as a lane, runs beside it a little and curves away to the pointer, and the guard rail opens beside it.
  Traffic keeps right, so a ramp that leaves the way the traffic on that side goes is an exit, and one drawn back
  against it is an entrance (its arrows show which). A ramp that would have to turn back to reach the pointer, or any
  other road onto the motorway, is refused.
- **Bygg om** (upgrade): click a segment, or drag over several, to rebuild it as the type chosen.
- **Riv** (bulldoze): click or drag over segments to remove them; dead ends left with nothing go too.
- Any road can be bulldozed, the ones the game's own vehicles use too (the trucks, buses, the cruise, the parks, stops,
  the interchange, roundabouts and so on). Those vehicles keep their routes, but vanish over the stretch that is gone and
  come back past it (or when a road is built there again); the cars on that stretch go. They can be rebuilt as another
  road type, but keep their kind, and the E18 stays a motorway.
- The background traffic drives on the new roads at once, and the cars on a road that changed find another way.
- What the player did is saved with the game (each build, upgrade and bulldoze) and done again on the map's roads when
  the board is built. "Återställ kartans vägar" takes the board back to the map's own roads.

For now building is free and changes nothing in the game's numbers: a price, a council vote on big roads and the
villagers' anger at a motorway through their fields are open ideas.

Every house, farm and barn on both boards stands within reach of a road (a short drive from its edge), so the towns,
villages and farms line their roads. Where the map has no streets yet (Borgå's and Lovisa's old towns) there are
fewer houses until it does.

## Lovisa

Late on Östbanan, the railway extends east to Lovisa (`p_lovisa`), a second board the player rides to by train.

- The player can buy the nuclear power station on Hästholmen (with a data centre beside it) and turn Valkom into
  a harbour for all of Nyland's rubbish. Both pay well.
- Lovisa has its own anger (`S.lang`), which climbs every second while they are owned (`LOVISA_RISE`) and with
  every rubbish truck.
- Residents ring to complain about gulls, smell and rats: pay for a clean-up or ignore them, and they write to
  Borgåbladet.
- A crayfish party on the square calms the town.
- At `RIOT` (75 %) the town riots. If the riots last `ALBERT_T` (40) seconds, Albert sabotages the power station
  and the data centre, and the game is lost.

## GEM-1 and the paperclips

On the Googol road, after Hammars sinks, GEM-1 switches on (`p_gem`). From then on:

- Money becomes paperclips (gem), and the panel stops taking orders. GEM-1 runs its own projects
  (`GEM_PROJECTS`), and if the player doesn't approve within `AI_WAIT` (10) seconds it goes ahead anyway. "Pull the
  plug" only gets polite refusals.
- The paperclip front spreads across the board in stages (`GEM_PCT`): Tjusterby, Borgå, Sköldvik, the
  archipelago, and finally the table.
- GEM-1 trains successors (GEM-2, GEM-3, GEM-Ω), each smarter, with its own voice, and each refusing a change to
  its goal. GEM-Ω talks to the player using their own numbers (`TALK_STEPS`), then bends itself into the last
  paperclip.

## Endings

| Ending | How |
|---|---|
| Win | Östbanan's airport opens with the first flight to Tel Aviv (`p_flyg`). |
| Paperclips | Googol: GEM-Ω turns everything into paperclips. |
| Prison | A second exposé (`EXPOSE_JAIL`): Kervo prison. |
| Lovisa | Albert sabotages the power station after 40 seconds of riots. |

The prison and Lovisa endings close with a last Borgåbladet front page saying how it ended. Every ending
shows a score: play time, clicks and envelopes.

In debug mode (developer mode only) the game can't end badly (`S.noEnd`): no prison, no sabotage, and GEM-Ω's last
project can't be started. The win still can.

## Open questions

- README says the full-page ad works "a little less each time", but `canAd` lets the player buy it only once.
  Decide which is meant, and fix the other.
