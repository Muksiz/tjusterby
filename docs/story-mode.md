# Story mode (being built)

The game is to stop being mainly an idle clicker. The story is built on a page of its own, **`/story.html`**; `index.html` stays the Tycoon game described in [game-design.md](game-design.md). [What exists now](#what-exists-now) says how far it has come.

- The player is a journalist at Gupibladet, a small independent paper that competes with Borgåbladet. The journalist and the editor need no names.
- The player's house is the hub. Its computer opens a map, dimmed where the player has not explored yet, and Tjusterby Tycoon, which becomes a game inside the game.
- The player drives to a location and plays a mission there, in first person only, in a space built for that mission (as the simhall is). Missions unlock vehicles and areas of the map.
- The first-person game has no money. Money stays in Tjusterby Tycoon.
- The map stays in sync between the first-person world and Tjusterby Tycoon.

| Order | Mission | Place | Idea |
|---|---|---|---|
| 1 | *Välkommen till familjen* | Sköldvik | Snoop around the refinery at night, without stealth mechanics, until the Näste cult catches you. The ending is undecided. |
| 2 | *Sista simmaren* | Simhall | A dreamlike mystery: a swimmer has gone missing in the pool rooms. Bright and warm, not horror. |
| 3 | *Det som blir kvar* | Emsalö | Clean out the house of the journalist's dead relative. No choosing what to keep. |
| 4 | *Fråga mig vad som helst* | Googol data center | Explore the data center while GEM-1, a strange AI, talks to you. |

## What exists now

- **The house** as on the main map, on an autumn evening, with a desk by the patio doors. No going out through the front door yet.
- **The computer.** E sits down; the view glides to the screen, which grows into the window. Three tabs, also on 1, 2 and 3: **Post** (missions come as mail from the editor, with *Åk dit*), **Karta** and **Tjusterby Tycoon**. A new mail chimes, shows on the screen in the room and pops up over any tab. Esc or *Res dig* gets up. While the Tycoon game has the keyboard, only the buttons change tabs.
- **The map.** Drag, wheel, pinch, arrows, + and −. Four regions: *Tjusterby och Sköldvik* (open from the start: everything west of Borgå and Emsalö), *Borgå*, *Emsalö* and *Östra skärgården*. Nothing opens the other three yet.
- **Tjusterby Tycoon** is the real game, with a save of its own for the story. It keeps earning while other tabs are open or the player walks about the house, and is closed (saved) during a mission.
- **The first mission**, from the gate to the lecture hall, up to the undecided ending.
- **The cabin on Emsalö** (mission 3), the place only: no mission, and no way there in the story yet. See [Det som blir kvar](#det-som-blir-kvar).

- **The data center** (mission 4), the place only: no mission, no building on the map and no way there in the story yet. See [Fråga mig vad som helst](#fråga-mig-vad-som-helst).

Not built: driving there (a fade instead), missions opening regions or vehicles, and the map in sync with Tjusterby Tycoon.

## Det som blir kvar

Only the place is built. Open it at `/story.html?dev&place=emsalo`, or look round with `bun scripts/look.js stuga --in emsalo`.

- **The house.** A red log house by the sea, on an autumn evening with the lamps lit and fires burning. Downstairs: hall, corridor, kitchen with a pantry, the big room (open to the roof, with the fireplace), study, bedroom, bathroom and a glazed veranda. Upstairs: a loft for sewing and weaving, the children's room and the attic.
- **The yard.** Porch and terrace, sauna, woodshed, outhouse, greenhouse and beds, well, swing, hammock, fire pit, beehives, clothes line, the car, and down by the shore a jetty, boats and a boathouse. One bumps into the trees.
- **The view.** The cabin stands on Emsalö's real west shore. Behind it is a Finnish autumn wood, with moss, blueberry, bracken and windfalls under pines, spruces and yellow birches, and the road goes off through it. In front are skerries in the strait and, across it, Sköldvik: the refinery's stacks and its two flares, mirrored in the water at night. The place of the first mission is in sight from the third.
- **The things.** Some 3,500 of them, of more than 150 small kinds, meant to be looked at close up. It is comfy, not sad: somebody lived here and has just gone out. The study's typewriter, tape recorder and pinboard leave room for the relative to have a story.

Not decided: who the relative was, and what the player does with the things.

## Fråga mig vad som helst

Only the place is built. Open it at `/story.html?dev&place=datacenter`, or look round with `bun scripts/look.js hall --in datacenter` (`find <text>` lists the rooms).

It is not built by the player but always there: the plan is the old gravel pits south of Seitlax, with most of it under the ground. The top floor is a data center. Every floor below understands a little less of what one is. Six lifts and a shaft join them, and most rooms are mazes.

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
- **Rules.** No monsters, no chase, no way to fail or get stuck. Whatever moves never shuts the way.

Not decided: what the player does here, what GEM-1 wants, and the outside.

## Välkommen till familjen

### New direction (not built yet)

The first level as built does not play well, and its premise (happy workers, and nobody ever quits) is to be dropped. The new direction:

- The editor mails the player about the real 1975 arsenic scandal ([Vuoden 1975 arsenikkiskandaali](https://fi.wikipedia.org/wiki/Vuoden_1975_arsenikkiskandaali)): arsenic waste loaded at Sköldvik on the tanker Enskeri, to be sunk at sea.
- She has heard from a whistleblower at Näste that they are doing it again, this time loading onto Eagle S.
- The player goes to Sköldvik to snoop and find out.
- The way in is a pretty big hole in the fence at the old corner. By day, workers stand outside it smoking, and the player cannot walk through them. The player gets in at night.
- Finding the way inside, without arrows or markers (ideas, not decided). Suggested together: Eagle S's lights and cranes above the tanks as a compass, drums clanging louder the closer one gets, and a forklift's orange beacon to follow at a distance, past the storage hall where the drums come from. Others: the whistleblower's chalk crosses on the pipes, spilled powder and tyre tracks towards the jetty, a hand-drawn map left just inside the hole.

The 1975 events are real; the new plot is invented, and the game calls the company Näste. The rest of this section describes the level as it is built now.

**The idea.** Nobody has resigned from Näste since 1965. Company onboarding and a cult use the same words, so nothing anyone says is ever clearly one or the other. Everybody is kind. Nobody chases, threatens or touches the player; the dread is that they have all been expecting you. (*Näste* also means nest.)

**What is under it.** Something under the old corner of the refinery is kept alive by the pipes. The two flares are its breathing: they take turns. It is never shown, named or explained; the player only gets the shift log's rule, *never both at once, then she holds her breath*.

**Rules for the level.** No stealth, no fail state, no enemy. The night shift never moves while looked at: whoever is outside the view turns to face the player, and there are more of them at each step. The jokes stay dry and stop at the pump house.

| Step | What happens |
|---|---|
| The mail | A tip about Näste, signed by the editor. The address ends in *gupibladet.fi.naste.fi*. |
| The gate | A visitor's badge is ready. Time in: now. Time out: a printed dash. |
| Three clues, any order | The canteen: the table is laid, with a name card for Gupibladet. The head office: no resignations, and your contract, signed, dated tomorrow. The control room: the shift log, *in, out, in, out* since 1965. Each is photographed, and the pictures are kept in the computer. |
| The pump house | The real editor texts: *I never sent you a mail about Näste.* In the old forest a pump that was shut off in 1987 is running, in front of it a ring of helmets, one of them in your size. |
| The way out | The loudspeakers call all staff to the evening meeting. The gate is shut until 06.00. The night shift forms a lane of lanterns to the lecture hall. |
| The hall | Every seat is taken but one, reserved. You sit down. Point three on the agenda: a new colleague. They rise and turn to you. *Välkommen till familjen.* |
| Home | Thursday morning. The editor asks where you have been: your article about Näste was in the letterbox, finished, very good. Who sent you there? |

**The ending is undecided.** Now it goes dark, says *Fortsättning följer* and the player wakes at home. Ways to go on from the seat:

1. **The article (recommended).** You are let go at 06.00, unharmed. The article that runs is theirs, under your name. Small signs follow you through the other missions: a helmet in the hall, a pay slip. It fits "nobody ever quits" and lets the game go on.
2. **The night shift.** You play one short shift, reading gauges and saying "in" and "out", until you find you have done it for years. Strongest on its own, but harder to go on from.
3. **The held breath.** You go back to the control room and press the red button, so both flares burn at once. The only one where the player acts, but it needs an answer to what happens then.
