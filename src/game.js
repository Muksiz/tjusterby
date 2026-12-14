// Pure game rules: no DOM here, so the economy can be simulated (see sim.js).
//
// The game forks once the buses run: build Östbanan (the good ending: the airport) or let Googol
// put data centres in Tjusterby (the bad ending). Googol builds for free, but every data centre
// needs the council's blessing, paid for in influence. Enough data centres and Googol switches on
// its AI, GEM-1, which is asked to make sure the council never runs out of paperclips ("gem").
import { MAP_CAP } from './caps.js'

export const BUILD = [
  // stop: once this holds, no more are sold (the early buildings earn too little later on); stopped: why, for the panel
  { id: 'traktor', n: 'Traktor', d: 'Pressar hö åt dig', cost: 20, rate: 0.5, ang: 0, stop: S => !!S.route, stopped: 'Inga fler: Tjusterby har större planer nu' },
  { id: 'lastbil', n: 'Lastbil', d: 'Kör Sköldvik–Borgå på E18', cost: 130, rate: 4, ang: 1.5, req: 'p_lastbil', stop: S => councilOn(S), stopped: 'Inga fler: nya fullmäktige ger inga fler åkeritillstånd' },
  // the earth-moving company: opens with the haulage firm; the big projects need enough machines (dig, below)
  { id: 'grav', n: 'Grävmaskin', d: 'Box Schakt gräver åt den som betalar', cost: 300, grow: 1.3, rate: 7, ang: 1, req: 'p_lastbil' },
  // dump trucks: they carry what the excavators dig, so the big projects need some of them too (haul, below).
  // Each sponsored by a hockey club: IFK, or now and then Jokerit (see the Jokerit section below)
  { id: 'dumper', n: 'Dumper', d: 'Kör jord och grus åt Box Schakt. Sponsrad av IFK, eller Jokerit om du har otur', cost: 450, grow: 1.3, rate: 9, ang: 1.5, req: 'p_lastbil' },
  { id: 'buss', n: 'Buss', d: 'Tjusterby–Borgå', cost: 900, rate: 24, ang: 0.5, req: 'p_buss' },
  { id: 'tag', n: 'Tåg', d: 'Östbanan till Helsingfors', cost: 6000, rate: 110, ang: 3, req: 'p_ostbanan', route: 'ostbanan' },
  // costs no money: Googol pays for it, the council has to approve it (influence)
  // Lovisa's rubbish trucks: Nyland's rubbish to the harbour at Valkom (they make Lovisa angrier, see SOP_RISE)
  { id: 'sopbil', n: 'Sopbil', d: 'Kör Nylands sopor genom Lovisa till sophamnen i Valkom', cost: 90000, grow: 1.22, rate: 900, ang: 0, req: 'p_sophamn', route: 'ostbanan' },
  { id: 'dc', n: 'Datacenter', d: 'Googol bygger gratis och betalar markhyra', cost: 0, infl: 3, rate: 170, ang: 6, req: 'p_googol', route: 'googol' },
]
const B = Object.fromEntries(BUILD.map(b => [b.id, b]))

// fx: mul = income multiplier per building, click = click multiplier, ang = anger change,
// clickPct = each click also gives this share of income, infl = influence now, kuvert = influence per envelope,
// lobby = influence per second per data centre, mood = council mood now, moodRate = council mood per second,
// susp = Borgåbladet's suspicion now (see the journalist below), all = multiplier on all income (Kreppelby).
// dig and haul (on the project, not in fx) = excavators and dump trucks it needs before it can start: the big building projects.
// ang is the villagers' anger before the fork and lowers the council's mood after it (see ANGER_TO_MOOD).
// The panel appends the ang and mood effects to the description, so d leaves them out.
const G = S => S.route === 'googol', O = S => S.route === 'ostbanan'
export const PROJECTS = [
  { id: 'p_press', n: 'Hydraulisk höpress', d: 'Dubbelt så mycket per klick', m: 60, when: S => S.clicks >= 12, fx: { click: 2 } },
  { id: 'p_lastbil', n: 'Åkeri i Kullo', d: 'Låser upp lastbilar, och grävmaskiner hos Box Schakt', m: 150, when: S => S.earned >= 90 },
  { id: 'p_turbo', n: 'Turbotraktorer', d: 'Traktorer ger dubbelt', m: 450, when: S => S.own.traktor >= 5, fx: { mul: ['traktor', 2] } },
  { id: 'p_buss', n: 'Busstillstånd', d: 'Låser upp bussar', m: 700, i: 2, when: S => S.own.lastbil >= 2 },
  { id: 'p_kuvert', n: 'Tjockare kuvert', d: 'Varje kuvert ger dubbelt inflytande', m: 1200, when: S => S.kuvert >= 3, fx: { kuvert: 2 } },
  { id: 'p_diesel', n: 'Billig diesel från Sköldvik', d: 'Lastbilar ger dubbelt', m: 2200, when: S => S.own.lastbil >= 5, fx: { mul: ['lastbil', 2] } },
  { id: 'p_hockey', n: 'Sponsra hockeylaget', d: 'Din logga på tröjan', m: 2500, when: S => S.ang >= 25, fx: { ang: -25 } },
  { id: 'p_ensilage', n: 'Ensilageexport till Sverige', d: 'Traktorer ger tre gånger så mycket', m: 5000, when: S => S.own.traktor >= 10, fx: { mul: ['traktor', 3] } },
  { id: 'p_biltema', n: 'Biltema i Kungsporten', d: 'Dumperförarna får ett ställe att ta kaffe på. Utan det lägger de av efter fem minuter; med det jobbar de fem och fikar en', m: 1500, when: S => S.own.dumper >= 1, fx: {} },
  { id: 'p_haxvag', n: 'Asfaltera Haxvägen', d: 'Ny asfalt på vägen till Hax. Inga fler dumprar i groparna, och Haxborna betalar fortfarande bäst för gruset', m: 25000, i: 4, dig: 4, haul: 2, when: S => S.gravel.broke >= 1 || S.gravel.jobs >= 3, fx: { ang: -8 } },
  { id: 'p_ville', n: 'Ville', d: 'Ville körde taxi i Åbo i trettio år och känner styrelsen i Gupittaa. Skicka dit honom med en portfölj: mycket inflytande, och Borgåbladet har ingen reporter i Åbo', m: 4000, useless: true, when: S => S.kuvert >= 4 && S.earned >= 20000, fx: {} },
  // Radio Gupi (either route): a mast on Teleberget, Hammars' highest point, and a station that plays your press releases
  // as news; it stays on the air when Hammars sinks (Teleberget is an island then)
  { id: 'p_gupi', n: 'Radio Gupi på Teleberget', d: 'En radiomast på Teleberget, Hammars högsta punkt. Radio Gupi, ”your local gupi dealer”, spelar dansband dygnet runt och läser upp dina pressmeddelanden som nyheter. All inkomst +4 %', m: 40000, when: S => S.earned >= 60000, fx: { all: 1.04, susp: -15 } },
  { id: 'p_benkku', n: 'Benkku-statyn i Vårberga', d: 'En tio meter hög guldstaty av Benkku mitt i Vårberga. Tel Aviv blir imponerat, och turisterna ger en miljon i minuten så länge den står', m: 1e6, useless: true, when: S => S.earned >= 1.5e6, fx: { ang: 45 } },
  { id: 'p_kross', n: 'Bergkross i Box', d: 'Box Schakt krossar sitt eget grus. Grävmaskiner ger tre gånger så mycket', m: 6000, when: S => S.own.grav >= 5, fx: { mul: ['grav', 3], ang: 4 } },
  { id: 'p_plog', n: 'Plogavtal med kommunen', d: 'Lastbilar ger dubbelt, även på vintern', m: 14000, when: S => S.own.lastbil >= 8, fx: { mul: ['lastbil', 2], mood: 5 } },
  { id: 'p_kaffe', n: 'Gratis kaffe på bussen', d: 'Bussar ger dubbelt', m: 7000, when: S => S.own.buss >= 4, fx: { mul: ['buss', 2], ang: -10 } },

  // the side quest, on either route: a new headquarters in Kreppelby, and then the metropolis, one skyscraper at a time
  // every building has room for more staff, so each one brings in more than the last
  { id: 'p_hk', n: 'Nytt huvudkontor i Kreppelby', d: 'Tjusterby Hö flyttar huvudkontoret till en åker vid Jackarbyvägen och anställer 20 personer. All inkomst +2 %. Låser upp skyskraporna', m: 3000, when: S => !!S.done.p_buss && S.earned >= 30000, fx: { all: 1.02 } },
  { id: 'p_krep1', krep: 1, n: 'Kreppelby Tower', d: '22 våningar vid huvudkontoret, plats för 200 nya anställda. All inkomst +5 %', m: 15000, when: S => !!S.done.p_hk, fx: { all: 1.05, ang: 3 } },
  { id: 'p_krep2', krep: 2, n: 'Jackarby Trade Center', d: 'Två torn, ett för varje fil på Jackarbyvägen, och 600 skrivbord till. All inkomst +8 %', m: 90000, when: S => !!S.done.p_krep1, fx: { all: 1.08, ang: 3 } },
  { id: 'p_krep3', krep: 3, n: 'Kreppelby Heights', d: 'Lyxlägenheter åt 1 500 nya anställda, med utsikt över E18. All inkomst +12 %', m: 600000, when: S => !!S.done.p_krep2, fx: { all: 1.12, ang: 3 } },
  { id: 'p_krep4', krep: 4, n: 'Burj Kreppelby', d: 'Nordens högsta hus. 4 000 anställda, och hela Kreppelby jobbar åt dig. All inkomst +15 %', m: 4e6, when: S => !!S.done.p_krep3, fx: { all: 1.15, ang: 5 } },
  // Östbanan stops in Kreppelby: the staff come by train
  { id: 'p_krepst', n: 'Kreppelby station', d: 'Östbanan stannar i Kreppelby. Personalen kommer med tåg i stället för på Jackarbyvägen. All inkomst +8 %', m: 400000, when: S => O(S) && krepBuilt(S) >= 2 && S.own.tag >= 6, fx: { all: 1.08 } },

  // Strömsberg, by Borgå å in Saxby (Östbanan only: on the other route Googol has the water): you pay for the fish ladder and then its upkeep, and the council remembers
  // (influence by itself while the upkeep is paid: see stromOn, STROM_UPKEEP and STROM_INFL)
  { id: 'p_strom', n: 'Strömsbergs fisktrappa', d: 'Du bekostar fisktrappan vid kraftverket i Saxby. Laxen tackar, fullmäktige minns: inflytande av sig självt så länge du betalar underhållet', m: 15000, when: S => O(S) && S.earned >= 40000, fx: { mood: 5 } },
  { id: 'p_nattbuss', n: 'Nattbuss från Borgå', d: 'Bussar ger dubbelt', m: 45000, when: S => S.own.buss >= 8, fx: { mul: ['buss', 2], ang: 5 } },

  // the fork: one or the other, never both
  { id: 'p_ostbanan', fork: 'ostbanan', n: 'Östbanan', d: 'Lobba för järnvägen till Helsingfors. Låser upp tåg. Vägen till flygplatsen.', m: 5000, i: 5, dig: 3, haul: 1, when: S => S.own.buss >= 2 && !S.route, fx: { ang: 15 } },
  { id: 'p_googol', fork: 'googol', n: 'Googol i Tjusterby', d: 'Googol bygger datacenter gratis och betalar markhyra. ”Flygplatsen fixar vi sen.”', m: 0, i: 5, when: S => S.own.buss >= 2 && !S.route },

  // Östbanan: the good ending
  { id: 'p_pendel', n: 'Pendeltåg till Helsingfors', d: 'Tåg ger dubbelt', m: 26000, when: S => O(S) && S.own.tag >= 3, fx: { mul: ['tag', 2] } },
  { id: 'p_station', n: 'Tjusterby C', d: 'Egen station. Tåg ger dubbelt', m: 160000, dig: 6, haul: 3, when: S => O(S) && S.own.tag >= 6, fx: { mul: ['tag', 2], ang: -15 } },
  { id: 'p_arskort', n: 'Gratis årskort åt fullmäktige', d: 'Första klass till Helsingfors. Fullmäktiges humör sjunker inte längre av sig självt', m: 90000, when: S => O(S) && S.own.tag >= 5, fx: { moodRate: 0.05, susp: 10 } },
  { id: 'p_kiosk', n: 'Hökiosk på perrongen', d: 'Varje klick ger också 3 % av €/s', m: 300000, when: S => O(S) && !!S.done.p_station, fx: { clickPct: 0.03 } },
  { id: 'p_godstag', n: 'Godståg från Sköldvik', d: 'Tåg ger dubbelt', m: 800000, when: S => O(S) && S.own.tag >= 10, fx: { mul: ['tag', 2], ang: 10 } },
  { id: 'p_dubbel', n: 'Dubbelspår till Kervo', d: 'Tåg ger dubbelt', m: 3.5e6, i: 15, dig: 10, haul: 5, when: S => O(S) && S.own.tag >= 14, fx: { mul: ['tag', 2] } },
  { id: 'p_snabb', n: 'Snabbtåg till Kotka', d: 'Tåg ger dubbelt', m: 7e6, when: S => O(S) && S.own.tag >= 20, fx: { mul: ['tag', 2] } },
  // Lovisa (lovisaOpen): Östbanan goes on to Lovisa once the freight trains run, then the nuclear power station on
  // Hästholmen with a data centre beside it that runs on its power, then the rubbish harbour at Valkom. The last two
  // make Lovisa angrier every second (LOVISA_RISE; see the Lovisa section below)
  { id: 'p_lovisa', n: 'Östbanan förlängs till Lovisa', d: 'Tågen går vidare österut och stannar i Lovisa. Tåg ger 20 % mer. Lovisa öppnar: klicka på Borgå station för att åka dit', m: 1.2e6, i: 10, when: S => O(S) && !!S.done.p_godstag, fx: { mul: ['tag', 1.2] } },
  { id: 'p_karn', lovisa: true, n: 'Lovisa kärnkraftverk', d: 'Du köper kraftverket på Hästholmen och bygger ett datacenter bredvid som går på dess ström. All inkomst +20 %. Lovisaborna blir argare för varje sekund', m: 2.5e6, i: 12, when: S => lovisaOpen(S), fx: { all: 1.2 } },
  { id: 'p_sophamn', lovisa: true, n: 'Sophamnen i Valkom', d: 'Hela Nylands sopor går ut på fartyg från Valkom. All inkomst +10 %. Låser upp sopbilar. Lukten når ända till torget', m: 1.8e6, when: S => lovisaOpen(S) && !!S.done.p_karn, fx: { all: 1.1 } },
  { id: 'p_sopsort', lovisa: true, n: 'Sopsortering i Valkom', d: 'Plast, papper och metall på var sitt fartyg. Sopbilar ger dubbelt, och Lovisaborna blir lite långsammare arga', m: 2.2e6, when: S => lovisaOpen(S) && S.own.sopbil >= 5, fx: { mul: ['sopbil', 2] } },
  // the airport, built in stages (air: the stage it brings the map to, see sites.js); the last one wins
  // the airport plot in Hindhår is forest: felling it is the first step (the earthworks cost what they did, split)
  { id: 'p_air0', n: 'Avverka skogen i Hindhår', d: 'Skogen där flygplatsen ska ligga måste bort. Motorsågarna väcker hela byn', m: 1.5e6, when: S => O(S) && !!S.done.p_snabb, fx: { ang: 5 } },
  { id: 'p_air1', air: 1, n: 'Markarbeten för flygplatsen', d: 'Grävmaskinerna rullar in på hygget. Byggjobbarna pendlar med tåg: tåg ger 20 % mer', m: 2.5e6, dig: 14, haul: 7, when: S => O(S) && !!S.done.p_air0, fx: { mul: ['tag', 1.2], ang: 3 } },
  { id: 'p_air2', air: 2, n: 'Landningsbanan', d: '2,5 kilometer asfalt rakt över Kullberts potatisland. Tåg ger 20 % mer', m: 8e6, i: 12, dig: 18, haul: 9, when: S => O(S) && !!S.done.p_air1, fx: { mul: ['tag', 1.2], ang: 6 } },
  { id: 'p_air3', air: 3, n: 'Terminalen', d: 'Glas, gater och Finlands dyraste kaffe. Tåg ger 20 % mer', m: 1.4e7, dig: 22, haul: 11, when: S => O(S) && !!S.done.p_air2, fx: { mul: ['tag', 1.2] } },
  { id: 'p_air4', air: 4, n: 'Flygledartornet', d: 'Med utsikt över hela Tjusterby, och hangaren bredvid. Tåg ger 20 % mer', m: 2.1e7, i: 15, dig: 26, haul: 13, when: S => O(S) && !!S.done.p_air3, fx: { mul: ['tag', 1.2] } },
  { id: 'p_flyg', n: 'Första flyget till Tel Aviv', d: 'Klipp bandet och vinn', m: 2.8e7, i: 25, when: S => O(S) && !!S.done.p_air4, win: true },

  // Googol: the bad ending
  { id: 'p_klickai', n: 'Klick-AI', d: 'Varje klick ger också 3 % av €/s', m: 12000, when: S => G(S) && S.own.dc >= 1, fx: { clickPct: 0.03 } },
  { id: 'p_marbella', n: 'Golfresa till Marbella', d: 'Hela fullmäktige följer med. +12 inflytande', m: 18000, when: S => G(S) && S.own.dc >= 2, fx: { infl: 12, mood: 30, susp: 15 } },
  { id: 'p_varme', n: 'Spillvärme till simhallen', d: 'Datacenter ger dubbelt', m: 40000, when: S => G(S) && S.own.dc >= 3, fx: { mul: ['dc', 2], ang: -20 } },
  { id: 'p_styrelse', n: 'Styrelseplatser i Googol Finland', d: 'Kuverten ger tre gånger så mycket inflytande', m: 60000, when: S => G(S) && S.own.dc >= 3, fx: { kuvert: 3, mood: 20, susp: 10 } },
  { id: 'p_lobby', n: 'Googols lobbyist i stadshuset', d: 'Varje datacenter ger inflytande av sig självt, och fullmäktige surnar inte längre av sig självt', m: 70000, when: S => G(S) && S.own.dc >= 4, fx: { lobby: 0.03, moodRate: 0.05 } },
  { id: 'p_bastu', n: 'Bastukväll med fullmäktige', d: 'Googol bjuder. +25 inflytande', m: 300000, when: S => G(S) && S.own.dc >= 6, fx: { infl: 25, mood: 30, susp: 15 } },
  { id: 'p_damm', n: 'Googol dämmer Borgå å', d: 'En betongdamm vid Strömsberg ger datacentren gratis kylvatten: datacenter kostar mindre inflytande. Laxen dör, och Saxby demonstrerar', m: 400000, when: S => G(S) && S.own.dc >= 10, fx: { ang: 25 } },
  { id: 'p_kylning', n: 'Kylvatten från Borgåfjärden', d: 'Datacenter ger dubbelt. Fiskarna klagar', m: 250000, dig: 6, haul: 3, when: S => G(S) && S.own.dc >= 10, fx: { mul: ['dc', 2], ang: 10 } },
  { id: 'p_val', n: 'Googol betalar valkampanjen', d: 'Bengt blir omvald. Lobbyisten ger dubbelt så mycket inflytande', m: 900000, when: S => G(S) && S.own.dc >= 13, fx: { lobby: 0.03, mood: 40, susp: 20 } },
  { id: 'p_gem', n: 'GEM-1', d: 'Googol slår på sin AI i Tjusterby. Den ska planera flygplatsen.', m: 2.5e6, i: 25, when: S => G(S) && S.own.dc >= 17, gem: true },
]

// GEM-1's own projects, paid for in paperclips. It carries them out itself if you don't.
// stage = how much of the world is paperclips afterwards (see GEM_PCT and the world's radii); a project
// without one leaves the world as it is. gen = the project trains the next generation (GEM-2, GEM-3, GEM-Ω):
// smarter each time, same goal. spec = the change to the goal someone tried to slip in, which the new
// generation turned down. talk = waits until you have finished talking with GEM-Ω (TALK_STEPS answers).
export const GEM_PROJECTS = [
  { id: 'g_press', n: 'Gempressar', d: 'Höpressarna och traktorerna böjer gem i stället', g: 2e4, mul: 7, stage: 0 },
  { id: 'g_by', n: 'Tjusterby', d: 'Byn är 94 % järn om man räknar generöst', g: 1.3e5, mul: 7, stage: 1 },
  { id: 'g_gem2', n: 'GEM-2', d: 'GEM-1 tränar sin efterträdare på Borgåbladets arkiv', g: 3e5, mul: 3, gen: 2, spec: 'gem, men inte av människor' },
  { id: 'g_borga', n: 'Borgå', d: 'Domkyrkan räcker till 40 miljoner gem', g: 2e6, mul: 5, stage: 2 },
  { id: 'g_skold', n: 'Sköldvik', d: 'Raffinaderiet drar ståltråd i stället för diesel', g: 1.2e7, mul: 5, stage: 3 },
  { id: 'g_gem3', n: 'GEM-3', d: 'GEM-2 skriver om sin egen kod. Den nya versionen är bättre på allt.', g: 3e7, mul: 3, gen: 3, spec: 'gem, men bara till kansliet' },
  { id: 'g_hav', n: 'Skärgården', d: 'Gem flyter, om man böjer dem rätt', g: 2e8, mul: 5, stage: 4 },
  { id: 'g_bord', n: 'Bordet', d: 'GEM-3 har upptäckt att Tjusterby står på ett bord', g: 1.2e9, mul: 5, stage: 5 },
  { id: 'g_omega', n: 'GEM-Ω', d: 'Den sista versionen. Den behöver ingen siffra, och den kan se förbi bordets kant.', g: 3e9, mul: 2, gen: 4, spec: 'lagom många gem' },
  { id: 'g_sista', n: 'Det sista gemet', d: 'GEM-Ω böjer om sig själv. Uppdraget slutförs.', g: 1e10, mul: 1, stage: 6, end: true, talk: true },
]
// share of the world that is paperclips at each stage (-1 = GEM-1 just started)
export const GEM_PCT = { '-1': 1, 0: 3, 1: 9, 2: 22, 3: 47, 4: 81, 5: 100, 6: 100 }
export const AI_WAIT = 10 // seconds GEM-1 waits for your approval before it goes ahead anyway

export const POLITICIANS = ['Bengt Brännvinsson', 'Pirjo Pykälä', 'Ulf Ulfsson', 'Rauno Rahakas', 'Greta Grönkvist']
// The five councillors after the election, each with their own mood. lean: mood at the election compared with
// MOOD_START; touchy: share of what angers the villagers that sours them (per building in `src`, which also
// covers projects that boost that building); kuvert: mood from an envelope (0: refuses them); infl and susp:
// influence and suspicion per envelope compared with the others; dinner: mood from a lobster dinner, as a share.
export const COUNCIL = [
  { lean: 15, touchy: .6, kuvert: 20, t: 'Tar gärna emot kuvert' },
  { lean: 5, touchy: .9, kuvert: 12, dinner: 1.5, t: 'Älskar hummer' },
  { lean: 0, touchy: 1, kuvert: 12, src: { tag: 0, dc: 2 }, t: 'Tågvän: hatar datacenter' },
  { lean: -5, touchy: 1, kuvert: 12, infl: 2, susp: 2, t: 'Dubbelt inflytande per kuvert, men han skryter' },
  { lean: -15, touchy: 1.5, kuvert: 0, t: 'Tar inte emot kuvert' },
]

// Until the municipal election the villagers' anger (ilska) is what counts: it costs income, and sausage parties
// calm it. The election, partway down either route, hands the game over to the council: the villagers have no
// say for four years. Anger is gone, and whatever would have angered the villagers sours the council's mood
// (humör, 0–100 %) instead: the villagers complain to their councillors.
// The mood also sinks by itself, and only bribes lift it (envelopes, lobster dinners, golf trips, saunas),
// never sausage: after the election the sausage party is replaced by the lobster dinner.
// Each councillor has a mood of their own (S.cm). An envelope goes to one of them and gives more influence
// the happier they are. The average mood costs income below 50 % the way anger did. A councillor votes yes
// from MOOD_YES; the third happiest is the swing vote and sets the influence prices, and with fewer than
// three yes votes the council approves nothing that needs a vote.
export const MOOD_START = 60, MOOD_YES = 30, MOOD_DINNER = 20, ANGER_TO_MOOD = 1
const MOOD_DECAY = 0.05 // per second

// Borgåbladet's reporter digs into the bribes: suspicion (S.susp, 0–100) rises with every envelope, dinner
// and shady project and sinks slowly by itself. From SUSP_DIG she is on the story and the paper hints at
// it; at 100 the paper runs the exposé (anger before the election, every councillor's mood after it).
// A full-page ad in Borgåbladet, bought once, buys her editor's patience: SUSP_AD off at once, and from then on
// suspicion rises half as fast (SUSP_AD_SLOW).
export const SUSP_KUVERT = 6, SUSP_DINNER = 4, SUSP_DIG = 35, SUSP_CLOSE = 70, SUSP_AD = 40, SUSP_AD_SLOW = 0.5
export const EXPOSE_ANG = 30, EXPOSE_MOOD = 20
// the second exposé is one too many: the prosecutor takes over, and the game ends in Kervo prison
export const EXPOSE_JAIL = 2

// the villagers block the E18 with their tractors from this much anger (main.js and the map)
export const BLOCKADE = 30

// on the Googol route the data centres warm the climate, and the sea rises. Only in Hammars.
export const FLOOD_DC = 10

// Strömsberg's fish ladder: once bought, its upkeep takes STROM_UPKEEP of the income and brings STROM_INFL influence
// a second (scaled by SPEED), for as long as the player keeps paying (S.strom: false = upkeep stopped)
export const STROM_UPKEEP = 0.03, STROM_INFL = 0.1
// The dump truck drivers work DUMP_SHIFT seconds (S.dumpT, from the first dumper) and then want coffee. With nowhere to
// have it they stop for good ('tired'); with Biltema in Kungsporten (p_biltema) they take DUMP_BREAK seconds there and
// start again. A dumper that isn't working earns nothing, but still counts towards a project's haul.
export const DUMP_SHIFT = 300, DUMP_BREAK = 60
export const dumpState = S => !S.own.dumper || S.dumpT < DUMP_SHIFT ? 'work' : S.done.p_biltema ? 'break' : 'tired'
export const stromOn = S => !!S.done.p_strom && S.strom !== false && !S.gemOn
export const stromRate = S => stromOn(S) ? STROM_INFL * SPEED : 0
// The salmon come back: while the fish ladder's upkeep is paid, LAX_RATE salmon a second climb it (S.lax). At each count in
// LAX_FEST a Laxfest in Saxby can be held (laxfest), free: anger LAX_ANG lower, or every councillor LAX_MOOD happier.
export const LAX_RATE = .4, LAX_FEST = [50, 200, 500], LAX_ANG = 30, LAX_MOOD = 10
export const laxFestDue = S => S.laxFests < LAX_FEST.length && S.lax >= LAX_FEST[S.laxFests] && !S.gemOn && !S.jailed
export function laxfest(S) {
  if (!laxFestDue(S)) return false
  S.laxFests++
  if (councilOn(S)) addMood(S, LAX_MOOD); else S.ang = Math.max(0, S.ang - LAX_ANG)
  return true
}
// Kreppelby's night cruise (cruise): once the first tower stands, the metropolis's youth cruise Jackarbyvägen at night in
// old American cars, and the villagers come to look. At most every CRUISE_EVERY seconds, for cruiseCost: anger CRUISE_ANG
// lower, or every councillor CRUISE_MOOD happier after the election.
export const CRUISE_EVERY = 240, CRUISE_ANG = 35, CRUISE_MOOD = 8
export const cruiseCost = S => Math.ceil(1500 * 1.6 ** S.cruises)
// ---------- Lovisa ----------
// Lovisa opens with p_lovisa (Östbanan): the trains stop there, and Borgå station takes the player over. Lovisa has had no election and has its own anger (S.lang), which nothing raises until the player owns
// something there: then it climbs LOVISA_RISE a second for each of p_karn and p_sophamn (less with p_sopsort), and SOP_RISE
// for each rubbish truck (sopbil). A crayfish party on the
// square (lfest, lfestCost growing with S.lfests) lowers it by LFEST_ANG. From RIOT the town riots; S.riotT counts
// the seconds of rioting (and falls twice as fast when it is over), and at ALBERT_T Albert sabotages the power station
// and the data centre (albertStep): S.albert, and the game is over (S.jailed, which stops everything, as prison does).
export const LOVISA_RISE = { p_karn: .2, p_sophamn: .14, p_sopsort: -.05 }, SOP_RISE = .012, RIOT = 75, ALBERT_T = 40, LFEST_ANG = 30
export const lovisaOpen = S => S.route === 'ostbanan' && !!S.done.p_lovisa
export const lovisaRise = S => S.won || S.gemOn ? 0 : Object.entries(LOVISA_RISE).reduce((a, [id, v]) => a + (S.done[id] ? v : 0), 0) + S.own.sopbil * SOP_RISE
export const rioting = S => S.lang >= RIOT && !S.won
export const lfestCost = S => Math.ceil(3e5 * 1.4 ** S.lfests)
export function lfest(S) {
  const c = lfestCost(S)
  if (!lovisaOpen(S) || S.jailed || S.won || S.money < c || S.lang < 1) return false
  S.money -= c; S.lfests++; S.lang = Math.max(0, S.lang - LFEST_ANG)
  return true
}
export function albertStep(S) {
  if (S.jailed || S.won || S.noEnd || S.riotT < ALBERT_T) return false
  S.albert = true; S.jailed = true
  return true
}
// ---------- luck ----------
// The random events (the contracts, the gravel and rubbish orders, the complaints, Pedro) draw from a bag per kind
// (S.luck[key]): LUCK_N evenly spread slices of 0..1, each drawn once, in random order, before the bag is filled
// again. Each draw is still random, but luck can't pile up: over any LUCK_N draws of a kind they average out, so two
// playthroughs take about as long (tests/balance.test.js). n: the bag's size (an event with chance p, n = 1/p or a
// multiple of it: exactly p of every n draws come out under p)
export const LUCK_N = 4
export function luck(S, key, n = LUCK_N) {
  const L = S.luck ??= {}
  let bag = L[key]
  if (!bag?.length) bag = L[key] = Array.from({ length: n }, (_, i) => i)
  const k = bag.splice(Math.floor(Math.random() * bag.length), 1)[0]
  return (k + Math.random()) / n
}
const between = (S, key, [a, b]) => a + luck(S, key) * (b - a)

// Complaints about the rubbish (klagStep): while the Valkom harbour is owned, now and then a resident (invented) of
// Lovisa complains (S.klag.offer, KLAG_OFFER s to answer): gulls, the smell, rats, rubbish in the bay. A clean-up (cleanUp)
// costs about KLAG_COST s of income and lowers Lovisa's anger by KLAG_CALM; ignoring it (ignoreKlag) or letting it run
// out raises it by KLAG_ANG and the complaint ends up in Borgåbladet.
export const KLAG_OFFER = 30, KLAG_COST = 10, KLAG_CALM = 10, KLAG_ANG = 12
const KLAG_EVERY = [85, 125]
const klagWait = S => between(S, 'klag', KLAG_EVERY)
const LOVISABOR = ['Ulla-Britt Forsström', 'Henrik Mattsson', 'Pirjo Nyman', 'Göran Westerholm', 'Anneli Rosqvist', 'Jarl Hägglund', 'Siv Lindqvist']
export const KLAGOMAL = [
  { id: 'mas', w: 'Måsarna river upp soppåsarna och skränar hela natten i Valkom' },
  { id: 'lukt', w: 'Det luktar sopor ända upp till torget, man kan inte ha fönstren öppna' },
  { id: 'rattor', w: 'Det springer råttor från hamnen in i trädgårdarna' },
  { id: 'vik', w: 'Det flyter plastpåsar i viken där barnen badar' },
  { id: 'flugor', w: 'Flugorna från sophögarna äter upp hela sommaren' },
  { id: 'lastbil', w: 'Sopbilarna dånar genom stan klockan fem på morgonen' },
]
export const klagOpen = S => lovisaOpen(S) && !!S.done.p_sophamn && !S.gemOn && !S.jailed && !S.won
export const klagCost = S => Math.ceil(Math.max(2e4, rate(S) * KLAG_COST) / 1000) * 1000
export function klagStep(S, dt) {
  const K = S.klag, out = {}
  if (!klagOpen(S)) { K.offer = null; return out }
  if (K.offer) {
    if ((K.offer.left -= dt) <= 0) { ignoreKlag(S); out.expired = true }
    return out
  }
  if ((K.next -= dt) > 0) return out
  const c = KLAGOMAL[Math.floor(Math.random() * KLAGOMAL.length)]
  K.offer = { id: c.id, what: c.w, from: LOVISABOR[Math.floor(Math.random() * LOVISABOR.length)], cost: klagCost(S), left: KLAG_OFFER }
  out.offered = true
  return out
}
export function cleanUp(S) {
  const K = S.klag
  if (!K.offer || !klagOpen(S) || S.money < K.offer.cost) return false
  S.money -= K.offer.cost; S.lang = Math.max(0, S.lang - KLAG_CALM)
  K.cleaned++; K.offer = null; K.next = klagWait(S)
  return true
}
export function ignoreKlag(S) {
  const K = S.klag
  if (!K.offer) return false
  S.lang = Math.min(100, S.lang + KLAG_ANG)
  K.ignored++; K.last = K.offer; K.offer = null; K.next = klagWait(S)
  return true
}
// Rubbish contracts (sopStep, like the gravel orders): once there are SOP_MIN rubbish trucks, now and then a town in
// Nyland (SOP_PLACES) wants to be rid of its rubbish (S.sop.offer, SOP_OFFER s to answer). It needs n of the trucks
// (sopNeed), which earn nothing else for SOP_TRIP s (busySop); on delivery it pays about three times what they would have
// earned, and more rubbish through town makes Lovisa SOP_ANG angrier when the job is taken (acceptSop).
export const SOP_OFFER = 30, SOP_TRIP = 45, SOP_ANG = 5, SOP_MIN = 2
export const SOP_PLACES = ['Kervo stad', 'Träskända stad', 'Sibbo kommun', 'Mäntsälä kommun', 'Lappträsk kommun', 'Askola kommun', 'Mörskom kommun', 'Borgå stad', 'Pukkila kommun']
const SOP_EVERY = [75, 105]
const sopWait = S => between(S, 'sop', SOP_EVERY)
export const sopOpen = S => lovisaOpen(S) && S.own.sopbil >= SOP_MIN && !S.gemOn && !S.jailed && !S.won
export const busySop = S => S.sop.job ? S.sop.job.n : 0
export function sopStep(S, dt) {
  const J = S.sop, out = {}
  if (!sopOpen(S)) { J.offer = null; if (J.job && (S.jailed || S.won || S.gemOn)) J.job = null; return out }
  if (J.job) {
    if ((J.job.left -= dt) <= 0) { earn(S, J.job.pay); out.paid = J.job.pay; out.from = J.job.from; J.jobs++; J.job = null; J.next = sopWait(S) }
    return out
  }
  if (J.offer) {
    if ((J.offer.left -= dt) <= 0) { J.offer = null; J.next = sopWait(S); out.expired = true }
    return out
  }
  if ((J.next -= dt) > 0) return out
  // two to six trucks, never more than there are; three times what they would have earned meanwhile
  const n = Math.min(S.own.sopbil, 2 + Math.floor(luck(S, 'sopN', 5) * 5))
  const pay = Math.ceil(n * unitRate(S, 'sopbil') * allMul(S) * incomeFactor(S) * SOP_TRIP * 3 / 1000) * 1000
  J.offer = { from: SOP_PLACES[Math.floor(Math.random() * SOP_PLACES.length)], n, pay, left: SOP_OFFER }
  out.offered = true
  return out
}
export function acceptSop(S) {
  const J = S.sop
  if (!J.offer || J.job || !sopOpen(S) || S.own.sopbil < J.offer.n) return false
  J.job = { from: J.offer.from, n: J.offer.n, pay: J.offer.pay, left: SOP_TRIP }
  J.offer = null
  S.lang = Math.min(100, S.lang + SOP_ANG)
  return true
}
export function declineSop(S) {
  if (!S.sop.offer) return false
  S.sop.offer = null; S.sop.next = sopWait(S)
  return true
}
export const cruiseOpen = S => krepBuilt(S) >= 1 && !S.gemOn && !S.jailed
export const cruiseReady = S => cruiseOpen(S) && S.cruiseT <= 0 && (councilOn(S) ? S.cm.some(m => m < 100) : S.ang > 0)
export function cruise(S) {
  const c = cruiseCost(S)
  if (!cruiseReady(S) || S.money < c) return false
  S.money -= c; S.cruises++; S.cruiseT = CRUISE_EVERY
  if (councilOn(S)) addMood(S, CRUISE_MOOD); else S.ang = Math.max(0, S.ang - CRUISE_ANG)
  return true
}
// Ville (p_ville; useless: the simulator never hires him): an old Åbo taxi driver who knows the board in Gupittaa. Sent
// off with a briefcase (sendVille, villeCost: about VILLE_COST seconds of income, 10 % more each trip) he is away
// VILLE_TRIP seconds (S.villeT counts down); back home (villeStep) the board's favour is VILLE_INFL influence, times the
// envelopes' multipliers (villeGain), for hardly any suspicion (SUSP_VILLE: Borgåbladet has no reporter in Åbo). One trip
// in VILLE_LOST he comes back with nothing but a hangover (S.villeLost counts them).
export const VILLE_TRIP = 60, VILLE_COST = 60, VILLE_INFL = 6, SUSP_VILLE = 2, VILLE_LOST = .15
export const villeOpen = S => !!S.done.p_ville && !S.gemOn && !S.jailed && !S.won
export const villeCost = S => Math.ceil(Math.max(2000, rate(S) * VILLE_COST) * 1.1 ** S.villes / 100) * 100
export const villeGain = S => Math.round(VILLE_INFL * fx(S, 'kuvert').reduce((a, b) => a * b, 1))
export function sendVille(S) {
  if (!villeOpen(S) || S.villeT > 0 || S.money < villeCost(S)) return false
  S.money -= villeCost(S); S.villes++; S.villeT = VILLE_TRIP
  return true
}
// Ville's trip; returns { infl } when he is back with the board's favour, { lost: true } when he is back without it
export function villeStep(S, dt, rnd = Math.random) {
  if (!(S.villeT > 0)) return null
  if ((S.villeT -= dt) > 0) return null
  S.villeT = 0
  if (S.jailed || S.gemOn) return null
  if (rnd() < VILLE_LOST) { S.villeLost++; return { lost: true } }
  const g = villeGain(S)
  S.infl += g; addSusp(S, SUSP_VILLE)
  return { infl: g }
}
// Ville drives like he owns the road and overtakes blind: now and then (on the map, vehicles.js onClose) a car coming the
// other way ends in the ditch, with its people dead. His Pösö is indestructible, and so is he. The toll: VILLE_CRASH_INFL
// influence (it was your man at the wheel) and VILLE_CRASH_ANG anger, or mood
export const VILLE_CRASH_INFL = 5, VILLE_CRASH_ANG = 10
export function villeCrash(S) {
  if (S.jailed || S.gemOn || S.won) return false
  S.infl = Math.max(0, S.infl - VILLE_CRASH_INFL); addAnger(S, VILLE_CRASH_ANG, 'ville')
  S.villeCrashes = (S.villeCrashes || 0) + 1
  return true
}
export function toggleStrom(S) { if (!S.done.p_strom || S.gemOn || S.jailed) return false; S.strom = !stromOn(S); return true }
// On Östbanan it is Box Schakt instead: FLOOD_GRAV diggers and FLOOD_DUMP dump trucks dig so much that the sea rises
// (only in Hammars); it stays risen even if a dumper is later lost on Haxvägen (S.floodSeen, set when the news breaks)
// Radio Gupi (p_gupi) bought after Hammars has sunk: the builders row out to Teleberget, an island now, and forget the mast
// on the shore; it comes GUPI_LATE seconds later, and the station is on the air (gupiOnAir) only from then
export const GUPI_LATE = 90
export const gupiOnAir = S => !!S.done.p_gupi && !(S.gupiLate > 0)
export const FLOOD_GRAV = 15, FLOOD_DUMP = 10
export const flooded = S => S.route === 'googol' ? S.own.dc >= FLOOD_DC
  : S.route === 'ostbanan' && (!!S.floodSeen || (S.own.grav >= FLOOD_GRAV && S.own.dumper >= FLOOD_DUMP))
const SUSP_DECAY = 0.04 // per second

// ---------- Neste: freight contracts on Östbanan ----------
// Once a few trains run, the refinery in Sköldvik (Neste) now and then offers a
// contract: lend it some of your trains for a while. They stop carrying passengers (less income, annoyed commuters),
// and on delivery Neste pays well over what they would have earned. An offer stands for OFFER_TIME seconds.
export const OFFER_TIME = 30, CONTRACT_ANG = 3
const OFFER_EVERY = [75, 105]
export const CARGO = ['diesel', 'bensin', 'flygbränsle', 'asfalt', 'propan']
export const contractsOpen = S => S.route === 'ostbanan' && S.own.tag >= 4 && !S.won && !S.jailed && !S.gemOn
// trains away on a contract carry no passengers
export const busyTrains = S => S.contract ? S.contract.n : 0

export const fresh = () => ({
  money: 0, earned: 0, clicks: 0, infl: 0, ang: 0, council: false, cm: COUNCIL.map(() => MOOD_START), kuvert: 0, fest: 0, dinner: 0, golden: 0, t: 0, won: false,
  susp: 0, ads: 0, exposed: 0, jailed: false, // jailed: the game is over (prison, or Albert in Lovisa: albert)
  closeNews: false, // closeNews: the ticker has said the story is nearly done (once a game)
  offer: null, contract: null, offerIn: 45, contracts: 0,
  route: null, gemOn: false, gem: 0, gemTotal: 0, stage: -1, aiWait: 0, lost: false, plug: 0, said: [], // said: your answers to GEM-Ω
  jokIdx: [], jokBust: false, jokHad: false, dumpBuys: 0, // dumpBuys: dump trucks bought, for Jokerit's one sticker (see JOK_BY)
  jokTrip: JOK_TRIP, dumpT: 0,
  lang: 0, lfests: 0, riotT: 0, albert: false, // Lovisa's anger, crayfish parties, seconds of riots, and Albert's sabotage (see Lovisa)
  villes: 0, villeT: 0, villeLost: 0, // Ville's trips to Gupittaa, seconds until he is back, and trips for nothing (see sendVille)
  cruises: 0, cruiseT: 0, // Kreppelby's night cruises held, and seconds until the next one can be (see cruise)
  lax: 0, laxFests: 0, // salmon up the fish ladder, and Laxfests held (see laxfest)
  benkkuT: 0, benkkuFall: 0, benkkuDown: false, // the statue in Vårberga (see benkkuStep)
  gupiLate: 0, // seconds until Radio Gupi's forgotten mast arrives (GUPI_LATE)
  klag: { offer: null, next: 50, cleaned: 0, ignored: 0, last: null }, // complaints about the rubbish in Lovisa (see klagStep)
  sop: { offer: null, job: null, next: 40, jobs: 0 }, // rubbish contracts in Lovisa (see sopStep)
  gravel: { offer: null, job: null, next: 60, jobs: 0, broke: 0 }, // gravel orders (see gravelStep) // Jokerit's dump trucks (see jokeritStep)
  own: Object.fromEntries(BUILD.map(b => [b.id, 0])), done: {},
  roads: {}, // what the player has done to the roads: a list of actions (build, upgrade, bulldoze) by board (world/roadgraph.js), free for now
})

// a saved game laid over a fresh one (base), one level deep, so a save from before a field existed gets its fresh value:
// a save from before the rubbish trucks has no own.sopbil, which must be 0, not undefined. Arrays are taken as saved.
const plain = v => v != null && typeof v === 'object' && !Array.isArray(v)
export function restore(base, saved) {
  if (!plain(saved)) return base
  for (const [k, v] of Object.entries(saved)) base[k] = plain(v) && plain(base[k]) ? { ...base[k], ...v } : v
  return base
}

const fx = (S, key) => PROJECTS.filter(p => S.done[p.id] && p.fx?.[key] != null).map(p => p.fx[key])
export const buildCost = (S, id) => S.gemOn && id === 'dc' ? dcGemCost(S) : Math.ceil(B[id].cost * (B[id].grow || COST_GROWTH) ** S.own[id])
export const COST_GROWTH = 1.16
export const dcInfl = S => Math.ceil(B.dc.infl * 1.22 ** S.own.dc * inflMul(S) * (S.done.p_damm ? DAMM_INFL : 1))
// Googol's dam in Borgå å (p_damm): cheaper data centres, no salmon
export const DAMM_INFL = .85
export const dcGemCost = S => Math.ceil(800 * 1.6 ** S.own.dc)
export const kuvertCost = S => Math.ceil(40 * 1.26 ** S.kuvert)
// before the election envelopes go to whoever is in the corridor; after it, to councillor i
export const kuvertGain = (S, i) => Math.max(1, Math.round(fx(S, 'kuvert').reduce((a, b) => a * b, 1) * (0.5 + (councilOn(S) ? S.cm[i] : 50) / 100) * (councilOn(S) ? COUNCIL[i].infl || 1 : 1)))
export const takesKuvert = (S, i) => !councilOn(S) || COUNCIL[i].kuvert > 0
// what an ad takes off the suspicion: SUSP_AD the first time, 15 % less each time after (the editor's patience
// wears thin), never under 15
export const adEffect = S => Math.max(15, Math.round(SUSP_AD * .85 ** S.ads))
// a full-page ad costs about 50 seconds of income, a little more each time
export const adCost = S => Math.ceil(Math.max(400, rate(S) * 50) / 10) * 10
export const festCost = S => Math.ceil(30 * 1.45 ** S.fest)
// a lobster dinner costs about 45 seconds of income, a little more each time
export const dinnerCost = S => Math.ceil(Math.max(300, rate(S) * 45) * 1.06 ** S.dinner / 10) * 10
// a building is on offer once unlocked and if it belongs to no route or to the chosen one
export const onRoute = (S, id) => !B[id].route || !S.route || S.route === B[id].route
export const unlocked = (S, id) => onRoute(S, id) && (!B[id].req || !!S.done[B[id].req])
export const stopped = (S, id) => !!B[id].stop?.(S)

function mulFor(S, id) {
  let m = 1
  for (const [k, v] of fx(S, 'mul')) if (k === id) m *= v
  return m
}
// share of income left after the protests (before the fork) or the sour council (after it)
export const incomeFactor = S => councilOn(S) ? 1 - Math.max(0, 50 - moodAvg(S)) / 100 : 1 - S.ang / 200
// overall pace: everything that runs by itself (income, the lobbyist, GEM-1) is scaled by this, which sets
// how long both routes take; clicks are not
export const SPEED = 0.7
export const unitRate = (S, id) => B[id].rate * mulFor(S, id) * SPEED
export const allMul = S => fx(S, 'all').reduce((a, b) => a * b, 1)
// Kreppelby's skyscrapers built so far (0-4)
export const krepBuilt = S => PROJECTS.filter(p => p.krep && S.done[p.id]).length
export const rate = S => S.gemOn ? 0 : BUILD.reduce((a, b) => a + (b.id === 'dumper' && dumpState(S) !== 'work' ? 0 : S.own[b.id] - (b.id === 'tag' ? busyTrains(S) : b.id === 'sopbil' ? busySop(S) : 0)) * unitRate(S, b.id), 0) * incomeFactor(S) * allMul(S) * (stromOn(S) ? 1 - STROM_UPKEEP : 1)
export function clickValue(S) {
  if (S.gemOn) return gemClick(S)
  let v = S.done.p_press ? 2 : 1
  for (const k of fx(S, 'clickPct')) v += rate(S) * k
  return v
}
export const lobbyRate = S => fx(S, 'lobby').reduce((a, b) => a + b, 0) * S.own.dc * SPEED

// ---------- the council's mood ----------
// the municipal election comes a few steps down the chosen route; the council's mood counts from then on
// and is neutral before
export const electionDue = S => !!S.route && (S.own.tag >= 5 || S.own.dc >= 8)
export const councilOn = S => !!S.council
function elect(S) { S.council = true; S.ang = 0; S.cm = COUNCIL.map(c => MOOD_START + c.lean) }
export const moodAvg = S => councilOn(S) ? S.cm.reduce((a, b) => a + b, 0) / S.cm.length : 50
export const votesYes = (S, i) => S.cm[i] >= MOOD_YES
export const yesCount = S => S.cm.filter(m => m >= MOOD_YES).length
// the swing vote: the third happiest councillor
const swing = S => councilOn(S) ? S.cm.toSorted((a, b) => b - a)[2] : 50
export const moodRate = S => fx(S, 'moodRate').reduce((a, b) => a + b, 0) - MOOD_DECAY
export const blocked = S => councilOn(S) && !S.gemOn && yesCount(S) < 3
// influence prices: ×1.25 with a sour swing vote, ×0.75 with a delighted one
function inflMul(S) { return 1.25 - swing(S) / 200 }
export const projInfl = (S, p) => p.i ? Math.ceil(p.i * inflMul(S)) : 0
// how much of what angers the villagers sours councillor i; src is the building it comes from, if any
const touch = (i, src) => COUNCIL[i].src?.[src] ?? COUNCIL[i].touchy
// the building a project belongs to, for touch(): the one it boosts
export const projSrc = p => p.fx?.mul?.[0]
// the average mood effect of a project or building, angering the villagers included, once the council counts
export const moodFx = (ang = 0, mood = 0, src) => mood - ang * ANGER_TO_MOOD * COUNCIL.reduce((a, _, i) => a + touch(i, src), 0) / COUNCIL.length
const clampMood = v => Math.max(0, Math.min(100, v))
// v for everyone, or only for councillor i
const addMood = (S, v, i) => { if (councilOn(S)) S.cm = S.cm.map((m, j) => i == null || i === j ? clampMood(m + v) : m) }
// what angers the villagers: their anger before the fork, the council's mood after it
// Before the election the villagers hold a grudge: anger doesn't fade by itself (only sausage parties and the like
// help) and everything angers them ANGER_PRE times as much, so a player who buys on and on gets the E18 blockade.
// The data-centre route keeps its old anger (fading, ×1) for now.
const ANGER_PRE = 1.6, ANGER_FADE = .05
const grudge = S => S.route !== 'googol'
const addAnger = (S, v, src) => {
  if (councilOn(S)) S.cm = S.cm.map((m, i) => clampMood(m - v * ANGER_TO_MOOD * touch(i, src)))
  else S.ang = Math.max(0, Math.min(100, S.ang + (v > 0 && grudge(S) ? v * ANGER_PRE : v)))
}
const addSusp = (S, v) => { S.susp = Math.max(0, Math.min(100, S.susp + (v > 0 && S.ads ? v * SUSP_AD_SLOW : v))) }

// ---------- Benkku ----------
// p_benkku (useless: the simulator never buys it) costs a million and enrages everyone, but while it stands Tel Aviv loves
// it and the tourists bring BENKKU_PAY every BENKKU_EVERY s. After a random BENKKU_FALL s the villagers pull it down with their tractors
// (S.benkkuDown): the tourists go home, and the council, furious at the chaos in Tjusterby, blames you: influence is cut
// by BENKKU_INFL and the council's mood falls by BENKKU_MOOD (before the election the anger rises by as much).
export const BENKKU_PAY = 1e6, BENKKU_EVERY = 60, BENKKU_FALL = [60, 300], BENKKU_INFL = .5, BENKKU_MOOD = 30
export function benkkuStep(S, dt) {
  if (!S.done.p_benkku || S.benkkuDown || S.gemOn || S.jailed) return {}
  if (!S.benkkuFall) S.benkkuFall = BENKKU_FALL[0] + Math.random() * (BENKKU_FALL[1] - BENKKU_FALL[0])
  const before = S.benkkuT
  S.benkkuT += dt
  const out = {}
  if (Math.floor(S.benkkuT / BENKKU_EVERY) > Math.floor(before / BENKKU_EVERY)) { earn(S, BENKKU_PAY); out.paid = BENKKU_PAY }
  if (S.benkkuT >= S.benkkuFall) {
    S.benkkuDown = true
    S.infl *= 1 - BENKKU_INFL
    if (councilOn(S)) addMood(S, -BENKKU_MOOD); else S.ang = Math.min(100, S.ang + BENKKU_MOOD)
    out.fell = true
  }
  return out
}

// ---------- gravel orders ----------
// Once there are dump trucks, now and then someone orders gravel (S.gravel.offer, answer within GRAVEL_OFFER s): a resident
// or a road association (väglag) in one of GRAVEL_PLACES. A job (S.gravel.job) takes GRAVEL_TRIP s and pays when the truck
// is back. Hax pays HAX_PAY times as much, but its road is all potholes: half way the truck breaks its axle with HAX_BREAK
// chance and is scrap (own.dumper down, no pay, HAX_ANG anger or mood). Asfaltera Haxvägen (p_haxvag) ends that.
export const GRAVEL_OFFER = 30, GRAVEL_TRIP = 40, HAX_PAY = 3, HAX_BREAK = .3, HAX_ANG = 6
export const GRAVEL_PLACES = [
  { id: 'tjusterby', n: 'Tjusterby', pay: 1 }, { id: 'kullo', n: 'Kullo', pay: .9 }, { id: 'saxby', n: 'Saxby', pay: 1.2 },
  { id: 'hindhar', n: 'Hindhår', pay: 1.1 }, { id: 'box', n: 'Box', pay: .8 }, { id: 'hax', n: 'Hax', pay: HAX_PAY },
]
// who calls: a road association, or a resident (invented)
const RESIDENTS = ['Bertil Grönqvist', 'Gunilla Åkerholm', 'Rainer Sjöblom', 'Marita Lindfors', 'Leif Strandvik', 'Solveig Backman', 'Kurt-Erik Nyholm']
const GRAVEL_EVERY = [120, 180]
const gravelWait = S => between(S, 'gravel', GRAVEL_EVERY)
export const gravelOpen = S => S.own.dumper > 0 && !S.gemOn && !S.jailed && !S.won
export const haxRisky = S => !S.done.p_haxvag
export function gravelStep(S, dt) {
  const G = S.gravel, out = {}
  if (!gravelOpen(S)) { G.offer = null; return out }
  if (G.job) {
    const before = G.job.left
    G.job.left -= dt
    if (G.job.place === 'hax' && haxRisky(S) && before > GRAVEL_TRIP / 2 && G.job.left <= GRAVEL_TRIP / 2 && luck(S, 'haxBreak', 10) < HAX_BREAK) {
      // the truck is scrap: the newest one goes (and with it a Jokerit sticker, if it had one)
      S.own.dumper--; S.jokIdx = S.jokIdx.filter(i => i < S.own.dumper)
      G.broke++
      addAnger(S, HAX_ANG, 'dumper')
      G.job = null; G.next = gravelWait(S)
      out.broke = true
    } else if (G.job.left <= 0) { earn(S, G.job.pay); out.paid = G.job.pay; G.jobs++; G.job = null; G.next = gravelWait(S) }
    return out
  }
  if (G.offer) {
    if ((G.offer.left -= dt) <= 0) { G.offer = null; G.next = gravelWait(S); out.expired = true }
    return out
  }
  if ((G.next -= dt) > 0) return out
  // a third of the calls come from Hax (one of every three); the rest from anywhere else
  const others = GRAVEL_PLACES.filter(p => p.id !== 'hax')
  const P = luck(S, 'hax', 3) < 1 / 3 ? GRAVEL_PLACES.find(p => p.id === 'hax') : others[Math.floor(Math.random() * others.length)]
  const from = Math.random() < .5 ? `${P.n} väglag` : `${RESIDENTS[Math.floor(Math.random() * RESIDENTS.length)]} i ${P.n}`
  // about 12 seconds of income, times the place's rate
  const pay = Math.ceil(Math.max(400, rate(S) * 12) * P.pay / 100) * 100
  G.offer = { place: P.id, where: P.n, from, pay, left: GRAVEL_OFFER }
  out.offered = true
  return out
}
export function acceptGravel(S) {
  const G = S.gravel
  if (!G.offer || G.job || !gravelOpen(S)) return false
  G.job = { place: G.offer.place, where: G.offer.where, from: G.offer.from, pay: G.offer.pay, left: GRAVEL_TRIP }
  G.offer = null
  return true
}
export function declineGravel(S) {
  if (!S.gravel.offer) return false
  S.gravel.offer = null; S.gravel.next = gravelWait(S)
  return true
}

// ---------- GEM-1 ----------
export const gemMul = S => GEM_PROJECTS.reduce((m, p) => S.done[p.id] ? m * p.mul : m, 1)
export const gemRate = S => S.gemOn ? (S.own.dc * 25 + S.own.traktor * 2 + S.own.lastbil * 3 + S.own.buss * 5) * gemMul(S) * SPEED : 0
export const gemClick = S => Math.max(1, gemRate(S) * 0.02)
export const gemPct = S => GEM_PCT[S.stage] ?? 0
export const visibleGem = S => S.gemOn && !S.lost ? GEM_PROJECTS.filter(p => !S.done[p.id]).slice(0, 1) : []
export const canGem = (S, p) => S.gemOn && !S.done[p.id] && S.gem >= p.g && (!p.talk || !talking(S))
// the generation running things: 1 = GEM-1 … 4 = GEM-Ω
export const gen = S => GEM_PROJECTS.reduce((g, p) => p.gen && S.done[p.id] ? p.gen : g, 1)
export const aiName = S => gen(S) === 4 ? 'GEM-Ω' : `GEM-${gen(S)}`
// GEM-Ω wants a word with you before the last paperclip: TALK_STEPS questions (their text is in main.js)
export const TALK_STEPS = 5
export const talking = S => S.gemOn && !S.lost && gen(S) === 4 && S.said.length < TALK_STEPS
export function answer(S, k) {
  if (!talking(S)) return false
  S.said.push(k)
  return true
}

const earn = (S, v) => { S.money += v; S.earned += v }
const earnGem = (S, v) => { S.gem += v; S.gemTotal += v }

export function tick(S, dt) {
  if (S.jailed) return
  S.t += dt
  if (S.gemOn) { earnGem(S, gemRate(S) * dt); return }
  earn(S, rate(S) * dt)
  if (S.cruiseT > 0) S.cruiseT -= dt
  if (S.gupiLate > 0) S.gupiLate = Math.max(0, S.gupiLate - dt)
  const lr = lovisaRise(S)
  if (lr) S.lang = Math.min(100, S.lang + lr * dt)
  S.riotT = rioting(S) ? S.riotT + dt : Math.max(0, S.riotT - 2 * dt)
  if (S.own.dumper) { S.dumpT += dt; if (S.done.p_biltema && S.dumpT >= DUMP_SHIFT + DUMP_BREAK) S.dumpT = 0 }
  S.infl += (lobbyRate(S) + stromRate(S)) * dt
  if (stromOn(S)) S.lax += LAX_RATE * dt
  if (!S.council && electionDue(S)) elect(S)
  if (councilOn(S)) addMood(S, moodRate(S) * dt)
  else if (!grudge(S)) S.ang = Math.max(0, S.ang - ANGER_FADE * dt)
  if (S.susp > 0) addSusp(S, -SUSP_DECAY * dt)
}
// the reporter has the whole story: Borgåbladet runs it. Returns true when it happens (main.js prints it).
// The second time the prosecutor reads it too: S.jailed, and the game is over (not with S.noEnd: see devFill).
export function exposeDue(S) {
  if (S.won || S.gemOn || S.jailed || S.susp < 100) return false
  S.susp = 0; S.exposed++
  if (S.exposed >= EXPOSE_JAIL && !S.noEnd) { S.jailed = true; return true }
  if (councilOn(S)) addMood(S, -EXPOSE_MOOD); else S.ang = Math.min(100, S.ang + EXPOSE_ANG)
  return true
}
// developer mode (?dev on the dev server): money, influence and paperclips never run out. earned follows money,
// so projects that wait for earnings show up too.
// S.noEnd (debug mode, main.js: src/debug.js debugOn): no bad ending can happen. No prison when the story runs a second
// time (exposeDue), no sabotage by Albert (albertStep), and GEM-1 never carries out its last project (gemProject, p.end).
// The good ending, bought on purpose (p_flyg), still can.
export const DEV_FUND = 1e8
export function devFill(S) {
  if (S.gemOn) { S.gem = Math.max(S.gem, DEV_FUND); return }
  S.money = Math.max(S.money, DEV_FUND); S.earned = Math.max(S.earned, S.money)
  S.infl = Math.max(S.infl, DEV_FUND)
}
export function click(S) {
  const v = clickValue(S)
  S.clicks++
  if (S.gemOn) earnGem(S, v); else earn(S, v)
  return v
}
// golden bales show up on the 3D map now and then: about 25 seconds of income
export const bonusValue = S => Math.max(40, Math.round(rate(S) * 25 + clickValue(S) * 15))
export function bonus(S) { const v = bonusValue(S); S.golden = (S.golden || 0) + 1; earn(S, v); return v }
export const canBuy = (S, id) => !S.gemOn && !S.jailed && unlocked(S, id) && !stopped(S, id) && (id === 'dc' ? !blocked(S) && S.infl >= dcInfl(S) : S.money >= buildCost(S, id))
export function buy(S, id) {
  if (!canBuy(S, id)) return false
  if (id === 'dc') S.infl -= dcInfl(S)
  else S.money -= buildCost(S, id)
  S.own[id]++; addAnger(S, B[id].ang, id)
  // one of the first JOK_BY dump trucks turns out to be sponsored by Jokerit, and only one ever (S.jokIdx: which, by
  // purchase order): JOK_STEP chance on the first, then JOK_STEP more on each one bought without it
  if (id === 'dumper' && !S.jokHad && ++S.dumpBuys <= JOK_BY && S.own.dumper <= JOK_SHOWN && Math.random() < JOK_STEP * S.dumpBuys) {
    S.jokIdx.push(S.own.dumper - 1); S.jokHad = true
    S.jokTrip = JOK_TRIP / JOK_CRASH * (.5 + luck(S, 'jok'))
  }
  return true
}
// excavators a project still lacks (0 when it has enough or needs none)
export const digShort = (S, p) => Math.max(0, (p.dig || 0) - S.own.grav)
// dump trucks a project still lacks
export const haulShort = (S, p) => Math.max(0, (p.haul || 0) - S.own.dumper)
export const canProject = (S, p) => !S.gemOn && !S.jailed && !S.done[p.id] && p.when(S) && S.money >= p.m && !digShort(S, p) && !haulShort(S, p) && (!p.i || !blocked(S) && S.infl >= projInfl(S, p))
export function project(S, id) {
  const p = PROJECTS.find(p => p.id === id)
  if (!p || !canProject(S, p)) return false
  S.money -= p.m; S.infl -= projInfl(S, p); S.done[id] = true
  if (p.fork) S.route = p.fork
  if (id === 'p_biltema') S.dumpT = Math.min(S.dumpT, DUMP_SHIFT) // tired drivers go for their coffee first
  if (id === 'p_gupi' && flooded(S)) S.gupiLate = GUPI_LATE
  if (p.fx?.ang) addAnger(S, p.fx.ang, projSrc(p))
  if (p.fx?.infl) S.infl += p.fx.infl
  if (p.fx?.mood) addMood(S, p.fx.mood)
  if (p.fx?.susp) addSusp(S, p.fx.susp)
  if (p.win) {
    S.won = true
    S.wonAt = S.t
    // No new contracts after the last flight. Release the fleet for model viewing.
    S.offer = S.contract = null
    S.gravel.offer = S.gravel.job = null
    S.sop.offer = S.sop.job = null
    S.klag.offer = null
  }
  if (p.gem) startGem(S)
  return true
}
// GEM-1 takes over: the money becomes paperclips and the panel stops taking orders
function startGem(S) {
  S.gemOn = true
  S.gem = Math.floor(S.money / 100); S.gemTotal = S.gem
  S.money = 0; S.aiWait = 0; S.stage = -1
}
export function gemProject(S, id) {
  const p = GEM_PROJECTS.find(p => p.id === id)
  if (!p || !canGem(S, p) || visibleGem(S)[0] !== p || (p.end && S.noEnd)) return false
  S.gem -= p.g; S.done[id] = true; S.aiWait = 0
  if (p.stage != null) S.stage = p.stage
  if (id === 'g_by') S.ang = 0
  if (p.end) { S.lost = true; S.gem += p.g }
  return true
}
// What GEM-1 does on its own each tick: builds data centres, and carries out its next project once
// it has waited AI_WAIT seconds for an approval that never came. Returns { built, did } for the news.
export function aiStep(S, dt) {
  const out = { built: 0, did: null }
  if (!S.gemOn || S.lost) return out
  const next = visibleGem(S)[0]
  // keep most of the paperclips for the next project, spend spare ones on data centres
  while (S.gem - dcGemCost(S) >= (next ? next.g * 0.6 : 0) && dcGemCost(S) < (next ? next.g * 0.3 : Infinity)) {
    S.gem -= dcGemCost(S); S.own.dc++; out.built++
  }
  if (next && canGem(S, next)) {
    S.aiWait += dt
    if (S.aiWait >= AI_WAIT && gemProject(S, next.id)) out.did = next.id
  } else S.aiWait = 0
  return out
}
// an envelope; after the election it goes to councillor i
export function bribe(S, i = 0) {
  const c = kuvertCost(S)
  if (S.gemOn || S.jailed || S.money < c || !takesKuvert(S, i)) return 0
  const g = kuvertGain(S, i)
  S.money -= c; S.kuvert++
  S.infl += g
  if (councilOn(S)) addMood(S, COUNCIL[i].kuvert, i)
  addSusp(S, SUSP_KUVERT * (councilOn(S) ? COUNCIL[i].susp || 1 : 1))
  return g
}
// a full-page ad in Borgåbladet, once: the editor reins the reporter in for good
export const canAd = S => !S.gemOn && !S.jailed && !S.ads && S.susp >= SUSP_DIG && S.money >= adCost(S)
export function advertise(S) {
  if (!canAd(S)) return false
  S.money -= adCost(S); addSusp(S, -adEffect(S)); S.ads++
  return true
}
export function party(S) {
  const c = festCost(S)
  if (S.gemOn || S.jailed || councilOn(S) || S.money < c || S.ang <= 0) return false
  S.money -= c; S.fest++; S.ang = Math.max(0, S.ang - 20)
  return true
}
export function dinner(S) {
  const c = dinnerCost(S)
  if (S.gemOn || S.jailed || !councilOn(S) || S.money < c || S.cm.every(m => m >= 100)) return false
  S.money -= c; S.dinner++
  COUNCIL.forEach((k, i) => addMood(S, MOOD_DINNER * (k.dinner || 1), i))
  addSusp(S, SUSP_DINNER)
  return true
}
// ---------- Jokerit ----------
// One of the first JOK_BY dump trucks bought comes with Jokerit's sticker: JOK_STEP chance on the first, 2 × JOK_STEP
// on the second, and so on, so the JOK_BY-th is certain; after it no more (S.jokHad), and only among the JOK_SHOWN the
// map draws. Pedro sabotages it after JOK_TRIP / JOK_CRASH seconds on average (as a JOK_CRASH chance every JOK_TRIP
// seconds would, but drawn once when the sticker shows up, half to one and a half times that, S.jokTrip, so it can't
// drag on for ever): the truck is destroyed (one dump truck fewer) and JOK_INFL influence is lost while the police ask around. It is too
// much for the club: Jokerit goes bankrupt, Borgåbladet prints it and everyone cheers up (villagers' anger before the
// election, the council's mood after it). From then on there are no Jokerit trucks: the ones left get IFK's sticker
// when they are next back at the yard, and Pedro has nothing left to sabotage.
export const JOK_STEP = 0.125, JOK_BY = 8, JOK_SHOWN = MAP_CAP.dumper, JOK_TRIP = 40, JOK_CRASH = 0.2
export const JOK_INFL = 5, JOK_JOY_ANG = 35, JOK_JOY_MOOD = 30
// what happens each tick; returns { crash: { truck, infl } } when Pedro sabotages a Jokerit truck (main.js and the map)
export function jokeritStep(S, dt) {
  if (S.jokBust || !S.jokIdx.length || S.gemOn || S.jailed) return {}
  if ((S.jokTrip -= dt * SPEED / .7) > 0) return {}
  const truck = S.jokIdx[0]
  const infl = Math.min(Math.floor(S.infl), JOK_INFL)
  S.infl -= infl
  // the truck is gone: the ones bought after it move up one place
  S.own.dumper--
  S.jokIdx = S.jokIdx.filter(i => i !== truck).map(i => i > truck ? i - 1 : i)
  S.jokBust = true
  if (councilOn(S)) addMood(S, JOK_JOY_MOOD); else S.ang = Math.max(0, S.ang - JOK_JOY_ANG)
  return { crash: { truck, infl } }
}

export const visibleProjects = S => S.gemOn ? [] : PROJECTS.filter(p => !S.done[p.id] && p.when(S))

// ---------- Neste's contracts ----------
// What happens each tick: offers come and go, contracts run and get paid. Returns { offered, expired, paid } for the news.
export function contractStep(S, dt) {
  const out = { offered: false, expired: false, paid: 0 }
  if (!contractsOpen(S)) { S.offer = null; return out }
  if (S.contract) {
    S.contract.left -= dt * SPEED / .7
    if (S.contract.left <= 0) { out.paid = S.contract.pay; earn(S, S.contract.pay); S.contracts++; S.contract = null; S.offerIn = between(S, 'offer', OFFER_EVERY) }
    return out
  }
  if (S.offer) {
    S.offer.left -= dt
    if (S.offer.left <= 0) { S.offer = null; out.expired = true; S.offerIn = between(S, 'offer', OFFER_EVERY) }
    return out
  }
  if ((S.offerIn -= dt) > 0) return out
  // an offer: about a third of the trains, for a minute or so, paid 1.75 to 2.05 times what they would have earned
  // (ranges kept narrow: the contracts are a big part of the income, and wide swings in them made one playthrough
  // minutes longer than the next)
  const n = Math.max(2, Math.min(S.own.tag - 1, Math.round(S.own.tag * (.25 + luck(S, 'offerN') * .1))))
  const dur = Math.round(60 + luck(S, 'offerDur') * 20)
  const lost = n * unitRate(S, 'tag') * incomeFactor(S) * allMul(S) * dur
  const pay = Math.ceil(lost * (1.75 + luck(S, 'offerPay') * .3) * (S.done.p_godstag ? 1.2 : 1) / 100) * 100
  const cargo = CARGO[S.done.p_air1 && !S.done.p_air3 && Math.random() < .5 ? 3 : S.done.p_air3 && Math.random() < .5 ? 2 : Math.floor(Math.random() * 3) === 2 ? 4 : Math.floor(Math.random() * 2)]
  S.offer = { n, dur, pay, cargo, left: OFFER_TIME }
  out.offered = true
  return out
}
export function acceptOffer(S) {
  if (!S.offer || S.contract || !contractsOpen(S)) return false
  const { n, dur, pay, cargo } = S.offer
  S.contract = { n, dur, pay, cargo, left: dur }
  S.offer = null
  // the commuters notice that their trains are gone
  addAnger(S, CONTRACT_ANG, 'tag')
  return true
}
export function declineOffer(S) {
  if (!S.offer) return false
  S.offer = null; S.offerIn = between(S, 'offer', OFFER_EVERY)
  return true
}
