# Intersection review (main map)

The main map's junctions, checked for shape and for how traffic flows through them. Names are the debug mode's
(K-numbers, `src/devtools/debuglog.js` `nameNodes`) with the network's node id (`nNN`, as `scripts/trafficbench.cjs` reports
them). The K-numbers are given out in the order of the roads' names, so they shift when roads or junctions come and go:
those here are of 2026-12-23. Go by the node id or the coordinates (map units) if they don't match.

Regenerate the table: `bun scripts/junctionreview.js` (add `all` for every junction, flagged or not).

## Method

Shape, `scripts/junctionreview.js`: every junction with three or more ways in (roundabouts and the motorway's merge
lanes left out), from the road network the game builds (`scripts/lib/mainmap.js`):

- **ways in**: five or more is flagged (hard to give each a fair turn without lights).
- **sharpest angle** between two ways in, measured 8 units out: under 30° flagged, under 40° flagged as acute. Under
  40° the turn between them is a hairpin for a truck, and its driver cannot see along the other way.
- **steepest way in**: the steepest grade over the first 12 units out. Over 12 % flagged, over 20 % bad. A vehicle
  stopped on it has to start uphill, and one coming over the crest sees the junction late. (Road design guidance,
  Finland's included, keeps the last stretch before a junction nearly level, a few per cent at most.)
- **next junction**: under 25 units (about 34 m) flagged, under 15 bad. There is room for one or two cars between
  them, so a queue at one runs into the other.
- **over ground**: how far the junction stands over the natural ground. Over 2.5 flagged.
- **lights**: whether `L.map.lights` gives it traffic lights.

Flow, `node scripts/trafficbench.cjs 1,2,3 2 240`: three seeds at twice the normal traffic, 240 s of game time each,
on the dev server. It reports the share of vehicle time spent held, and which junctions held them and why.

## Fixed

- **Junctions humped by streams** (issue #236). Any road over water got a deck 3.6 over it, so a stream within a few
  units of a junction lifted it by about 3. The map build now crosses water narrower than 6 units on a culvert.
  `tests/junctions.test.js` keeps them down.
- **Steep ways into junctions by road bridges** (issue #236). The junctions beside a bridge stay 3 to 5 over the ground
  (the table's "over ground"), and the roads climb to them at 11 % at most (`gentleRamps`, `scripts/worldmap/net.js`),
  on piers where they are more than 2.4 up. Only the motorway's ramps are steeper: they have about 14 units to climb in.
- **Boxvägen × Nya Borgåvägen × Spjutsundsvägen** (K38, n21), once the worst on the map with five ways in, two of them
  29° apart, and 49 % grades. Grönkullavägen now has a junction of its own on Boxvägen (K36, n463), so four ways meet
  here, 75° apart at the least. A roundabout was tried and held more traffic than the lights (4.8 to 6.4 % of vehicle
  time against 1.4 %): a ring with one lane can't drain Nya Borgåvägen's through traffic.
- **Kullo gårds väg on top of the motorway**: one curve clear of it now (`scripts/worldmap/nudge.js`).
- **Asphalt outside the kerbs** (issue #397). A junction's asphalt was laid as a fan from its middle, which folded over
  the grass where a long corner curves out of the middle's sight. It is cut along its outline there now
  (`nodeTriangles`, `src/world/roadgeom.js`), and no field, tree or bush grows on it.

## Traffic islands at the wide junctions

Where a road comes out at a slant on a bigger one, its mouth is wide and nothing shows where to drive. Four junctions,
the widest, have an island (liikenteenjakaja) in such a mouth, with keep-right signs (`src/world/islands.js`):

| K | node | junction | island in the mouth of |
|---|---|---|---|
| K24 | n307 | Björkdalsvägen×Karhukorpivägen×Matsvägen | Karhukorpivägen and Björkdalsvägen |
| K42 | n282 | Brännängsvägen×Vålaxvägen | Brännängsvägen |
| K20 | n279 | Bjurbölevägen×Ebbovägen×Tarkisvägen | Ebbovägen |
| K37 | n24 | Boxvägen×Norra Boxvägen | Norra Boxvägen |

The lanes swing out round them. Their places are set by what drives there: every car, and every truck and bus on the
routes the game has, clears the kerbs, their rear wheels cutting inside the turn included (`tests/islands.test.js`). At
K20 the bus into Ebbovägen only just does, so its island stands further out. Only a truck called up by hand in the debug
mode, for a turn no route takes, can cut over a corner of one. The other junctions are narrower: an island there would
be in the way of the turning trucks.

## Ranked table

The flagged junctions, worst first, as of 2026-12-23. No way in to a junction off the ramps is over 16 %. What is left
is mostly pairs close together, as the real streets are.

| K | node | junction | at (x, z) | ways | sharpest angle | steepest way in | next junction | over ground | lights | problems |
|---|---|---|---|---|---|---|---|---|---|---|
| K154 | n482 | Lovisavägen×v76 | 2065, -36 | 3 | 36° | 14 % | 13 | 0.0 |  | ways 36° apart (acute); 14 % grade on a way in; next junction 13 away |
| K178 | n405 | Nestevägen×v58×v59 | 506, 1224 | 4 | 41° | 24 % | 25 | 3.1 |  | 24 % grade on a way in; next junction 25 away; 3.1 over the ground |
| K155 | n390 | Lovisavägen×v77 | 2056, -26 | 3 | 46° | 16 % | 13 | 0.3 |  | 16 % grade on a way in; next junction 13 away |
| K38 | n21 | Boxvägen×Nya Borgåvägen×Spjutsundsvägen | -131, 1471 | 4 | 75° | 11 % | 25 | 5.1 | yes | next junction 25 away; 5.1 over the ground |
| K70 | n261 | Finnbyvägen×Järnbölevägen | 1648, 100 | 3 | 77° | 9 % | 19 | 4.4 |  | next junction 19 away; 4.4 over the ground |
| K5 | n234 | Alexandersgatan×Biskopsgatan | 1769, 372 | 4 | 88° | 1 % | 13 | 0.0 | yes | next junction 13 away |
| K6 | n241 | Alexandersgatan×Fredsgatan | 1780, 366 | 4 | 90° | 1 % | 13 | 0.0 |  | next junction 13 away |
| K7 | n316 | Alexandersgatan×Sibeliusbulevarden | 1855, 331 | 4 | 89° | 3 % | 8 | 0.1 |  | next junction 8 away |
| K9 | n322 | Alexandersgatan×Vårbergavägen×Wittenbergsgatan | 1863, 328 | 3 | 90° | 4 % | 8 | 0.1 |  | next junction 8 away |
| K18 | n238 | Biskopsgatan×Mannerheimgatan | 1746, 323 | 3 | 90° | 4 % | 13 | 0.0 |  | next junction 13 away |
| K46 | n137 | Drägsby gårds väg×Helsingforsvägen | 1070, 671 | 3 | 83° | 4 % | 11 | 0.1 |  | next junction 11 away |
| K48 | n123 | Drägsbyvägen×Helsingforsvägen | 1080, 666 | 3 | 85° | 4 % | 11 | 0.1 | yes | next junction 11 away |
| K61 | n181 | Emsalövägen×Lisusvägen | 1619, 2372 | 3 | 83° | 8 % | 15 | 0.6 |  | next junction 15 away |
| K62 | n183 | Emsalövägen×Långsandsvägen | 1623, 2357 | 3 | 93° | 8 % | 15 | 0.5 |  | next junction 15 away |
| K73 | n226 | Fredsgatan×Mannerheimgatan | 1758, 318 | 3 | 90° | 4 % | 13 | 0.2 |  | next junction 13 away |
| K107 | n126 | Helsingforsvägen×Åminsbyvägen | 781, 874 | 3 | 38° | 6 % | 154 | 4.7 |  | ways 38° apart (acute); 4.7 over the ground |
| K139 | n114 | Kulloviksvägen×Nestevägen×Nybyvägen | 615, 1406 | 4 | 24° | 2 % | 86 | -0.0 |  | ways 24° apart |
| K159 | n337 | Långmalmsvägen×Majviksvägen | 2831, 2087 | 3 | 61° | 3 % | 9 | 0.1 |  | next junction 9 away |
| K163 | n335 | Majviksvägen×Sondbyvägen | 2832, 2096 | 3 | 116° | 2 % | 9 | 0.0 |  | next junction 9 away |
| K230 | n42 | Spjutsundsvägen×Storuddsvägen | 607, 1965 | 3 | 29° | 2 % | 68 | 0.1 |  | ways 29° apart |
| K110 | n412 | Hjortronstigen×v62 | 1806, 38 | 3 | 32° | 15 % | 28 | 0.0 |  | ways 32° apart (acute); 15 % grade on a way in |
| K227 | n397 | Sköldviksvägen×v53×v57 | 174, 1374 | 4 | 42° | 20 % | 42 | 2.8 |  | 20 % grade on a way in; 2.8 over the ground |
| K228 | n401 | Sköldviksvägen×v55×v56 | 153, 1338 | 4 | 44° | 18 % | 42 | 3.5 |  | 18 % grade on a way in; 3.5 over the ground |
| K177 | n399 | Nestevägen×v54×v70 | 500, 1176 | 4 | 40° | 12 % | 48 | 3.1 |  | ways 40° apart (acute); 3.1 over the ground |
| K3 | n221 | Alexandersbågen×Tolkisvägen | 1657, 423 | 3 | 87° | 1 % | 23 | 0.1 |  | next junction 23 away |
| K4 | n230 | Alexandersbågen×Västra Alexandersgatan | 1701, 400 | 3 | 107° | 14 % | 50 | 0.0 |  | 14 % grade on a way in |
| K28 | n151 | Borgnäsvägen×Fallasvägen | 490, 230 | 3 | 93° | 5 % | 22 | 0.1 |  | next junction 22 away |
| K29 | n150 | Borgnäsvägen×Kungsvägen | 503, 247 | 3 | 79° | 2 % | 22 | 0.1 |  | next junction 22 away |
| K36 | n463 | Boxvägen×Grönkullavägen | -140, 1448 | 3 | 91° | 11 % | 25 | 1.0 |  | next junction 25 away |
| K43 | n6 | Byträskvägen×Nothusvägen | -33, 2033 | 3 | 46° | 2 % | 18 | 0.1 |  | next junction 18 away |
| K52 | n461 | Drägsbyvägen×v60 | 1089, 686 | 3 | 87° | 10 % | 22 | 0.2 |  | next junction 22 away |
| K79 | n319 | Gamla Veckjärvivägen×Veckjärvivägen | 2243, 309 | 3 | 89° | 8 % | 18 | 0.1 |  | next junction 18 away |
| K80 | n302 | Gamla Veckjärvivägen×Västra Tjärträsksvägen | 2228, 319 | 3 | 96° | 8 % | 18 | 0.3 |  | next junction 18 away |
| K84 | n369 | Golfvägen×Nestevägen | 509, 1248 | 3 | 89° | 11 % | 25 | 1.1 |  | next junction 25 away |
| K108 | n248 | Hjortronstigen×Järnbölevägen | 1668, 103 | 3 | 72° | 9 % | 19 | -0.1 |  | next junction 19 away |
| K112 | n298 | Humlavägen×Rönnvägen | 1969, 511 | 3 | 83° | 5 % | 24 | 0.0 |  | next junction 24 away |
| K142 | n51 | Kungsvägen×Söderveckoskivägen | 129, 337 | 3 | 83° | 2 % | 23 | 0.1 |  | next junction 23 away |
| K146 | n83 | Kungsvägen×v88 | 150, 328 | 3 | 74° | 1 % | 23 | 0.0 |  | next junction 23 away |
| K179 | n7 | Nevasvägen×Nothusvägen | -19, 2023 | 3 | 98° | 2 % | 18 | 0.2 |  | next junction 18 away |
| K186 | n242 | Näsevägen×Tolkisvägen | 1648, 402 | 3 | 80° | 4 % | 23 | 0.3 |  | next junction 23 away |
| K189 | n106 | Pedersvägen×Svartbäcksvägen | 679, 1953 | 3 | 45° | 5 % | 20 | -0.2 |  | next junction 20 away |
| K218 | n300 | Rönnvägen×Strandgatan×Tarkisvägen | 1956, 531 | 3 | 97° | 5 % | 24 | 0.2 |  | next junction 24 away |
| K226 | n267 | Skyttevägen×Vessövägen | 2526, 2087 | 3 | 49° | 4 % | 15 | -0.1 |  | next junction 15 away |
| K229 | n268 | Sondbyvägen×Storuddsvägen.2×Vessövägen | 2538, 2097 | 3 | 59° | 4 % | 15 | 0.4 |  | next junction 15 away |
| K231 | n107 | Spjutsundsvägen×Svartbäcksvägen | 675, 1972 | 3 | 73° | 5 % | 20 | 0.1 |  | next junction 20 away |
| K15 | n249 | Bergstavägen×Finnbyvägen | 1622, 58 | 3 | 89° | 8 % | 50 | 3.8 |  | 3.8 over the ground |
| K88 | n49 | Hagalundsvägen×Oljevägen×Yrjasvägen | 329, 1018 | 4 | 34° | 1 % | 119 | 0.2 |  | ways 34° apart (acute) |
| K153 | n419 | Lovisavägen×v66×v67 | 2037, 11 | 4 | 32° | 3 % | 42 | -0.0 |  | ways 32° apart (acute) |
| K242 | n410 | Västra Mannerheimleden×v61×v63 | 1460, 382 | 4 | 34° | 3 % | 55 | -0.0 |  | ways 34° apart (acute) |
| K244 | n285 | Vålax Övre by×Vålaxvägen | 2970, 1729 | 3 | 40° | 1 % | 384 | 0.0 |  | ways 40° apart (acute) |
| K247 | n501 | v88×v89 | 119, 287 | 3 | 35° | 2 % | 51 | 0.3 |  | ways 35° apart (acute) |

## Traffic held, by junction

Measured on an earlier build of the map: the node ids are the same, but some of the junctions have changed since (above).

Benchmark: `node scripts/trafficbench.cjs 1,2,3 2 240`. Twice the normal traffic, about 340 vehicles, 240 s each
after a 60 s warm-up:

| seed | car speed | fleet speed | held | at red lights | held over 30 s |
|---|---|---|---|---|---|
| 1 | 11.88 | 10.89 | 1.0 % | 1.2 % | 2 |
| 2 | 11.86 | 10.88 | 1.6 % | 1.0 % | 5 |
| 3 | 11.72 | 10.77 | 1.9 % | 1.4 % | 10 |

Why they were held, all three together: their turn at a junction (`j:turn`, 1051), the car ahead (896), the fleet's
path ahead taken (628), a truck or bus at the junction (`j:big`, 215), a truck (197), the queue at a tip
(156), the main road (`j:main`, 137), no room past the junction (`j:box`, 79). Vehicle-seconds held at each
junction, red lights not counted (about a quarter of all holds are on open road, `-`, not at a junction):

| node | junction | vehicle-seconds held | control |
|---|---|---|---|
| n312 | Industrivägen×Werner Söderströms gata | 344 |  |
| n327 | Sannäsvägen×Veckjärvivägen | 187 | lights |
| n21 | Boxvägen×Grönkullavägen×Nya Borgåvägen×Spjutsundsvägen | 186 | lights |
| n261 | Finnbyvägen×Järnbölevägen | 172 |  |
| n314 | Lovisavägen×Mannerheimgatan×Veckjärvivägen×Wittenbergsgatan | 148 | lights |
| n183 | Emsalövägen×Långsandsvägen | 144 |  |
| n307 | Karhukorpivägen×Matsvägen | 97 |  |
| n181 | Emsalövägen×Lisusvägen | 84 |  |
| n248 | Hjortronstigen×Järnbölevägen | 82 |  |
| n124 | Helsingforsvägen×Tjusterbyvägen | 78 | lights |
| n149 | Helsingforsvägen×Nestevägen×Oljevägen | 67 | lights |
| n125 | Helsingforsvägen×Kullo gårds väg×Söderveckoskivägen | 54 | lights |
| n350 | Björkdalsvägen×Matsvägen | 45 |  |
| n244 | Gamla Helsingforsvägen×Västra Mannerheimleden | 27 |  |
| n236 | Mörskomvägen×Skarpensvägen | 23 |  |
| n319 | Gamla Veckjärvivägen×Veckjärvivägen | 23 |  |
| n260 | Mannerheimgatan×Sibeliusbulevarden×Werner Söderströms gata | 23 |  |

- Industrivägen × Werner Söderströms gata (n312) holds the most, with no shape flag: a busy unlit T in the town grid.
  Candidates: lights, or give-way marking that makes Industrivägen the minor road. Measure the reasons held there first.
- The lit ones' holds are mostly the queue behind the light. They run as they should.

### After the first fix: close junction pairs

The benchmark above ran with the page stepping on the real clock before the script took over, so a seed did not
give the same result twice. It now holds the world still from the start (`globalThis.__startPaused`). The same
command, deterministic, before and after the pair rule (a car takes two junctions this close at once or waits:
see the rules below):

| seed | held, before → after | held over 30 s, before → after | car speed | fleet speed |
|---|---|---|---|---|
| 1 | 1.5 % → 1.3 % | 6 → 2 | 11.85 → 11.86 | 10.82 → 10.83 |
| 2 | 2.0 % → 1.2 % | 13 → 2 | 11.77 → 11.89 | 10.87 → 11.00 |
| 3 | 2.5 % → 1.2 % | 18 → 0 | 11.66 → 11.84 | 10.74 → 10.80 |

Before, Emsalövägen's pair (n181, n183) and Järnbölevägen's (n261, n248) held the most on every seed. Two cars from
either end, each turning off at the far junction, stood in each other's box for good (`tests/junctionpair.test.js`
stages it). After, none of the four is in any seed's top ten. What holds now is mostly the lit junctions n149, n260 and
n314, then n21 and n312 (trucks and buses at the junction: `j:big`).

## Trips and queue-aware routing: no other way round

Road cars can drive trips (a goal, the cheapest way, `traffic.js`), but trips are switched off because they overload the
main roads' junctions. With trips on, the headless stress run (stress 3, 240 s, seeds 1–3) holds about 15.5 % of car
time, against 4.6 % for the random tours. The trips now also count the measured queues (`congest`). With them on,
only about 1.5 % of a trip's junction choices change, even at seven times the cost per queued car, and the held share
stays the same. The map's streets have almost no other way between the trips' goals. The queues are on the corridors
every trip must use:

- Västra Mannerheimleden: n252, n251, n244, n228.
- Helsingforsvägen: n231, n125, n124.
- Nya Borgåvägen: n21.

This is junction capacity, not routing. Those junctions need more room (turn lanes, a roundabout, lights) before trips
can be switched on.

## Rules the traffic follows (EU / Finland)

What the vehicles in `src/world/vehicles.js` and `src/world/fleet.js` do at a junction. These rules decide what
counts as a badly flowing junction above.

- Right-hand traffic. Every road has a lane each way. A path's lane is to the right of the road's line by the way
  it is driven (`laneAt`), so the two directions never share a lane.
- At a junction without lights or signs, **give way to traffic from the right**. A car from a minor road (a smaller
  road class: `majorAt`) gives way to the main road, as if it had a give-way sign. A car turning left across the
  oncoming lane gives way to oncoming traffic going straight on.
- At **traffic lights**: stop at red, and at amber when it can stop in time. A vehicle doesn't drive into the
  junction on green unless there is room for it past it ("don't block the box", `roomPast`). The all-red phase
  waits for the box to clear.
- At a **roundabout**: give way to traffic on the ring, and go on to the ring only with room past the way out
  (`ringYield`, `exitFull`).
- **Buses** pulling out of a stop in a built-up area are given way to.
- **Don't stop in a junction you can't leave.** Where two junctions are so close that the second's box starts before
  the first's ends, a car goes into the first only when it can also have its turn in the second, and takes both at
  once.
- Trucks and buses at a junction without lights: they don't go into its box without room past it for the whole
  vehicle (`junctionYield`), the same as everyone at lights. A bus there still goes before cars, but not into a
  queue standing across the junction. That queue is buses for Borgå bus station backing up across n312. With
  this rule they wait short of the junction, and the score barely moves (held 1.3/1.2/1.2 % → 1.4/1.2/1.3 %;
  holds for a truck or bus in the junction, `j:big`, about halved). The real limit there is the bus station's
  capacity.
- A waiting car that has waited longest gets the next turn (`prio`, after `PATIENCE`); one that has waited for the
  right longer than `CAR_PATIENT` goes. These release deadlocks where everyone yields to someone.
- Speed limits by road class and in town, and lower for trucks (92) and in snow (`src/world/speeds.js`).
