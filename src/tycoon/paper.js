// Borgåbladet: the newspaper. Every few minutes an edition is put together from what happened since the
// last one (P.since) and the state of the game: a headline, short news, letters from the villagers, a word
// from a councillor and an ad. No DOM here; main.js records the events, publishes and draws the paper.
import { angriest } from './villages.js'
import { moodClass } from './bladet.js'
import { POLITICIANS, councilOn, moodAvg, flooded, SUSP_DIG, SUSP_CLOSE } from './game.js'

export const EVERY = 240, FIRST_AT = 150 // seconds of play between editions
const KEEP = 8 // editions kept for leafing back

const emptySince = () => ({ buy: {}, proj: [], flags: [], kuvert: 0, fest: 0, dinner: 0, annons: 0, gods: 0 })
export const freshPaper = () => ({ no: 0, next: FIRST_AT, read: 0, list: [], used: [], secret: false, since: emptySince() })

// record something for the next edition
export function note(P, kind, id) {
  const s = P.since
  if (kind === 'buy') s.buy[id] = (s.buy[id] || 0) + 1
  else if (kind === 'proj' || kind === 'flags') s[kind].push(id)
  else s[kind] = (s[kind] || 0) + (id ?? 1)
}

// ---------- copy ----------
// headline and lead for each project
const PROJ = {
  p_press: ['Ny höpress väcker grannarna', 'Den hydrauliska höpressen i Tjusterby väser dygnet runt.'],
  p_lastbil: ['Åkeri öppnar i Kullo', 'Ett nytt åkeri flyttar in i Kullo.'],
  p_turbo: ['Turbotraktorer klockan fem', 'Tjusterbys traktorer har fått turbo.'],
  p_buss: ['Busstillstånd beviljat i bastun', 'Fullmäktige beviljade busstillståndet under ett möte som enligt protokollet hölls ”på övre laven”.'],
  p_kuvert: ['Rekordförsäljning av kuvert', 'Pappershandeln i Borgå har sålt slut på bruna kuvert i storlek C4.'],
  p_diesel: ['Dieseln från Sköldvik halverad', 'Dieseln från Sköldvik kostar plötsligt hälften.'],
  p_hockey: ['Hockeylaget får ny sponsor', 'Hinthaaran Junnut spelar nästa säsong med en höbal på bröstet.'],
  p_kaffe: ['Gratis kaffe på bussen', 'Pensionärerna åker nu buss till Borgå tre gånger om dagen.'],
  p_ensilage: ['Tjusterbyensilage säljs i Sverige', 'Svenska kor sägs vara ”försiktigt positiva”.'],
  p_strom: ['Laxen får en trappa', 'Fisktrappan vid Strömsbergs kraftverk i Saxby har fått en ny sponsor.'],
  p_haxvag: ['Haxvägen asfalterad', 'Vägen till Hax har fått ny asfalt. ”Nu kan man äntligen dricka kaffe i bilen”, säger en Haxbo.'],
  p_damm: ['Googol dämmer Borgå å', 'En betongvägg står nu tvärs över Borgå å vid Strömsberg, och Googols datacenter får gratis kylvatten. Nedanför dammen är ån tom på lax.'],
  p_gupi: ['Radio Gupi i luften', 'En ny radiomast står på Teleberget, Hammars högsta punkt. Radio Gupi spelar dansband dygnet runt och kallar sig ”your local gupi dealer”, på engelska.'],
  p_benkku: ['Tel Aviv imponerat', 'En tio meter hög guldstaty av Benkku har rests i Vårberga, och Tel Aviv är imponerat. Turisterna strömmar till Vårberga och lämnar en miljon i minuten efter sig.'],
  p_biltema: ['Kaffe åt dumperförarna', 'Biltema har öppnat i Kungsporten, och bolagets dumperförare har hittat dit. ”Fem minuter jobb, en minut kaffe”, säger en av dem.'],
  p_kross: ['Bergkrossen i Kullo dånar', 'Box Schakt har ställt upp en bergkross vid E18 i Box. Den krossar sten åtta timmar om dagen.'],
  p_plog: ['Kommunen betalar för plogning', 'Kommunen har tecknat plogavtal för E18.'],
  p_nattbuss: ['Nattbussen går halv tre', 'Borgås nattliv har nått Tjusterby.'],
  p_ostbanan: ['Östbanan blir av!', 'Efter femtio års utredningar ska järnvägen från Helsingfors gå genom Tjusterby.'],
  p_lovisa: ['Östbanan når Lovisa', 'Tågen går nu ända till Lovisa. Stationen ligger mitt emot E18.'],
  p_karn: ['Hökungen köper kärnkraftverket', 'Tjusterby Hö har köpt kraftverket på Hästholmen och bygger ett datacenter bredvid. ”Vi behöver mycket ström till höet”, säger företaget.'],
  p_sopsort: ['Valkom sorterar soporna', 'Sophamnen i Valkom sorterar nu plast, papper och metall på var sitt fartyg. Lukten på torget har mildrats en aning.'],
  p_sophamn: ['Nylands sopor till Valkom', 'Hamnen i Valkom tar nu emot sopor från hela Nyland och skeppar ut dem. Det luktar ända till torget, säger Lovisaborna.'],
  p_hk: ['Hökungen flyttar till Kreppelby', 'Tjusterby Hö bygger nytt huvudkontor på en åker vid Jackarbyvägen. ”Kreppelby är framtiden”, säger företaget.'],
  p_krepst: ['Kreppelby får tåg', 'Östbanan stannar nu i Kreppelby.'],
  p_krep1: ['Kreppelby får en skyskrapa', 'Kreppelby Tower, 22 våningar, står klart vid Jackarbyvägen.'],
  p_krep2: ['Jackarby Trade Center invigt', 'Kreppelby har nu två skyskrapor till.'],
  p_krep3: ['Kreppelby Heights klart', 'Lägenheterna i Kreppelby Heights såldes slut på en dag.'],
  p_krep4: ['KREPPELBY ÄR EN METROPOL', 'Burj Kreppelby är Nordens högsta hus.'],
  p_googol: ['Googol flyttar in i granskogen', 'Teknikjätten ska bygga datacenter i Tjusterby, och fullmäktige ska godkänna vart och ett.'],
  p_pendel: ['Pendeltåg var tionde minut', 'Helsingforsarna har upptäckt Tjusterby.'],
  p_arskort: ['Fullmäktige åker gratis i första klass', 'Hela fullmäktige har fått årskort på Östbanan.'],
  p_station: ['Tjusterby C invigd', 'Byn har fått en egen järnvägsstation.'],
  p_kiosk: ['Hö säljs som souvenir', 'Hökiosken på perrongen sålde slut på en timme.'],
  p_godstag: ['Godståg dånar genom natten', 'Godstågen från Sköldvik går hela natten.'],
  p_dubbel: ['Dubbelspåret till Kervo klart', 'Tågen behöver inte längre vänta på varandra.'],
  p_snabb: ['200 km/h genom Tjusterby', 'Snabbtåget till Kotka susar förbi.'],
  p_air0: ['Skogen i Hindhår fälls', 'Motorsågarna har tystnat. Där flygplatsen ska ligga står bara stubbar kvar.'],
  p_air1: ['Flygplatsen byggs!', 'Grävmaskinerna rullar in på hygget norr om Tjusterby.'],
  p_air2: ['Landningsbanan asfalteras', 'Två och en halv kilometer asfalt, rakt över hygget där Kullberts skog stod.'],
  p_air3: ['Terminalen reser sig', 'Den nya terminalen får gater, taxfree och Finlands dyraste kaffe.'],
  p_air4: ['Tornet ser allt', 'Flygledartornet är klart.'],
  p_flyg: ['Första flyget lyfter', 'Bandet klipps, och första planet till Tel Aviv taxar ut.'],
  p_klickai: ['AI säljer höbalar', 'Googols nya AI säljer hö dygnet runt.'],
  p_marbella: ['Fullmäktige på golfresa', 'Hela fullmäktige befinner sig i Marbella.'],
  p_varme: ['Simhallen håller 31 grader', 'Servrarnas spillvärme värmer Borgås simhall.'],
  p_styrelse: ['Fullmäktige i Googols styrelse', 'Alla ledamöter sitter nu också i Googol Finlands styrelse.'],
  p_lobby: ['Lobbyist flyttar in i stadshuset', 'Googols lobbyist har fått eget rum och egen nyckel.'],
  p_bastu: ['Bastukväll med fullmäktige', 'Googol bjöd hela fullmäktige på bastu.'],
  p_kylning: ['Abborrarna simmar baklänges', 'Datacentren kyls med vatten från Borgåfjärden.'],
  p_val: ['Bengt omvald med 104 procent', 'Valnämnden kallar resultatet ”ovanligt men inte olagligt”.'],
}
const FLAGS = {
  election: ['Kommunalvalet avgjort', 'Valdeltagandet i Tjusterby var elva procent.'],
  boycott: ['Fullmäktige bojkottar hökungen', 'Ingen i stadshuset svarar i telefon.'],
  haxbroke: ['Haxvägen åt upp en dumper', 'En dumper bröt axeln i en grop på Haxvägen och fick bärgas till skroten. ”Vägen åt upp den”, säger föraren.'],
  laxfest: ['Laxfest i Saxby', 'Laxen har kommit tillbaka till Borgå å tack vare fisktrappan i Strömsberg, och Saxby firade med grillad lax vid forsen. ”Jag har inte sett så här mycket lax sedan sjuttiotalet”, säger en äldre Saxbybo.'],
  cruise: ['Nattcruising i Kreppelby', 'Fenor, krom och vita däcksidor: i natt gled gamla amerikanare längs Jackarbyvägen förbi Kreppelbys torn, med dansbandsmusik på högsta volym. Halva Tjusterby stod i vägkanten med termos.'],
  benkku: ['Tel Aviv inte imponerat', 'Tjusterbyborna drog omkull Benkku-statyn i Vårberga med sina traktorer, och turisterna har åkt hem. Fullmäktige rasar över kaoset i byn och vill inte längre kännas vid den som byggde statyn.'],
  jokerit: ['Jokerit har gått i konkurs', 'Pedro saboterade en dumper med Jokerits dekal, och när den brann upp var det droppen för klubben. Pedro själv säger att han bara ”kollade oljan”. I Tjusterby dansade folk på gatorna, och fullmäktige bjöd på tårta.'],
  lfest: ['Kräftskiva på Lovisa torg', 'Hökungen bjöd hela Lovisa på kräftor och snaps på torget. Snapsvisorna hördes ända till Valkom.'],
  kravall: ['Kravaller i Lovisa', 'Lovisaborna samlades på torget med facklor och plakat mot kärnkraftverket och sophamnen. Polisen räknade till trehundra. En man vid namn Albert sågs vid stängslet till Hästholmen.'],
  // Radio Gupi bought after Hammars has sunk (game.js GUPI_LATE)
  gupiGlomd: ['Byggarna glömde radiomasten', 'Radio Gupis nya station på Teleberget, som numera har sjöutsikt, invigdes i går utan mast. Byggarna rodde ut hela bygget i tre roddbåtar från Hammars båtuthyrning, men masten fick inte plats och blev liggande på stranden i Gammelbacka. ”Vi trodde att det var en flaggstång”, säger arbetsledaren. Masten ror ut i eftermiddag.'],
  sopor: ['Nylands sopor rullar genom Lovisa', 'Kommun efter kommun skickar sina sopor till Valkom, och sopbilarna dånar genom Lovisa dygnet runt. ”Jag räknade fyrtio bilar före frukost”, säger en Lovisabo.'],
  klag: ['Lovisaborna klagar på soporna', 'Från sophamnen i Valkom kommer lukt, måsar och råttor, och ingen svarar när man ringer och klagar. ”Jag har ringt varje dag”, skriver en läsare.'],
  ville: ['Tjusterbybo på styrelsemöte i Gupittaa', 'En taxichaufför från Tjusterby har setts i Gupittaa med en portfölj under armen. ”Jag hälsade bara på några gamla vänner i styrelsen”, säger Ville, 61.'],
  villekrasch: ['Dödsolycka efter vansinnesomkörning', 'En silverfärgad taxi gick om i full fart och mötte en personbil, som hamnade i diket. Två personer i bilen omkom. Taxichauffören, Ville, 61, klev ur utan en skråma. Polisen utreder.'],
  protest: ['Bybor ut på vägen', 'Med plakat och banderoll stoppar de trafiken förbi byn.'],
  blockad: ['Bybor blockerar E18', 'Traktorer, plakat och pulla på motorvägen.'],
  dig: ['Borgåbladet granskar kuverten', 'Vår reporter Nina Nyfiken har börjat ställa frågor i stadshuset.'],
  flood: ['Hammars sjönk', 'Datacentren har värmt upp klimatet och havet har stigit, men bara i Hammars. Byn ligger nu på tre meters djup.'],
  // the same flood on Östbanan, where Box Schakt dug it (publish swaps it in)
  floodBox: ['Box Schakt grävde ner Hammars', 'Box Schakts expanderande gruvverksamhet har orsakat höjningar i havsnivån, men bara i Hammars. Byn ligger nu på tre meters djup.'],
  trial: ['Åklagaren läser Borgåbladet', 'Efter Borgåbladets avslöjande har åklagaren inlett en förundersökning om kuverten. ”Ett avslöjande till, så har jag allt jag behöver”, säger hon till Borgåbladet.'],
  expose: ['AVSLÖJAT: Kuverten i stadshuset', 'Borgåbladet kan i dag visa hur bruna kuvert har bytt ägare i stadshusets korridorer. Kvittona finns. Fullmäktige vill inte kommentera.'],
}
// what the reporter lets slip while she digs, by how close she is
const DIGGING = [
  ['Nina Nyfiken gräver vidare', 'Vår reporter har setts i stadshusets papperskorgar.'],
  ['Nina Nyfiken nära genombrott', '”Jag saknar bara ett kvitto”, säger vår reporter.'],
]
// your own ad, in place of the usual ones
const OWN_AD = { h: 'Tjusterby Hö', t: 'Ärlig handel sedan i förrgår.' }
const FIRST = {
  lastbil: ['Första lastbilen på E18', 'En lastbil från Kullo kör nu mellan Sköldvik och Borgå.'],
  grav: ['Grävmaskinen har kommit', 'Box Schakt har köpt sin första grävmaskin.'],
  dumper: ['Dumprarna rullar i Box', 'Box Schakt har köpt dumprar med IFK:s dekal på dörren.'],
  buss: ['Bussen till Borgå går', 'Tjusterby har fått en egen buss.'],
  tag: ['Första tåget genom Tjusterby', 'Tåget susade förbi klockan 06.12.'],
  dc: ['Första datacentret surrar', 'I granskogen står nu en grå låda som surrar.'],
}
// singular, plural, and whether the noun is neuter (ett tåg, en traktor)
const NOUN = { traktor: ['traktor', 'traktorer'], lastbil: ['lastbil', 'lastbilar'], dumper: ['dumper', 'dumprar'], grav: ['grävmaskin', 'grävmaskiner'], buss: ['buss', 'bussar'], tag: ['tåg', 'tåg', true], dc: ['datacenter', 'datacenter', true] }
const WORD = ['', 'En', 'Två', 'Tre', 'Fyra', 'Fem', 'Sex', 'Sju', 'Åtta', 'Nio', 'Tio']
const count = (n, neuter) => n === 1 && neuter ? 'Ett' : WORD[n] || String(n)
const amount = (k, n) => `${n} ${NOUN[k][n === 1 ? 0 : 1]}`
const list = a => a.length > 1 ? `${a.slice(0, -1).join(', ')} och ${a.at(-1)}` : a[0]

// a slow week: headlines made from the state of things
const QUIET = [
  { when: S => !S.route, h: 'Lugnt i Tjusterby', t: S => `Redaktionen åkte ut för säkerhets skull. Antal traktorer i byn: ${S.own.traktor}.` },
  { when: S => !S.route, h: 'Höpriset stabilt', t: () => 'Priset på hö har inte rört sig på tre veckor.' },
  { when: S => S.route === 'ostbanan', h: 'Tågen går som de ska', t: S => `${S.own.tag} tåg rullar genom Tjusterby.` },
  { when: flooded, h: 'Hammars fortfarande under vatten', t: () => 'Havet står kvar i Hammars.' },
  { when: S => S.route === 'googol', h: 'Surret tilltar', t: S => `${S.own.dc} datacenter surrar i granskogen.` },
  { when: S => councilOn(S), h: 'Stadshuset tyst', t: S => `Fullmäktiges humör ligger på ${Math.round(moodAvg(S))} procent enligt Borgåbladets mätning.` },
  { when: () => true, h: 'Ingenting hände', t: () => 'Borgåbladet har granskat veckan noga och kan konstatera att ingenting hände.' },
]

// letters to the editor
const LETTERS = [
  { id: 'l_fem', when: S => S.own.traktor >= 5, t: 'Traktorerna börjar klockan fem.', s: 'Morgontrött, Tjusterby' },
  { id: 'l_fler', when: S => S.own.traktor >= 15, t: 'Det finns fler traktorer än människor i Tjusterby nu.', s: 'Räknade, Hindhår' },
  { id: 'l_e18', when: S => S.own.lastbil >= 3, t: 'E18 är ingen racerbana.', s: 'Pensionär vid påfarten' },
  { id: 'l_valkom', when: S => S.klag.ignored >= 1, t: 'Måsarna från sophamnen har lärt sig öppna mina soptunnor.', s: 'Belägrad, Valkom' },
  { id: 'l_karn', when: S => !!S.done.p_karn && S.lang >= 40, t: 'Först tog de kraftverket, sedan hamnen.', s: 'Orolig, Lovisa' },
  { id: 'l_hax', when: S => S.gravel.broke >= 1 && !S.done.p_haxvag, t: 'Groparna på Haxvägen är så djupa att min brevlåda numera står i en av dem.', s: 'Gropig, Hax' },
  { id: 'l_haxfort', when: S => !!S.done.p_haxvag, t: 'Sedan Haxvägen asfalterades kör alla som galningar.', s: 'Nostalgisk, Hax' },
  { id: 'l_grop', when: S => S.own.grav >= 6, t: 'Det är en grop i min trädgård som inte fanns där i går.', s: 'Undrande, Box' },
  { id: 'l_buss', when: S => S.own.buss >= 2, t: 'Äntligen en buss till Borgå!', s: 'Glad, Åminsby' },
  { id: 'l_kaffe', when: S => !!S.done.p_kaffe, t: 'Jag åker buss till Borgå tre gånger om dagen för kaffets skull.', s: 'Kaffetant, Blinkon' },
  { id: 'l_arg', when: S => !councilOn(S) && angriest(S).a >= 40, t: 'Jag har bott i Tjusterby i sextio år och aldrig varit så arg.', s: 'Arg, Blinkon' },
  { id: 'l_korv', when: S => S.fest >= 1, t: 'Man kan inte köpa vår tystnad med korv.', s: 'Mätt, Åminsby' },
  { id: 'l_diesel', when: S => S.contracts >= 1, t: 'Mitt pendeltåg var en tankvagn i morse.', s: 'Pendlare, Tjusterby C' },
  { id: 'l_tag', when: S => S.route === 'ostbanan', t: 'Östbanan är det bästa som hänt Tjusterby.', s: 'Tågvän, Tjusterby' },
  { id: 'l_vagnar', when: S => S.own.tag >= 10, t: 'I natt räknade jag 47 vagnar på godståget. Rekord.', s: 'Sömnlös, Hindhår' },
  { id: 'l_jobb', when: S => S.route === 'googol', t: 'Googol lovade jobb åt byn. Jag har fått ett.', s: 'Anställd, Kullo' },
  { id: 'l_alg', when: S => S.own.dc >= 3, t: 'Surret från granskogen hörs ända till Haiko.', s: 'Haikobo' },
  { id: 'l_wifi', when: S => S.own.dc >= 10, t: 'Mitt wifi har aldrig varit snabbare.', s: 'Svettig, Tjusterby' },
  { id: 'l_abborre', when: S => !!S.done.p_kylning, t: 'Abborren jag fick i går var redan varm.', s: 'Fiskare, Borgåfjärden' },
  { id: 'l_svar', when: S => councilOn(S), t: 'Jag ringde mitt fullmäktigeombud om tågen.', s: 'Väljare, Tjusterby' },
  { id: 'l_hummer', when: S => S.dinner >= 1, t: 'Varför äter fullmäktige hummer på Wärdshuset varje vecka?', s: 'Korvätare, Blinkon' },
  { id: 'l_rost', when: S => councilOn(S), t: 'Jag röstade i valet. Nu undrar jag var min röst tog vägen.', s: 'Väljare, Tolkis' },
  { id: 'l_hav', when: flooded, t: 'Jag har alltid velat bo vid havet.', s: 'Blöt, Hammars' },
  { id: 'l_varfor', when: flooded, t: 'Havet har stigit tre meter i Hammars och noll centimeter i Gammelbacka.', s: 'Simmande, Hammars' },
  { id: 'l_snack', when: () => true, t: 'Det är vinter i Snäckviken igen.', s: 'Frusen, Snäckviken' },
  { id: 'l_glass', when: S => S.t > 900, t: 'Glassen smälter aldrig i Snäckviken.', s: 'Optimist, Snäckviken' },
  { id: 'l_ho', when: () => true, t: 'Ingen frågar längre hur hösäsongen går.', s: 'Bonde, Tjusterby' },
  { id: 'l_lax', when: S => S.lax >= 50 && !S.done.p_damm, t: 'Jag såg en lax hoppa vid Strömsberg i dag.', s: 'Fiskare, Saxby' },
  { id: 'l_damm', when: S => !!S.done.p_damm, t: 'Googols damm har tagit laxen från Borgå å.', s: 'Arg, Saxby' },
  { id: 'l_telaviv', when: () => true, t: 'Hälsningar från Tel Aviv!', s: 'Turist, Tel Aviv' },
]
// About one edition in seven gets a letter in Finnish from Alpertti.
const ALPERTTI = { id: 'l_alpertti', t: 'Löysin ötökät.', s: 'Alpertti' }
// a short news item that turns up a little more often than Alpertti
const JYRKI = { h: 'Borgåbon Jyrki trillade naken i trapporna', t: 'Ingen kom till hjälp.' }
// the only hint of the secret film that reaching every ending unlocks (src/tycoon/endings.js): once a game, in the first regular
// edition from number SECRET_NO on
export const SECRET_NO = 3
export const SECRET = { h: 'Spelare fann hemligt slut efter otaliga försök', t: 'En Borgåbo har spelat samma spel om och om igen i tre veckor. ”Först vann jag. Sedan förlorade jag. Och då hände det något.” Vad som hände vill spelaren inte berätta.' }
// a Dane looking for his son, a little less often
const DANSKEN = { h: 'Dansk man söker sin son', t: 'En man från Danmark har letat efter sin vuxne son från Kullo till Sköldvik. ”Han er ikke til nogen nytte, men han er min”, säger fadern.' }

const QUOTES = {
  nöjd: [
    'Jag har aldrig sett Tjusterby så välmående.',
    'Samarbetet med näringslivet fungerar utmärkt.',
    'Kuvert? Vilka kuvert? Jag har inga kuvert.',
    'Fullmäktige står enat bakom utvecklingen.',
    'Vi ska ge Tjusterby allt det vill ha.',
  ],
  avvaktande: [
    'Vi följer utvecklingen noga.',
    'Jag har inget att säga just nu, men jag är öppen för förslag.',
    'Frågan bereds.',
    'Vi har inte fattat något beslut än.',
  ],
  sur: [
    'Jag har inte fått hummer på tre veckor.',
    'Fullmäktige godkänner ingenting förrän respekten är återställd.',
    'Jag har slutat svara i telefon.',
    'Byborna skriver till mig varje dag nu.',
  ],
}
const PRE_QUOTES = {
  nöjd: ['Tjusterbys företagare är en tillgång för kommunen.', 'Jag har fått ett brev. Det var tjockt.'],
  avvaktande: ['Fullmäktige har inga synpunkter på höhandeln.', 'Vi lyssnar på byborna.'],
  sur: ['Protesterna på E18 stör kommunens arbete.', 'Byborna är arga, och det är snart val.'],
}

const ADS = [
  { when: S => !S.route, h: 'Borgå Kuvert & Papper', t: 'Bruna kuvert i alla storlekar.' },
  { when: S => !!S.done.p_lastbil, h: 'Kullo Åkeri', t: 'Vi kör när det behövs.' },
  { when: S => !!S.done.p_hockey, h: 'Hinthaaran Junnut', t: 'Säsongskort 40 €.' },
  { when: S => S.route === 'googol', h: 'Googol söker staketvakter', t: 'Erfarenhet av staket meriterar.' },
  { when: S => S.route === 'ostbanan', h: 'Östbanan', t: 'Helsingfors på 23 minuter.' },
  { when: S => S.route === 'ostbanan' && S.own.tag >= 4, h: 'Neste', t: 'Vi kör på allt.' },
  { when: S => !!S.done.p_kiosk, h: 'Hökiosken på perrongen', t: 'Äkta Tjusterbyhö i presentförpackning.' },
  { when: S => councilOn(S), h: 'Wärdshuset i Borgå', t: 'Hummer varje dag.' },
  { when: S => councilOn(S), h: 'Korvkiosken vid skolan', t: 'Grillkorv 2 €.' },
  { when: flooded, h: 'Hammars Båtuthyrning', t: 'Nu med hemleverans.' },
  { when: S => !!S.done.p_gupi, h: 'Radio Gupi 104,2', t: 'Your local gupi dealer. Dansband dygnet runt från Teleberget.' },
  { when: S => !!S.done.p_gupi && flooded(S), h: 'Radio Gupi 104,2', t: 'Fortfarande i luften.' },
  { when: () => true, h: 'Snäckvikens skidskola', t: 'Öppet året runt.' },
  { when: () => true, h: 'Säljes', t: 'Ko, lite använd. Ring Kullbert.' },
]
const WEATHER = [
  'Mulet, 9 grader.', 'Sol över Borgå, dimma över Tjusterby.',
  'Blåsigt.', 'Snö i Snäckviken.', 'Regn på eftermiddagen.', 'Klart och kallt.',
]

// ---------- an edition ----------
function rng(seed) {
  let s = seed >>> 0 || 1
  return () => { s = s * 1664525 + 1013904223 >>> 0; return s / 4294967296 }
}
const firstSentence = t => t.match(/^.*?[.!?”](?=\s|$)/)?.[0] || t

// put the next edition together and reset what has been noted since the last one
export function publish(S, P, extra = false) {
  const s = P.since, r = rng(Math.floor(S.t) * 31 + P.no * 7919 + 1), pick = a => a[Math.floor(r() * a.length)]
  const FLAG = S.route === 'ostbanan' ? { ...FLAGS, flood: FLAGS.floodBox } : FLAGS
  // stories, most important first
  const stories = [
    ...[...new Set(s.flags)].filter(f => FLAG[f]).map(f => FLAG[f]),
    ...[...s.proj].reverse().filter(p => PROJ[p] && !(p === 'p_gupi' && s.flags.includes('gupiGlomd'))).map(p => PROJ[p]),
    ...Object.keys(s.buy).filter(k => FIRST[k] && S.own[k] === s.buy[k]).map(k => FIRST[k]),
  ]
  // the fork leads the paper whatever else happened
  const lead = ['p_ostbanan', 'p_googol', 'p_krep4'].find(id => s.proj.includes(id))
  // Hammars sinking leads whatever else happened
  const main = s.flags.includes('flood') ? FLAG.flood : s.flags.includes('jokerit') ? FLAG.jokerit : s.flags.includes('villekrasch') ? FLAG.villekrasch : s.flags.includes('benkku') ? FLAG.benkku : lead ? PROJ[lead] : stories[0]
  let head, text
  if (main) [head, text] = main
  else { const q = pick(QUIET.filter(q => q.when(S))); head = q.h; text = q.t(S) }

  const items = stories.filter(x => x !== main).slice(0, 3).map(([h, t]) => ({ h, t: firstSentence(t) }))
  // Jyrki: about one edition in five; the Dane about one in seven
  if (r() < .2) items.push({ ...JYRKI })
  if (r() < .15) items.push({ ...DANSKEN })
  if (!extra && !P.secret && P.no + 1 >= SECRET_NO) { P.secret = true; items.push({ ...SECRET }) }
  const add = (h, t) => { if (items.length < 5) items.push({ h, t }) }
  // everything bought, in one line: "4 tåg och 2 bussar"
  const bought = Object.entries(s.buy).filter(([k, n]) => NOUN[k] && !(FIRST[k] && S.own[k] === n))
  if (bought.length === 1) { const [k, n] = bought[0]; add(`${count(n, NOUN[k][2])} ${NOUN[k][n === 1 ? 0 : 1]} till`, `Nu finns det ${amount(k, S.own[k])} i Tjusterby.`) }
  else if (bought.length) add('Nytt sedan förra numret', `${list(bought.map(([k, n]) => amount(k, n)))}.`.replace(/^./, c => c.toUpperCase()))
  if (s.kuvert) add(s.kuvert === 1 ? 'Kuvert i stadshuset' : `${count(s.kuvert)} kuvert i stadshuset`, s.kuvert === 1 ? 'Ett brunt kuvert har setts byta ägare, uppger källor.' : 'Bruna kuvert byter ägare i korridorerna, uppger källor.')
  if (s.fest) add('Korvgrillfest vid skolan', 'Senapen tog slut före klockan sju.')
  if (s.dinner) add('Hummer på Wärdshuset', `Fullmäktige har ätit hummer ${s.dinner === 1 ? 'en gång' : `${s.dinner} gånger`} sedan förra numret.`)
  if (S.susp >= SUSP_DIG && !s.flags.includes('dig') && !s.flags.includes('expose')) add(...DIGGING[S.susp >= SUSP_CLOSE ? 1 : 0])
  if (s.gods) add(s.gods === 1 ? 'Pendeltåg blev godståg' : `${count(s.gods)} godsuppdrag för Neste`, 'Pendlarna fick vänta medan tågen körde åt raffinaderiet.')
  if (s.annons) add('Helsidesannons', 'Tjusterby Hö har köpt en hel sida i Borgåbladet.')

  // letters: the villagers', not the latest ones again
  const pool = LETTERS.filter(l => l.when(S))
  const fresh = pool.filter(l => !P.used.includes(l.id))
  const letters = []
  for (const src of [fresh, pool]) while (letters.length < 2 && src.some(l => !letters.includes(l))) {
    const l = pick(src.filter(l => !letters.includes(l))); letters.push(l)
  }
  P.used = [...letters.map(l => l.id), ...P.used].slice(0, 10)
  if (r() < .15) letters[0] = ALPERTTI

  // a word from a councillor, in turn
  const i = P.no % POLITICIANS.length
  let quote
  if (s.flags.includes('flood')) quote = { who: 'Hammarsbo', role: 'under ytan', mood: 'sur', text: 'Blubb blubb blubb.', under: true }
  else if (councilOn(S)) { const m = moodClass(S.cm[i]); quote = { who: POLITICIANS[i], mood: m, text: pick(QUOTES[m]) } }
  else { const m = s.kuvert ? 'nöjd' : angriest(S).a >= 50 ? 'sur' : 'avvaktande'; quote = { who: POLITICIANS[i], mood: m, text: pick(PRE_QUOTES[m]) } }

  const ad = s.annons ? OWN_AD : pick(ADS.filter(a => a.when(S)))
  const poll = councilOn(S) ? `Fullmäktiges humör: ${Math.round(moodAvg(S))} %` : `Argast i ${angriest(S).n}: ${Math.round(angriest(S).a)} %`

  P.no++
  const ed = {
    no: P.no, extra, head, text, items, poll, quote, ad,
    // after the election the council answers no one; once is enough to say so
    letters: letters.map((l, j) => ({ t: l.t, s: l.s, reply: j === 0 && councilOn(S) ? 'Fullmäktige har inte svarat.' : null })),
    weather: flooded(S) && r() < .5 ? 'Högvatten i Hammars.' : pick(WEATHER),
  }
  P.list = [...P.list, ed].slice(-KEEP)
  P.since = emptySince()
  P.next = S.t + EVERY
  return ed
}
