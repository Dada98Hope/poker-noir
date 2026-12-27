// What Czechs and Slovaks type, mostly without accents, the way people chat.
// Same shape as chat.en.js. {a} becomes "a" when a woman is writing ("cekal{a}").

export const LINES = {
  hello: { any: ['cau', 'ahoj', 'cus', 'zdar', 'cau vsem', 'nazdar', 'dobry vecer', 'hodne stesti vsem'], friendly: ['ahoj vsichni, hodne stesti', 'cauky, jak to jde'], cocky: ['tak kdo mi dneska zaplati veceri', 'jee, volna zidle a plno zetonu'], grumpy: ['snad to tu bude lepsi nez vedle', 'novej stul, stara smula'], dry: ['zdravim. nevsimejte si me'] },
  helloYou: { any: ['cau {hero}', 'nazdar {hero}', 'hele {hero}', '{hero} zase tady, fajn'], friendly: ['cauu {hero}, rad{a} te vidim', 'ahoj {hero}! jak to pada'], dry: ['a {hero}. tak to je po veceru', 'no jasne, {hero}'], cocky: ['{hero} je zpatky, penezenka otevrena?', 'jo {hero}, sedni si sedni'], grumpy: ['super, {hero}', 'ty zase'] },
  helloRich: { any: ['{hero}, porad mas moje prachy', 'dneska si je beru zpatky {hero}', '{hero}, my dva mame nevyrizene ucty'] },
  helloPoor: { any: ['{hero}, muj oblibenej hrac', 'super, {hero} je tady', 'vitej zpatky {hero}, bez tebe to neni ono 😄'] },
  helloFriend: { any: ['{hero}! no konecne', 'drzim ti misto {hero}', 'jee {hero}, ted to bude zabava', 'tady te mame {hero}'] },
  bye: { any: ['musim jit, mejte se', 'koncim, hodne stesti', 'tak ja mizim', 'cus vsem', 'pro dnesek stacilo, dobrou'], friendly: ['fajn stul, mejte se', 'jdu spat, bylo to super'], dry: ['postel. cus', 'zitra prace. cus'], cocky: ['diky za zetony', 'jdu na pivo, vy platite'], grumpy: ['dneska uz fakt dost', 'kaslu na to'] },
  byeAhead: { any: ['tohle si odnesu, cus', 'mam splneno, mejte se', 'diky, dobra session'], cocky: ['diky za prispevek', 'nejak lehky, cus'], dry: ['jednou odchazim v plusu', 'jdu, dokud me doma jeste maji radi'] },
  byeAngry: { any: ['nee. cus', 'koncim', 'po-ka-zdy.', 'tady se neda vyhrat, jdu'], grumpy: ['ja se na to vykaslu', 'zmanipulovany. cus', 'uz nikdy (zitra v osm)'] },
  byeBroke: { any: ['a je po penezich', 'gg ja', 'na suchu. cus', 'tak to by pro dnesek bylo'], dry: ['tenhle tejden zase rohliky', 'no to byla rychlovka'], grumpy: ['jasne', 'jo jo, uzijte si to'] },
  rebuy: { any: ['jeste jednou', 'dokupuju', 'tak kolo druhy', 'znova'], cocky: ['ted jsem se probral{a}', 'ok, ted uz vazne'], dry: ['ucetni bude mit radost', 'penize jsou jen cisla'], grumpy: ['chci to zpatky', 'takhle neodejdu'] },
  away: { any: ['hned jsem', 'dve minuty', 'moment, zvonek', 'jdu pro jidlo', 'telefon, moment'], dry: ['pes chce ven', 'moment, decko nespi'] },
  back: { any: ['zpatky', 'uz jsem tu', 're', 'jsem zpet, o co jsem prisel{a}'] },
  winBig: { any: ['diky', 'konecne', 'uff', 'to bodlo', 'no vidis', 'gg'], friendly: ['diky, trochu nervy', 'sorry kamo'], cocky: ['lehky', 'sem s tim', 'takhle se to dela', 'dalsi'], dry: ['beru hotove i kartou', 'dekuji za vas prispevek'], grumpy: ['no ze to trvalo', 'prvni hand co dneska beru'] },
  loseBig: { any: ['nh', 'dobry', 'au', 'ach jo', 'ok, pekny', 'ja to vedel{a}', 'to jsem musel{a} dorovnat'], friendly: ['pekna hra!', 'dobre zahrany'], cocky: ['klika', 'to mi vratis', 'uzij si to, dokud muzes'], dry: ['skvele, skvele, skvele', 'moje blbost', 'a tohle delam pro zabavu'], grumpy: ['pokazdy', 'vzdycky', 'jak', 'no jasne ze to mas'] },
  badBeat: { any: ['no to snad ne', 'vazne?', 'ty jo', 'zase river', 'husty', 'jak je tohle mozny', 'au'], friendly: ['haha ty jo, ok nh', 'poker je pry zabava'], cocky: ['co tam vubec delas', 'pekny call... ne', 'hraj takhle dal prosim'], dry: ['matematicky pozoruhodne', 'volam policii', 'chci mluvit s vedoucim'], grumpy: ['zmanipulovany', 'neuveritelny', 'tohle je k placi', 'VTIP', 'jasne ze river'] },
  luckyWin: { any: ['sorry', 'ups', 'jejda sorry', 'ten river teda', 'no, klika'], friendly: ['sorry!! to bylo hnusny', 'jej, sorry, hnusna karta'], cocky: ['um', 'ja to rikal{a}', 'ani na chvili jsem nepochyboval{a}'], dry: ['spocitany', 'presne podle planu'] },
  watcher: { any: ['ty jo', 'hustej hand', 'no teda', 'nh', 'au', 'to je ale bank'], friendly: ['smula kamo', 'to bolelo, hlavu vzhuru'], dry: ['jdu si pro popcorn', 'jeste ze jsem to slozil{a}'], cocky: ['to slozim i poslepu', 'lol ten call'] },
  bluffCaught: { any: ['no, zkusil{a} jsem to', 'ok, mas me', 'dobrej call', 'prozrazeno'], cocky: ['s TIMHLE dorovnas?', 'tyhle lidi se nedaj blafovat'], dry: ['a mel{a} jsem to tak hezky vymysleny', 'za pokus to stalo'], grumpy: ['tady nikdo neslozi', 'proc ja vubec blafuju'] },
  heroCaught: { any: ['mam te', 'ja to vedel{a}', 'to nemuzes mit pokazdy {hero}', 'no ja si rikal{a}'], friendly: ['hezkej pokus {hero} 😄', 'haha skoro jsem ti veril{a}'], cocky: ['ctu te jak knizku', 'dneska ne {hero}'], dry: ['hezka pohadka {hero}', 'zajimava line'] },
  foldHero: { any: ['ok ok, ber', 'jo, mas to', 'tak jo', 'nh', 'vem si to {hero}'], dry: ['verim ti. skoro', 'to uz se nedozvim'], cocky: ['jednou ti to dorovnam', 'ukaz blaf'], grumpy: ['porad sazis', 'zase?'] },
  showBluff: { any: ['😄', 'jednou ukazu', 'musel{a} jsem', 'jen jestli nespite'], cocky: ['strach?', 'tvoje karty byly lepsi, jen tak mimochodem'], dry: ['jejda, vedle tlacitko', 'umeni'] },
  suspicious: { any: ['ty navysujes kazdej hand', 'to ti nezeru', 'hmm ok, uvidime', 'myslim ze blafujes', 'tobe uz neslozim'], cocky: ['ne ne, ukaz', 'kecas {hero}'], dry: ['jo jasne ze jo', 'presvedc me'] },
  slow: { any: ['...', 'cas', 'zzz', 'haloo', 'jsi tam {hero}?'], friendly: ['v klidu, mas cas 😄', 'tezky co'], dry: ['narostly mi vousy', 'jsou to jen zetony'], grumpy: ['tak delej', 'jeste dneska prosim'] },
  bored: { any: ['nic mi nechodi', 'chodi tu nekomu jinymu nez 72', 'poslednich 20 handu: odpad', 'zzz zadny karty'], dry: ['skladam tak dlouho, ze usnula i mys', 'jsem tu spis divak'], grumpy: ['pekny karty, diky', 'zase 93'] },
  tired: { any: ['uz usinam', 'jeste kolecko a jdu spat', 'zaviraj se mi oci', 'sedim tu nejak dlouho'], dry: ['jakej je rok'], grumpy: ['mel{a} jsem skoncit pred hodinou'] },
  steam: { any: ['klid {hero}, to se stava', 'to bolelo {hero}', 'dobry {hero}?'], cocky: ['tak co {hero}, uz tiltujes?', 'pojd {hero}, ted me dorovnej'], dry: ['dychej {hero}'], friendly: ['stava se kazdymu {hero}, drzim palce'] },
  allin: { any: ['tak hodne stesti', 'jednou prosim', 'a jede se', 'drzte palce'], dry: ['rad{a} jsem vas poznal{a}', 'mami, jsem v televizi'], cocky: ['pojd na to', 'drz'], grumpy: ['aspon jednou at to vydrzi'] },
  outTourney: { any: ['gg vsem', 'koncim, hodne stesti', 'gg, mejte se'], grumpy: ['gg, neuveritelny', 'zase nic'] },
  streak: { any: ['{hero} dneska hori', 'ok, {hero} ma cheaty', 'zastavte nekdo {hero}', 'nech nam taky neco {hero}'] },
  invite: { any: ['sedim tu, je tu volno', 'pojd hrat, dobrej stul', 'chybi nam jeden', 'vedle me je volna zidle'], cocky: ['prines sem ty zetony', 'lehkej stul, pojd'], dry: ['hroznej stul. pojd taky', 'je tu bez tebe ticho'], grumpy: ['pojd, tyhle lidi nikdy neslozi', 'pojd sem, potrebuju nekoho normalniho'] }
};

export const TALK = [
  [['jak vam to dneska jde', 'vyhrava tu dneska nekdo'], ['minus 2 buyiny lol', 'na nule jako vzdycky', 'mirny plus', 'radsi se neptej', 'dneska to fakt pada', 'definuj vyhrava']],
  [['kouka nekdo na zapas', 'jak to stoji, kouka nekdo?'], ['bezi mi to vedle', 'nespoilujte prosim', 'naposled 1:1', 'nuda, vypnul{a} jsem to']],
  [['kafe nebo postel, hlasujte', 'mam si dat jeste jedno kafe'], ['kafe', 'jasne ze kafe', 'postel, dedku', 'pivo', 'na kafe neni nikdy pozde']],
  [['odkud jste kdo', 'odkud vsichni hrajete'], ['{place}', '{place}, a ty?', 'tady {place}', '{place}, zima jak blazen']],
  [['kocka mi prosla po klavesnici, kdyz dam all in tak to byla ona', 'kocka mi sedi na mysi'], ['kocka hraje lip nez ja', 'fotku', 'nech hrat kocku', 'klasika']],
  [['tady je dneska docela pohoda', 'fajn stul'], ['souhlas', 'nezakrikni to', 'zatim', 'to rikas, protoze vyhravas']],
  [['hrajete nekdo v nedeli turnaj', 'kdo jde nedelni turnaj'], ['jo, do 10 minut venku jako vzdycky', 'mozna', 'na me moc drahy', 'budu fandit']],
  [['mel{a} bych spat, v 6 vstavam', 'proc jeste nespim'], ['taky', 'spanek je pro vitaze', 'jeste kolecko', 'zavolej ze marodis']],
  [['jaka byla vase nejhorsi smula'], ['poker proti pokeru. fakt', 'esa prohrany 4x za sebou', 'to nechces vedet', 'runner runner o 3 buyiny']],
  [['to je jen me, nebo dneska vsichni sedi na kartach'], ['jen tobe', 'cekame na tebe', 'ja nejsem tight, ja se bojim', 'jo']],
  [['cely tejden prsi', 'konecne trochu slunce'], ['tady taky', 'zavidim', 'idealni pocasi na poker', 'co je to venku']],
  [['objednavam pizzu, nekdo neco?'], ['sunkovou prosim', 'hawaii 😄', 'posli jednu i sem', 'nejdriv vyhraj bank']],
  [['hrajete nekdo i nazivo', 'vcera jsem hral{a} v kasinu, 20 handu za hodinu'], ['na me moc pomaly', 'ale maj tam lepsi jidlo', 'ja neudrzim oblicej', 'a jak to dopadlo']],
  [['co u toho poslouchate', 'potrebuju novou hudbu k hrani'], ['dest', 'porad stejnej playlist od 2015', 'ticho. a nadavky', 'kabaty 😄']],
  [['videli jste kdo vede tejdenni zebricek', 'kdo je tenhle tejden prvni'], ['ja teda ne', 'nekdo komu to nechutne pada', 'pristi tejden ja', 'nepripominej']],
  [['doma jsem rekl{a} jeste 10 minut. pred dvema hodinama', 'doma se ptaj jestli vyhravam. co mam rict'], ['rekni ze jo', 'definuj minuty', 'to znam', 'ukaz jim bankroll. nebo radsi ne']],
  [['esa nebo krale, co prohrava vic', 'esa jsou dneska prokleta'], ['esa. vzdycky esa', 'jen na riveru', 'moje drzi, diky', 'sloz je pred flopem 😄']],
  [['ja jsem vlastne v praci', 'zrovna prosel sef'], ['mistr alt tabu', 'respekt', 'rekni mu ze je to tabulka', 'tady je lepsi hodinovka?']],
  [['jdu si pro pivo, chce nekdo', 'co pijete'], ['plzen', 'kofolu', 'caj, uz mam svuj vek', 'jen vodu, potrebuju mozek']]
];

export const REPLY = {
  bot: { any: ['pip pip. jo 🤖', 'jo, tady jsme vsichni boti. ale dobri', '100% bot, 0% strachu z tebe', 'bot, ale s city'] },
  insult: { any: ['ok'], friendly: ['haha ok', 'no tak, v klidu 😄', 'blbej den?'], cocky: ['rika nekdo, kdo ma {stack}', 'koukni na stack', 'brec dal', 'ty pis, ja budu vyhravat'], dry: ['beru na vedomi', 'to rika i moje mama', 'dam si to do zivotopisu'], grumpy: ['ty mas co rikat', 'hraj karty', 'jo, ty taky'] },
  bluff: { any: ['mozna 😉', 'zaplat a uvidis', 'ja? nikdy', 'to se nedozvis', 'pokazdy', 'ja to mam vzdycky'], grumpy: ['ne', 'zaplat a uvidis'], dry: ['to slovo neznam'] },
  where: { any: ['{place}', '{place}, a ty?', '{place} 🙂'] },
  how: { any: ['dobry, a ty?', 'ujde to', 'nestezuju si', 'unava, ale jo'], up: ['dneska to pada', 'nestezuju si, koukni na stack'], down: ['uz bylo lip', 'prohravam, takze super', 'neptej se lol'] },
  why: { any: ['citil{a} jsem to', 'pot odds', 'proc ne', 'mel{a} jsem tuseni', 'z nudy'], dry: ['rekla mi to tabulka', 'dlouhej pribeh'], cocky: ['protoze to funguje'] },
  sorry: { any: ['v poho', 'nic se nedeje', 'stava se', 'dobry'], grumpy: ['to urcite', 'no dobry'] },
  thanks: { any: ['neni zac', 'v poho', 'jasne', '👍'] },
  nice: { any: ['diky', 'dik', 'dekuju', 'dik, trochu klika'], cocky: ['ja vim', 'a to teprv zacinam'], grumpy: ['no diky'] },
  luck: { any: ['tobe taky', 'taky hodne stesti', 'dik, i tobe'], cocky: ['ty ho budes potrebovat vic', 'nepotrebuju, ale dik'] },
  lucky: { any: ['lepsi stesti nez rozum', 'mame to v rodine', 'to je poker'], cocky: ['um', 'stesti preje pripravenym'], grumpy: ['ja?? stesti??', 'a co muj minulej tejden'] },
  hi: { any: ['cau {hero}', 'nazdar', 'ahoj', 'cus {hero}'], grumpy: ['no cau'], cocky: ['cau, mas s sebou zetony?'] },
  bye: { any: ['mej se {hero}', 'dobrou', 'cus, hodne stesti', 'tak zase priste'], friendly: ['mej se {hero}, bylo to fajn'], cocky: ['zetony nech tady'], grumpy: ['konecne'] },
  gg: { any: ['gg', 'gg wp', 'gg 🙂'] },
  bad: { any: ['hnus', 'to bolelo', 'au', 'to znam', 'to je proste poker'] },
  laugh: { any: ['haha', '😂', 'ze jo', 'haha jo'] },
  quick: { any: ['klid', 'jo jo', 'premejslim!', 'umeni chce cas', 'mam pomalej net'] },
  job: { any: ['kancl, ale nerikej to sefovi', 'hraju poker. no, skoro', 'studuju. takze rohliky', 'neco s pocitacema'], dry: ['profesionalni skladac'], cocky: ['beru ti zetony'] },
  drink: { any: ['na zdravi 🍺', 'uz mam druhy', 'ja jen caj', 'jen vodu, potrebuju mozek'], dry: ['slzy souperu'] },
  weather: { any: ['prsi, idealni na poker', 'zima, ven nejdu', 'jeste jsem nevytahl{a} zaluzie', 'docela hezky'] },
  tilt: { any: ['dychej', 'dej si 5 minut, stul neutece', 'ja uz to dneska mel{a} taky', 'stava se'], cocky: ['tilt je dobrej pro obchod'] },
  q: { any: ['nemam tuseni', 'dobra otazka', 'zeptej se dealera', 'jak kdy', 'mozna', 'hm, nevim'] },
  other: { any: ['pravda', 'hm', '👍', 'haha', 'kdyz myslis', 'jo', 'ok', 'taky'] },
  foreign: { any: ['jo'] },
  wait: { any: ['uvidis', 'zeptej se potom', 'hezkej pokus'] },
  wasOut: { any: ['v tom handu jsem vubec nehral{a}', 'ja? nic, mel{a} jsem slozeno'] },
  shown: { any: ['vzdyt jsem to ukazal{a}', 'bylo to videt'] },
  secret: { any: ['zaplat a uvidis', 'nejlepsi karty samozrejme', 'tajemstvi', 'nereknu'] }
};

/* What the rarer temperaments type, by temperament and moment. {a} as above. */
const MOODS = {
  chill: {
    hello: ['cauko, jdu si odpocinout', 'zdar, v klidku'],
    helloYou: ['cau {hero}, fajn ze jsi tu', '{hero}, super. bude pohoda'],
    bye: ['jdu, mejte se v klidu', 'gauc vola, zatim'],
    winBig: ['fajn, to beru', 'v pohode, dik'],
    loseBig: ['v klidu, nh', 'nic se nedeje, jsou to zetony'],
    badBeat: ['stane se', 'haha no nic'],
    luckyWin: ['beru, sorry', 'tak to bylo od balicku hezky'],
    watcher: ['divoky', 'na to se hezky kouka'],
    bluffCaught: ['ferovy, dobrej call', 'haha ok, zkusit se to musi'],
    foldHero: ['je to tvoje', 'ne ne, v poho, ber'],
    slow: ['nikam nespechame', 'v klidu, mam tu caj'],
    bored: ['karty nejdou, ale nevadi', 'skladani je vlastne relax'],
    allin: ['co se stane, stane se', 'tak uvidime'],
    invite: ['pohodovej stul, pojd pokecat', 'je tu volno a klid'],
    insult: ['dobry? ja jsem v klidu', 'mir kamo'],
    nice: ['dik, vazim si toho', 'dik, ty taky'],
    luck: ['tobe taky, uzij si to', 'dik, hlavne pohoda'],
    how: ['uplna pohoda', 'nestezuju si, caj a karty'],
    other: ['jo, v klidu', 'to zni dobre']
  },
  joker: {
    hello: ['tady se stoji fronta na penize zdarma?', 'zdar, pry tu bude obcerstveni'],
    helloYou: ['{hero}! schovejte zetony', 'a jeje, {hero}. tvarte se normalne'],
    bye: ['vola me pizza, cus', 'mizim, nez zjistite jak hraju'],
    winBig: ['vyridte sefovi ze koncim', 'zvu vas. na vodu z kohoutku'],
    loseBig: ['to byl najem. delam si srandu. nebo ne', 'byl to dar, odectu si to z dani'],
    badBeat: ['chci videt ridicak toho dealera', 'kdo to michal, moje babicka?'],
    luckyWin: ['roky treninku', 'zdalo se mi o tom, sorry'],
    watcher: ['a ja myslel{a} ze mam blby karty ja', 'zavolejte nekdo sanitku'],
    bluffCaught: ['v hlave to vypadalo lip', 'zvrat v deji: nemel{a} jsem nic'],
    foldHero: ['dobre, ja tu stejne jen kvuli chlebickum', 'toto kolo je tvoje, batmane'],
    slow: ['usnul krecek v kolecku?', 'mam nam objednat jidlo?'],
    bored: ['moje karty jsou na dovoleny', 'objednal{a} jsem esa, tohle je sedma'],
    allin: ['podrz mi pivo', 'co by se tak mohlo stat'],
    invite: ['pojd, mame neviditelny chlebicky', 'hledame obet. teda kamose'],
    insult: ['pockej az uvidis jak hraju naplno', 'to rika i moje kocka'],
    nice: ['trenuju pred zrcadlem', 'dik, radila mi kocka'],
    luck: ['nech si ho, ja mam gumovou kachnicku', 'hodne stesti, ale ne moc'],
    how: ['ubyva vlasu i zetonu', 'skvele, hlasy rikaj navys'],
    other: ['to rikala i teta', 'to je na titulku']
  },
  nervous: {
    hello: ['ahoj, snad to tu neni moc tezky', 'cau. budte na me hodni'],
    helloYou: ['a jeje, {hero} je tady', 'ahoj {hero}, dneska me prosim nenavysuj'],
    bye: ['jdu, nez prohraju vsechno', 'na tohle nemam srdce, cus'],
    winBig: ['ty jo klepou se mi ruce', 'uff, malem jsem to slozil{a}'],
    loseBig: ['ja vedel{a} ze to mam slozit', 'proc jsem to delal{a}'],
    badBeat: ['je mi spatne', 'ne ne ne ne'],
    luckyWin: ['ty jo sorry, myslel{a} jsem ze je konec', 'to bylo o fous'],
    watcher: ['jeste ze jsem slozil{a}', 'na tohle bych nemel{a} nervy'],
    bluffCaught: ['tak tohle uz nikdy', 'ja vedel{a} ze to dorovnas'],
    foldHero: ['ok ok skladam, to je moc', 'na tohle nemam nervy'],
    slow: ['a jeje, dlouho premejslis', 'to cekani me zabije'],
    bored: ['nic nechodi, aspon je to bezpecny', 'zase skladam, aspon o nic neprijdu'],
    allin: ['ja se nedivam', 'panebozko tak jo'],
    invite: ['pojd sem, nikoho tu neznam', 'je tu misto, ale zadny velky sazky prosim'],
    insult: ['promin, udelal{a} jsem neco?', 'to bylo trochu tvrdy'],
    nice: ['fakt? ja se bal{a} az do konce', 'dik, to byly nervy'],
    luck: ['dik, budu potrebovat', 'tobe taky, ja potrebuju vic'],
    how: ['uprimne ve stresu', 'asi dobry? zeptej se po riveru'],
    other: ['urcite?', 'hm, to me znervoznuje']
  },
  superstitious: {
    hello: ['zdar, sedim vzdycky na tomhle miste', 'stastny ponozky mam, jedem'],
    helloYou: ['zase {hero}, to je znameni', 'cau {hero}, posledne s tebou mi to padalo'],
    bye: ['trinactka, to je znameni. jdu', 'dneska je spatnej mesic, cus'],
    winBig: ['ponozky funguji', 'ja to tusil{a}, rano ctyrlistek'],
    loseBig: ['nemel{a} jsem si presedat', 'nemel{a} jsem nic rikat'],
    badBeat: ['nekdo to zakrikl', 'tahle zidle je prokleta'],
    luckyWin: ['dekujte ponozkam', 'river mi to dluzil'],
    watcher: ['tahle karta chodi vzdycky trikrat', 'v tom handu byla spatna energie'],
    bluffCaught: ['na blafy je dneska spatnej mesic', 'hvezdy rikaly jdi do toho'],
    foldHero: ['mam z toho spatnej pocit', 'boli me koleno, skladam'],
    slow: ['pozor, dlouhy premejsleni nosi smulu', 'karty vychladnou'],
    bored: ['musim si otocit zidli', 'vymenil se dealer a je po kartach'],
    allin: ['klepu na drevo', 'ted nikdo nic nerikejte'],
    invite: ['tenhle stul ma dobrou energii, pojd', 'ta volna zidle nosi stesti'],
    insult: ['pozor, karma hraje poker taky', 'tohle se vraci na riveru'],
    nice: ['psst, nezakrikni to', 'dik minci pro stesti'],
    luck: ['nerikej to nahlas!', 'tobe taky, klepu na drevo'],
    how: ['podle toho jakej je mesic', 'dobry, ale nezakrikni to'],
    other: ['to je znameni', 'zvlastni, o tom se mi zdalo']
  },
  polite: {
    hello: ['dobry vecer vsem', 'dobry vecer, s dovolenim prisednu'],
    helloYou: ['dobry vecer {hero}, rad{a} te vidim', 'vitej zpatky {hero}'],
    bye: ['dekuji za hru, dobrou noc', 'bylo mi poteseni, na shledanou'],
    winBig: ['dekuji, pekny souboj', 'dekuji mnohokrat'],
    loseBig: ['velmi pekne zahrano', 'gratuluji, krasna kombinace'],
    badBeat: ['tak tedy gratuluji', 'tak uz to s kartami chodi'],
    luckyWin: ['omlouvam se, to bylo stesti', 'tenhle bank mel byt tvuj, promin'],
    watcher: ['pozoruhodny hand', 'hezky zahrano z obou stran'],
    bluffCaught: ['dobry postreh, klobouk dolu', 'vyborne dorovnani'],
    foldHero: ['prosim, je to tvoje', 'verim ti, dobra sazka'],
    slow: ['prosim, jen v klidu premyslej', 'kvuli me neni kam spechat'],
    bored: ['karty se dnes trochu stydi', 'trpelivost ruze prinasi'],
    allin: ['hodne stesti', 'at vyhraje lepsi'],
    invite: ['nechces si k nam prisednout?', 'bude nam poteseni, je tu volno'],
    insult: ['to snad neni nutne', 'budu delat, ze jsem to necetl{a}'],
    nice: ['to je od tebe mile', 'dekuji, vazim si toho'],
    luck: ['i tobe', 'dekuji, napodobne'],
    how: ['velmi dobre, dekuji. a ty?', 'docela dobre, dekuji za optani'],
    other: ['naprosto souhlasim', 'zajiste']
  },
  dramatic: {
    hello: ['jsem zpatky!!', 'dneska se vsechno zmeni'],
    helloYou: ['{hero}!!! zase se potkavame', 'jen ne {hero}... kdokoli, jen ne {hero}'],
    bye: ['vzpominejte na me v dobrem', 'tohle je konec. tak zitra'],
    winBig: ['JOOO!!! videli jste to', 'nejlepsi chvile myho zivota'],
    loseBig: ['muj zivot skoncil', 'vyridte rodine ze jsem to zkusil{a}'],
    badBeat: ['NEEEEE', 'z tohohle se nikdy nevzpamatuju'],
    luckyWin: ['zazrak!!!', 'uz bylo po me a ziju'],
    watcher: ['neverim tomu co jsem videl{a}', 'to je lepsi nez televize!!'],
    bluffCaught: ['zrada!!', 'moje mistrovske dilo v troskach'],
    foldHero: ['lames mi srdce {hero}', 'ber, vezmi si vsechno co mam'],
    slow: ['ja tu starnu!!', 'to napeti me zabije'],
    bored: ['zapomnely na me karty??', 'ja tu chradnu'],
    allin: ['a je to tady!!!', 'vsechno nebo nic'],
    invite: ['rychle pojd, tady se pisou dejiny', 'tenhle stul musis videt!!'],
    insult: ['jak se opovazujes!!', 'tohle ti nikdy nezapomenu'],
    nice: ['konecne nekdo vidi moji genialitu', 'dekuji, dekuji, klanim se'],
    luck: ['at je osud s nami', 'stesti? tohle je osud'],
    how: ['katastrofa, triumf, zeptej se za 5 minut', 'sotva se drzim!!'],
    other: ['neuveritelny!!', 'potrebuju chvilku']
  }
};
for (const [tone, moments] of Object.entries(MOODS)) {
  for (const [key, lines] of Object.entries(moments)) (LINES[key] || REPLY[key])[tone] = lines;
}

const RANKS = { 14: 'eso', 13: 'kral', 12: 'dama', 11: 'kluk', 10: 'desitka', 9: 'devitka', 8: 'osma', 7: 'sedma', 6: 'sestka', 5: 'petka', 4: 'ctyrka', 3: 'trojka', 2: 'dvojka' };
const PAIRS = { 14: 'esa', 13: 'krale', 12: 'damy', 11: 'kluky', 10: 'desitky', 9: 'devitky', 8: 'osmy', 7: 'sedmy', 6: 'sestky', 5: 'petky', 4: 'ctyrky', 3: 'trojky', 2: 'dvojky' };
export const held = (a, b, suited) => (a === b ? `${PAIRS[a]} v ruce, fakt` : `${RANKS[a]} ${RANKS[b]}${suited ? ' v barve' : ''}`);
export const MATE = 'kamo';
export const PLACES = { CZ: 'cesko', SK: 'slovensko' };
/** Where exactly, for people from around here. */
export const TOWNS = { CZ: ['praha', 'brno', 'ostrava', 'plzen', 'olomouc', 'liberec', 'budejky', 'hradec', 'pardubice', 'zlin', 'kousek od prahy', 'morava'], SK: ['bratislava', 'kosice', 'zilina', 'nitra', 'presov', 'poprad'] };
/** Nicknames that already say which town. */
export const TOWN_OF = [
  [/karlin|dejvice|letna|smichov|zizkov|holesovic|vinohrad|strahov|prague|_prg|tramky|metro/, 'praha'], [/brn[oa]|salina/, 'brno'], [/ostrava|_ova$/, 'ostrava'], [/plzen|plzne/, 'plzen'],
  [/olomouc/, 'olomouc'], [/liberec/, 'liberec'], [/budvar/, 'budejky'], [/hradec|_hk$/, 'hradec'], [/pardub/, 'pardubice'], [/zlin/, 'zlin'], [/jihlava/, 'jihlava'], [/kladno/, 'kladno'], [/usti/, 'usti'],
  [/tabor/, 'tabor'], [/sokolov/, 'sokolov'], [/sumava/, 'sumava'], [/morav/, 'morava'], [/bratislava|_ba$|dunaj/, 'bratislava'], [/kosice|_ke$/, 'kosice'], [/zilina/, 'zilina'], [/trnava/, 'trnava'],
  [/nitra/, 'nitra'], [/presov/, 'presov'], [/poprad|tatranec/, 'poprad'], [/orava/, 'orava'], [/liptov/, 'liptov']
];
/** Slovaks throw in their own words. */
export const SLOVAK = {
  hello: ['ahojte', 'cau vsetci', 'cafte', 'dobry vecer prajem'], bye: ['majte sa', 'idem spat, dobru noc', 'caute'], winBig: ['dakujem', 'konecne', 'no vidis'], loseBig: ['pekne', 'no jasne', 'to bolelo', 'ja som to vedel{a}'],
  badBeat: ['to snad nie', 'to nemyslis vazne', 'ja sa zblaznim', 'zase river'], luckyWin: ['prepac', 'ups, prepac', 'mal{a} som stastie'], back: ['som spat', 'uz som tu'], away: ['hned som spat', 'dve minutky'], bored: ['nic mi nechodi', 'same smeti'],
  hi: ['ahoj {hero}', 'cau', 'servus'], thanks: ['nie je za co', 'v pohode'], nice: ['dakujem', 'dik', 'dik, trochu stastie'], other: ['pravda', 'hej', 'jasne', 'aj ja'], q: ['neviem', 'dobra otazka', 'mozno'], bad: ['to poznam', 'to bolelo', 'taky je poker']
};
