// Every release, newest first. The first entry is the version shown in the lobby.
// When releasing, add an entry here, with the Czech text under `cs`, and set the same version in package.json (a test checks they match).
export const CHANGELOG = [
  {
    version: '5.8.0', date: '2026-12-28', title: 'Happy holidays',
    changes: ["Seven holiday themes: Christmas, New Year's Eve, Chinese New Year, Valentine's Day, St Patrick's Day, Easter and Day of the Dead.", 'Five dark and simple themes: Pure Black, Graphite, Midnight Blue, Espresso and Pine.', 'Ten new card faces: five fun ones, such as Little Monsters, Cuties and Pixel, and five luxurious ones, such as Ivory and Gold and Onyx.', 'Nineteen new card backs: cartoon animals and a UFO, holiday pictures, and jewels and gold.', 'Themes, card faces and card backs are sorted into groups, so they are easier to find.'],
    cs: { title: 'Veselé svátky', changes: ['Sedm svátečních motivů: Vánoce, Silvestr, Čínský nový rok, Valentýn, Den svatého Patrika, Velikonoce a Den mrtvých.', 'Pět tmavých a jednoduchých motivů: Čistě černá, Grafit, Půlnoční modrá, Espreso a Borovice.', 'Deset nových líců karet: pět zábavných, třeba Malé příšerky, Roztomilí a Pixely, a pět luxusních, třeba Slonovina a zlato a Onyx.', 'Devatenáct nových rubů karet: kreslená zvířátka a UFO, sváteční obrázky, drahokamy a zlato.', 'Motivy, líce i ruby karet jsou rozdělené do skupin, takže se v nich líp hledá.'] }
  },
  {
    version: '5.7.0', date: '2026-12-28', title: 'Hands on the table',
    changes: ['Folded cards slide face down into the middle, and a check is two taps on the table.', 'A soft light on the felt shows whose turn it is and glides on to the next player.', 'Two slower game speeds, 0.5× and 0.3×.', 'Tournaments show who is out and in which place, who was moved to another table, and who came back with how many chips.'],
    cs: { title: 'Ruce na stole', changes: ['Složené karty odjedou lícem dolů doprostřed stolu a check je dvojí zaťukání na stůl.', 'Jemné světlo na plátně ukazuje, kdo je na řadě, a klouže k dalšímu hráči.', 'Dvě pomalejší rychlosti hry, 0,5× a 0,3×.', 'Turnaje ukazují, kdo skončil a na kolikátém místě, koho přesadili k jinému stolu a kdo se vrátil a s kolika žetony.'] }
  },
  {
    version: '5.6.0', date: '2026-12-28', title: 'Sharper opponents',
    changes: ['Opponents let go of weak hands more often, above all on the turn, so your bluffs work a little better.', 'Strong players come in with a raise instead of just calling, and re-raise more.'],
    cs: { title: 'Bystřejší soupeři', changes: ['Soupeři častěji zahodí slabou handu, hlavně na turnu, takže ti blafy vyjdou o něco líp.', 'Silní hráči vstupují do hry navýšením místo pouhého dorovnání a víc znovu navyšují.'] }
  },
  {
    version: '5.5.0', date: '2026-12-28', title: 'Your best hands',
    changes: ['Stats now keep your 10 best hands, with your cards, the board and what they won or lost.', 'Recent hands show your two cards and the board. Your cards are faded if you folded.'],
    cs: { title: 'Tvoje nejlepší handy', changes: ['Statistiky si teď pamatují tvých 10 nejlepších hand: tvoje karty, stůl a kolik vynesly nebo stály.', 'Poslední handy ukazují tvoje dvě karty a karty na stole. Když jsi složil, tvoje karty jsou vybledlé.'] }
  },
  {
    version: '5.4.0', date: '2026-12-27', title: 'Pick your colour',
    changes: ['The eight simple card back patterns now come in 14 colours. Choose one under the basic card backs in Settings, Cards.', 'New card face: Dark Outline, the coloured outlines on black.'],
    cs: { title: 'Vyber si barvu', changes: ['Osm jednoduchých vzorů na rubu karet má teď na výběr 14 barev. Vybereš ji pod základními ruby v Nastavení, Karty.', 'Nový líc karet: Tmavé obrysové, barevné obrysy na černé.'] }
  },
  {
    version: '5.3.0', date: '2026-12-27', title: 'Street Smile',
    changes: ['A new spray-paint deck, Street Smile: suits that grin, jacks, queens and kings with a face under the hat, and a matching back.'],
    cs: { title: 'Úsměv z ulice', changes: ['Nový sprejovaný balíček Úsměv z ulice: barvy, které se smějí, kluci, dámy a králové s obličejem pod kloboukem a k tomu ladící rub.'] }
  },
  {
    version: '5.2.0', date: '2026-12-27', title: 'New looks and more talk',
    changes: [
      'Ten new themes: Cherry Garden, Halloween, Deep Space, Jungle, Wild West, Royal Palace, Candy Shop, Northern Lights, Old Prague and Morning Paper. Some bring their own background sound.',
      'Twelve new card faces, from Blueprint and Comic to Tarot and Postage Stamp.',
      '28 new card backs: 12 pictures, including Roulette, Peacock, Fox and Prague Castle, 8 plain colours and 8 simple patterns.',
      'Stacks and bets are now shown in big blinds. Switch to cash in Settings, or by tapping your own stack.',
      'Players now comment on oversized bets, raising wars, lost aces, kickers, missed flushes, odd winning hands, hot streaks and comebacks. Over 600 new lines and 22 new conversations.',
      'You can ask them for tips, a joke, music, sport or food, and see on their face how your message landed.',
      'Players wave when they sit down, look tense when the blinds go up, and may throw something at you after a big win. Four new things to throw back.'
    ],
    cs: { title: 'Nové vzhledy a víc řečí', changes: [
      'Deset nových motivů: Zahrada sakur, Halloween, Hluboký vesmír, Džungle, Divoký západ, Královský palác, Cukrárna, Polární záře, Stará Praha a Ranní noviny. Některé mají i vlastní zvuk v pozadí.',
      'Dvanáct nových lícových stran karet, od technického výkresu a komiksu po tarot a poštovní známku.',
      '28 nových rubů: 12 obrázků, třeba ruleta, páv, liška a Hradčany, 8 jednobarevných a 8 s jednoduchým vzorem.',
      'Stacky a sázky se teď ukazují ve velkých blindech. Na cash přepneš v nastavení nebo klepnutím na svůj stack.',
      'Hráči komentují přehnané sázky, přestřelky v navyšování, prohraná esa, kickery, nedotažené barvy, divné vítězné karty, šňůry výher i návraty. Přes 600 nových hlášek a 22 nových rozhovorů.',
      'Můžeš si říct o radu, vtip, hudbu, sport nebo jídlo a na jejich tváři uvidíš, jak tvoje zpráva dopadla.',
      'Hráči zamávají, když si sednou, znervózní, když se zvednou blindy, a po velké výhře po tobě můžou něco hodit. Čtyři nové věci k házení.'
    ] }
  },
  {
    version: '5.1.0', date: '2026-12-27', title: 'A livelier table',
    changes: [
      'Players answer each other: they console, tease, congratulate, and say hello and goodbye.',
      'New things to talk about: wild boards, all-ins, the wait for the last card, four of a kind, split pots, revenge, your big stack and your folds.',
      'Hundreds of new lines and 16 new conversations, including the World Series, weekends, Mondays and holidays.',
      'More reactions: long thinkers scratch their heads, jokes get laughs, angry players fume, and whoever gets hit by a tomato may throw one back.',
      'Players understand more of what you type, like asking for a fold or whether they are winning.'
    ],
    cs: { title: 'Živější stůl', changes: [
      'Hráči si odpovídají: utěšují se, popichují, gratulují, zdraví se a loučí.',
      'Nová témata: divoké karty na stole, all iny, čekání na poslední kartu, pokery, dělené banky, pomsta, tvůj velký stack i tvoje foldy.',
      'Stovky nových hlášek a 16 nových rozhovorů, třeba o World Series, víkendech, pondělcích a svátcích.',
      'Víc reakcí: kdo dlouho přemýšlí, drbe se na hlavě, vtipy sklízejí smích, naštvaní pění a kdo dostane rajčetem, může ho hodit zpátky.',
      'Hráči rozumí víc věcem, které napíšeš, třeba když prosíš o fold nebo se ptáš, jestli vyhrávají.'
    ] }
  },
  {
    version: '5.0.0', date: '2026-12-27', title: 'The career is the game',
    changes: [
      'The game now opens straight into your career. The main menu shows your money, this week and what you need to move up.',
      'Quick cash games and tournaments are gone, together with their bankroll. Cash games and tournaments are played in the career.',
      'Stats count career money: profit, the graph, biggest pots and tournaments. Those figures start from zero; your playing style, notes and history with players stay.',
      'A career you have already started continues where it was.',
      'Giving up a tournament from the main menu now asks first.'
    ],
    cs: { title: 'Kariéra je celá hra', changes: [
      'Hra se teď otevře rovnou v kariéře. Hlavní nabídka ukazuje tvoje peníze, tento týden a co chybí k postupu.',
      'Rychlé cash game a turnaje jsou pryč i se svým bankrollem. Cash game i turnaje se hrají v kariéře.',
      'Statistiky počítají peníze z kariéry: zisk, graf, největší banky i turnaje. Začínají od nuly. Tvůj styl hry, poznámky a historie s hráči zůstávají.',
      'Kariéra, kterou už máš rozehranou, pokračuje tam, kde byla.',
      'Vzdání turnaje z hlavní nabídky se teď nejdřív zeptá.'
    ] }
  },
  {
    version: '4.0.1', date: '2026-12-27', title: 'Back to your career',
    changes: ['The trophy room and the career cash game now take you back to your career, not to the main menu.'],
    cs: { title: 'Zpět do kariéry', changes: ['Ze síně slávy a z cash game v kariéře se teď vrátíš do kariéry, ne do hlavní nabídky.'] }
  },
  {
    version: '4.0.0', date: '2026-12-27', title: 'World Series of Noir',
    changes: [
      'The World Series of Noir: once a season, in the last week. 120 players, a $100,000 entry and $5,000,000 for the winner.',
      'Whoever wins is world champion for a whole season and wears the crown at the table. Someone is crowned every season, with or without you.',
      'You get in by reaching the last six at High Rollers, or by winning a seat in week nine for $5,000.',
      'It is played over several days, with a look at the standings each night.',
      'Three rivals play the same season as you. The best of you is Player of the Year.',
      'A trophy room keeps your titles, trophies and every world champion.'
    ],
    cs: { title: 'World Series of Noir', changes: [
      'World Series of Noir: jednou za sezónu, v posledním týdnu. 120 hráčů, vklad 100 000 $ a 5 000 000 $ pro vítěze.',
      'Kdo vyhraje, je celou sezónu mistrem světa a u stolu nosí korunu. Mistr se korunuje každou sezónu, s tebou i bez tebe.',
      'Dostaneš se tam, když budeš na High Rollers mezi posledními šesti, nebo když si v devátém týdnu za 5 000 $ vyhraješ místo.',
      'Hraje se několik dní a každý večer uvidíš pořadí.',
      'Stejnou sezónu s tebou hrají tři rivalové. Nejlepší z vás je hráč roku.',
      'Síň slávy uchová tvoje tituly, trofeje i všechny mistry světa.'
    ] }
  },
  {
    version: '3.9.0', date: '2026-12-27', title: 'Career',
    changes: [
      'New career mode: start in a back room with $1,000 and climb five stages.',
      'Career money is separate, so your normal bankroll stays as it is.',
      'A season has ten weeks. Play one tournament a week, with a bigger final in the last one, and cash games whenever you like.',
      'Moving up takes good results as well as money.',
      'Satellites: a small entry can win you a place in the next stage\'s tournament.',
      'If you go broke, a backer pays and keeps half of your winnings until you are even.'
    ],
    cs: { title: 'Kariéra', changes: [
      'Nový režim kariéry: začni v zadní místnosti s 1 000 $ a projdi pět úrovní.',
      'Kariéra má vlastní peníze, takže tvůj běžný bankroll zůstane, jak je.',
      'Sezóna má deset týdnů. Každý týden jeden turnaj, na konci větší finále a cash game, kdykoli chceš.',
      'K postupu potřebuješ kromě peněz i dobré výsledky.',
      'Satelity: za malý vklad můžeš vyhrát vstup na turnaj o úroveň výš.',
      'Když přijdeš o všechno, zaplatí to sponzor a než ho splatíš, bere si půlku výher.'
    ] }
  },
  {
    version: '3.8.0', date: '2026-12-27', title: 'Big tournaments',
    changes: [
      'Four tournaments with 18 to 180 players. You play your table while the other tables play theirs.',
      'About the top 15% win money, instead of only the winner.',
      'Players go out, tables close and you may get moved. The trophy button shows the standings, prizes and who just went out.',
      'Opponents play more carefully close to the money, and those with the most chips take advantage.',
      'The last six are introduced at a final table, and at the end you see who won.',
      'One-table tournaments are still there, and statistics now count how often you finished in the money.'
    ],
    cs: { title: 'Velké turnaje', changes: [
      'Čtyři turnaje pro 18 až 180 hráčů. Hraješ u svého stolu a ostatní stoly hrají zároveň.',
      'Peníze vyhrává asi 15 % nejlepších, ne jen vítěz.',
      'Hráči vypadávají, stoly se ruší a můžou tě přesadit. Tlačítko s pohárem ukáže pořadí, výhry a kdo právě skončil.',
      'Blízko peněz hrají soupeři opatrněji a ti s největším stackem toho využívají.',
      'Posledních šest se představí u finálového stolu a na konci uvidíš, kdo vyhrál.',
      'Turnaje u jednoho stolu zůstaly a statistiky nově počítají, kolikrát ses dostal do peněz.'
    ] }
  },
  {
    version: '3.7.0', date: '2026-12-27', title: 'Room to play on a laptop',
    changes: [
      'On a laptop the table turns wide and fills the screen, and the chat stays open next to it.',
      'Play from the keyboard: F folds, C checks or calls, R raises, 1 to 6 and the arrows set the size, Space deals the next hand and T opens the chat.',
      'The menu uses the full width, and settings open in the middle of the screen.',
      'Tablets get a bigger table with bigger text. Phones look the same as before.'
    ],
    cs: { title: 'Místo pro hru na notebooku', changes: [
      'Na notebooku se stůl otočí na šířku a vyplní obrazovku a chat zůstává otevřený vedle něj.',
      'Hraj z klávesnice: F složí, C checkne nebo dorovná, R navýší, 1 až 6 a šipky nastaví výši, mezerník rozdá další hand a T otevře chat.',
      'Menu využívá celou šířku a nastavení se otevírá uprostřed obrazovky.',
      'Tablety mají větší stůl i písmo. Na telefonu vypadá vše jako dřív.'
    ] }
  },
  {
    version: '3.6.0', date: '2026-12-27', title: 'A room full of people',
    changes: [
      'Opponents react with emoji to big pots, bad beats and all-ins, and sometimes throw things at each other. You see them typing before they write.',
      'Hundreds of new chat lines and new things to talk about: your big wins, lucky rivers, stolen blinds, folded monsters and late nights.',
      'Throw beer, pizza, roses or tomatoes, and send more emoji. People answer.',
      'All-ins light up the table, and a close river makes you wait. Your biggest wins get confetti.',
      'Quiet room sounds that change with the theme. You can turn them off in Settings.',
      '6 new themes, 6 new card faces and 11 new card backs.'
    ],
    cs: { title: 'Plná místnost lidí', changes: [
      'Soupeři reagují emotikony na velké banky, smůlu i all-iny a občas po sobě něco hodí. Než něco napíšou, vidíš, že píšou.',
      'Stovky nových hlášek a nová témata: tvoje velké výhry, šťastné rivery, kradení blindů, složené bomby i dlouhé noci.',
      'Házej pivo, pizzu, růže nebo rajčata a posílej víc emotikonů. Lidé ti odpoví.',
      'Při all-inu se stůl rozsvítí a na těsný river si počkáš. Největší výhry slaví konfety.',
      'Tiché zvuky místnosti podle zvoleného vzhledu. V nastavení je můžeš vypnout.',
      '6 nových vzhledů, 6 nových líců a 11 nových rubů karet.'
    ] }
  },
  {
    version: '3.5.0', date: '2026-12-27', title: 'Cards face down',
    changes: [
      'Board cards still to come now lie face down, showing the back you picked, and turn over when dealt.',
      'With stacks shown in big blinds, amounts are now whole numbers: 37 BB, not 37.1. Only the small blind stays 0.5.'
    ],
    cs: { title: 'Karty rubem nahoru', changes: [
      'Karty, které na stůl teprve přijdou, teď leží rubem nahoru, takže je vidět tvůj vybraný rub, a při rozdání se otočí.',
      'Když zobrazuješ stacky ve velkých blindech, částky jsou teď celá čísla: 37 BB, ne 37,1. Jen malý blind zůstává 0,5.'
    ] }
  },
  {
    version: '3.4.0', date: '2026-12-27', title: 'New decks',
    changes: [
      '8 new card faces, from big, easy-to-read numbers to traditional, vintage and neon.',
      '12 new card backs. You see them on your opponents\' cards, or keep the one that matches your theme.',
      'Faces, backs and suit colours are now together in Settings under Cards, with a preview.'
    ],
    cs: { title: 'Nové karty', changes: [
      '8 nových vzhledů karet, od velkých a dobře čitelných čísel po tradiční, starožitné a neonové.',
      '12 nových rubů. Uvidíš je na kartách soupeřů, nebo si nech ten, který ladí se vzhledem.',
      'Líc, rub i barvy karet najdeš pohromadě v nastavení v části Karty, i s náhledem.'
    ] }
  },
  {
    version: '3.3.0', date: '2026-12-27', title: 'Everyone on the clock',
    changes: [
      'Opponents now play against the same 20-second clock as you, so it no longer gives away when they will act.',
      'On big, close decisions they sometimes think for a long time, and can dip into a time bank of their own. Others may get impatient in the chat.'
    ],
    cs: { title: 'Čas běží všem', changes: [
      'Soupeři teď hrají na stejných 20 sekund jako ty, takže časomíra už neprozradí, kdy zahrají.',
      'U velkých a těsných rozhodnutí někdy přemýšlejí opravdu dlouho a mohou sáhnout i do vlastní časové rezervy. Ostatní pak v chatu ztrácejí trpělivost.'
    ] }
  },
  {
    version: '3.2.1', date: '2026-12-27', title: 'New app icon',
    changes: ['A new icon for your home screen: the spade puts on a detective hat.'],
    cs: { title: 'Nová ikona', changes: ['Nová ikona na plochu telefonu: pik si nasadil detektivní klobouk.'] }
  },
  {
    version: '3.2.0', date: '2026-12-27', title: 'Hand strength bar',
    changes: ['A bar under your cards shows how high your hand ranks, from high card to royal flush. Its colours follow the theme, and you can turn it off in Settings.'],
    cs: { title: 'Síla kombinace', changes: ['Ukazatel pod tvými kartami ukazuje, jak silnou máš kombinaci, od vysoké karty po královskou postupku. Barvy má podle vzhledu a vypneš ho v nastavení.'] }
  },
  {
    version: '3.1.0', date: '2026-12-27', title: '800 regulars',
    changes: [
      '12 new playing styles, 30 in all. Look out for blind thieves, check-raisers, set miners and people who bomb the river.',
      '6 new temperaments, 10 in all: chill, joker, nervous, superstitious, polite and dramatic. They chat differently and cope differently with losing.',
      'Exactly 800 regulars, and every combination of style and temperament exists somewhere.',
      "Everyone's style and temperament is now fixed for good, so your notes stay true. Some people changed style this once."
    ],
    cs: { title: '800 štamgastů', changes: [
      '12 nových stylů hry, celkem 30. Pozor na zloděje blindů, check-raisery, lovce trojic a bombardéry na riveru.',
      '6 nových povah, celkem 10: pohodáři, vtipálci, nerváci, pověrčiví, zdvořilí a dramatičtí. Jinak si píšou a jinak snášejí prohry.',
      'Přesně 800 štamgastů a každá kombinace stylu a povahy mezi nimi někde je.',
      'Styl i povaha každého hráče jsou teď napevno, takže tvoje poznámky budou platit. Někteří hráči teď naposledy změnili styl.'
    ] }
  },
  {
    version: '3.0.0', date: '2026-12-27', title: 'One save, two languages',
    changes: [
      'The game is now in English and Czech. Switch with the button at the top of the main menu.',
      'No more accounts. Your game saves itself on this device, in one slot that is always overwritten.',
      'Move your save to another device as a file or a code, including your seat at the table.',
      'Over 600 regulars from 30 countries. In Czech, Czechs and Slovaks chat with you in Czech, and everyone else in English.',
      'Weekly ranking: see how your cash results compare with everyone else.',
      'The main menu shows what is happening at other tables, and people you get on with invite you to theirs.',
      'Opponents notice when you fold too much or have just lost a big pot, get sloppy late at night, and give themselves away with their timing.'
    ],
    cs: { title: 'Jedna uložená hra, dva jazyky', changes: [
      'Hra je teď česky i anglicky. Přepneš ji tlačítkem nahoře v hlavní nabídce.',
      'Žádné účty. Hra se ukládá sama v tomto zařízení na jedno místo, které se vždy přepíše.',
      'Uloženou hru přeneseš do jiného zařízení jako soubor nebo kód, i s místem u stolu.',
      'Přes 600 štamgastů ze 30 zemí. V češtině si s tebou Češi a Slováci píšou česky, ostatní anglicky.',
      'Týdenní žebříček: porovnej své výsledky v cash hrách s ostatními.',
      'Hlavní nabídka ukazuje, co se děje u jiných stolů, a kdo s tebou vychází, pozve tě k tomu svému.',
      'Soupeři si všimnou, že moc skládáš nebo že máš po velké prohře, při dlouhém hraní dělají chyby a prozrazují se tím, jak rychle hrají.'
    ] }
  },
  {
    version: '2.2.0', date: '2026-12-27', title: 'The regulars',
    changes: [
      'Opponents now think about what you could be holding, plan bluffs over several streets, and make human mistakes.',
      'Every opponent is a regular with their own style, temper, playing hours and way of typing. They remember you.',
      'Pick a live table: see who is sitting there, how wild it plays and the average pot.',
      'Players: see who you know, who is online, how you do against them, and join their table.',
      'Table chat you can type in. People answer, joke, complain and hold grudges.',
      'Players arrive, leave, step away and rebuy, and close decisions take them longer.'
    ],
    cs: { title: 'Štamgasti', changes: [
      'Soupeři přemýšlejí, co můžeš mít v ruce, plánují blafy na několik kol a dělají lidské chyby.',
      'Každý soupeř má svůj styl, povahu, hrací dobu a způsob psaní. A pamatuje si tě.',
      'Vyber si živý stůl: uvidíš, kdo u něj sedí, jak divoce se hraje a jaký je průměrný bank.',
      'Hráči: koho znáš, kdo je online, jak si proti nim vedeš, a přisednutí k jejich stolu.',
      'Chat u stolu, do kterého můžeš psát. Lidé odpovídají, vtipkují a stěžují si.',
      'Hráči přicházejí, odcházejí, odskočí si a dokupují. Nad těžkým rozhodnutím přemýšlejí déle.'
    ] }
  },
  {
    version: '2.1.0', date: '2026-12-27', title: 'Version log',
    changes: [
      'The main menu shows which version you are playing. Tap it to see what changed.'
    ],
    cs: { title: 'Přehled verzí', changes: ['Hlavní nabídka ukazuje verzi hry. Klepnutím zjistíš, co se změnilo.'] }
  },
  {
    version: '2.0.0', date: '2026-12-27', title: 'The remake',
    changes: [
      'Rebuilt from scratch for phones, with a new lobby, table and bet slider.',
      'Accounts with a nickname and password.',
      'Play offline. Your progress syncs when you reconnect.',
      'Leave for the lobby, or close the app, and your seat and hand are kept.',
      'Fixed: uncalled bets no longer count as winnings.',
      'Fixed: a short all-in no longer lets everyone raise again.',
      'Fixed: the setting for mucking losing hands now works.',
      'Removed the made-up player counts, matchmaking and disconnects.'
    ],
    cs: { title: 'Nová hra', changes: [
      'Celá hra přepsaná pro telefony, s novou nabídkou, stolem a posuvníkem sázek.',
      'Účty s přezdívkou a heslem.',
      'Hraní bez připojení. Postup se sladí, až budeš online.',
      'Můžeš odejít do nabídky nebo hru zavřít a místo i rozehraný hand ti zůstanou.',
      'Opraveno: nedorovnané sázky se už nepočítají jako výhra.',
      'Opraveno: malý all-in už nedovolí všem znovu navyšovat.',
      'Opraveno: funguje nastavení pro zahazování prohraných karet.',
      'Odstraněny vymyšlené počty hráčů, vyhledávání soupeřů a odpojení.'
    ] }
  },
  {
    version: '1.0.0', title: 'The original',
    changes: ['Cash games and tournaments against bots, six themes, stats and player notes.'],
    cs: { title: 'Původní hra', changes: ['Cash hry a turnaje proti botům, šest vzhledů, statistiky a poznámky k hráčům.'] }
  }
];

export const VERSION = CHANGELOG[0].version;
