# Intersection review (main map)

The main map's junctions as built from OpenStreetMap, checked for shape and for how traffic flows through them.
Names are the debug mode's (K-numbers, `src/debuglog.js` `nameNodes`) with the network's node id (`nNN`, as
`scripts/trafficbench.cjs` reports them). Coordinates are map units (1 unit ≈ 1.35 m).

Regenerate the table: `bun scripts/junctionreview.js` (add `all` for every junction, flagged or not). The tables
below are from before the fixes (next two sections).

## Method

Shape, `scripts/junctionreview.js`: every junction with three or more ways in (roundabouts left out), from the
road network the game builds (`tests/mainmap.js`):

- **ways in**: five or more is flagged (hard to give each a fair turn without lights).
- **sharpest angle** between two ways in, measured 8 units out: under 30° flagged, under 40° flagged as acute. Under
  40° the turn between them is a hairpin for a truck, and its driver cannot see along the other way.
- **steepest way in**: the steepest grade over the first 12 units out. Over 12 % flagged, over 20 % bad. A vehicle
  stopped on it has to start uphill, and one coming over the crest sees the junction late. (Road design guidance,
  Finland's included, keeps the last stretch before a junction nearly level, a few per cent at most.)
- **next junction**: under 25 units (about 34 m) flagged, under 15 bad. There is room for one or two cars between
  them, so a queue at one runs into the other.
- **over ground**: how far the junction stands over the natural ground. Over 2.5 flagged. See "junctions lifted by a
  bridge" below.
- **lights**: whether `L.map.lights` gives it traffic lights.

Flow, `node scripts/trafficbench.cjs 1,2,3 2 240`: three seeds at twice the normal traffic, 240 s of game time each,
on the dev server. It reports the share of vehicle time spent held, and which junctions held them and why.

## Fixed: junctions humped by streams (issue #236)

Most lifted junctions were not by a road bridge. Any road over water got a deck 3.6 over it, so a stream 2 to 3 units
wide within a few units of a junction lifted it by about 3. The map build now crosses water narrower than 6 units on a
culvert. All such junctions are down, the whole "second group" below among them. `tests/junctions.test.js` keeps them
there.

## Fixed: steep ways into junctions by road bridges (issue #236)

Eight junctions are lifted by a road bridge beside them: K34, K106, K66, K15, and four where the motorway's ramps meet
Sköldviksvägen and Nestevägen (n370, n374, n372, n378 at this build), which this review missed.

They stay where they are, still 3.6 to 5.1 over the ground, and the roads now climb to them at 11 % (`gentleRamps`,
`scripts/worldmap/net.js`). Where a road is more than 2.4 over the ground the game draws it on piers, so the longer
approaches show as low viaducts. The motorway ramps have only about 14 units to climb in after leaving their lane, so
they stay steep (up to 43 %, down from 81 %); only lorries drive them.

Moving the junctions, as proposed below, was not done: 35 units is about 280 m of the real place (the map is 8 m to a
unit, not 1.35).

Traffic (a throwaway headless count on `tests/mainmap.js`, seeds 1 to 9, twice the traffic, 240 s, before #237 was
merged in) is unchanged: 3.7 % held on average
before and after both fixes, with single seeds between 3.0 and 4.7 %. Its figures are not comparable with those below.

## Fixed: Kullo gårds väg on top of the motorway (K79)

At K79 (Golfvägen × Kullo gårds väg) the road doubled back and ran over Riksväg 7. It is now one curve clear of it
(`scripts/worldmap/nudge.js`).

## The systematic fault: junctions lifted by a bridge

`heightsOf` (`src/world/roadgraph.js`) lays a new road's heights: ground, then a bump for each road it bridges over
(the deck 6.8 over the road below, flat for 6 units either side, ramping down at 1 in 7), smoothed, then eased to the
two end nodes' heights over 14 units. The map build (`scripts/worldmap.js` → `writeNet`) builds the OpenStreetMap ways
one by one. When a way that bridges something starts at a junction that is not there yet, its new end node takes the
height the bridge ramp has there. When the crossing is under about 45 units from that end, that height is most of
the deck's height. Every road built later that meets the node is eased up to it over 14 units. The junction then sits
on a spike: 3–6 units over the ground, with grades of 25–50 % on the ways in.

The bridge's own way is fine (it carries on up to the deck); the other ways are the steep ones. Vehicles take
these spikes at full speed, and the junction can't be seen from the ways in.

Cases: the junction's height over the natural ground, the steepest way in, and the one way that keeps rising past
it within 40 units. For K34 and K106 that way is a bridge. For K66 and K15 (40 apart on Finnbyvägen) it is likely
the same, not yet checked against the terrain:

| K | node | junction | over ground | steepest | the way rising on past it |
|---|---|---|---|---|---|
| K34 | n21 | Boxvägen × Grönkullavägen × Nya Borgåvägen × Spjutsundsvägen | 6.1 | 49 % | Spjutsundsvägen (over the E18), +1.0 more 16 units out |
| K106 | n126 | Helsingforsvägen × Åminsbyvägen | 4.7 | 41 % | Åminsbyvägen, +0.8 more 15 units out |
| K66 | n261 | Finnbyvägen × Järnbölevägen | 3.8 | 37 % | Finnbyvägen, +1.9 more 22 units out |
| K15 | n249 | Bergstavägen × Finnbyvägen | 3.6 | 30 % | Finnbyvägen (the same rise, from its other end), +1.3 more 19 units out |

A second group stands 2.5–3.4 over the ground with *every* way falling away from it: a hump, not a ramp. These
are K48 (n224), K84 (n49), K25 (n46), K58 (n181), K87 (n225), K97 (n208), K103 (n124), K209 (n135), K145 (n51) and
K43 (n137). The cause isn't confirmed. It may be the same easing, from a road built through the node first on
higher ground (each later road is eased up to the node over 14 units), or a real knoll in the elevation model.
Check each against the terrain in the map build. The same map test (step 3 below) would catch them.

**Proposed fix (map build).** Changing this needs a rebuild of `public/map/main/` with `bun scripts/worldmap.js`,
which needs the OpenStreetMap cache and the National Land Survey's elevation model. Both are fetched from outside, so
it could not be done in this session.

1. In `heightsOf`, give a new end node (y0 or y1 null) the ground's height, not the ramp's. The ramp then starts
   at the junction. Where it is too steep (rise / distance to the deck's flat part over 1 in 7, about 14 %), refuse
   the way as built and report it. The fix is then the map's own (step 2), not a buried spike.
2. For a refused way, move the junction away from the bridge along the way that is not the bridge's, keeping its
   rough place, until the ramp fits at 1 in 7 or gentler. For K34 that is about 35 units along Boxvägen, as
   proposed: the deck's top is about 7 over the ground there, 1 in 7 needs about 49 units, and there are 15. Boxvägen
   leaves the junction about 150° round from Spjutsundsvägen, so that moves it straight away from the bridge.
3. Add a map test: no junction more than 1.5 over the natural ground, no way into a junction steeper than 12 %
   over its first 12 units.

## K34 (n21): Boxvägen × Grönkullavägen × Nya Borgåvägen × Spjutsundsvägen

The worst on the map, flagged on four counts:

- **Five ways in** (Nya Borgåvägen runs through it, plus Boxvägen, Grönkullavägen and Spjutsundsvägen).
- **29° between two of them.**
- **Lifted 6.1 by the Spjutsundsvägen bridge** (above): grades of up to 49 % on the four ways that are not the
  bridge's.
- **Traffic lights**, which hold every way while the others go: with five ways in, each one's green is short.

Tried in this session: a roundabout in its place (radius 9, and 12), every way on to the ring. It held traffic
*more* than the lights: in the benchmark (seed 2, twice the traffic, 240 s), 4.8 % of vehicle time held with
radius 9, 6.4 % with radius 12, against 1.4 % with the lights. K34 was the worst place on the map with the
roundabout. The held vehicles were cars on the ring waiting for room on a way out, and ways in queued behind them.
A ring with five ways and one lane can't drain the Nya Borgåvägen through traffic. That was reverted.

Proposed instead (map build, as above): move the junction about 35 units along Boxvägen, away from the E18, so that
Spjutsundsvägen rises to its bridge from ground level at 1 in 7. That also separates Grönkullavägen's and
Boxvägen's mouths (the 29° pair), and keeps the lights.

## Ranked table

The flagged junctions, worst first (`bun scripts/junctionreview.js`, as of this review).

| K | node | junction | at (x, z) | ways | sharpest angle | steepest way in | next junction | over ground | lights | problems |
|---|---|---|---|---|---|---|---|---|---|---|
| K34 | n21 | Boxvägen×Grönkullavägen×Nya Borgåvägen×Spjutsundsvägen | -131, 1471 | 5 | 29° | 49 % | 137 | 6.1 | yes | 5 ways in; ways 29° apart; 49 % grade on a way in; 6.1 over the ground |
| K43 | n137 | Drägsby gårds väg×Helsingforsvägen | 1070, 671 | 3 | 89° | 21 % | 10 | 2.5 |  | 21 % grade on a way in; next junction 10 away; 2.5 over the ground |
| K58 | n181 | Emsalövägen×Lisusvägen | 1619, 2372 | 3 | 83° | 22 % | 15 | 3.1 |  | 22 % grade on a way in; next junction 15 away; 3.1 over the ground |
| K106 | n126 | Helsingforsvägen×Åminsbyvägen | 781, 874 | 3 | 35° | 41 % | 154 | 4.7 |  | ways 35° apart (acute); 41 % grade on a way in; 4.7 over the ground |
| K66 | n261 | Finnbyvägen×Järnbölevägen | 1644, 92 | 3 | 69° | 37 % | 15 | 3.8 |  | 37 % grade on a way in; next junction 15 away; 3.8 over the ground |
| K84 | n49 | Hagalundsvägen×Oljevägen×Yrjasvägen | 329, 1018 | 4 | 34° | 24 % | 119 | 3.2 |  | ways 34° apart (acute); 24 % grade on a way in; 3.2 over the ground |
| K45 | n123 | Drägsbyvägen×Helsingforsvägen | 1080, 668 | 3 | 98° | 17 % | 10 | 0.1 |  | 17 % grade on a way in; next junction 10 away |
| K82 | n175 | Grundviksvägen×Londbölevägen×Snäckviksvägen | 1986, 1686 | 3 | 81° | 15 % | 10 | 0.2 |  | 15 % grade on a way in; next junction 10 away |
| K15 | n249 | Bergstavägen×Finnbyvägen | 1622, 58 | 3 | 89° | 30 % | 40 | 3.6 |  | 30 % grade on a way in; 3.6 over the ground |
| K25 | n46 | Borgbyvägen×Kungsvägen | -66, 485 | 3 | 75° | 23 % | 42 | 3.2 |  | 23 % grade on a way in; 3.2 over the ground |
| K48 | n224 | Drägsbyvägen×Tolkisvägen | 1278, 944 | 3 | 92° | 27 % | 37 | 3.4 |  | 27 % grade on a way in; 3.4 over the ground |
| K87 | n225 | Hammarsvägen×Tolkisvägen | 1473, 633 | 3 | 86° | 23 % | 70 | 2.9 |  | 23 % grade on a way in; 2.9 over the ground |
| K97 | n208 | Helsingforsvägen×Karelarbyvägen | 1351, 570 | 3 | 89° | 23 % | 44 | 3.1 |  | 23 % grade on a way in; 3.1 over the ground |
| K103 | n124 | Helsingforsvägen×Tjusterbyvägen | 972, 727 | 3 | 77° | 22 % | 87 | 3.0 | yes | 22 % grade on a way in; 3.0 over the ground |
| K209 | n135 | Storkärrsvägen×Tjusterbyvägen | 941, 529 | 3 | 74° | 22 % | 117 | 2.9 |  | 22 % grade on a way in; 2.9 over the ground |
| K5 | n234 | Alexandersgatan×Biskopsgatan | 1769, 372 | 4 | 90° | 4 % | 13 | 0.0 | yes | next junction 13 away |
| K6 | n241 | Alexandersgatan×Fredsgatan | 1780, 366 | 4 | 90° | 2 % | 13 | 0.0 |  | next junction 13 away |
| K7 | n316 | Alexandersgatan×Sibeliusbulevarden | 1855, 331 | 4 | 89° | 9 % | 8 | 0.1 |  | next junction 8 away |
| K9 | n322 | Alexandersgatan×Vårbergavägen×Wittenbergsgatan | 1863, 328 | 3 | 90° | 6 % | 8 | 0.1 |  | next junction 8 away |
| K14 | n75 | Anttilantie×Silta-Heikantie | -209, -180 | 3 | 57° | 20 % | 65 | 0.2 |  | 20 % grade on a way in |
| K17 | n238 | Biskopsgatan×Mannerheimgatan | 1746, 323 | 3 | 90° | 6 % | 13 | 0.0 |  | next junction 13 away |
| K23 | n350 | Björkdalsvägen×Matsvägen | 2706, 526 | 3 | 90° | 8 % | 11 | 0.1 |  | next junction 11 away |
| K28 | n150 | Borgnäsvägen×Kungsvägen | 503, 247 | 3 | 79° | 13 % | 22 | 1.4 |  | 13 % grade on a way in; next junction 22 away |
| K59 | n183 | Emsalövägen×Långsandsvägen | 1623, 2357 | 3 | 93° | 8 % | 15 | 0.5 |  | next junction 15 away |
| K69 | n226 | Fredsgatan×Mannerheimgatan | 1758, 318 | 3 | 90° | 4 % | 13 | 0.2 |  | next junction 13 away |
| K105 | n133 | Helsingforsvägen×v1 | 1098, 659 | 3 | 78° | 16 % | 20 | 0.1 | yes | 16 % grade on a way in; next junction 20 away |
| K129 | n307 | Karhukorpivägen×Matsvägen | 2697, 533 | 3 | 91° | 5 % | 11 | 0.3 |  | next junction 11 away |
| K145 | n51 | Kungsvägen×Söderveckoskivägen | 129, 337 | 3 | 83° | 14 % | 23 | 2.2 |  | 14 % grade on a way in; next junction 23 away |
| K152 | n177 | Londbölevägen×Svedjenäsvägen | 1981, 1678 | 3 | 89° | 9 % | 10 | 0.3 |  | next junction 10 away |
| K157 | n337 | Långmalmsvägen×Majviksvägen | 2831, 2087 | 3 | 61° | 5 % | 9 | 0.1 |  | next junction 9 away |
| K161 | n335 | Majviksvägen×Sondbyvägen | 2832, 2096 | 3 | 116° | 7 % | 9 | 0.0 |  | next junction 9 away |
| K180 | n102 | Nikubyvägen.2×Svartbäcksvägen | 659, 1830 | 3 | 98° | 5 % | 15 | 0.0 |  | next junction 15 away |
| K181 | n111 | Nikubyvägen×Nikubyvägen.2 | 666, 1817 | 3 | 89° | 3 % | 15 | 0.1 |  | next junction 15 away |
| K187 | n242 | Näsevägen×Tolkisvägen | 1642, 388 | 3 | 82° | 2 % | 14 | 0.1 |  | next junction 14 away |
| K207 | n42 | Spjutsundsvägen×Storuddsvägen | 607, 1965 | 3 | 29° | 3 % | 68 | 0.1 |  | ways 29° apart |
| K216 | n228 | Tolkisvägen×Västra Mannerheimleden | 1637, 374 | 3 | 91° | 5 % | 14 | 0.1 |  | next junction 14 away |
| K90 | n91 | Hannusasstigen×Hannusasstigen.2 | 146, 300 | 3 | 35° | 14 % | 28 | 0.3 |  | ways 35° apart (acute); 14 % grade on a way in |
| K27 | n151 | Borgnäsvägen×Fallasvägen | 490, 230 | 3 | 93° | 6 % | 22 | 0.1 |  | next junction 22 away |
| K36 | n129 | Brasasvägen×Hoplaxvägen | 974, 954 | 3 | 93° | 12 % | 183 | 0.1 |  | 12 % grade on a way in |
| K37 | n128 | Brasasvägen×Svartsåvägen | 1086, 780 | 3 | 48° | 12 % | 62 | 0.1 |  | 12 % grade on a way in |
| K40 | n6 | Byträskvägen×Nothusvägen | -33, 2033 | 3 | 46° | 6 % | 18 | 0.1 |  | next junction 18 away |
| K49 | n134 | Drägsbyvägen×v1 | 1089, 687 | 3 | 71° | 6 % | 21 | 0.2 |  | next junction 21 away |
| K75 | n319 | Gamla Veckjärvivägen×Veckjärvivägen | 2243, 309 | 3 | 89° | 8 % | 18 | 0.1 |  | next junction 18 away |
| K76 | n302 | Gamla Veckjärvivägen×Västra Tjärträsksvägen | 2228, 319 | 3 | 96° | 12 % | 18 | 0.3 |  | next junction 18 away |
| K91 | n83 | Hannusasstigen×Kungsvägen | 150, 328 | 3 | 76° | 10 % | 23 | 0.6 |  | next junction 23 away |
| K94 | n330 | Hasselholmsvägen×Tungträsksvägen | 2531, 0 | 3 | 72° | 13 % | 133 | 0.7 |  | 13 % grade on a way in |
| K95 | n402 | Hax gård×Haxvägen | 1025, 133 | 3 | 57° | 14 % | 179 | 0.0 |  | 14 % grade on a way in |
| K107 | n248 | Hjortronstigen×Järnbölevägen | 1658, 98 | 3 | 77° | 10 % | 15 | 0.3 |  | next junction 15 away |
| K110 | n298 | Humlavägen×Rönnvägen | 1969, 511 | 3 | 83° | 3 % | 24 | 0.0 |  | next junction 24 away |
| K128 | n5 | Kalkstrandsvägen×Nothusvägen | -103, 2073 | 3 | 68° | 17 % | 80 | 0.4 |  | 17 % grade on a way in |
| K136 | n1 | Kitövägen×Storuddsvägen | 613, 2088 | 3 | 86° | 14 % | 123 | 0.3 |  | 14 % grade on a way in |
| K175 | n236 | Mörskomvägen×Skarpensvägen | 1858, 81 | 3 | 71° | 12 % | 45 | 0.1 |  | 12 % grade on a way in |
| K177 | n7 | Nevasvägen×Nothusvägen | -19, 2023 | 3 | 98° | 7 % | 18 | 0.2 |  | next junction 18 away |
| K182 | n101 | Nikubyvägen×Svartbäcksvägen | 643, 1813 | 3 | 50° | 1 % | 24 | 0.2 |  | next junction 24 away |
| K190 | n106 | Pedersvägen×Svartbäcksvägen | 674, 1948 | 3 | 60° | 4 % | 24 | 0.1 |  | next junction 24 away |
| K200 | n300 | Rönnvägen×Strandgatan×Tarkisvägen | 1956, 531 | 3 | 97° | 6 % | 24 | 0.2 |  | next junction 24 away |
| K205 | n267 | Skyttevägen×Vessövägen | 2526, 2087 | 3 | 49° | 8 % | 15 | -0.1 |  | next junction 15 away |
| K206 | n268 | Sondbyvägen×Storuddsvägen.2×Vessövägen | 2538, 2097 | 3 | 59° | 10 % | 15 | 0.4 |  | next junction 15 away |
| K208 | n107 | Spjutsundsvägen×Svartbäcksvägen | 675, 1972 | 3 | 79° | 7 % | 24 | 0.1 |  | next junction 24 away |
| K219 | n347 | Ylikevägen×Örnviksvägen | 3077, 444 | 3 | 70° | 12 % | 184 | 0.2 |  | 12 % grade on a way in |
| K211 | n214 | Strandgatan×Svinövägen | 1818, 472 | 3 | 39° | 10 % | 83 | 0.4 |  | ways 39° apart (acute) |
| K218 | n285 | Vålax Övre by×Vålaxvägen | 2970, 1729 | 3 | 40° | 3 % | 384 | 0.0 |  | ways 40° apart (acute) |

## Traffic held, by junction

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

| K | node | junction | vehicle-seconds held | control |
|---|---|---|---|---|
| K119 | n312 | Industrivägen×Werner Söderströms gata | 344 |  |
| K201 | n327 | Sannäsvägen×Veckjärvivägen | 187 | lights |
| K34 | n21 | Boxvägen×Grönkullavägen×Nya Borgåvägen×Spjutsundsvägen | 186 | lights |
| K66 | n261 | Finnbyvägen×Järnbölevägen | 172 |  |
| K154 | n314 | Lovisavägen×Mannerheimgatan×Veckjärvivägen×Wittenbergsgatan | 148 | lights |
| K59 | n183 | Emsalövägen×Långsandsvägen | 144 |  |
| K129 | n307 | Karhukorpivägen×Matsvägen | 97 |  |
| K58 | n181 | Emsalövägen×Lisusvägen | 84 |  |
| K107 | n248 | Hjortronstigen×Järnbölevägen | 82 |  |
| K103 | n124 | Helsingforsvägen×Tjusterbyvägen | 78 | lights |
| K100 | n149 | Helsingforsvägen×Nestevägen×Oljevägen | 67 | lights |
| K99 | n125 | Helsingforsvägen×Kullo gårds väg×Söderveckoskivägen | 54 | lights |
| K23 | n350 | Björkdalsvägen×Matsvägen | 45 |  |
| K72 | n244 | Gamla Helsingforsvägen×Västra Mannerheimleden | 27 |  |
| K175 | n236 | Mörskomvägen×Skarpensvägen | 23 |  |
| K75 | n319 | Gamla Veckjärvivägen×Veckjärvivägen | 23 |  |
| K162 | n260 | Mannerheimgatan×Sibeliusbulevarden×Werner Söderströms gata | 23 |  |

Read with the shape table above:

- **K119** (Industrivägen × Werner Söderströms gata) holds the most, with no shape flag. A busy unlit T in the
  town grid (K162's lights are 124 units on along Werner Söderströms gata). Candidates: lights, or a give-way
  marking that makes Industrivägen the minor road, so Werner Söderströms gata flows. Measure the reasons held there
  first (the benchmark gives them for the whole map, not per junction).
- **K34** holds the most of the lit junctions (five ways, short greens), and it is the worst for shape (above).
- **K66, K58 and K59**: shape flags (lifted, steep, close neighbours) and real holds. K66 and K107 are 15 apart on
  Järnbölevägen, and K58 and K59 are 15 apart on Emsalövägen: one queue backs up into the other junction.
- **K201, K154, K103, K100, K99** are lit, and their holds are mostly the queue behind the light. They run as they
  should.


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

Before, K58 and K59 (n181, n183) and K66 and K107 (n261, n248) held the most on every seed. Two cars from either
end, each turning off at the far junction, stood in each other's box for good (`tests/junctionpair.test.js`
stages it). After, none of the four is in any seed's top ten. What holds now is mostly K100 (n149, lit), K162
(n260, lit), K154 (n314, lit), K34 (n21) and K119 (n312, trucks and buses at the junction: `j:big`).

## Trips and queue-aware routing: no other way round

Road cars can drive trips (a goal, the cheapest way, `traffic.js`), but trips are switched off because they overload the
main roads' junctions. With trips on, the headless stress run (stress 3, 240 s, seeds 1–3) holds about 15.5 % of car
time, against 4.6 % for the random tours. The trips now also count the measured queues (`congest`). With them on,
only about 1.5 % of a trip's junction choices change, even at seven times the cost per queued car, and the held share
stays the same. The map's streets have almost no other way between the trips' goals. The queues are on the corridors
every trip must use:

- Västra Mannerheimleden: n252, n251, n244, n228.
- Helsingforsvägen: n231, n125, n124.
- K34 (n21).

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
  queue standing across the junction. That queue is buses for Borgå bus station backing up across K119. With
  this rule they wait short of the junction, and the score barely moves (held 1.3/1.2/1.2 % → 1.4/1.2/1.3 %;
  holds for a truck or bus in the junction, `j:big`, about halved). The real limit there is the bus station's
  capacity.
- A waiting car that has waited longest gets the next turn (`prio`, after `PATIENCE`); one that has waited for the
  right longer than `CAR_PATIENT` goes. These release deadlocks where everyone yields to someone.
- Speed limits by road class and in town, and lower for trucks (92) and in snow (`src/world/speeds.js`).
