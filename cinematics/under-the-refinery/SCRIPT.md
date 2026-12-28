# Under raffinaderiet

Näste shows how it chooses who gets to run a business. The film begins as the player kneels under the control building, immediately after the leader says *Välkommen till familjen*. It lasts 1 minute 47 seconds.

All the dealings and people in this story are fictional. The score is John Carpenter’s *Wraith* from *Lost Themes*, with no narration. The sounds of the offices above and the machinery below carry the cuts.

## Shots

1. **The hood and the plants, 0–10.5 s.** The game fades into the same view from the player's knees, in the game's own colours. The head rises and enters the hood. *Wraith* begins in the dark at 4.3 s. Golden pipes link refineries on rocks adrift among nebulae.
2. **The first entry, 10.5–18 s.** A photograph of the builder in his white hard hat, § 7 Borgå, *Yrke: byggmästare*. Under *Framtida roll*, a hand has written *affärsman*. The stamp reads *VERKSTÄLLT*. Cut to the man on an empty plot. The telephone rings twice.
3. **The favours, 18–34.5 s.** At Borgå stad a robed official hangs up. The offer to build the same simhall for half the price goes into the shredder. The contract and an unsecured loan receive identical stamps. The arches go up.
4. **The award, 34.5–56.5 s.** The owner spreads his arms in the finished hall. The dome, jungle, jellyfish and pink passage follow. Borgåbladet credits hard work. He lifts the trophy under the words *Alla har samma möjligheter.* At 52.5 s the music rises and the camera pulls back behind three rows of black hoods. The applause dies away.
5. **The network, 56.5–75 s.** Borgå stad, the bank and Borgå simhall light up on the map. A web of golden lines converges on the hall. Follow a wire into the hub and cut to the pipes between the floating refineries. Pass the upside-down Pumphus 3. From 70.5 s the eye opens and looks at us in complete silence.
6. **The second entry, 75–91 s.** The house, the blue Supra and the journalist coming through the fence. The camera moves from the builder's entry to § 8 Tjusterby, *Yrke: journalist*. A gloved hand writes *affärsman* in the same red ink.
7. **The future, 91–100 s.** The house, the growing network over Borgå, Sköldvik and the house again. The music recedes. The same telephone rings twice.
8. **Company cards, 100–107 s.** *Vi skapar möjligheter.* The stamp lands on *Näste* at 103 s.

The short audience effect in `applause.ogg` was generated with Sound for the award ceremony. The local recording is `~/Music/John Carpenter - Lost Themes/07. John Carpenter - Wraith.flac`. The cuts follow its half-second pulse. The audience appears on the change at 48.18 s in the recording. After the eye, the score resumes at 88.16 s. The song and video stay out of Git. Without the recording the film plays with effects alone.

The player gets up in the hall. Leaving the refinery still completes the mission. The final leaf of the red book at home names the journalist and replays the film.

## Photographs

The two local WebP plates in evidence.js are views from scripts/look.js at 1280 × 720 in clear summer weather. The house and concrete garage floor come from the first-person scene (`bun scripts/look.js 11,24 --in home --up 6.5 --fov 38 --heading 341 --pitch -9 --time morning --size 1280x720`). The map shot uses `--built`. The city looks towards Borgå from 550 units at 12°, −54° in the evening. The car and refinery photographs come from public/entry/.

## Places

The hall under the control building and Borgå simhall are the game's own worlds (`location.js`). After a change to either, take the stills at 0–4.3, 36 and 37.5–43.5 s again. Compare the first with the game: `bun scripts/look.js -204.9,-11.4,88.6 --up 1.02 --heading 180 --pitch 29.8 --fov 68 --in raffinaderi --time night`.
