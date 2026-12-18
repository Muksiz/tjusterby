# Game design

An overview of how Tjusterby Tycoon currently plays. The game is in active development and has not been published anywhere, so nothing here is set in stone — any system, number or direction can change freely. Check `src/game.js` (and `src/paper.js` for the newspaper) for the actual constants and rules, and [architecture.md](architecture.md) for where the code lives.

## Tone and feel

- **Swedish local parody.** Everything the player sees is in Swedish. Places are real (Borgå, Tjusterby, Sköldvik, Lovisa); people and companies are a mix of real (the tanker Eagle S at Sköldvik) and invented, and everything printed in Borgåbladet is invented. Hockey stickers are drawn badges, not real club logos.
- **Borgå as it is.** In the middle of town, apartment blocks line the streets; round them stand row houses and single homes, and Old Porvoo keeps its wooden houses. The countryside is sparsely built, and every house there has a small road or dirt drive to it. The small roads are only for looks: nothing drives on them.
- **Visual feedback on the map.** Purchases and events show up on the 3D map — fleets on the roads, construction sites, track, data centres, floods and festivals.
- **Map controls.** Use the three top buttons to cycle through time, season and weather separately. Hover or tap to get the choices directly. The map remembers all three settings. Morgon, Dag, Kväll and Natt hold a time until Dygn resumes the clock. Weather choices are Klart, Halvklart, Mulet, Dimma, Regn, Åska, Snö and Auto. Auto resumes seasonal weather.
- **On foot and by car.** Wheeling in past the map's closest zoom steps down to the ground at the spot zoomed towards (a smooth dive): WASD walks, Shift runs, the mouse looks round (a click on the map takes the pointer; a drag works too). While on foot, a selector beside the car button chooses between the **green BMW M5 saloon (G90)** and the **baby-blue Toyota GR Supra coupe (A90)** (exit the car first to switch; the choice is remembered). The button at the bottom right (or F) gets into the chosen car beside you and out again by its driver's door; the car stays parked where it was left and its engine idles, fading as you walk away. W progressively opens the throttle.
  - **BMW M5 (G90, AWD plug-in hybrid V8):** Always in Sport Plus with DSC on by default, reaching 100 km/h from rest in about 3.8 s on dry asphalt, 4.8 s in rain and 8 s on snow. Hybrid assist and regenerative braking work automatically. Launch control reaches 100 km/h in about 3.5 s and 200 in 10.9 s, with the M Driver’s Package limiter at 305 km/h. Braking from 100 km/h takes about 26 m on dry asphalt, 35 m in rain and 42 m on snow.
  - **Toyota GR Supra 3.0 (A90, RWD turbo inline-6):** Lighter (1,570 kg), shorter-wheelbase pure rear-wheel-drive sports coupe with no hybrid mode, sharper turn-in, stiffer suspension, and shorter braking (~36 m from 100 km/h on dry asphalt, ~49 m in rain, ~58 m on snow). Always in Sport with VSC on by default, reaching 100 km/h in ~4.3 s (~3.97 s with launch control), 200 km/h in ~14 s, and a top speed of 285 km/h. Turning VSC off lets the rear step out eagerly under power.
  For launch control, hold Shift and W at rest until LAUNCH appears in the cockpit, then release Shift. With launch control the tyres chirp as the car pulls away and quieten by 24 km/h. Each car's eight-speed gearbox briefly cuts torque, shifts more softly under light load and blips the engine on downshifts. Hard upshifts produce an exhaust thump, hot high-RPM downshifts and manual redline bounces crackle, and lift-off emits richer heat- and load-dependent overrun burbles with subtle daytime and bright nighttime exhaust flames. Short steering taps give fine corrections, with strong high-speed cornering grip, lateral cornering body roll (stiffer on the Supra than the heavier M5), trail-braking front bite, subtle lift-off turn-in/rotation, quicker centring and opposite lock to catch a slide. S brakes and then reverses (lighting white reverse lamps), letting go rolls to a stop, and the steering turns progressively less the faster it goes; a speedometer with the gear shows above the frame rate while driving; each car blends its own recorded exterior and cabin engine/exhaust sounds with synthesised road, subtle turbo rush, M5 hybrid whine and tyre sounds (`src/enginesound.js`) and follows the effects volume. C switches between chase and the driver’s seat with a car-specific moving steering wheel, live speed, gear, revs, road conditions, grip and slide angle (plus boost bar on the Supra or hybrid battery/power on the M5). The instrument display uses English throughout. The engine sound changes with the camera. On slippery roads ordinary turns run wider as the front tyres reach their limit. Hold Shift while turning to pull the handbrake, release it and steer against the slide to straighten out. Tyres squeal under hard braking or sliding, spin independently on driven axles, kick up smoke/dust/snow plumes when spinning or drifting plus wet-road rooster-tails at speed in rain, and lay temporary fading skid marks. Wet asphalt retains 74% of lateral and braking grip and winter asphalt 62%, with less grip off-road. The car rides on springs over the road's bumps and changes of grade. The chase camera moves with the car exactly (only its angle swings after the car's, and its height rides a softer spring over the car's, so the view stays smooth at any speed), sits a little further back at speed, swings back after the mouse turned it, and comes smoothly in front of a wall or a hill between it and the car. Neither the walker nor the car goes through houses, landmarks or the game's buildings, up slopes too steep, off a bridge's side or into deep water (shallows can be waded). Esc rises back to the map, and the wheel has to rest before zooming in can step down again. The panel is put away meanwhile. Only on the main map, and only with a keyboard: there is no touch control for it. Traffic vehicles are solid and can damage the player's car. Trees and small props do not block it.
- **Driving controls.** Both cars use a fixed driving profile (Sport Plus on the M5, Sport on the Supra — not shown on the dash) and an eight-speed gearbox that starts in automatic mode (`D1`–`D8`, delaying kickdown and holding gears through bends). `R` toggles between automatic and manual (`M1`–`M8`) transmission while `F` enters and exits the car. In automatic mode, `Q` and `E` control cruise control (− / +): a single click jumps 10 km/h, holding either key adjusts speed continuously by 1 km/h with accelerating ramp speed for fine accuracy or quick sweeps, and accelerating, braking, pulling the handbrake, or switching to manual turns cruise control off. In manual mode, `Q` and `E` work as paddle shifters (down / up) with rev-match blips, over-rev protection, a gear rev limiter, and anti-stall downshifting near idle, and the chase HUD adds an RPM readout (`varv/min`). Like the real ZF 8-speed transmissions in both cars, stopping resets to `M1` and locks out `M3`–`M8` at 0 km/h, while tapping `E` at standstill selects `M2` for a gentler start with less wheelspin on snow or wet roads. Wheel acceleration, turbo spool, suspension squat, and power output follow each engine's RPM torque/power curve and gear ratios, so staying in the powerband pulls dramatically harder than short-shifting or lugging in a tall gear. `V` toggles stability control between on and off (DSC ON / DSC OFF on the M5; VSC ON / VSC OFF on the Supra); turning it off allows unrestricted wheelspin and slides. The dashboard flashes amber when stability control limits torque and shows `CC <speed>` when cruise control is active. The speed readout always shows road speed. Parking preserves DSC/VSC state, engine warmth and M5 charge for the same car, and resets cruise control and transmission mode to automatic.
- **Manual weather.** Every preset works in every season. Åska brings rain with intermittent lightning and thunder. Snö outside winter gives falling flakes only. In winter, selecting Snö activates the existing snow-shower traffic limit and snow accumulation, and the other manual presets stop the snowfall while keeping winter cover and ice.
- **Automatic daylight.** Each cycle lasts 20 minutes. Daylight lasts 12 minutes in spring, 15 in summer, 10 in autumn and 7 in winter. Sunrise is pale peach and lavender, with a warmer copper sunset in the west. Violet twilight gives way to an indigo horizon under the stars, then a cooler blue before dawn. Automatic seasons switch every two cycles (40 minutes), even when the player holds the sky at day or night.
- **The moon.** A full moon crosses the night sky from east to west and lights the water. 
- **Reflections.** At night the lit houses by the shore, the bridge lamps, Hammars' screen, the refinery flare and the tanker draw wavering columns of light on the water (not on the ice). The ice has a broad, dull sheen towards the low sun. Wet roads mirror the sky and the sun or moon, and at night the cars' headlights and tail lights. At dawn and dusk the windows facing the sun flare orange, seen with the sun behind the camera or beside it.
- **Rare nights.** A night can be one of three rare ones, each about one night in twelve, so a quarter of all nights bring something. A blood moon turns the moon copper and the sky and map red. Northern lights hang green and violet curtains over the north and tint the land and water. A meteor shower fills the sky with shooting stars, with a fireball every so often that lights up the map. Clouds hide them. They are only for looks.
- **Seasons.** The season button cycles through Sommar, Höst, Vinter, Vår and Årstider. Spring brings pale new birch leaves and cooler green fields. Autumn brings golden and rust-coloured birches among the evergreens, straw-coloured meadows and lower sunlight. The beachgoers and canoes appear only on dry summer days.
- **Seasonal weather.** Spring has short showers and the most morning fog. Each spring dawn has an 82% chance of mist in low areas, thinned by cloud cover. Autumn has the most frequent rain, with showers lasting 65–110 seconds. About 8% of autumn fronts instead bring light flurries lasting 18–35 seconds without accumulation. Winter snow showers have clear breaks while the ground stays white.
- **Summer weather.** Passing showers last 45–85 seconds. Roads and soil stay wet while the clouds clear. One in four showers brings distant lightning between clouds and a delayed rumble. About 46% of mornings have local mist that burns off as the sun climbs. Weather continues with the clock held at day or night. Summer rain has no effect on traffic or income.
- **Grass and grain.** Close up, grass tufts stand on the meadows and grain on the farm fields, in each crop's colour, swaying in the wind. They are harvested to stubble in autumn and gone in winter. Only for looks, and only on the main map.
- **Chimney smoke.** In winter some houses (about four in ten of those with a chimney) have a fire lit and smoke. It is only for looks.
- **Short playthroughs.** Target length is undecided; `bun run sim 4 ostbanan` and `bun run sim 4 googol` measure how long each route takes at 4 clicks/s.
- **Trade-offs and low-nag UI.** Growth tends to create friction elsewhere (anger, council mood, suspicion), and Borgåbladet waits on its button rather than popping up over the map.

## Core loop

1. **Click** silage bales on the map to sell hay; occasional golden bales pay a bonus.
2. **Buy buildings** (`BUILD`): tractors, tankers (`lastbil`), excavators (`grav`), dump trucks (`dumper`), buses, and later trains or data centres. Costs scale per purchase, most add anger, and early buildings retire once the game moves on (`stop`).
3. **Buy projects** (`PROJECTS`): one-off upgrades unlocked via `when(S)` that multiply income, add influence, unlock buildings or advance the story. Major construction projects also require enough excavators (`dig`) and dump trucks (`haul`).
4. **Influence** (`inflytande`): bought with brown envelopes (`kuvert`) and spent on projects requiring council approval.

## The fork

Once buses are running, the player chooses one of two routes (`S.route`):

- **Östbanan (good ending).** Build the railway to Helsinki, trains, Tjusterby C, freight, double track, fast train to Kotka, and the Hindhår airport (six stages ending with the first flight to Tel Aviv, `p_flyg`). Lovisa opens late on this route.
- **Googol (the bad route, no ending yet).** Data centres cost influence rather than money. At `FLOOD_DC` data centres Hammars sinks. The route has no ending for now (it is kept open): once its last project is bought the player can go on building data centres, but nothing ends the game. (GEM-1, the paperclip AI that used to end it, was removed in #310.)

## Villagers and the council

Split into two phases by the municipal election (`electionDue`):

- **Before the election (`S.ang`, 0–100%).** Buildings and projects raise villager anger, which cuts income. Sausage parties (`korvgrillfest`) lower it. At `BLOCKADE` (30%), tractors block the E18. On Östbanan anger doesn't fade on its own; on Googol it fades.
- **After the election (`S.cm`).** Villager anger is replaced by the moods of five councillors (`COUNCIL`), each with their own quirks (envelopes, lobster, trains/data centres, double influence, or incorruptible). Mood decays over time and is raised by envelopes (one councillor) or lobster dinners (all). Fewer than three yes votes (`MOOD_YES`) blocks influence purchases; the third happiest sets influence prices, and low average mood cuts income.

## Suspicion and Borgåbladet

- **Suspicion (`S.susp`, 0–100).** Envelopes, dinners and shady projects draw reporter Nina Nyfiken's attention. Borgåbladet starts hinting at `SUSP_DIG` and sharpens at `SUSP_CLOSE`. A full-page ad (`advertise`) reduces suspicion and slows future gains. Reaching 100 triggers an exposé (anger or mood hit); a second exposé (`EXPOSE_JAIL`) ends the game in Kervo prison.
- **Borgåbladet (`src/paper.js`).** Publishes regular editions on a timer and extra editions for major events (the fork, election, exposés, disasters). Each issue pulls from what happened since the last one (`note(P, kind, id)`): a lead headline, short news, two villager letters, a councillor quote, a poll, an ad and the weather.

## Fleets, events and side quests

- **Box Schakt & trucks.** Excavators and dump trucks unlock with the haulage firm. Drivers need coffee after `DUMP_SHIFT` seconds (solved by building Biltema at Kungsporten). One early dump truck carries a Jokerit sticker until Pedro sabotages it once per game, bankrupting Jokerit and switching the fleet to IFK. Villages also send timed gravel orders; Hax pays extra but breaks axles until `p_haxvag` paves the road.
- **Neste freight contracts** (Östbanan). Timed offers to loan trains for refinery freight — commuters complain and passenger income pauses, then Neste pays well.
- **Kreppelby.** Optional HQ and four skyscrapers on Jackarbyvägen for global income multipliers, unlocking a repeatable night cruise of classic American cars that calms villagers or the council.
- **Strömsberg.** On Östbanan, a toggleable fish ladder pays upkeep to generate influence and trigger Laxfest events in Saxby. On Googol, damming Borgå å makes data centres cheaper at the cost of dead salmon and protests.
- **Radio Gupi (`p_gupi`).** Mast on Teleberget (which becomes an island if Hammars floods) for an income boost, lower suspicion and in-car radio. If built after the flood, the builders forget the mast for a while.
- **Luck evens out (`luck`).** The random events draw from a small bag per kind (`S.luck`): each value is random, but over a few draws the luck averages out (exactly one gravel call in three from Hax, three axles in ten trips there, the waits between offers spread evenly over their range). Pedro's sabotage comes once, 100–300 s after the sticker. Contracts pay 1.75–2.05× the trains' lost income for 60–80 s, offered every 75–105 s; gravel orders come every 120–180 s, complaints every 85–125 s, rubbish contracts every 75–105 s. With the simulated player (`scripts/simplayer.js`, 4 clicks/s) 80 % of playthroughs end within about ±4 % of the median on Östbanan (about 47 min), and on Googol, which has no ending, the last project is bought within about −2 % to +5 % of the median (about 26 min); `tests/balance.test.js` checks seeded runs.
- **Ville (`p_ville`) & Benkku's statue (`p_benkku`).** Optional gambles skipped by the simulator: Ville's Åbo taxi runs earn cheap influence with a risk of hangovers or ditch crashes; Benkku's gold statue brings tourist income until villagers tear it down.

## Building roads

"Bygg vägar" lets the player edit the road network live on either board:

- **Six road types:** gravel (`grus`), cobblestone (`sten`), country road (`vag`), city avenue with street parking (`gata`), motorway (`motorvag`) and one-way motorway ramps (`ramp`).
- **Tools:** straight (`Rak`), curved (`Kurva`), upgrade (`Bygg om`) and bulldoze (`Riv`). Roads snap to existing endpoints/sides to form junctions, bridge over motorways/water, and clear trees. Ramps attach smoothly beside the E18 without splitting it.
- **Live effect:** Background traffic adapts immediately. Game fleets keep their routes (hiding over bulldozed gaps). Edits save per board (`S.roads`) and can be reset with "Återställ kartans vägar". Building is currently free.

## Lovisa

Late on Östbanan (`p_lovisa`), the player can travel by train to a second board:

- Buy the Hästholmen nuclear power station (+ data centre) and Valkom rubbish harbour (with rubbish trucks and timed municipal contracts).
- Lovisa has its own anger (`S.lang`) that rises passively and with rubbish trucks, plus timed resident complaints (clean up or ignore). Crayfish parties calm the town.
- At `RIOT` (75%) the town riots; after `ALBERT_T` seconds of rioting, Albert sabotages the plant and ends the game.

## Endings

| Ending | Trigger |
|---|---|
| Win | First flight to Tel Aviv (`p_flyg`) on Östbanan. |
| Prison | Second Borgåbladet exposé (`EXPOSE_JAIL`). |
| Lovisa | Albert sabotages the power station after sustained riots. |

The Googol route has no ending of its own for now (kept open): only prison can end a game there.

Every ending displays play time, clicks and envelopes. In developer debug mode (`S.noEnd`), losing endings are suppressed while the win remains reachable.

After the first flight, players can continue viewing and interacting with the model. The win is final. Outstanding freight, gravel and rubbish jobs end without a further payout, freeing the vehicles. Suspicion can no longer trigger prison. Albert's ending only moves the camera to Lovisa if the player already visited it this session.

If the map cannot start, the panel offers **Sälj hö** for the same reward as clicking a bale. Retrying the map saves progress and reloads the game.
