# Story mode (being built)

The story and Tjusterby Tycoon are one game, with one house and one save. It is **`/`**. Tycoon ([game-design.md](game-design.md)) is the map outside the house. `map.html`, the map's page, runs in a frame there, and by itself only for tools (`?dev`, `?bench`). [What exists now](#what-exists-now) says how far it has come.

- The player is a journalist at Borgåbladet, the only paper there is. In the first mission the Näste cult's money makes a business magnate of them. The journalist and the editor need no names.
- The player's house is the hub. Its computer has the post and a map, black where the missions haven’t opened it yet. There is no Tycoon on it.
- The player drives to a location and plays a mission there, in first person only, in a space built for that mission (as the simhall is). Missions unlock vehicles and areas of the map.
- The first-person game has no money. Money stays in Tjusterby Tycoon.
- The map stays in sync between the first-person world and Tjusterby Tycoon.

| Order | Mission | Place | Idea |
|---|---|---|---|
| 1 | *Välkommen till familjen* | Sköldvik | Find out whether Näste is about to dump arsenic at sea again, with Eagle S. Snoop round the refinery at night with a camera, without stealth mechanics. |
| 2 | *Sista simmaren* | Simhall | A morning swim that turns into a dream: the clock stands still and the pools lead into each other. Bright and warm, not horror. |
| 3 | *Det som blir kvar* | Emsalö | Clean out the house of the journalist's dead relative. No choosing what to keep. |
| 4 | *Fråga mig vad som helst* | Googol data center | Explore the data center while GEM-1, a strange AI, talks to you. |

## What exists now

- **The start.** Every time the game is started it opens with the intro film, over the whole window: the 745 past Tjusterby's sign under the northern lights, then *Gupi Games Presents* and *Tjusterby Tycoon*. No button. Esc skips it, and nothing says so. Sound comes with it where the browser allows; otherwise from the first click or key, and until then *Klicka på videon för ljud* stands as plain text in the top right corner. The house loads behind it, and the player starts in the hammock, looking up at the roof. A reload asked for in the settings goes without the film, and so does a game whose film has not been rendered (`bun run films`).
- **The house**, the only one there is, on a summer day (but for [the night after the refinery](#the-way-home)), with a desk by the patio doors (the [red book](#välkommen-till-familjen) lies on it once the player is one of the cult). The art catalogue on the nightstand changes the painting over the bed and hangs smaller pictures over the desk: a panel in the pause menu's look with the pictures alone, all in view at once, closed with Esc. The wardrobe stands in the garage. The player's Supra stands on the drive, and E drives it off. A red button on the garage's wall brings it back when it has been left somewhere. The front door is shut until E opens it, and leads out into the garden; the car, out on the map in first person.
- **Pause.** Esc freezes the scene, timers and sound, in the house, in every level and out on the map, whatever the player is doing. It never leads to the Tycoon view: that is *Till Tycoon* in the pause menu, which is there at home and out on the map in first person (not inside a level). In the Tycoon view *Till första person* is in the same place, and leads back to where the player was; whoever came straight from home stands in front of the house, with the Supra on the drive beside them, and not back inside. The menu opens over the blurred scene and shows the computer’s map with its zoom, pins and the regions that are open; inside a level it shows [the level’s own map](#the-levels-maps) instead. No mission starts from the menu. *Dagbok* is what drives the story, instead of messages over the view: a section for each mission, with what there is to do in it; what is done is faded and struck through in the theme’s green. When the first mission’s mail chimes, *Välkommen till familjen* appears with *Öppna e-posten*, done once the mail is read. The drive to Sköldvik is not in it: the game always starts at home (only a reload by a setting goes on where the player was), so it would have to be done again. Once the mail is read comes the hole in the fence, and when the player has seen the men by it, to come back when it is dark. When the mission is done *Sista simmaren* comes under it: the bag by the door, and not the drive. J opens the menu at the journal and M at the map wherever Esc would open it, and put it away again; nothing says so. The journal scrolls without a scrollbar. Inside a level it shows [that level’s own section](#dagbok-in-a-level) instead. *Inställningar* is the only settings menu, for Tycoon too: graphics quality, *Dynamisk upplösning* (whether a low frame rate may lower the resolution), the fps counter, renderer, one volume, *Kamera* (*Följ händelser* or *Stå still*, for the Tycoon view) and *Utvecklarläge*, which has a save of its own and puts `?dev` in the address. In developer mode *Utvecklarverktyg* comes under it, with every developer tool. Changing renderer or anti-aliasing takes a reload (*Ladda om*). No setting moves the player: after the reload, and after *Utvecklarläge*, they are where they were, on foot, in a seat, at the wheel or over the map, in the house, a level or outside, at the same hour. Vehicles stand still, and a side mission or game that was going on has to be started again. The defaults (`src/prefs.js`) are the same on every computer: *Hög*, *Dynamisk upplösning* and the fps counter on, WebGPU; only without WebGPU does it run on WebGL 2, and the menu says so. *Återställ spelet* asks (*Avbryt* or *Ja, radera allt*, no more words than that), then erases everything saved (the game, the endings and developer mode's save), puts every setting back to its default and starts from the beginning. Its colours follow the place: a real editor theme for each (`src/placethemes.css`, `data-theme`): gruvbox at home, Everforest outside, Tokyo Night in the refinery, Catppuccin Latte (light) in the simhall, Rosé Pine Moon on Emsalö and Nord in the data center. The ground is black in all but the light one, and the words look as at home: a theme changes the icons, the highlights and the volume bars. In each, no two rows of buttons have the same colour, and the volume goes through five. Hover, tap or use the arrow keys to switch panels; they fade in, and the volume’s bars spring up. Esc resumes. Esc first dismisses reading material or the swim pass. Only E gets one up from a seat.
- **Leaving the house.** One can walk five metres out from the fence. There the game stands still, blurred as behind the pause menu, and a little box in its look, narrower and quieter than the menu's own, asks *Lämna huset?* (`src/story/leave.js`). *Ja* (blue) and *Nej* (red) are filled in gruvbox's own deeper shades. *Ja* puts the player on foot in front of the house out on the map, with the Supra close by in the view, wherever it was left (`setOff`, `main.js`; `playerHomeFront`): the same spot as *Till Tycoon* and then *Till första person*. *Nej*, or Esc, leaves the player standing at the edge, and it asks again only when they set off outwards anew (`homeplan.js`, `createHomeEdge`). Driving off in the car asks nothing.
- **Another window or tab** freezes the game in the same way wherever the player is, but under a blur over everything, with no text and no menu, and it goes on by itself when the player is back. The intro film waits too. What is being loaded goes on loading.
- **The notices** (keys, *Badkortet* at the top right in the simhall, what somebody says, notes and questions) are words alone, with no box: white with a shadow, the key in a thin ring, and one tint taken from the pause menu's colours in the same place (`src/placethemes.css`); out on the map from its theme *ute*. The player never thinks aloud: only others speak, and what is to be done is in *Dagbok*. What is said stands low in the picture, as a film's subtitles. What E does is said in as few words as will do (*Öppna*, *Stäng*, *Sätt dig*, *Bläddra*). They don't say what is obvious: nothing asks for a click to take the mouse, and there are no boxes with keys or with where one is. What to do next in *Dagbok* always stands at the top left in first person, at home, in the levels and out on the map (`nextOf`, `journal.js`; `drawTodo`, `main.js`): in a level what the player follows there, else the mission's own step. It is not there over the map seen from above, nor when nothing is left. Whoever sits, lies, swims or rides is not told how to stop: E ends it, as it began it. Only the hammock says *Res dig ur hängmattan*, after 10 seconds, as the game starts there. What a thing at the refinery answers to E is said at the top, as when somebody speaks, and never over the story's own words. Only people and animals (and GEM-1, who talks) have their name over their words: a lift, a card reader, a board, a loudspeaker or a room gets none.
- **The hammock** at home is a pendulum (`homeplan.js`, `stepHammock`): A and D shove it and lean along with the swing. A held key rocks it, but cannot hold it out to one side or tip it over. Getting up (E) takes two seconds in first person (`hammockRise`): one sits up, puts the legs over the edge on the side one looks towards, leans forward and stands. The mouse still turns the head meanwhile. Getting out of bed after sleeping (`bedRise`, on to the sheepskin beside it), as well as getting in and out of the loft beanbags, the jacuzzi, the sun lounger and the backyard swing, use the same first-person movement; with reduced motion one stands or sits at once.
- **The frame rate** is small and faint in the bottom right corner (*60 fps*), everywhere but in the films and the pause menu. On by default; *Fps-räknare* in the settings turns it off.
- **The computer.** E sits down; the view glides to the screen, which grows into the window. Three tabs, also on 1, 2 and 3: **Post** (missions come as mail from the editor: the mail alone, with no button to set off), **Karta** and **Borgåbladet** (the numbers Tycoon's days have brought, read out of its save, the newest first; empty before the first). A new mail chimes, shows on the screen in the room and as a number on *Post*; nothing pops up. The bar at the top is black, with *Res dig* at its right end. Esc gets up too.
- **The map** is the same in the computer and in the pause menu, with nothing over it but the dots and a mission’s card (its title and what it is about; no way to set off from there). Drag, wheel, pinch, arrows, + and −. Four regions, a corner each: *Tjusterby* (top left, open from the start), *Sköldvik* (bottom left), *Borgå* (top right) and *Emsalö* (bottom right). The others are black, with soft edges and no names, until a mission is done: the first opens *Sköldvik*, the second *Borgå* (until it has an ending: a full swim pass), the third, once it is made, *Emsalö*. Then the whole map is open; the fourth opens nothing. Going there opens nothing either (`openOf`, `state.js`). A mission’s pin shows in the dark too. Developer mode has no dark on any map.
- **The car's keys.** The first time the player sits in the car out on the map, the game stands still, blurred as behind the pause menu, and a box in its look (`src/story/carbox.js`) lists every key the car has. It also says what to do if the car is lost: press the red button in the garage. *Kör*, Enter or Esc closes it, and it does not come back (`carTold` in the save) until the game is reset.
- **The GPS.** At the wheel, seen from inside or outside, a small piece of the simple map lies in the bottom left corner, turned the way the car goes and showing a little more the faster it goes. A blue line leads along the roads, the big ones where there are any, to where the mission is (or home, for whoever has come out of a level with its mission done). The place itself has no mark. Once there, at the hole in the fence, the map stays but shows no way. It makes the road the easy choice instead of the forest. A little off the way, dots lead back to it. The way never changes for where the player drives: about 150 m from it the whole GPS fades away, since that player is out to see the world, and it comes back about 95 m from it. It has no text, and nothing on it is dark, whatever is still black on the big map. It is not there on foot, under water or on the way to Lovisa.
- **Where the player is** shows as a dot on the simple map (the computer's and the pause menu's) and on the Tycoon map, always in sight. No dot on either map has a text beside it: a mission's opens its card when pressed, and a press anywhere else on the map puts it away. On the simple map the player's (blue) and the missions' (orange) are the same size and style, and a mission's gives way when they meet. Pressed, the player's says *Du*. On the Tycoon map pressing it goes back to first person there. Fast travel is by a click on the Tycoon map: home, on the player's own house, and to a level whose mission is completed, on what stands for it there (`TRAVEL`, `drive.js`): Näste's main gate for the refinery, where the car then waits in the staff car park. Until the mission is completed a click there does nothing. The simhall's line is ready for the day its mission can be completed; the cabin and the data center get one with their missions.
- **Tjusterby Tycoon** is the map outside. The business runs while the player is out there and stands still indoors, in the levels and during pause. The regions not open yet are as black there as on the simple map, and play goes on in them: what is in the dark has no name or tooltip and can’t be clicked, the camera doesn’t fly there, and a vehicle followed is let go of as it drives in. In first person nothing is dark.
- **Outside.** The front door leads out into the garden. One can walk a few metres outside the fence, all the way round; farther off, on any side, one leaves by car (*Leaving the house*, above). The Tycoon view is reached from the pause menu, and has no zooming in to walk or drive. Until the first mission is done its left menu is hidden, and says only *Första nivån först* when opened. Getting into the car at home puts the player at the wheel on the dirt road from the garage, to drive and walk the map in first person. It is a summer day, in the house and out there (`src/climate.js`), but for what the first mission does: its film, or waiting by the men at the hole, makes it midnight, and coming home without having done the mission makes it day again. The film plays once in a game, and after it the clock is never moved out there again: the men are gone and the hole is open whatever the hour. Once the mission is done it stays night, at home too, until the player has slept ([The way home](#the-way-home)).
- **The car** (`src/story/cars.js`): there is one for now, the Supra. It stays where it is left. E (or F) beside it gets into it, F gets out. In a new game it is seen from inside; C changes the view, and the last one chosen is kept (`carView` in `src/prefs.js`), from ride to ride and from one start of the game to the next, for every car and the refinery's vans alike. It can't be called up out there. Whoever walks home without it calls it back with the button in the garage. Setting off by car on a mission, coming home from a level and starting the game all have it at home, so the player is never without one. Small bumps only stop it. Wrecked, or stuck when both gas and reverse have been tried, it goes to black for a moment and stands whole on the nearest road, facing the way it was going, with the player at the wheel and nothing in the story lost. Driven into deep water, in the sea, a lake or a river, it stalls, floats for a moment and sinks to the bottom (`src/world/sink.js`). There it stays, also when the page's map is opened again, until it is called home as above. The player can sit in it under the water; F gets out, and after a short fade the player stands on the shore where the car went in.
- **The first mission**, from the editor's mail to the picture of Eagle S, the cult under the control building and the way out. See [Välkommen till familjen](#välkommen-till-familjen).
- **The second mission**, all but its ending: a morning swim in Borgå simhall, with something to do in every room. See [Sista simmaren](#sista-simmaren).
- **The cabin on Emsalö** (mission 3), the place only: no mission, and no way there in the story yet. See [Det som blir kvar](#det-som-blir-kvar).

- **The data center** (mission 4), the place only: no mission, no building on the map and no way there in the story yet. See [Fråga mig vad som helst](#fråga-mig-vad-som-helst).

Missions do not yet open vehicles.

### Dagbok in a level

Inside a level *Dagbok* (`src/story/journal.js`) shows only that level: its mission's steps, those done struck through and what to do now last, and under them its side missions and minigames, from the same list as the level's map (`src/story/activities.js`).

- **Groups** fold, each with a count (*1 av 6*): *Sidouppdrag*, *Minispel*. The simhall's 35 games are parted by where in the building they are instead (*Entréplan*, *Runt stora hallen*, *Under entréplanet*, *Längst bort*), and only the group the player is in is open. With twelve entries or fewer in all, every group is open.
- **An entry** is only its name, and how far one has come if it has begun. Pressed, it unfolds: where it is, one line of what to do and *Visa på kartan*, which opens the level's map there. One is unfolded at a time. What has been completed once lies last, struck through with the green line for good: a race, a ride or a game played to its end counts however it went.
- **Secrets** are not there before they are found, and a level with no mission yet (Emsalö, the data center) shows the same as at home.

### The way there

Each press of T lays footsteps on the ground to what the player follows (`src/story/footsteps.js`), along a way that can be walked, through doors, up stairs and ladders and through water. They begin where the player is looking and turn to where the way leads. 120 m of the way is shown, more than one runs in a quarter of a minute, and it lies still: it stays for 40 s and then fades by itself (`SHOWN` in `src/story/trail.js`), or sooner once one is there. T again lays a new stretch from where one is.

- **What is followed** is what was pressed last in *Dagbok*: an entry as it is unfolded, or the mission's own step. It has a pair of soles before it and a small ringed T after it, the only place the key is named but for the first visit to the refinery: there *T Visa vägen dit* stands under what is next, until T is pressed or for half a minute (`wayTold` in the save). By touch there is a button, *Väg*, beside the pause button. The choice is kept in the save for each level (`S.follow`). Until something is chosen it is the main mission, and once that is done whatever is left that is nearest.
- **Where a way ends** is said in `src/story/wayfind.js`: what one has to walk up to, as a mark on the map may lie at sea or in the middle of a room. It gives no more away than Dagbok does: in Kakellabyrinten it ends inside the door.
- **The looks:** ice-blue shoes in the refinery, orange bare feet in the simhall. None in the data center (its mazes are meant to be got lost in) nor on Emsalö (nothing to do there yet).

### The levels' maps

*Karta* in the pause menu is, inside each of the four levels, a simple map of that level. The house has none. A room or a part comes on to the map once the player has been in it (kept in the save, developer mode's apart). A dot with no text shows where one is; pointed at it says *Du*, and pressing it goes back to the game.

- **The refinery, the simhall and the cabin** each have one honest map, all on one sheet. In the refinery the fence, the roads and the sea are there from the start. What is secret (the hall under the control building, cistern 35) is never hinted at before it is found. The simhall's entrance floor and Lanternan, which lie over other rooms, are drawn beside them, and so are the cabin's two floors.
- **Kakellabyrinten** has a game about maps that say one is somewhere else (*Fel karta*). Until it is won the map says only that one is in there, not where, and shows none of its walls. *Rum 34* is on no map.
- **The data center's** map has a floor picker, with only the floors one has been on, and it lies. The first look at it is true. After that, rooms have changed places since last time, the dot is a room off about one time in three, there is sometimes a room that isn't there (*Lekrummet*, *Ditt kontor*, *Strandbaren*, *Utgången*), and the mazes on it are not the mazes one walks in. *Hemma* is on floor −3. Floor −∞ is a white page with one dot. A lie holds still while the menu is open.

**What there is to do** is on the maps too (`src/story/activities.js`, one list that is worked out from the save and that the journal uses as well). Each activity is one mark, where one goes next in it, never one for each of its parts. The shape and the colour say what it is: a star for the main mission, a circle for a side mission, a triangle for a minigame, a diamond for the rest, and a green tick once done. No text stands by a mark. The line at the bottom is the key, and tells of the one pointed at or pressed.

- Everything is there from the start, as the missions' dots are on the big map, also where the player has not been. In a room of the simhall that the player has not been in, the mark is small and faint.
- Secrets come once found: *Cistern 35*. The hall under the control building is named only once the player has been in it.
- The simhall's games come when its rooms open. Until then there is only the main mission. *Fel karta* stands in the middle of the maze until it is won.
- The data center has no mission yet. Its mazes get a mark once the player has been in them, in the room that is called so on the map, so the marks lie as the map does. The cabin has nothing to do yet, and no marks.

## Det som blir kvar

Only the place is built. Open it at `/?dev&place=emsalo`, or look round with `bun scripts/look.js stuga --in emsalo`.

- **The house.** A red log house by the sea, on an autumn evening with the lamps lit and fires burning. Downstairs: hall, corridor, kitchen with a pantry, the big room (open to the roof, with the fireplace), study, bedroom, bathroom and a glazed veranda. Upstairs: a loft for sewing and weaving, the children's room and the attic.
- **The yard.** Porch and terrace, sauna, woodshed, outhouse, greenhouse and beds, well, swing, hammock (interactive pendulum to lie in and rise from), fire pit, beehives, clothes line, the car, and down by the shore a jetty, a moored wooden boat to step down into (rocking on the water), a skiff and a boathouse. One bumps into the trees.
- **The view.** The cabin stands on Emsalö's real west shore. Behind it is a Finnish autumn wood, with moss, blueberry, bracken and windfalls under pines, spruces and yellow birches, and the road goes off through it. In front are skerries in the strait and, across it, Sköldvik: the refinery's stacks and its two flares, mirrored in the water at night. The place of the first mission is in sight from the third.
- **The things.** Some 3,500 of them, of more than 150 small kinds, meant to be looked at close up. It is comfy, not sad: somebody lived here and has just gone out. The study's typewriter, tape recorder and pinboard leave room for the relative to have a story.

Not decided: who the relative was, and what the player does with the things.

## Fråga mig vad som helst

Only the place is built. Open it at `/?dev&place=datacenter`, or look round with `bun scripts/look.js hall --in datacenter` (`find <text>` lists the rooms).

It is not built by the player but always there: the plan is the old gravel pits south of Seitlax, with most of it under the ground. The top floor is a data center. Every floor below understands a little less of what one is. Six lifts and a shaft join them, and most rooms are mazes. One can jump up on nearly everything there and over the shaft's railings, but never out of a maze.

| Floor | Rooms |
|---|---|
| 0 | Entrén, Serverhallen (a maze of racks; some move when nobody looks), Gång 13 (a corridor that brings one back), Driftrummet (a screen films you from behind) |
| −1 | Kontoret, Väntrummet (every chair turns when one looks away), Arkivet, Papperslabyrinten, Trappan (down, and back at the top) |
| −2 | Kabelskogen, Serveråkern, Kylsjön, Krympgången (one gets bigger, or it smaller), Rörlabyrinten, Kulverten |
| −3 | Fläktkatedralen, *Tjusterby, ur minnet* with your own house, Den oladdade salen (the floor loads as one comes), Kontoret (upside down), Häcklabyrinten |
| −4 | Gemet, Fel skala, Röda korridoren, Glaslabyrinten, Trappan again |
| −∞ | Vita rummet: one old computer |

- **What comes back.** A chair, a plant and a full glass of water wait somewhere in nearly every room. The text differs, the glass is always full.
- **Strange scenes** in every room: a rack somebody lives in, a door to nowhere, a waiting chair four metres tall, the moon parked behind a house, an office rowing a boat, a heart as a pump. Some hang in the air and turn, some always face you, some are gone when you get there.
- **Jumping.** The refinery's heights hold here too ([game-design.md](game-design.md), *Jumping and crouching*): chairs, desks and sofas with a normal jump, railings and higher furniture with a crouch-jump. Over the shaft's railing the player falls to the bottom, unhurt (compressing low and pushing back up after a big drop), and can jump back up over the lowest one. The mazes' walls can't be got up on or over, plants and lamps can't be stood on, and the endless stairs and the lake stay shut. In *Vita rummet* (floor −∞) E glides slowly into the old computer; in *Tjusterby, ur minnet* (floor −3) one can lie on the bed and rise with a quiet uncanny hitch.
- **Rules.** No monsters, no chase, no way to fail or get stuck. Whatever moves never shuts the way.

Not decided: what the player does here, what GEM-1 wants, and the outside.

## Sista simmaren

An ordinary morning swim that stops being one: bright, warm and odd, never threatening. Nobody explains anything. **How the level ends is not decided**, so it has no ending: one stays as long as one likes, leaves through the entrance (*Gå ut*, the only way out) and comes back to where one was. Open it at `/?dev&place=simmaren`, or look round with `bun scripts/look.js Kupolen --in simmaren`.

| Step | What happens |
|---|---|
| The bag | Once the first mission is done and the player has slept, a swimming bag stands by the front door at home. It has nothing to do with the paper. E takes it and nothing else happens: the player walks out to the car, it is morning, and the GPS leads to Borgå Simhall, whose doors are now open. After the swim the GPS leads home, where the bag stands by the door again. |
| The swim | Change at the locker, shower, swim four lengths of the big pool. Everything is as it always is. The doors to the other rooms are shut, with a sign: *Öppnar 06.11*. |
| The clock | It says 06.10. It said so when one came, and it goes on saying so. |
| The dives | A light stands on the pool's floor. Down into it, one comes up in another pool, five times. The loudspeakers politely ask the last swimmer to leave the water; after a while they mean you. The shutters are up and the rooms' lamps take on colours. |
| The rooms | Free to roam. Every room has something of its own to do, and each gives a stamp in the swim pass (B). |

From the edge of the pool at the top of the great hall one can step off and swim out into the air, over the whole hall, and come down where one likes. Climbing out of pools (*Kliv upp*), launching into the slide, leaning back to float in *Kupolen* by keeping still in the water (*Stjärnbilden*) and sitting on or rising from sauna benches and loungers are all seen in first person (instant with reduced motion).

| Room | To do | How |
|---|---|---|
| Stora hallen | *Kapplöpningen* | Slå dig själv på femtio meter. |
| Aulan | *Hittegods* | Leta upp det som saknas och lämna det i receptionen. |
| Aulan | *Kafé Kallsupen* | Ät dig igenom menyn. Allt är redan beställt. |
| Korridoren | *Spring inte* | Gå lugnt genom korridoren. Eller inte. |
| Damernas omklädningsrum | *Knackningen* | Något knackar i ett skåp. Tätare ju närmare du är. |
| Herrarnas omklädningsrum | *Skåpmemory* | Hitta skåpen som låter lika. |
| Damernas duschar | *Duschorgeln* | Lyssna på duscharna och spela efter. |
| Herrarnas duschar | *Lagom* | Stanna vattnet på 37 grader, tre gånger i rad. |
| Bastun | *Bastun undrar* | Kasta bad och svara på det den frågar. |
| Bastun | *Sist kvar* | Sitt på laven och rör inte ens på huvudet. |
| Ångbastun | *Vem flyttade sig?* | Fem ankor i ångan. En av dem står inte still. |
| Ångbastun | *Andas med rummet* | Håll mellanslag när ångan andas in, släpp när den andas ut. |
| Kupolen | *Stjärnbilden* | Ligg i vattnet och följ stjärnorna med blicken. |
| Solstegen | *Bär upp solen* | Solen följer med dig uppför trappan. |
| Vinterträdgården | *Fyra årstider* | Varje längd är en årstid. |
| Pelarsalen | *Kurragömma* | En stor anka gömmer sig bakom pelarna. |
| Snedseglet | *Snett* | Besök alla fyra nischerna. |
| Gröna salen | *Grodorna* | Fånga fem grodor. De hör snabba steg. |
| Aerobadet | *Såpbubblor* | Spräck dem innan tiden är ute. |
| Spiralen | *Trappan utan slut* | Gå upp till Lanternan, om du kan. |
| Lanternan | *Fyren* | Någon i Borgå blinkar åt dig. Blinka tillbaka lika många gånger. |
| Manetbadet | *Manetkören* | Maneterna sjunger när du simmar under dem. |
| Manetbadet | *Det perfekta åket* | Åk rutschkanan fem gånger. |
| Värmegrottan | *De fem lyktorna* | Få alla att brinna samtidigt. |
| Blå källan | *Håll andan* | Under ytan finns någon som inte har bråttom. |
| Vita trappan | *Den lilla dörren* | En av trapporna gör dig mindre. |
| Rosa porten | *Ljusjakten* | Hinn fram till pelaren innan den slocknar. |
| Rosa porten | *Efterbilden* | Stirra på pricken. |
| Kakellabyrinten | *Fel karta* | ”Du är här” sitter på fel ställe. Lita på det. |
| Regnskogssjön | *Sjön andas* | Det finns en lucka på botten, med ljus bakom. |
| Fotgången | *Någons fotspår* | Kliv i spåren innan de torkar. |
| Långa kanalen | *Ett andetag* | Simma hela kanalen under vattnet. |
| Strömmen | *Följ strömmen* | Det enda sättet är att inte göra någonting. |
| Skymningsbadet | *Sex ljus* | Bär eld till ljusen på vattnet. |
| Kallkällan | *Kall, kallare, kallast* | Tre dopp i rätt ordning. |

**Jumping.** It works as in the refinery ([game-design.md](game-design.md), *Jumping and crouching*): benches, tables, sun loungers and starting blocks take a jump, the café's counter, the gates and every railing a crouch-jump. From the balcony, the terraces and the slide's tower one falls as far as it goes, unhurt, and into a pool with a splash, under for a moment. The slide's tube can be walked along on top. Shut: lockers and other tall furniture, the sauna stove, the lifeguard's chair, the cliff, the thickets and the corals.

**Rules for the level.** Nobody else is there, no fail state and no way to get stuck; a game lost starts over by itself.

Not decided: the ending, and what a full pass gives.

## Välkommen till familjen

### What is true

In March 1975 some 690 drums of arsenic waste from Neste's refinery were loaded on the tanker Enskeri in Sköldvik, to be dumped in the South Atlantic. A harbour worker tipped off the press, the government stopped it in an emergency session, and it came out that about 400 drums had been dumped off Africa a few years before. The cargo came back to Finland, and its disposal began in 2009. Sources: [Yle 2024](https://yle.fi/a/20-112869), [Yle](https://yle.fi/a/3-5945607), [Apu](https://www.apu.fi/artikkelit/suomalainen-myrkkytankkeri-yritettiin-pysayttaa-jopa-pommiuhkauksella), [Neste](https://neste.com/news/arsenic-waste-from-neste-oil-to-be-sent-to-ekokem-for-final-disposal).

Everything about today, Eagle S and *Näste* is invented. The game calls the company Näste.

### As built

| Step | What happens |
|---|---|
| The mail | The editor's *Hot tip*, the first mail there is, tells of the arsenic scandal of 1975, with a link to Wikipedia. A whistleblower at Näste says it is to happen again, with Eagle S. Take pictures of her and of anything that proves it. There is a hole in the fence at the refinery's old part, where the gravel road ends, and the whistleblower waits at the top of the tower in the refinery's south-west corner. |
| The drive | Out to the car on the drive, and by car to Sköldvik. |
| The hole by day | Three men in Näste's workwear stand smoking in it. They look at the player, say nothing and cannot be passed. |
| The film | The next time the player gets into the car, night falls in a film, rendered beforehand as the intro is ([cinematics/nightfall/](../cinematics/nightfall/README.md), 87.9 s). The camera rises from the car at the end of the gravel road. The three men walk back through the hole in the fence. The day shift works in the offices and laboratory. A fox goes to sleep. The sun sets over the refinery and the stars turn. The film takes us past the main gate, Näste's vehicles, the control room and Bensa on her crate, follows the cargo from Lager 5 to Eagle S, then returns to the car. Esc skips it, and nothing says so. The refinery is loaded while it plays, and when it ends the player stands inside, just through the hole; the car waits outside it, wherever it was. Skipped before the refinery is there, it leaves the loading screen. It plays once in a game (`nightfall` in the save) and only for who has seen the men. From then on they are gone for good and the hole is open, by day too, and nothing turns day into night again. A film that has not been rendered is passed over: the loading screen comes at once. Who waits by the men until dark gets in without the film, and has it still to come. |
| Inside | After the film one is in there. Later, and for who waited for the dark, one walks in through the hole, and nothing says so: it leads to the refinery on foot, by the abandoned corner. Back out through it one can't get before the picture of Eagle S is taken and the player has joined the cult under the control building: *Du har en uppgift*. The main gate says the same, on foot and at the wheel. After that both lead out. There is no button to the car. A rack of bicycles stands just inside: faster than running, slower than the vans, with no key for more speed. C in a van changes between the driver's seat and a camera behind it, as in the player's own car: the speed and the gear stand over the view only from outside, and one always gets in at the wheel. |
| The whistleblower | Waits up in the south-west flare tower, in workwear, and leads the way down and to the changing room (`tipster.js`, `tipworld.js`): stops for a player who falls behind, runs after one who is ahead. |
| The changing room | A small house of its own in the refinery's old part. Inside, the door shuts. The player takes the clothes off their hook (*Ta kläderna*: a blink and a zip, and they are gone; they are never seen on the player), sits down on the sofa beside the whistleblower (*Sätt dig*), hears that it is all in the logbook in the control room, which can't be entered without a key, and they watch [the safety film](../cinematics/sakerhet/SCRIPT.md), over the whole window. Esc skips it, and one that isn't rendered is only a longer blink. Then the door is open and the whistleblower is gone. Whoever passes later sees through the window that the television is on and the sofa is empty. |
| The night guard | Stands alone by warehouse 5, whose doors are shut. Without the workwear he shakes his head at whoever comes near. With it he looks one up and down, yawns and presses the button, and the doors open. |
| The ship | P takes a picture (*Ta en bild* at the top right only reminds of the key); holding Z or the right mouse button zooms in, farther than [elsewhere](game-design.md). Sheets of steel hide Eagle S from the ground, so nowhere on it gives a good one (`oilstory.js` `shipShot`); nothing says why, but *Dagbok* then says to find a higher place. A picture worth keeping gives a chime and a line over the view (`naste.js` `LINES`). |
| Warehouse 5 | 48 by 45 m, 24 m high, with some 6,000 drums of arsenic and a board that says they are for Eagle S. A picture of them is noted (*Du har en bild på arseniken*) but not needed. A sign forbids photography, a safety net lies rolled up (*Får ej användas, nytt*) and six helmets stand in a row by a shut tank, as in the safety film. One can walk in, or drive in with a van or a bicycle. Once inside, the doors slam, and what was left standing in the doorway is swept out of it, inwards or outwards. Then [an old newsreel](../cinematics/enskeri/SCRIPT.md) fills the screen (59 s, Esc skips it): Enskeri and the arsenic of 1975, Näste's board, the dumping off Africa and the government. After it the lamps come on a row at a time, among the drums it told of. The only way out is the ladder in the far corner, to the roof. Once the mission is done the doors stay open. By day, on every later visit, the arsenic is gone from here and from Eagle S's deck, and pictures of them are no longer kept. |
| The roof | From its edge towards the quay the whole ship is in sight, and a picture of her from there finishes the picture mission: *Du har en bild på Eagle S. Fotouppdraget är klart*. *Dagbok* strikes it off and goes on to the way down over the bridge. From further in on the roof the edge hides her. The bridge does as well as the roof, and so does anywhere higher than 45 m (`BEST`). |
| The bridge | From the roof over the avenue and the pipe rack to the top gallery of a small distillation unit's column. |
| The distillation unit | Stairs wind down round the column past the product taken out at each height, in its own colour: petrol at the top, then jet fuel, diesel and heavy oil. The last flight ends before the furnace, with its fire behind a window and ten peepholes one looks in at from the gallery round it. Beside it stand the pumps, the desalter, the heat exchangers and the cracker, with numbered signs in the order the oil takes and a board that shows it all. From there one goes on west to the road or south under the pipe rack, or from the diesel's gallery out on the rack's walkway. The gates at the foot of the column's stairs and of the rack's open from the inside only: until one has been on the roof nobody comes up them, nor can jump on to the flights behind them. |
| The film by the furnace | On the way down round the distillation column, with the furnace below, a film of one minute shows how a refinery works ([cinematics/raffinering/](../cinematics/raffinering/SCRIPT.md)). It plays once, Esc skips it, and one that is missing is passed without a word. |
| The tower | From the rack a catwalk crosses the avenue to the flare's tower, which has no ladder from the ground. The mission doesn't need it: it is the way to the lift and the greased pipe. |
| The cat | At the foot of the distillation unit's stairs sits Bensa, washing a paw. As the player comes near she takes the film roll with the pictures of Eagle S out of their bag and trots off: [the chase](#bensa) begins, and ends at the main gate. |
| The keys | Rolf at the main gate, home with whom Bensa has come, can be asked about the control room (*Fråga om kontrollrummet*; the player says nothing). He would open it, but has forgotten his keys in the old part, and can't leave his post for so long. They hang on a hook in **the old office** (*Gamla kontoret*), a red cabin deep in the forest there, its calendar stopped in November 1987, a photograph from 1965 on its wall. A moment after they are taken, a film shows how the refinery was built and the old part grew old. |
| The control building | Given his keys, Rolf gets up and walks with the player to the building close by, waits when they fall behind, unlocks its door and goes back to his chair. That door is the only way in: nothing joins the building to the others. The door stays open from then on. |
| The logbook | It lies open on a stand in the middle of the control room. The last line is tonight's: *Eagle S, arsenik*, and under *Beställare* no name, only the cult's mark. As the player turns from it, the staircase opens below. They can't leave before having joined those who meet there (`naste.js` `free`). |
| The way out | One of the cult now, the player walks up the stairs again and out, through the main gate or the hole they came in by, and the mission is done. It is still night, and the car stands where it was left, by the hole. The pictures are kept in the mail. |

#### Bensa

After the picture of Eagle S the guard and his keys wait until the cat has given the pictures back and been taken home (`bensa.js` the rules, `bensaworld.js` what is seen, `oilbensa.js` the places). She always sits until the player has almost caught up, looks at them and moves on, and paw prints show the way she went. She can't be lost and can't be caught. The chase goes through parts of the refinery the player has no other reason to see. *Dagbok*, the map and the footsteps lead to where she is.

| Step | What happens |
|---|---|
| The pipes | She jumps up on a warm pipe outside the rack and balances along it, over the road and north. The player follows below. |
| The barrels | Seven barrels stand in a row under *TOMFAT*, and the tip of her tail sticks up out of one of them. *Titta i fatet*: a wrong one falls over with a bang. |
| The tank | On the northernmost tank she sits on the rim, meowing. The player climbs the winding stairs, and she jumps down the other side, into a heap of old insulation. |
| The sandwich | At *Rastplats nord* the night shift's coffee still steams, and nobody is there. Bensa sits on some crates out of reach. The player takes the herring sandwich, puts it down a bit away and steps back. She comes, eats, drops the film roll and climbs into their arms. |
| The way home | It is some 400 m to the main gate, and a van stands close by. Any way will do: on foot she lies in the player's arms, on a bicycle in its basket. In a van she stands on the driver's lap with her paws on the wheel (seen from outside too) and pulls it towards home every few seconds. The player has to steer against her, which also makes her let go sooner (`createPaws`). |
| The gate | Rolf, the guard, sits by the gate's booth beside her empty basket. He takes her, and then the film *Bensas dag* plays ([script](../cinematics/arkivet-7-bensas-dag/SCRIPT.md)). One that isn't rendered is passed without a word. |

Posters round the site ask for her from the beginning, so the player knows who she is. A save from before the chase that has come further than the picture counts her as home.

**The cult** (`cult.js`, `cultworld.js`, `oilcult.js`). Up in the control room there is nobody. As the player turns from the logbook, something grinds far below: a staircase stands open in the ground floor that was not there before. It leads through a passage to a round hall under the ground, where eight robed figures stand round a drum of arsenic among candles, chanting *Oleum nostrum*. Their hoods are empty. Behind the leader the wall is glass, and outside there is no rock: the hall hangs in an endless hollow, among other halls just like it. In it the cult's secret refinery stands on a floating island with another one upside down over it, a pipe winds from the one to the other, oil falls upwards, and far behind it all hangs a drop of oil with an eye in it. When the candles go out, so does all of that.

Kneeling before the leader is what joins the player to them. He has his say, and right after *Välkommen till familjen* the last film plays, about the cult and what is down there. Then the player gets up and walks out the way they came.

**The films** on the way (the changing room's, warehouse 5's, Bensa's, the old part's and the cult's) are passed without a word when they aren't rendered. **The red book** on the desk at home has a page for each, once the player is one of the cult: a click plays that film again.

- *Kneel to the leader* (E before the leader), the only way on. The player kneels for half a minute and can look round (`KNEELING`). The leader says that it is settled: the player is one of them. The lights sink, the choir sings and bows, and at *Välkommen till familjen* the candles flare up. Then the player stands up and walks out the way they came. A Näste robe hangs in the wardrobe in the garage at home.
- *Leave:* nothing happens. The staircase stays, and *Dagbok* says to go down and kneel.
- *Take a picture:* the flash puts out every candle. In the dark each new flash shows them nearer (P, or by itself after 7 s). After the last it is black, and then the candles burn again, everybody stands where they stood and the player is back by the entrance of the hall, as if nothing had happened. Once one of them, the player can take pictures there in peace.

The staircase and the meeting are there for good, on later visits too.

### The way home

- **Night, then morning** (`hourOf`, `state.js`; `slept` in the save). Out of the refinery it is still midnight, on the map and at home, also if the game is closed and opened again. *Dagbok* says *Åk hem och sov*. E at the bed (*Sov*, only that night) lies the player down, the eyes close, and it is the next morning in the same bed; E then gets up in first person on to the sheepskin beside it (`bedRise`). Then the bag for [the second mission](#sista-simmaren) stands by the door. It is morning until the swim has begun, and after that the usual day.
- **Back to Näste.** The refinery is open for good, through the hole or the main gate, for its side missions and games. It is day there (`byDay`), but for whoever turns round at the fence before having slept. The three men stand by the hole again, now beside it along the fence, with the way in free (`standAside`, `drive.js`; never where the car is parked). The gate is walked or driven in through, to just inside it. The car can't come in: it is left in a bay of its own in the staff car park outside.

**Rules for the level.** No stealth, no fail state, no way to get stuck.

### Side missions

Five things to do in the refinery, in any order and all optional (`src/story/side.js`). *Dagbok* and the level's map tell of them and where to go next. Progress is saved.

| Side mission | How it plays | Reward |
|---|---|---|
| **Rörloppet** | A chalked bicycle course of 17 gates round the site. A lamp rides ahead at the pace of the best time. | The board: Siv 1:34,0, Göran 1:51,5, Kaj 2:26,2. |
| **Genvägen ner** | Half an oil drum on rollers under an old pipe, 490 m from the top of the flare's tower: one and a half times round the tower, over the woods and between the tankers in the truck park, and off the end into a heap of sulphur. The look is free all the way. The drum swings: the bends throw it out, A and D swing it past 23 drain valves. Nobody brakes or drives it: it gathers speed all the way (about 100 km/h at the end, 26 s in all, if none is hit), and each valve hit takes a third of it. The valves hang further apart the faster it goes there. The empty drum goes back up by itself. | The fast way down, and the staff's lift up the tower from then on (it works once the player has been up the other way). Coming down is enough for the tick; without a knock is for one's honour. |
| **Nattskiftets bowling** | Barrels down a ramp at ten traffic cones, five rounds of two throws. Mouse aims, A and D move, E rolls at the power shown. | The board: Siv 78, Göran 54, Kaj 9. |
| **Cisternerna** | Six tanks ring at a note each. A loudspeaker plays the tune; a wrong tank takes one back to the start of the line. | The tanks play it by themselves. |
| **Cistern 35** | An empty tank in the forest answers when one knocks. It wants to see a towel, a ladle and a birch whisk. | The night shift's secret sauna. Three throws of water make one a member. |

### Tokigheterna

Twelve things in the refinery break the safety rules, by night and by day (`src/story/faults.js`, `faultsworld.js`, `src/world/oil/oilfaults.js`). Nobody asks for them, nothing starts them and no part of the mission needs them: whoever comes upon one and photographs it (P) gets its name, how many are found and a word about it. The first one found puts the achievement *Årets skyddsinspektör* in *Dagbok*, under *Prestationer*, with the count but never with where the rest are, and no mark on the map. The twelfth wins it: *Alla tokigheter fotograferade. Antal rapporterade: 0*.

Six are live, with seven people in all, spread out so that the refinery still feels empty; most are jokes from the safety film. One tests the fall protection, a trampoline. One changes a lamp on a ladder that stands on a colleague, who gives a thumbs up. The fire guard grills sausages under the gas spheres. One has his break on a chair on top of nine drums. One welds a leaking gas pipe under the sign *RÖKNING DÖDAR*. One sits on the emergency stop with a sandwich. They look at whoever comes near, and those with a hand free wave at the camera. The others are a fire door, a painted emergency exit, a pool of oil to bathe in, a toaster on the gas pipe, a hammock between two valves and the board of days without an accident.
