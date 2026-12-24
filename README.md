# Tjusterby Tycoon

> **Östnyländsk kommunalpolitik i 3D.**

---

## Höjdpunkter

- **Levande 3D-diorama:** Byggt i Three.js utifrån OpenStreetMap-data och höjddata från Lantmäteriverket: den verkliga trakten runt Tjusterby i ungefär skala 1:12 000, där vägar, hus och träd står i spelets storlek. Pendlarna kör till jobbet på dagen och hem igen på kvällen.
- **Borgås hus och sevärdheter:** Husens stil, våningar och färger följer de verkliga husen i kvarteret, och nio sevärdheter står med egna modeller: Runebergs hem, Konstfabriken, biblioteket, vattentornen och fler. Håll pekaren över dem.
- **Tid, årstid och väder:** De tre översta kartknapparna växlar mellan morgon, dag, kväll och natt, mellan sommar, höst, vinter och vår och mellan olika väder. Håll pekaren över en knapp eller tryck på den för att välja direkt. Välj Dygn, Årstider och Auto för att låta allt växla av sig självt.
- **Kameran:** Dra eller WASD (och piltangenterna) för att flytta, högerdra eller Q/E för att vrida, mushjulet för att zooma, R för att höja kameran och F för att sänka den. Håll ner Shift för att flyga snabbare. Tryck på mellanslag för att följa fordonet närmast mitten (eller sluta följa); medan du följer ett byter piltangenterna till nästa fordon åt det hållet. Det du följer hålls mitt i bilden: högerdra (eller dra med fingret på mobilen) vrider kameran runt det, och vänsterdra släpper det. Tangenterna läses efter var de sitter, så WASD fungerar även med Dvorak, AZERTY och andra layouter.
- **Till fots och med bil:** Att zooma in på kartan tar dig inte ner på marken längre. Där nere: WASD för att gå, Shift för att springa och musen för att se dig omkring (klicka på kartan så tar spelet musen; dra fungerar också). Knappen *Kör bil* nere till höger (eller F) sätter dig i en bil, som du kör med WASD: W gasar, E ger mjuk gas, S bromsar och backar, A och D styr. V växlar mellan Komfort, Sport och Sport Plus. T växlar mellan antisladd på, M Dynamic och antisladd av. G slår på eller av krypkörning med automatlådan. M växlar mellan automat och manuell låda. Z växlar ner och X växlar upp. C växlar mellan förarplatsen och kameran bakom bilen. För startkontroll, håll ner Shift och W när bilen står stilla och släpp Shift när LAUNCH visas i förarvyn. Håll ner Shift i en sväng för att dra åt handbromsen. Släpp den och styr emot för att häva sladden. Däcken tappar greppet tidigare i regn och ännu tidigare på snö. Samma knapp (eller F) tar dig ut igen. Esc tar dig tillbaka upp till kartan. Varken du eller bilen går igenom hus eller upp för branter, och djupt vatten tar stopp; broarna kan du köra över. Panelen göms så länge du är nere på marken.
- **Borgå simhall:** Du kan gå in i simhallen till fots. Den är mycket större inuti: ett trettiotal rum med bassänger, vattenfall, bastu, rutschkana och en regnskogssjö. Mellanslag hoppar och C hukar; i vattnet dyker du med C och flyter upp med mellanslag.
- **Sköldviks raffinaderi:** Gå in genom huvudgrinden till fots. Där är det alltid natt. Klättra upp i cisterner, kolonner, skorstenar och facklor och se ut över trakten, besök kontrollrummet, gå vidare över glasbroarna till huvudkontoret, matsalen och aulan, kika in i forskningslaboratoriet, verkstaden, brandstationen, förrådet och smedjan, ta en av Nästes skåpbilar eller cyklar, följ stigen genom urskogen i den gamla delen och titta på Eagle S vid kajen. På stegar: W upp, S ner, mellanslag glider ner.
- **Politik & press:** Ge kuvert, ordna korvgrillfester och bjud fullmäktige på hummermiddag.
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
├── src/
│   ├── game.js                     # Spelregler, siffror och projekt
│   ├── main.js                     # Gränssnitt, panel, sparfiler och slutscener
│   ├── paper.js                    # Borgåbladet: nyheter, insändare och extraupplagor
│   ├── icons.js                    # SVG-ikoner för byggnader och etappmål
│   ├── sound.js / radio.js         # Syntetiserat ljud, ambiens och bilradio
│   ├── style.css                   # Layout, färgteman och mobilvy
│   ├── data.js / mapdata.js        # Geografi och OpenStreetMap-data (Borgå–Sköldvik)
│   ├── data-lovisa.js              # Handplacerad geografi och etiketter för Lovisa
│   ├── mapdata-lovisa.js           # Genererad OpenStreetMap-data för Lovisa
│   ├── assets/                     # 3D-modeller
│   │   ├── buildings/              # Hus, domkyrkan, Kungsporten, raffinaderiet m.m.
│   │   ├── vehicles/               # Fordonsmodeller samt registret i models.js
│   │   ├── machines/               # Grävmaskiner och arbetsmaskiner
│   │   ├── nature/                 # Träd, stenar, båtar, måsar och höbalar
│   │   ├── people/                 # Invånare, demonstranter och fiskare
│   │   ├── bath/                   # Borgå simhall inifrån: rum, vatten, växter och ljus
│   │   ├── oil/                    # Sköldviks raffinaderi inifrån: ljus, himmel, omgivning och växter
│   │   ├── lovisa/                 # Landmärken i Lovisa
│   │   └── tabletop/               # Tärningar, spelpengar och reservhus
│   ├── story/                      # Berättelsen (story.html): hemmets dator, kartan och uppdragen (docs/story-mode.md)
│   ├── editor/                     # Modellredigeraren (editor.html, bara på utvecklingsservern)
│   ├── map/                        # Kartimportens format och mark (delas av skripten och spelet)
│   └── world/                      # Världen: den verkliga trakten i ungefär 1:6 mot modellerna, i Three.js
│       ├── index.js                # Renderer, ljus, kamera, interaktion och resan till Lovisa
│       ├── lovisa.js               # Lovisa: stad, hamn, kärnkraftverk och upplopp
│       ├── board.js / scale.js     # Kartans filer och skala (public/map/main, public/map/lovisa)
│       ├── terrain.js / ground.js  # Marken i rutor, skuren och fylld till vägarna
│       ├── water.js / watershader.js  # Sjöar, älvar och hav, med djup, skum, krusningar och is
│       ├── roads.js / roadland.js  # Vägnätet från kartan, bakat per område
│       ├── forest.js / scenery.js  # Skog, hus och stenblock
│       ├── places.js / props.js    # Domkyrkan, Kungsporten, herrgården, raffinaderiet, skyltar och strandbodar
│       ├── table.js                # Spelplanens sidor, ram och bord
│       ├── cuts.js / tunnel.js     # Vägar som spelet stänger, och Östbanans tunnel
│       ├── land.js / geo.js        # Spelets platser, depåer, tippar och busshållplatser; geometri
│       ├── frame.js / tabletop.js  # Träram med mässingsskylt samt föremål runt brädet
│       ├── roadgraph.js            # Väggraf för nybygge, uppgradering och rivning
│       ├── roadgeom.js             # Geometri för vägsegment och korsningar
│       ├── roadmesh.js             # 3D-rendering av vägtyper, rondeller och broar
│       ├── roadfloor.js            # Håller den ritade marken under vägarnas yta på alla detaljnivåer
│       ├── junctiongrade.js        # Jämnar ut vägarnas lutning och planar ut korsningarna
│       ├── ringflare.js            # Rondellernas utsvängda infarter (kantstensbågar)
│       ├── roadtool.js             # Verktyget "Bygg vägar" direkt på kartan
│       ├── traffic.js              # Bakgrundstrafikens rutter genom väggrafen
│       ├── vehicles.js             # Fordonsrörelser, tidtabeller och skalning
│       ├── infra.js                # Östbanan, vägskyltar, koner och fordonsrutter
│       ├── corners.js              # Rundar skarpa hörn i fordonsrutterna
│       ├── sites.js                # Byggarbetsplatser, flygplats, stationer och fester
│       ├── towns.js                # Kungsportens parkering och höbalarna
│       ├── nature.js               # Skogen på flygfältet, båtar och måsar
│       ├── keys.js                 # Kameran från tangentbordet (WASD, pilar, Q/E, R/F, Shift)
│       ├── walk.js / firstperson.js  # Förstapersonsläget: gå och köra bil, kollisioner och kameran bakom bilen
│       ├── trip.js / e18trip.js    # E18 mellan Borgå och Lovisa: vägen, landskapet och trafiken (tripdrive.js byter karta)
│       ├── refineryplan.js         # Sköldviks raffinaderi: staket, grind, cisterner, processenheter, byggnader, lastterminal och arbetare
│       ├── pipemaze.js             # raffinaderiets rörtrassel: rör i räta vinklar mellan kärlen, som gamla 3D Pipes-skärmsläckaren
│       ├── tanker.js / voyage.js   # Tankfartyget vid Sköldvik och dess tidtabell
│       ├── fishing.js              # Sommar- och vinterfiske öster om Sköldvik
│       ├── fishspot.js             # Placering av båtar, fiskare och pimpelhål
│       ├── lights.js / beam.js     # Trafikljus och fordonens strålkastarkäglor
│       ├── signal.js               # Trafikljusens cykel (allrött väntar tills korsningen är tom)
│       ├── badges.js               # Klubbmärken och dekaler ritade på canvas
│       ├── watcher.js              # Nattlig observation i skogen runt Hindhår
│       ├── sighting.js             # Slump- och platslogik för nattobservationen
│       ├── daytime.js / sky.js     # Dygn, årstider och stjärnhimmel
│       ├── atmosphere.js           # Moln, sol och blixtar
│       ├── cloudshade.js           # Molnskuggor som driver över landskapet
│       ├── weather.js              # Sommarens skurar, åska och morgondimma
│       ├── precipitation.js        # Regndroppar och dimbankar
│       ├── seasons.js              # Vårgrönska, höstfärger och våta ytor
│       ├── winter.js               # Snöshader och havsis
│       ├── snowtracks.js           # Spelarbilens hjulspår i snön
│       ├── wipers.js               # Vindrutetorkarnas takt och vattnet på rutan
│       ├── flood.js                # Översvämningen i Hammars
│       ├── listen.js / view.js     # Kamerastyrd ljudmix och vyinramning vid panelen
│       ├── particles.js            # Rök, damm och partikeleffekter
│       ├── overlay.js              # HTML-etiketter och popup-siffror över kartan
│       └── kit.js                  # Hjälpfunktioner för 3D-modellering
├── cinematics/
│   └── intro/                      # Introfilmen (fristående three.js-film, inte i spelet än)
├── scripts/
│   ├── sim.js                      # Simulator för spelbalans och tempo
│   ├── simplayer.js                # Den simulerade spelaren (play), för sim.js och tests/balance.test.js
│   ├── osm-import.js               # Hämtar OpenStreetMap-data och höjder till scripts/osm-tiles/
│   ├── worldmap.js                 # Bygger världens karta (public/map/) av importen och Lantmäteriets höjdmodell
│   ├── rehouse.js                  # Placerar om husen och småvägarna på huvudkartan (worldmap/settle.js)
│   └── osm-import.py               # Den gamla planens OpenStreetMap-data (src/mapdata.js)
├── docs/
│   ├── game-design.md              # Speldesign, system och balansregler
│   └── architecture.md             # Teknisk arkitektur och kodstruktur
└── tests/                          # Headless-tester som körs med bun run test
```

---

Mer teknisk dokumentation finns i [`docs/game-design.md`](docs/game-design.md) och [`docs/architecture.md`](docs/architecture.md).

---

## Kartdata

- © [OpenStreetMaps bidragsgivare](https://www.openstreetmap.org/copyright) ([ODbL](https://opendatacommons.org/licenses/odbl/1-0/)): vägar, hus, vatten och mark.
- Lantmäteriverket ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.sv)): höjdmodellen, och takens färger ur ortofoton 12/2026.
- Finlands miljöcentral, Ryhti ([CC BY 4.0](https://creativecommons.org/licenses/by/4.0/deed.sv)): bostadshusens byggår, våningar och material 12/2026 (bearbetat).
