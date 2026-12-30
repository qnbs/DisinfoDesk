import { Theory, Category, CategoryEn, DangerLevel, DangerLevelEn } from '../types';

export const HISTORICAL_THEORIES_DE: Theory[] = [
  {
    id: 't4',
    title: 'Mondlandung Fake',
    shortDescription: 'Bill Kaysings „We Never Went to the Moon“ (1974) begründete den Mythos: Studio-Inszenierung durch Stanley Kubrick für den Kalten-Krieg-Prestigesieg. „Beweise“: wehende Flagge (Torsionspendel), fehlende Sterne (Belichtungszeit), identische Hügel (begrenzte Mondtopografie). 382 kg Mondgestein, Laserreflektoren und unabhängige Sowjet-Bestätigung widerlegen. Trotzdem persistent: 6% der Amerikaner glauben es (Gallup 2019).',
    category: Category.HISTORICAL,
    dangerLevel: DangerLevel.LOW,
    originYear: '1974',
    tags: ['NASA', 'Kalter Krieg', 'Filmstudio', 'Stanley Kubrick', 'Bill Kaysing', 'Apollo 11', 'Mondgestein', 'Van-Allen-Gürtel'],
    relatedIds: ['t16', 'm7']
  },
  {
    id: 't16',
    title: 'JFK Attentat',
    shortDescription: 'Am 22. November 1963 wurde US-Präsident John F. Kennedy in Dallas erschossen. Zwei amtliche Untersuchungen kamen zu dem Schluss, dass Lee Harvey Oswald aus dem sechsten Stock des Texas School Book Depository schoss. Die Warren-Kommission fand 1964 keine Belege für eine Verschwörung; der Sonderausschuss des Repräsentantenhauses hielt 1979 wegen akustischer Gutachten eine Verschwörung für wahrscheinlich, schloss aber eine Beteiligung von CIA, FBI, Secret Service, Sowjetunion oder Kuba aus. Ein Gremium der National Academy of Sciences widersprach 1982 der Akustikanalyse. Über Jahrzehnte zurückgehaltene Akten wurden erst ab dem JFK Records Act von 1992 schrittweise freigegeben.',
    category: Category.HISTORICAL,
    dangerLevel: DangerLevel.MEDIUM,
    entryType: 'open_question',
    originYear: '1963',
    tags: ['CIA', 'Deep State', 'Kalter Krieg', 'Grassy Knoll', 'Warren Commission', 'Zapruder', 'Magic Bullet', 'Oliver Stone'],
    relatedIds: ['t5', 't7', 't18', 't79', 'm6']
  },
  {
    id: 't24',
    title: 'Titanic-Versicherungsbetrug',
    shortDescription: 'Behauptung, 1912 sei nicht die Titanic gesunken, sondern ihr beschädigtes Schwesterschiff Olympic, um eine Versicherung zu betrügen. Bekannt machte sie ein Buch von 1996. Wahr ist, dass die Olympic 1911 mit dem Kriegsschiff Hawke zusammenstieß und der Eigner J. P. Morgan seine Reise absagte. Am Wrack ist jedoch die Baunummer 401 der Titanic zu sehen; die Olympic trug die 400 und fuhr noch jahrelang weiter. Die Versicherung deckte nicht einmal den Schaden.',
    category: Category.HISTORICAL,
    dangerLevel: DangerLevel.LOW,
    originYear: '1912/1990er',
    tags: ['Schifffahrt', 'Betrug', 'JP Morgan', 'Unglück', 'Olympic', 'White Star Line', 'Robin Gardiner', 'Versicherung'],
    relatedIds: ['t16']
  },
  {
    id: 't26',
    title: 'Erfundene Zeit (Phantomzeit)',
    shortDescription: 'These des Deutschen Heribert Illig, 297 Jahre des frühen Mittelalters seien erfunden und Karl der Große habe nie gelebt. Er stützt sich auf zehn Tage, die bei der Kalenderreform von 1582 übersprungen wurden; nach seiner Rechnung hätten es dreizehn sein müssen. Die Reform bezog sich aber auf das Konzil von Nicäa im Jahr 325, und dann stimmen die zehn Tage. Auch Baumringe, überlieferte Sonnenfinsternisse und Aufzeichnungen anderer Kulturen widersprechen der These.',
    category: Category.HISTORICAL,
    dangerLevel: DangerLevel.LOW,
    originYear: '1996 (Illig)',
    tags: ['Geschichte', 'Kalender', 'Mittelalter', 'Zeit', 'Heribert Illig', 'Karl der Große', 'Dendrochronologie', 'Gregorianische Reform'],
    relatedIds: ['t11', 't49']
  },
  {
    id: 't34',
    title: 'Die Freimaurer',
    shortDescription: 'Operative Steinmetz-Zünfte → spekulative Logen (1717, Grand Lodge of England). Tatsächlich: Aufklärungs-Netzwerk mit Ritual-Theater (Hiram-Legende, 33 Grade). Prominente Mitglieder (Washington, Mozart, Göthe) nähren Elite-Narrativ. Dollar-Pyramide („Annuit Coeptis“) und Washington D.C.-Stadtplan als angeblicher Freimaurer-Bauplan. Real: Philantropie-Clubs mit abnehmendem Einfluss.',
    category: Category.HISTORICAL,
    dangerLevel: DangerLevel.LOW,
    originYear: '1717',
    tags: ['Geheimbund', 'Architektur', 'Rituale', 'Geschichte', 'Grand Lodge', 'Hiram Abiff', 'Dollar-Pyramide', 'Washington D.C.'],
    relatedIds: ['t5', 't35', 't25', 't45', 't54']
  },
  {
    id: 't36',
    title: 'Die Jesuiten-Verschwörung',
    shortDescription: 'Societas Jesu (1540, Ignatius von Loyola): Mächtigster katholischer Orden wird als päpstlicher Geheimdienst gedeutet. „Schwarzer Papst“ (Generaloberer) als angeblicher Schattenherrscher über den Vatikan. Historisch: Jesuiten leiteten Gegenreformation, unterwanderten Monarchien (Confessores), wurden 1773–1814 selbst verboten. 2013–2025 war Papst Franziskus der erste Jesuiten-Papst — was das Narrativ neu belebte.',
    category: Category.HISTORICAL,
    dangerLevel: DangerLevel.LOW,
    originYear: '16. Jh',
    tags: ['Religion', 'Kirche', 'Vatikan', 'Macht', 'Schwarzer Papst', 'Ignatius von Loyola', 'Gegenreformation', 'Papst Franziskus'],
    relatedIds: ['t34', 't5', 'm18']
  },
  {
    id: 't45',
    title: 'Skull & Bones',
    shortDescription: 'Studentenverbindung „Orden 322“ (Yale, 1832, gegründet von William Huntington Russell). 15 Neuzugänge pro Jahr, lebenslange Mitgliedschaft. Alumni: George H.W. Bush, George W. Bush, John Kerry (2004er Präsidentschaftswahl = Bones vs. Bones). „Tomb“-Hauptquartier auf dem Campus. Tatsächlich: Elite-Nepotismus-Netzwerk — verschworen weniger als privilegiert. Transparenter als behauptet (IRS-Steuerdaten öffentlich).',
    category: Category.HISTORICAL,
    dangerLevel: DangerLevel.LOW,
    originYear: '1832',
    tags: ['Geheimbund', 'Yale', 'Elite', 'Politik', 'Orden 322', 'Bush-Familie', 'John Kerry', 'The Tomb'],
    relatedIds: ['t34', 't35', 't16']
  },
  {
    id: 't49',
    title: 'Tartaria (Mudflood)',
    shortDescription: 'Behauptung, ein hoch entwickeltes Weltreich namens Tartaria sei durch eine Schlammflut untergegangen und aus der Geschichte getilgt worden. Als Belege gelten prächtige alte Gebäude und Fenster im Untergeschoss. Einen Kern gibt es: Als „Tartarei“ bezeichneten Europäer früher große Teile Nord- und Zentralasiens. Ein Weltreich war das nicht. Bauherren und Baugeschichte der genannten Gebäude sind meist gut dokumentiert. Videos dazu verbreiten sich seit 2016.',
    category: Category.HISTORICAL,
    dangerLevel: DangerLevel.LOW,
    originYear: '2016 (Revival)',
    tags: ['Architektur', 'Revisionismus', 'Geschichte', 'Internet', 'Freie Energie', 'TikTok', 'Alte Karten', 'Star Forts'],
    relatedIds: ['t26', 't11', 't69']
  },
  {
    id: 't53',
    title: 'Karte des Piri Reis',
    shortDescription: 'Echte Weltkarte des osmanischen Seefahrers Piri Reis von 1513, von der ein Teil erhalten ist. Er nutzte ältere Karten, darunter eine von Kolumbus. Charles Hapgood deutete die Küste am unteren Rand als eisfreie Antarktis und schloss auf eine vergessene Hochkultur. Einfachere Erklärungen genügen: Ein Südland zeichneten viele Karten nur aus Vermutung, oder die Küste Südamerikas wurde zur Seite gebogen. Offen bleibt, welche weiteren Vorlagen es gab.',
    category: Category.HISTORICAL,
    dangerLevel: DangerLevel.LOW,
    originYear: '1513',
    tags: ['Kartografie', 'Antarktis', 'OOPART', 'Geschichte', 'Piri Reis', 'Charles Hapgood', 'Osmanisches Reich', 'Verlorene Zivilisation'],
    relatedIds: ['t11', 't56', 't19']
  },
  {
    id: 't54',
    title: 'Die Tempelritter',
    shortDescription: 'Pauperes commilitones Christi (1119–1312): Militärischer Mönchsorden, der zum ersten multinationalen Bankhaus wurde. Freitag der 13. (1307): Philipp IV. vernichtete den Orden, um Schulden zu tilgen. Legendenbildung: Heiliger Gral, Bundeslade, Baphomet-Kult, Überleben in Schottland (Rosslyn Chapel), Freimaurerei als Nachfolge. Dan Browns Milliardenfranchise profitierte direkt.',
    category: Category.HISTORICAL,
    dangerLevel: DangerLevel.LOW,
    originYear: '1312',
    tags: ['Geheimbund', 'Religion', 'Mittelalter', 'Schatz', 'Heiliger Gral', 'Baphomet', 'Rosslyn Chapel', 'Freitag der 13.'],
    relatedIds: ['t34', 't35', 't11', 'm17']
  },
  {
    id: 't60',
    title: 'Shakespeare-Autorschaft',
    shortDescription: 'Vermutung, die Werke William Shakespeares aus Stratford habe jemand anderes geschrieben, etwa Francis Bacon, Edward de Vere oder Christopher Marlowe. Bekannt wurde sie durch Delia Bacon im 19. Jahrhundert. Titelblätter und Nachrufe seiner Zeit nennen ihn als Verfasser; für die Forschung ist die Frage daher geklärt. Wirklich umstritten ist etwas anderes: an welchen Stücken Kollegen mitschrieben. Gemeinsames Schreiben war im Theater damals üblich.',
    category: Category.HISTORICAL,
    dangerLevel: DangerLevel.LOW,
    originYear: '19. Jh',
    tags: ['Literatur', 'Bacon', 'Geschichte', 'Code', 'Edward de Vere', 'Christopher Marlowe', 'Anti-Stratfordianismus', 'Delia Bacon'],
    relatedIds: ['t34']
  },
  {
    id: 't67',
    title: 'Lost Cosmonauts',
    shortDescription: 'Behauptung, vor oder nach Juri Gagarin seien Menschen aus der Sowjetunion im All gestorben und verschwiegen worden. Sie stützt sich auf Funkaufnahmen der Brüder Judica-Cordiglia aus Turin. In der bekanntesten, angeblich der Hilferuf einer Frau, kommt laut einer neuen Übersetzung Raumfahrt gar nicht vor. Große Funkstationen im Westen meldeten nichts Vergleichbares. Die Brüder müssen nicht betrogen haben; sie können sich auch geirrt haben.',
    category: Category.HISTORICAL,
    dangerLevel: DangerLevel.LOW,
    originYear: '1960er',
    tags: ['Raumfahrt', 'Sowjetunion', 'Kalter Krieg', 'Funk', 'Judica-Cordiglia', 'Gagarin', 'Turin'],
    relatedIds: ['t4', 't13']
  },
  {
    id: 't71',
    title: 'Pearl Harbor Vorwissen',
    shortDescription: 'Behauptung, US-Präsident Roosevelt habe vom japanischen Angriff auf Pearl Harbor am 7. Dezember 1941 gewusst und ihn zugelassen, um in den Krieg einzutreten. Robert Stinnett berief sich auf entzifferte Funksprüche und ein Memo von 1940. Den diplomatischen Code Japans lasen die USA tatsächlich, vom Hauptcode der Marine nach Akten der Marine aber nur Bruchstücke. Die japanischen Kommandeure und Funker sagten einhellig aus, dass die Angriffsflotte nicht funkte; ein amerikanischer Funker widersprach später. Warnzeichen gab es, etwa auf dem Radar; sie wurden falsch gedeutet.',
    category: Category.HISTORICAL,
    dangerLevel: DangerLevel.MEDIUM,
    originYear: '1941',
    tags: ['Krieg', 'False Flag', 'USA', 'Militär', 'McCollum-Memo', 'MAGIC', 'Robert Stinnett', 'Isolationismus'],
    relatedIds: ['t18', 't16']
  },
  {
    id: 't79',
    title: 'Projekt MKUltra',
    shortDescription: 'Dokumentiertes Geheimprogramm der CIA von 1953 bis in die 1960er Jahre zur Erforschung chemischer, biologischer und psychologischer Mittel der Verhaltensbeeinflussung. In rund 149 Teilprojekten an mindestens 80 Einrichtungen wurden unter anderem LSD und andere Substanzen auch ahnungslosen Menschen verabreicht; mindestens zwei Menschen starben infolge von Versuchen. 1973 ließ CIA-Direktor Richard Helms die meisten Originalakten vernichten. Spätere Untersuchungen im US-Kongress und ein Urteil des Supreme Court machten den Kern öffentlich, während Popkultur-Mythen über perfekt ferngesteuerte Attentäter nicht belegt sind.',
    category: Category.HISTORICAL,
    entryType: 'documented_case',
    originYear: '1953',
    tags: ['MK-Ultra', 'MKUltra', 'CIA', 'LSD', 'Kalter Krieg', 'Menschenversuche', 'Sidney Gottlieb', 'Frank Olson'],
    relatedIds: ['t15', 't16']
  }
];

export const HISTORICAL_THEORIES_EN: Theory[] = [
  {
    id: 't4',
    title: 'Moon Landing Fake',
    shortDescription: 'Bill Kaysing\'s "We Never Went to the Moon" (1974) founded the myth: studio staging by Stanley Kubrick for Cold War prestige. "Evidence": waving flag (torsion pendulum), missing stars (exposure time), identical hills (limited lunar topography). 382 kg of moon rocks, laser reflectors, and independent Soviet confirmation refute it. Still persistent: 6% of Americans believe it (Gallup 2019).',
    category: CategoryEn.HISTORICAL,
    dangerLevel: DangerLevelEn.LOW,
    originYear: '1974',
    tags: ['NASA', 'Cold War', 'Studio', 'Stanley Kubrick', 'Bill Kaysing', 'Apollo 11', 'Moon Rocks', 'Van Allen Belt'],
    relatedIds: ['t16', 'm7']
  },
  {
    id: 't16',
    title: 'JFK Assassination',
    shortDescription: 'On 22 November 1963, U.S. President John F. Kennedy was shot dead in Dallas. Two official inquiries concluded that Lee Harvey Oswald fired from the sixth floor of the Texas School Book Depository. In 1964, the Warren Commission found no evidence of a conspiracy; in 1979, the House Select Committee on Assassinations judged a conspiracy probable on the basis of acoustical analysis while ruling out institutional involvement by the CIA, FBI, Secret Service, Soviet Union, or Cuba. A 1982 National Academy of Sciences panel challenged that acoustical timing. Records withheld for decades were gradually released following the 1992 JFK Records Act.',
    category: CategoryEn.HISTORICAL,
    dangerLevel: DangerLevelEn.MEDIUM,
    entryType: 'open_question',
    originYear: '1963',
    tags: ['CIA', 'Deep State', 'Cold War', 'Grassy Knoll', 'Warren Commission', 'Zapruder', 'Magic Bullet', 'Oliver Stone'],
    relatedIds: ['t5', 't7', 't18', 't79', 'm6']
  },
  {
    id: 't24',
    title: 'Titanic Switch',
    shortDescription: 'Claim that it was not the Titanic that sank in 1912 but its damaged sister ship Olympic, in order to defraud an insurer. A book from 1996 made it known. It is true that the Olympic collided with the warship Hawke in 1911 and that the owner J. P. Morgan canceled his trip. The wreck, however, shows the yard number 401 of the Titanic; the Olympic bore 400 and sailed on for years. The insurance did not even cover the loss.',
    category: CategoryEn.HISTORICAL,
    dangerLevel: DangerLevelEn.LOW,
    originYear: '1912/1990s',
    tags: ['Maritime', 'Fraud', 'JP Morgan', 'Disaster', 'Olympic', 'White Star Line', 'Robin Gardiner', 'Insurance'],
    relatedIds: ['t16']
  },
  {
    id: 't26',
    title: 'Phantom Time Hypothesis',
    shortDescription: 'Thesis by the German author Heribert Illig that 297 years of the early Middle Ages were invented and that Charlemagne never lived. It rests on the ten days skipped in the calendar reform of 1582; by his calculation it should have been thirteen. The reform, however, referred to the Council of Nicaea in 325, and then ten days are correct. Tree rings, recorded solar eclipses, and the records of other cultures also contradict the thesis.',
    category: CategoryEn.HISTORICAL,
    dangerLevel: DangerLevelEn.LOW,
    originYear: '1996 (Illig)',
    tags: ['History', 'Calendar', 'Middle Ages', 'Time', 'Heribert Illig', 'Charlemagne', 'Dendrochronology', 'Gregorian Reform'],
    relatedIds: ['t11', 't49']
  },
  {
    id: 't34',
    title: 'The Freemasons',
    shortDescription: 'Operative stonemason guilds → speculative lodges (1717, Grand Lodge of England). Actually: Enlightenment network with ritual theater (Hiram legend, 33 degrees). Prominent members (Washington, Mozart, Goethe) nourish elite narrative. Dollar pyramid ("Annuit Coeptis") and Washington D.C. city plan as alleged Masonic blueprint. Reality: philanthropy clubs with declining influence.',
    category: CategoryEn.HISTORICAL,
    dangerLevel: DangerLevelEn.LOW,
    originYear: '1717',
    tags: ['Secret Society', 'Architecture', 'Rituals', 'History', 'Grand Lodge', 'Hiram Abiff', 'Dollar Pyramid', 'Washington D.C.'],
    relatedIds: ['t5', 't35', 't25', 't45', 't54']
  },
  {
    id: 't36',
    title: 'The Jesuit Conspiracy',
    shortDescription: 'Societas Jesu (1540, Ignatius of Loyola): Most powerful Catholic order interpreted as papal intelligence service. "Black Pope" (Superior General) as alleged shadow ruler over the Vatican. Historically: Jesuits led Counter-Reformation, infiltrated monarchies (confessors), were themselves banned 1773–1814. From 2013 to 2025, Pope Francis was the first Jesuit pope — renewing the narrative.',
    category: CategoryEn.HISTORICAL,
    dangerLevel: DangerLevelEn.LOW,
    originYear: '16th C',
    tags: ['Religion', 'Church', 'Vatican', 'Power', 'Black Pope', 'Ignatius of Loyola', 'Counter-Reformation', 'Pope Francis'],
    relatedIds: ['t34', 't5', 'm18']
  },
  {
    id: 't45',
    title: 'Skull & Bones',
    shortDescription: 'Student society "Order 322" (Yale, 1832, founded by William Huntington Russell). 15 new members per year, lifelong membership. Alumni: George H.W. Bush, George W. Bush, John Kerry (2004 presidential race = Bones vs. Bones). "Tomb" headquarters on campus. Actually: elite nepotism network — less conspired than privileged. More transparent than claimed (IRS tax data public).',
    category: CategoryEn.HISTORICAL,
    dangerLevel: DangerLevelEn.LOW,
    originYear: '1832',
    tags: ['Secret Society', 'Yale', 'Elite', 'Politics', 'Order 322', 'Bush Family', 'John Kerry', 'The Tomb'],
    relatedIds: ['t34', 't35', 't16']
  },
  {
    id: 't49',
    title: 'Tartaria (Mudflood)',
    shortDescription: 'Claim that a highly developed world empire called Tartaria perished in a mud flood and was erased from history. Magnificent old buildings and basement windows are cited as evidence. There is a core of truth: Europeans once called large parts of northern and central Asia “Tartary.” It was not a world empire. The builders and history of the buildings in question are usually well documented. Videos about it have spread since 2016.',
    category: CategoryEn.HISTORICAL,
    dangerLevel: DangerLevelEn.LOW,
    originYear: '2016 (Revival)',
    tags: ['Architecture', 'Revisionism', 'History', 'Internet', 'Free Energy', 'TikTok', 'Old Maps', 'Star Forts'],
    relatedIds: ['t26', 't11', 't69']
  },
  {
    id: 't53',
    title: 'Piri Reis Map',
    shortDescription: 'Genuine world map by the Ottoman navigator Piri Reis from 1513, of which a part survives. He used older maps, among them one by Columbus. Charles Hapgood interpreted the coast at the lower edge as an ice-free Antarctica and inferred a forgotten advanced civilization. Simpler explanations suffice: many maps showed a southern land by conjecture alone, or the coast of South America was bent sideways. Which other models he used remains open.',
    category: CategoryEn.HISTORICAL,
    dangerLevel: DangerLevelEn.LOW,
    originYear: '1513',
    tags: ['Cartography', 'Antarctica', 'OOPART', 'History', 'Piri Reis', 'Charles Hapgood', 'Ottoman Empire', 'Lost Civilization'],
    relatedIds: ['t11', 't56', 't19']
  },
  {
    id: 't54',
    title: 'Knights Templar',
    shortDescription: 'Pauperes commilitones Christi (1119–1312): Military monastic order that became the first multinational bank. Friday the 13th (1307): Philip IV destroyed the order to cancel debts. Legend-building: Holy Grail, Ark of the Covenant, Baphomet cult, survival in Scotland (Rosslyn Chapel), Freemasonry as succession. Dan Brown\'s billion-dollar franchise profited directly.',
    category: CategoryEn.HISTORICAL,
    dangerLevel: DangerLevelEn.LOW,
    originYear: '1312',
    tags: ['Secret Society', 'Religion', 'Middle Ages', 'Treasure', 'Holy Grail', 'Baphomet', 'Rosslyn Chapel', 'Friday the 13th'],
    relatedIds: ['t34', 't35', 't11', 'm17']
  },
  {
    id: 't60',
    title: 'Shakespeare Authorship',
    shortDescription: 'Conjecture that someone other than William Shakespeare of Stratford wrote his works, such as Francis Bacon, Edward de Vere, or Christopher Marlowe. Delia Bacon made it known in the 19th century. Title pages and tributes of his time name him as the author, so scholars regard the question as settled. What is genuinely disputed is something else: which plays colleagues contributed to. Writing together was common in the theater of the time.',
    category: CategoryEn.HISTORICAL,
    dangerLevel: DangerLevelEn.LOW,
    originYear: '19th C',
    tags: ['Literature', 'Bacon', 'History', 'Code', 'Edward de Vere', 'Christopher Marlowe', 'Anti-Stratfordianism', 'Delia Bacon'],
    relatedIds: ['t34']
  },
  {
    id: 't67',
    title: 'Lost Cosmonauts',
    shortDescription: 'Claim that people from the Soviet Union died in space before or after Yuri Gagarin and that this was concealed. It rests on radio recordings by the Judica-Cordiglia brothers from Turin. The best known, allegedly a woman’s call for help, does not mention spaceflight at all according to a new translation. Large radio stations in the West reported nothing comparable. The brothers need not have cheated; they may simply have been mistaken.',
    category: CategoryEn.HISTORICAL,
    dangerLevel: DangerLevelEn.LOW,
    originYear: '1960s',
    tags: ['Space', 'USSR', 'Cold War', 'Radio', 'Judica-Cordiglia', 'Gagarin', 'Turin'],
    relatedIds: ['t4', 't13']
  },
  {
    id: 't71',
    title: 'Pearl Harbor Advance Knowledge',
    shortDescription: 'Claim that US President Roosevelt knew of the Japanese attack on Pearl Harbor on December 7, 1941, and allowed it in order to enter the war. Robert Stinnett cited deciphered radio messages and a memo from 1940. The United States did read Japan’s diplomatic code, but according to Navy files only fragments of the main naval code. The Japanese commanders and radio operators said unanimously that the strike force did not transmit; one American radio operator later disagreed. There were warning signs, for example on radar; they were misinterpreted.',
    category: CategoryEn.HISTORICAL,
    dangerLevel: DangerLevelEn.MEDIUM,
    originYear: '1941',
    tags: ['War', 'False Flag', 'USA', 'Military', 'McCollum Memo', 'MAGIC', 'Robert Stinnett', 'Isolationism'],
    relatedIds: ['t18', 't16']
  },
  {
    id: 't79',
    title: 'Project MKUltra',
    shortDescription: 'Documented covert CIA program running from 1953 into the 1960s to research chemical, biological, and psychological means of influencing human behavior. Across roughly 149 subprojects at at least 80 institutions, drugs including LSD were surreptitiously administered to unwitting people; at least two people died as a result of experiments. In 1973, CIA Director Richard Helms ordered most original records destroyed. Congressional inquiries and a U.S. Supreme Court ruling documented the core program, whereas pop-culture claims of reliably remote-controlled assassins remain unsupported by the record.',
    category: CategoryEn.HISTORICAL,
    entryType: 'documented_case',
    originYear: '1953',
    tags: ['MK-Ultra', 'MKUltra', 'CIA', 'LSD', 'Cold War', 'Human Experiments', 'Sidney Gottlieb', 'Frank Olson'],
    relatedIds: ['t15', 't16']
  }
];
