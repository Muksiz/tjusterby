# Tjusterby Tycoon

> **Östnyländsk kommunalpolitik i 3D.**

---

## Höjdpunkter

- **Levande 3D-diorama:** Byggt i Three.js utifrån OpenStreetMap-data och höjddata från Lantmäteriverket: den verkliga trakten runt Tjusterby i ungefär skala 1:12 000, där vägar, hus och träd står i spelets storlek. Pendlarna kör till jobbet på dagen och hem igen på kvällen.
- **Borgås hus och sevärdheter:** Husens stil, våningar och färger följer de verkliga husen i kvarteret, och nio sevärdheter står med egna modeller: Runebergs hem, Konstfabriken, biblioteket, vattentornen och fler. Håll pekaren över dem.
- **Tid, årstid och väder:** Det är sommardag i hela spelet tills vidare. Spelaren styr inte vädret, men en nivå kan ha en egen tid på dygnet.
- **Kameran:** Dra eller WASD (och piltangenterna) för att flytta, högerdra eller Q/E för att vrida, mushjulet för att zooma, R för att höja kameran och F för att sänka den. Håll ner Shift för att flyga snabbare. Tryck på mellanslag för att följa fordonet närmast mitten (eller sluta följa); medan du följer ett byter piltangenterna till nästa fordon åt det hållet. Det du följer hålls mitt i bilden: högerdra (eller dra med fingret på mobilen) vrider kameran runt det, och vänsterdra släpper det. Tangenterna läses efter var de sitter, så WASD fungerar även med Dvorak, AZERTY och andra layouter.
- **Till fots och med bil:** Kör i väg hemifrån i din Passat och ta dig runt på hela kartan. WASD för att gå, Shift för att springa och musen för att se dig omkring (dra fungerar också). Håll in höger musknapp för att zooma. E bredvid bilen sätter dig i den. Den står kvar där du lämnar den, och en knapp i garaget hämtar hem den. När du har gått med i sekten kan du köra ut Nästes skåpbil, cykel och lastbil genom huvudporten, och kommer du hem till Tjusterby med dem är de dina: byt fordon på tavlan i garaget. Du kör med WASD: W gasar, E ger mjuk gas, S bromsar och backar, A och D styr. V växlar mellan Komfort, Sport och Sport Plus. T växlar mellan antisladd på, M Dynamic och antisladd av. G slår på eller av krypkörning med automatlådan. M växlar mellan automat och manuell låda. Z växlar ner och X växlar upp. C växlar mellan förarplatsen och kameran bakom bilen. För startkontroll, håll ner Shift och W när bilen står stilla och släpp Shift när LAUNCH visas i förarvyn. Håll ner Shift i en sväng för att dra åt handbromsen. Släpp den och styr emot för att häva sladden. Däcken tappar greppet tidigare i regn och ännu tidigare på snö. F tar dig ut igen. Esc pausar, och i pausmenyn kommer du upp till Tycoonkartan. Kraschar du eller kör fast ställs bilen hel på närmaste väg. Varken du eller bilen går igenom hus eller upp för branter, och djupt vatten tar stopp; broarna kan du köra över. Panelen göms så länge du är nere på marken.
- **På telefonen:** Styrspaken till vänster går (dra den ända ut för att springa) och styr bilen, knapparna till höger gör resten och du ser dig omkring genom att dra med fingret. Pausknappen finns uppe till vänster.
- **Borgå simhall:** Du kan gå in i simhallen till fots. Den är mycket större inuti: ett trettiotal rum med bassänger, vattenfall, bastu, rutschkana och en regnskogssjö. Mellanslag hoppar och C hukar; i vattnet dyker du med C och flyter upp med mellanslag.
- **Sköldviks raffinaderi:** Gå in genom hålet i staketet, och genom huvudgrinden när första nivån är klar. Första gången är det natt, sedan dag. Klättra upp i cisterner, kolonner, skorstenar och facklor och se ut över trakten, besök kontrollrummet, gå vidare över glasbroarna till huvudkontoret, matsalen och aulan, kika in i forskningslaboratoriet, verkstaden, brandstationen, förrådet och smedjan, ta en av Nästes skåpbilar eller cyklar, följ stigen genom urskogen i den gamla delen och titta på Eagle S vid kajen. På stegar: W upp, S ner, mellanslag glider ner.
- **Politik & press:** Ge kuvert, lugna byar som spärrar vägen och bjud fullmäktige på hummermiddag.
- **Syntetiserad ljudbild:** Ljudeffekter, bilradio och kamerastyrd ambiens.

---

## Kom igång

Kör `start.cmd` (Windows) eller `./start.sh` (macOS och Linux).

Eller:

```sh
bun install          # Dependencies
bun run dev          # Development server (asset editor: /editor.html)
bun run build        # Vite build
bun run test         # Snabba tester utan webbläsare

# Valfria manuella tester i Chromium och Firefox
bunx playwright install chromium firefox  # Första gången och efter uppgraderingar
bun run playwright    # Spel och regressioner
bun run benchmark     # Produktionsbygge, laddningstid och bildfrekvens
```

> [!TIP]
> **Utvecklarläge (`?dev`):** Öppna spelet med `?dev` i adressen (t.ex. `http://localhost:5173/?dev`) eller växla under *Inställningar → Utvecklarläge* i pausmenyn (Esc) för oändliga resurser och en separat sparfil.
> - **Shift + klick** på en lastbil eller buss skickar tillbaka fordonet till depån respektive busstationen.
> - **B** visar och döljer fordonens kollisionsboxar.
> - **Utvecklarverktyg** i pausmenyn (syns bara i utvecklarläget) samlar alla verktyg: teleportera till nivåerna, kartgenomgången, korsningarna, fordonsredigeraren, vägbygget och trafikverktygen.
> - **Felsökningsläge** (under *Utvecklarverktyg*) sätter ut alla fordon kartan rymmer och visar vägarna, rutterna och kollisionsboxarna. En färgad romb över ett fordon visar varför det står (rött: rödljus, gult: väjer, blått: kö). Klicka på ett fordon, även en vanlig bil, för att följa det och se dess väg framåt, mål och status. Mätaren i hörnet kan fällas ihop. *Stresstest* (1×, 2×, 3×) sätter ut fler fordon än taket i vanligt spel, och lika många gånger fler bilar.
> - Felsökningsläget för också en **trafiklogg**: varje korsning har ett id (K1, K2 …) på kartan, fordonen och rutterna har id:n (BUS-3, TANK:snigel-1 …), och mätaren visar var det köat mest. *Spara trafiklogg* i menyn frågar först vad du såg och visar sedan allt som JSON att kopiera (och klistra in i chatten) eller ladda ner med instruktioner för den som läser filen (en människa eller en annan AI-agent); *Nollställ trafikloggen* börjar om. I felsökningsläget kan spelet inte sluta illa: inget fängelse och inget sabotage av Albert (men vinsten går fortfarande).

---

## Filstruktur

```text
tjusterby/
├── index.html, map.html        # Spelets sida och kartan som den visar i en ram; editor.html är modellredigeraren
├── src/
│   ├── story/                  # Spelets sida: huset, hemmets dator, pausmenyn och uppdragen. Här börjar spelet (docs/story-mode.md)
│   ├── tycoon/                 # Kartans sida: reglerna (game.js), panelen (main.js), Borgåbladet och sluten
│   ├── world/                  # Världen i Three.js: den verkliga trakten i ungefär 1:6 mot modellerna
│   │   └── home, oil, bath, cabin, datacenter   # Platserna i förstaperson: huset, raffinaderiet, simhallen, stugan och datahallen
│   ├── assets/                 # 3D-modellerna, sorterade efter slag
│   ├── audio/                  # Ljud, bilradio och motorljud
│   ├── devtools/               # Felsökningsläget, korsningsverktyget och kartgenomgången
│   ├── editor/                 # Modellredigeraren
│   └── map/                    # Kartfilernas format (delas av skripten och spelet)
├── public/                     # Kartan, ljuden, bilderna och det bakade ljuset
├── cinematics/                 # Filmerna, renderade för sig: game-intro är spelets intro, nightfall när natten faller (cinematics/README.md)
├── scripts/                    # Kommandon: kartimport, simulator, ljusbakning m.m. Det de delar med testerna ligger i lib/
├── docs/                       # Dokumentation
└── tests/                      # Headless-tester som körs med bun run test
```

Varje fil börjar med en kommentar om vad den gör.

---

Mer teknisk dokumentation finns i [`docs/game-design.md`](docs/game-design.md) och [`docs/architecture.md`](docs/architecture.md).

---

## Kartdata

- © [OpenStreetMaps bidragsgivare](https://www.openstreetmap.org/copyright) ([ODbL](https://opendatacommons.org/licenses/odbl/1-0/)): vägar, hus, vatten och mark.
- Lantmäteriverket ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.sv)): höjdmodellen, och takens färger ur ortofoton 12/2026.
- Finlands miljöcentral, Ryhti ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.sv)): bostadshusens byggår, våningar och material 12/2026 (bearbetat).
