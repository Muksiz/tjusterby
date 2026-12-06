// Geography (map units, viewBox 0 0 1000 690), roughly traced from the real area.
export const SEA = [[310,710],[318,640],[330,590],[352,555],[372,520],[392,470],[405,430],[425,405],[452,388],[470,360],[492,330],[515,300],[535,270],[548,240],[556,212],[562,192],[569,178],[580,181],[583,205],[590,235],[605,255],[630,262],[660,258],[690,270],[700,295],[680,312],[650,318],[640,340],[632,370],[615,395],[600,420],[590,450],[600,480],[630,500],[680,520],[740,540],[800,560],[860,585],[930,600],[1020,612],[1020,710]]
// islands: cx, cy, rx, ry, rotation (rad)
export const ISL = [[576,362,34,21,-.3],[485,642,48,26,.15],[440,560,11,7,.3],[515,560,9,6,0],[562,604,15,9,.4],[612,548,10,7,0],[418,645,8,6,0],[660,612,17,10,-.2],[715,600,11,7,0]]
export const RIVER = [[652,-10],[628,40],[606,85],[592,120],[583,150],[574,182]]
export const RAIL = [[-10,262],[110,256],[220,249],[300,246],[340,242],[420,214],[500,180],[548,160],[585,148],[640,135],[760,120],[880,108],[1010,96]]
export const E18 = [[-10,498],[109,448],[192,400],[269,320],[378,221],[480,147],[530,80],[557,38],[590,-10]]
export const ROADS = [
  [[-10,545],[150,472],[260,396],[400,300],[480,240],[540,186]],
  [[352,250],[328,222],[318,190],[332,140],[360,90],[385,40],[400,-10]],
  [[192,400],[196,450],[215,488],[242,498]],
  [[600,200],[640,230],[700,260],[780,300],[860,330],[1010,350]],
  [[690,70],[760,30],[800,-10]],
]
export const BORGA = [[522,72],[560,56],[620,52],[680,62],[700,100],[690,150],[662,190],[620,206],[590,200],[560,206],[526,190],[515,150],[517,110]]
export const REF = [[228,468],[300,462],[338,480],[346,540],[322,570],[262,576],[226,548]]
export const AIR = { x: 175, y: 165, len: 190, a: -15 }
export const SITE = { air: [175,165], rail: [250,249], dc1: [440,120], dc2: [105,375], dc3: [160,560] }

export const LABELS = [
  ['Borgå',705,84,'big','start'],['Porvoo',706,101,'sub','start'],
  ['Tjusterby',318,176,'big','middle'],['(Tyysteri)',318,193,'sub','middle'],
  ['Sköldvik',272,606,'big','middle'],['Kilpilahti',272,623,'sub','middle'],
  ['Kullo',204,372,'v','middle'],['Blinkon',238,318,'v','middle'],['Åminsby',330,374,'v','middle'],
  ['Söderveckoski',70,318,'v','middle'],['Hindhår',165,72,'v','middle'],['Hammars',505,300,'v','end'],
  ['Haiko',440,345,'v','middle'],['Tolkis',390,416,'v','middle'],['Kroksnäs',700,352,'v','middle'],
  ['Seitlax',820,442,'v','middle'],['Hummelsund',700,482,'v','middle'],['Kringelmalm',110,642,'v','middle'],
  ['Kråkö',576,367,'isl','middle'],['Orrby',485,647,'isl','middle'],
  ['Borgåfjärden',560,505,'sea','middle'],['Finska viken',800,650,'sea','middle'],
  ['← Helsinki 50 km',8,284,'dir','start'],['Kotka 80 km →',992,88,'dir','end'],
]

export const ELECTION = 27 // Apr 2029, months from Jan 2027
export const BASE_INCOME = 2

export const PROJECTS = [
  { id:'rail', k:'rail', n:'Östbanan', loc:'Helsinki – Tjusterby – Borgå', cost:25, mo:4, inc:5, ang:15, votes:3,
    b:'High-speed rail through the hay fields. 23 minutes to Helsinki, if the elk agree.' },
  { id:'air', k:'air', n:'Helsinki-Tjusterby Airport', loc:'Tjusterby fields · code TJY', cost:40, mo:5, inc:10, ang:25, votes:4, req:'rail',
    b:'An international airport where the silage bales used to be. Direct flights to Ibiza, Dubai and Mariehamn.' },
  { id:'dc1', k:'dc', n:'Tjusterby Data Centre', loc:'Forest north-east of the village', cost:10, mo:2, inc:3, ang:10, votes:3,
    b:'Server halls in the spruce forest. The AI has to think somewhere.' },
  { id:'dc2', k:'dc', n:'Kullo Data Centre', loc:'Next to the E18 at Kullo', cost:12, mo:2, inc:3, ang:10, votes:3,
    b:'Close to the motorway, so the trucks full of graphics cards never get lost.' },
  { id:'dc3', k:'dc', n:'Sköldvik Data Centre', loc:'Beside the refinery', cost:14, mo:2, inc:4, ang:6, votes:3,
    b:'Nobody will notice one more chimney at Sköldvik.' },
]

export const POLS = [
  { n:'Bengt Brännvinsson', r:'Chair, planning committee', q:'Accepts payment in sauna evenings and brännvin.', price:4, s:10,
    ok:'Bengt enjoyed a very long sauna evening. His vote is yours.',
    look:{ bg:'#ffd59a', skin:'#f1c4a2', hair:'#d8d8d8', st:'bald', stache:'#cfcfcf', suit:'#34476a' } },
  { n:'Pirjo Pykälä', r:'Head of building permits', q:'Invoices everything as “consulting”.', price:6, s:14,
    ok:'Pirjo invoiced “strategic permit consulting”. Approved.',
    look:{ bg:'#bfe1ff', skin:'#f3cdb1', hair:'#8b3a24', st:'bob', glasses:1, suit:'#6a2c49' } },
  { n:'Ulf Ulfsson', r:'Harbour committee', q:'Dreams of a summer villa on Pellinge.', price:3, s:8,
    ok:'Ulf found the keys to a red cottage on Pellinge in his mailbox.',
    look:{ bg:'#cdeebb', skin:'#eebf9e', hair:'#e3c26a', st:'cap', suit:'#2c5a48' } },
  { n:'Rauno Rahakas', r:'Vice chair, city board', q:'Wants the airport terminal named after him.', price:8, s:16,
    ok:'Rauno approved the “Rauno Rahakas Terminal” with tears in his eyes.',
    look:{ bg:'#f6c2bd', skin:'#e7b590', hair:'#3a2a20', st:'side', stache:'#3a2a20', suit:'#23262b' } },
  { n:'Greta Grönkvist', r:'Environment board', q:'Very principled. Very, very expensive.', price:15, s:24,
    ok:'Greta accepted a “donation to the flying squirrel fund”. Principles adjusted.',
    look:{ bg:'#e3dcff', skin:'#f6d5bf', hair:'#c99f62', st:'bun', glasses:1, suit:'#3c7547' } },
]

export const ACTIONS = [
  { id:'korv', g:'calm', t:'Sausage party at Tjusterby school', d:'Free grilled sausage, mustard and a speech about “opportunity”.', c:1, a:-7, s:0 },
  { id:'hockey', g:'calm', t:'Sponsor the local hockey team', d:'New jerseys with your logo. Hard to protest in a sponsored jersey.', c:3, a:-15, s:0 },
  { id:'jobs', g:'calm', t:'Promise 1,000 local jobs', d:'Free to say. Journalists may count them later.', c:0, a:-10, s:7 },
  { id:'ads', g:'cover', t:'Buy all the ads in the Tattler', d:'Hard to print an exposé between twelve pages of your adverts.', c:4, a:0, s:-15 },
  { id:'shred', g:'cover', t:'Shred the receipts', d:'An evening with the shredder and a thermos of coffee.', c:1, a:0, s:-6 },
]

// Events: cond(S) decides eligibility; choices mutate state via helpers in main.js
const owned = S => S.pol.map((p, i) => p.own ? i : -1).filter(i => i >= 0)
const anyBuilding = S => Object.values(S.pj).some(p => p.st === 1)
const done = (S, id) => S.pj[id].st === 2

export const EVENTS = [
  { id:'squirrel', cond: anyBuilding,
    h:'Flying squirrel spotted on construction site',
    b:'A protected flying squirrel was seen gliding over your site. Biologists demand an immediate halt.',
    ch:[
      { t:'Pay a “relocation consultant”', fx:{ money:-3, susp:8 } },
      { t:'Pause construction for a month', fx:{ delay:1 } },
    ] },
  { id:'pulla', cond: () => true,
    h:'Pulla protest on the hay field',
    b:'Tjusterby residents bake 600 cinnamon buns and hold a protest picnic exactly where the runway is planned.',
    ch:[
      { t:'Ignore them', fx:{ anger:8 } },
      { t:'Bring coffee and give a speech', fx:{ money:-1, anger:2 } },
    ] },
  { id:'villa', cond: S => owned(S).length > 0 && S.susp > 25,
    h:'Why does a councillor suddenly own a sauna boat?',
    b:'A Tattler reporter has photographed {pol} on a brand-new sauna boat off Pellinge. Questions are being asked.',
    ch:[
      { t:'Buy every ad in next week’s paper', fx:{ money:-4, susp:-10 } },
      { t:'No comment', fx:{ susp:12 } },
    ] },
  { id:'eu', once:true, cond: () => true,
    h:'EU grant for “green digital infrastructure”',
    b:'Brussels loves the word “green”. A grant lands in your account before anyone reads the application.',
    ch:[ { t:'Excellent', fx:{ money:6 } } ] },
  { id:'swim', cond: S => ['dc1','dc2','dc3'].some(id => done(S, id)),
    h:'Data centre heat warms the swimming hall',
    b:'Waste heat brings Borgå’s swimming hall to 31 °C. Pensioners are delighted.',
    ch:[ { t:'Take the credit', fx:{ anger:-10 } } ] },
  { id:'smell', cond: () => true,
    h:'Mysterious smell over Kullo',
    b:'Residents blame your projects for a smell that has drifted from Sköldvik since 1965.',
    ch:[
      { t:'Blame the refinery', fx:{ anger:4 } },
      { t:'Hand out free air fresheners', fx:{ money:-1, anger:-3 } },
    ] },
  { id:'elk', cond: S => done(S, 'air'),
    h:'Elk inspects the runway, flights delayed',
    b:'A large elk stood on runway 09 for three hours. Passengers to Ibiza are not amused.',
    ch:[
      { t:'Compensate the airlines', fx:{ money:-2 } },
      { t:'Make the elk the airport mascot', fx:{ money:-1, anger:-5 } },
    ] },
  { id:'bells', cond: S => S.pj.rail.st >= 1,
    h:'Old Town says trains rattle the cathedral',
    b:'Residents of Old Borgå claim Östbanan vibrations make the cathedral bells ring on their own.',
    ch:[
      { t:'Donate a new bell', fx:{ money:-2, anger:-4 } },
      { t:'Call it a feature', fx:{ anger:6 } },
    ] },
  { id:'commute', cond: S => done(S, 'rail'),
    h:'Helsinki commuters discover Tjusterby',
    b:'Östbanan is packed. House prices in Tjusterby triple overnight.',
    ch:[
      { t:'Raise ticket prices', fx:{ money:4, anger:4 } },
      { t:'Enjoy the moment', fx:{ anger:-6 } },
    ] },
  { id:'greedy', cond: S => owned(S).length > 0,
    h:'{pol} wants a “top-up”',
    b:'{pol} hints over lunch that their loyalty would benefit from another small brown envelope.',
    ch:[
      { t:'Pay the top-up', fx:{ money:-2, susp:5 } },
      { t:'Refuse', fx:{ lose:1 } },
    ] },
  { id:'photo', cond: S => owned(S).length > 0,
    h:'Envelope photo goes viral',
    b:'A blurry photo of a brown envelope changing hands at the Tjusterby bus stop is all over the village Facebook group.',
    ch:[
      { t:'Claim it was a sausage menu', fx:{ susp:7 } },
      { t:'Hire a lawyer', fx:{ money:-3 } },
    ] },
  { id:'chanterelle', cond: () => true,
    h:'Chanterelle season begins',
    b:'Locals are far too busy in the forests to protest anything this month.',
    ch:[ { t:'Lovely', fx:{ anger:-8 } } ] },
  { id:'tax', cond: S => S.susp > 50,
    h:'Tax office curious about “consulting invoices”',
    b:'An inspector asks why a planning committee needs so much consulting.',
    ch:[
      { t:'Hire expensive lawyers', fx:{ money:-5, susp:-12 } },
      { t:'Ignore the letter', fx:{ susp:12 } },
    ] },
  { id:'refinery', cond: () => true,
    h:'Sköldvik pays for your waste heat',
    b:'The refinery pre-pays for warm water from your future data centres. Nobody asks if they exist yet.',
    ch:[ { t:'Sign the deal', fx:{ money:4 } } ] },
]
