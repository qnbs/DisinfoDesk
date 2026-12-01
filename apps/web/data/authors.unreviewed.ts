import type { SeedAuthor } from './authorSeed';

/**
 * Unreviewed profiles of people who are alive, or of whom it is not known. Not imported by the
 * app and not shipped (owner decision D-6, 2026-12-01). How a reviewed profile is recorded and
 * shown again is part of the review process (WP-14, #162); until then nothing here is displayed.
 */
export const UNREVIEWED_AUTHORS: SeedAuthor[] = [
  {
    id: 'a5',
    name: 'David Icke',
    lifespan: '1952–Present',
    nationality: 'British',
    imagePlaceholder: 'DI',
    bioDe: 'Ehemaliger Fußballprofi und Sportreporter, der zur bekanntesten Figur der modernen Verschwörungsszene wurde. Er ist der Urheber der Theorie, dass reptiloide Wesen (die "Archonten") aus einer anderen Dimension die Weltelite unterwandert haben und sich durch menschliche negative Energie ernähren.',
    bioEn: 'Former professional footballer and sports broadcaster who became the most prominent figure in the modern conspiracy scene. He is the originator of the theory that reptilian beings (the "Archons") from another dimension have infiltrated the global elite and feed off human negative energy.',
    focusAreas: ['Reptilians', 'Spirituality', 'NWO', 'Simulation Theory'],
    keyWorks: [
      'The Biggest Secret (1999)',
      'Children of the Matrix (2001)',
      'Human Race Get Off Your Knees (2010)'
    ]
  },
  {
    id: 'a7',
    name: 'G. Edward Griffin',
    lifespan: '1931–Present',
    nationality: 'American',
    imagePlaceholder: 'GG',
    bioDe: 'Filmproduzent und Autor, der sich auf politische und wirtschaftliche Verschwörungen konzentriert. Sein Hauptwerk "The Creature from Jekyll Island" kritisiert die Federal Reserve als privates Bankenkartell, das Inflation erzeugt und Kriege finanziert.',
    bioEn: 'Film producer and author focusing on political and economic conspiracies. His magnum opus "The Creature from Jekyll Island" critiques the Federal Reserve as a private banking cartel that creates inflation and funds wars.',
    focusAreas: ['Federal Reserve', 'Banking', 'Cancer/Health', 'Collectivism'],
    keyWorks: [
      'The Creature from Jekyll Island (1994)',
      'World Without Cancer (1974)'
    ]
  },
  {
    id: 'a8',
    name: 'F. William Engdahl',
    lifespan: '1944–Present',
    nationality: 'American/German',
    imagePlaceholder: 'WE',
    bioDe: 'Ein strategischer Risiko-Berater und Autor, der in Deutschland lebt. Er analysiert Geopolitik aus der Perspektive von Öl-Interessen, Nahrungsmittelkontrolle (Gentechnik) und US-Hegemonie.',
    bioEn: 'A strategic risk consultant and author living in Germany. He analyzes geopolitics from the perspective of oil interests, food control (GMOs), and US hegemony.',
    focusAreas: ['Geopolitics', 'Oil', 'GMOs', 'Color Revolutions'],
    keyWorks: [
      'A Century of War: Anglo-American Oil Politics (1992)',
      'Seeds of Destruction (2007)'
    ]
  },
  {
    id: 'a9',
    name: 'John Coleman',
    lifespan: '1935–Unknown',
    nationality: 'British',
    imagePlaceholder: 'JC',
    bioDe: 'Angeblicher ehemaliger MI6-Offizier. Er popularisierte den Begriff "Komitee der 300" – eine Gruppe, die über den Bilderbergern stehen soll und die Weltgeschicke lenkt. Er kritisierte auch den Einfluss der Beatles und der Rockmusik als soziale Manipulation.',
    bioEn: 'Alleged former MI6 intelligence officer. He popularized the term "Committee of 300" – a group supposedly ranking above the Bilderbergers controlling world affairs. He also criticized the influence of the Beatles and rock music as social engineering.',
    focusAreas: ['Committee of 300', 'Music Industry', 'Social Engineering'],
    keyWorks: [
      'Conspirators\' Hierarchy: The Story of the Committee of 300 (1992)'
    ]
  },
  {
    id: 'a11',
    name: 'Joseph P. Farrell',
    lifespan: '1957–Present',
    nationality: 'American',
    imagePlaceholder: 'JF',
    bioDe: 'Theologe und Forscher, der komplexe Verbindungen zwischen Nazi-Technologie (Die Glocke), alter Physik (Gizeh-Pyramide als Waffe) und moderner Finanzpolitik zieht. Er vertritt die These einer "Breakaway Civilization".',
    bioEn: 'Theologian and researcher drawing complex connections between Nazi technology (The Bell), ancient physics (Giza Pyramid as a weapon), and modern financial politics. He proposes the thesis of a "Breakaway Civilization".',
    focusAreas: ['Nazi Tech', 'Physics', 'Ancient History', 'Finance'],
    keyWorks: [
      'The Giza Death Star (2001)',
      'Reich of the Black Sun (2004)',
      'Babylon\'s Banksters (2010)'
    ]
  },
  {
    id: 'a12',
    name: 'Steve Quayle',
    lifespan: 'Unknown',
    nationality: 'American',
    imagePlaceholder: 'SQ',
    bioDe: 'Radiomoderator und Autor mit Fokus auf biblische Prophetie, Riesen (Nephilim) und Transhumanismus. Er warnt vor genetischer Manipulation und dem Ende der Menschheit durch dämonische Kräfte.',
    bioEn: 'Radio host and author focusing on biblical prophecy, giants (Nephilim), and transhumanism. He warns of genetic manipulation and the end of humanity through demonic forces.',
    focusAreas: ['Giants', 'Biblical Prophecy', 'Bio-Warfare'],
    keyWorks: [
      'Genesis 6 Giants (2002)',
      'Xenogenesis (2014)'
    ]
  },
  {
    id: 'a13',
    name: 'William Bramley',
    lifespan: 'Unknown',
    nationality: 'American',
    imagePlaceholder: 'WB',
    bioDe: 'Autor von "Die Götter von Eden". Er begann eine Studie über die Ursachen von Kriegen und kam zu dem Schluss, dass die Menschheit von einer außerirdischen Spezies ("Custodians") manipuliert wird, um Konflikte zu erzeugen.',
    bioEn: 'Author of "The Gods of Eden". He began a study on the causes of war and concluded that humanity is manipulated by an extraterrestrial species ("Custodians") to generate conflict.',
    focusAreas: ['Aliens', 'War', 'History'],
    keyWorks: [
      'The Gods of Eden (1989)'
    ]
  },
  {
    id: 'a15',
    name: 'Jacques Vallée',
    lifespan: '1939–Present',
    nationality: 'French-American',
    imagePlaceholder: 'JV',
    bioDe: 'Informatiker und Astronom. Einer der respektiertesten Ufologen, der jedoch die "extraterrestrische Hypothese" ablehnt und stattdessen eine "interdimensionale" Erklärung vorschlägt (UFOs als Kontrollsystem des Bewusstseins). Vorbild für den Forscher in "Close Encounters".',
    bioEn: 'Computer scientist and astronomer. One of the most respected ufologists, who rejects the "extraterrestrial hypothesis" in favor of an "interdimensional" explanation (UFOs as a consciousness control system). Inspiration for the researcher in "Close Encounters".',
    focusAreas: ['UFOs', 'Consciousness', 'Folklore'],
    keyWorks: [
      'Passport to Magonia (1969)',
      'Messengers of Deception (1979)'
    ]
  },
  {
    id: 'a18',
    name: 'Erich von Däniken',
    lifespan: '1935–Present',
    nationality: 'Swiss',
    imagePlaceholder: 'EvD',
    bioDe: 'Der Vater der Prä-Astronautik. Er popularisierte die Idee, dass antike Götter in Wirklichkeit Außerirdische waren, die die frühe Menschheit technologisch beeinflussten (Paläo-SETI).',
    bioEn: 'The father of ancient astronaut theory. He popularized the idea that ancient gods were actually extraterrestrials who influenced early humanity technologically (Paleo-SETI).',
    focusAreas: ['Ancient Aliens', 'Archaeology', 'Mythology'],
    keyWorks: [
      'Chariots of the Gods? (1968)',
      'The Gold of the Gods (1972)'
    ]
  },
  {
    id: 'a19',
    name: 'Graham Hancock',
    lifespan: '1950–Present',
    nationality: 'British',
    imagePlaceholder: 'GH',
    bioDe: 'Journalist, der die Existenz einer vergessenen, hochentwickelten Zivilisation postuliert, die vor ca. 12.000 Jahren durch eine Katastrophe unterging. Er verbindet Archäologie mit Bewusstseinsforschung (Ayahuasca).',
    bioEn: 'Journalist who postulates the existence of a forgotten, advanced civilization that was destroyed by a cataclysm approx. 12,000 years ago. He connects archaeology with consciousness research (Ayahuasca).',
    focusAreas: ['Lost Civilizations', 'Ancient Apocalypse', 'Consciousness'],
    keyWorks: [
      'Fingerprints of the Gods (1995)',
      'Supernatural (2005)'
    ]
  },
  {
    id: 'a20',
    name: 'Robert Bauval',
    lifespan: '1948–Present',
    nationality: 'Belgian',
    imagePlaceholder: 'RB',
    bioDe: 'Ingenieur und Ägyptologe, bekannt für die "Orion-Korrelationstheorie". Er behauptet, die Pyramiden von Gizeh seien exakt nach dem Gürtel des Orion ausgerichtet, aber zu einem Zeitpunkt (10.500 v. Chr.), der der offiziellen Datierung widerspricht.',
    bioEn: 'Engineer and Egyptologist known for the "Orion Correlation Theory". He claims the Giza pyramids are aligned exactly with Orion\'s Belt, but at a date (10,500 BC) that contradicts official dating.',
    focusAreas: ['Egyptology', 'Astronomy', 'Giza'],
    keyWorks: [
      'The Orion Mystery (1994)'
    ]
  },
  {
    id: 'a21',
    name: 'Andrew Collins',
    lifespan: '1957–Present',
    nationality: 'British',
    imagePlaceholder: 'AC',
    bioDe: 'Forscher, der sich auf die Ursprünge der Zivilisation und Schamanismus spezialisiert hat. Er schlug vor, dass die "Watcher" oder "Nephilim" eine hybride Elite aus Göbekli Tepe waren (Denisova-Menschen).',
    bioEn: 'Researcher specializing in the origins of civilization and shamanism. He proposed that the "Watchers" or "Nephilim" were a hybrid elite from Göbekli Tepe (Denisovan humans).',
    focusAreas: ['Göbekli Tepe', 'Nephilim', 'Atlantis'],
    keyWorks: [
      'From the Ashes of Angels (1996)',
      'Gobekli Tepe: Genesis of the Gods (2014)'
    ]
  },
  {
    id: 'a22',
    name: 'Giorgio A. Tsoukalos',
    lifespan: '1978–Present',
    nationality: 'Swiss-Greek',
    imagePlaceholder: 'GT',
    bioDe: 'Herausgeber und Fernsehpersönlichkeit ("Ancient Aliens"). Als Schüler von Däniken wurde er durch sein meme-würdiges Aussehen und seine enthusiastische Verteidigung der Prä-Astronautik weltbekannt.',
    bioEn: 'Publisher and TV personality ("Ancient Aliens"). A student of von Däniken, he became world-famous for his meme-worthy appearance and enthusiastic defense of ancient astronaut theory.',
    focusAreas: ['Ancient Aliens', 'TV', 'Pop Culture'],
    keyWorks: [
      'Legendary Times Magazine (Publisher)'
    ]
  },
  {
    id: 'a23',
    name: 'Linda Moulton Howe',
    lifespan: '1942–Present',
    nationality: 'American',
    imagePlaceholder: 'LMH',
    bioDe: 'Investigative Journalistin und Filmemacherin, bekannt für ihre Arbeit über Viehverstümmelungen (Cattle Mutilations) und Umweltfragen. Sie berichtet über Whistleblower und exotische Technologien.',
    bioEn: 'Investigative journalist and filmmaker known for her work on cattle mutilations and environmental issues. She reports on whistleblowers and exotic technologies.',
    focusAreas: ['Cattle Mutilations', 'UFOs', 'Environment'],
    keyWorks: [
      'A Strange Harvest (Documentary, 1980)',
      'Glimpses of Other Realities (1993)'
    ]
  },
  {
    id: 'a24',
    name: 'Hartwig Hausdorf',
    lifespan: '1955–Present',
    nationality: 'German',
    imagePlaceholder: 'HH',
    bioDe: 'Deutscher Reiseveranstalter und Autor, der die "Weißen Pyramiden" in China im Westen bekannt machte. Er konzentriert sich auf Asien und unerklärliche Artefakte.',
    bioEn: 'German tour operator and author who popularized the "White Pyramids" of China in the West. He focuses on Asia and unexplained artifacts.',
    focusAreas: ['China', 'Pyramids', 'Artifacts'],
    keyWorks: [
      'Die Weisse Pyramide (1994)'
    ]
  },
  {
    id: 'a25',
    name: 'Peter Dale Scott',
    lifespan: '1929–Present',
    nationality: 'Canadian',
    imagePlaceholder: 'PDS',
    bioDe: 'Ehemaliger Diplomat und Professor. Er prägte den Begriff "Parapolitik" und "Deep Politics", um kriminelle Netzwerke innerhalb demokratischer Staaten zu beschreiben (JFK, Drogenhandel). Akademisch fundiert.',
    bioEn: 'Former diplomat and professor. He coined the terms "parapolitics" and "deep politics" to describe criminal networks within democratic states (JFK, drug trade). Academically grounded.',
    focusAreas: ['Deep Politics', 'JFK', 'CIA/Drugs'],
    keyWorks: [
      'Deep Politics and the Death of JFK (1993)',
      'American War Machine (2010)'
    ]
  },
  {
    id: 'a26',
    name: 'Thierry Meyssan',
    lifespan: '1957–Present',
    nationality: 'French',
    imagePlaceholder: 'TM',
    bioDe: 'Französischer Journalist und politischer Aktivist. Sein Buch "L\'Effroyable Imposture" (2002) war eines der ersten, das behauptete, kein Flugzeug sei in das Pentagon gestürzt. Er vertritt oft pro-russische/syrische Positionen.',
    bioEn: 'French journalist and political activist. His book "9/11: The Big Lie" (2002) was one of the first to claim no plane hit the Pentagon. He often holds pro-Russian/Syrian positions.',
    focusAreas: ['9/11', 'Geopolitics', 'Middle East'],
    keyWorks: [
      '9/11: The Big Lie (2002)'
    ]
  },
  {
    id: 'a27',
    name: 'Alex Jones',
    lifespan: '1974–Present',
    nationality: 'American',
    imagePlaceholder: 'AJ',
    bioDe: 'Der Gründer von InfoWars ist bekannt für seinen aggressiven Stil und kontroverse Theorien über die "Globalisten", die das Wasser vergiften ("Gay Frogs") und False-Flag-Operationen durchführen.',
    bioEn: 'The founder of InfoWars is known for his aggressive style and controversial theories about "Globalists" poisoning the water ("Gay Frogs") and conducting false flag operations.',
    focusAreas: ['Globalism', 'NWO', 'Health/Supplements', 'Media'],
    keyWorks: ['Endgame (2007)', 'The Obama Deception (2009)']
  },
  {
    id: 'a28',
    name: 'Bob Lazar',
    lifespan: '1959–Present',
    nationality: 'American',
    imagePlaceholder: 'BL',
    bioDe: 'Behauptete 1989, in einer geheimen Anlage (S-4) nahe Area 51 an außerirdischen Raumschiffen gearbeitet zu haben, die mit Element 115 betrieben wurden. Seine Aussagen prägten das moderne UFO-Bild.',
    bioEn: 'Claimed in 1989 to have worked at a secret facility (S-4) near Area 51 on alien spacecraft powered by Element 115. His statements shaped the modern image of UFOs.',
    focusAreas: ['Area 51', 'Element 115', 'Reverse Engineering'],
    keyWorks: ['Dreamland (Autobiography)', 'Joe Rogan Experience #1315']
  },
  {
    id: 'a29',
    name: 'David Paulides',
    lifespan: '1950s–Present',
    nationality: 'American',
    imagePlaceholder: 'DP',
    bioDe: 'Ein ehemaliger Polizist, der mysteriöse Verschwindensfälle in Nationalparks dokumentiert (Missing 411). Er deutet oft paranormale Ursachen an, ohne sich festzulegen.',
    bioEn: 'A former police officer who documents mysterious disappearances in national parks (Missing 411). He often implies paranormal causes without committing to one.',
    focusAreas: ['Missing 411', 'National Parks', 'Cryptozoology'],
    keyWorks: ['Missing 411 Series', 'Missing 411: The Hunted (2019)']
  },
  {
    id: 'a37',
    name: 'Whitley Strieber',
    lifespan: '1945–Present',
    nationality: 'American',
    imagePlaceholder: 'WS',
    bioDe: 'Horror-Autor, der 1987 behauptete, von "Besuchern" (nicht zwingend Aliens) entführt worden zu sein. Sein Buch "Communion" definierte das moderne Bild der "Greys" und brachte das Abduktions-Phänomen in den Mainstream.',
    bioEn: 'Horror author who claimed in 1987 to have been abducted by "Visitors" (not necessarily aliens). His book "Communion" defined the modern image of the "Greys" and brought the abduction phenomenon into the mainstream.',
    focusAreas: ['Abductions', 'The Visitors', 'Consciousness', 'High Strangeness'],
    keyWorks: ['Communion (1987)', 'The Grays (2006)']
  },
  {
    id: 'a38',
    name: 'Fritz Springmeier',
    lifespan: '1955–Present',
    nationality: 'American',
    imagePlaceholder: 'FS',
    bioDe: 'Autor, der sich auf die "Blutlinien der Illuminaten" und Mind-Control-Techniken (Monarch-Programmierung) spezialisiert hat. Er behauptet, satanische Rituale würden zur Erzeugung von gespaltenen Persönlichkeiten genutzt.',
    bioEn: 'Author specializing in the "Bloodlines of the Illuminati" and mind control techniques (Monarch programming). He claims satanic rituals are used to create split personalities.',
    focusAreas: ['Illuminati Bloodlines', 'Mind Control', 'MK-Ultra', 'Satanic Ritual Abuse'],
    keyWorks: ['Bloodlines of the Illuminati (1995)', 'The Illuminati Formula Used to Create an Undetectable Total Mind Controlled Slave (1996)']
  },
  {
    id: 'a40',
    name: 'Edward Snowden',
    lifespan: '1983–Present',
    nationality: 'American-Russian',
    imagePlaceholder: 'ES',
    bioDe: 'Ehemaliger CIA/NSA-Mitarbeiter, der 2013 das Ausmaß der globalen Massenüberwachung (PRISM, XKeyscore) enthüllte. Er lieferte den Beweis, dass viele "Verschwörungstheorien" über staatliche Überwachung wahr waren.',
    bioEn: 'Former CIA/NSA employee who exposed the extent of global mass surveillance (PRISM, XKeyscore) in 2013. He provided proof that many "conspiracy theories" about state surveillance were true.',
    focusAreas: ['Surveillance', 'Privacy', 'Intelligence Agencies', 'Whistleblowing'],
    keyWorks: ['Permanent Record (2019)']
  },
  {
    id: 'a41',
    name: 'Julian Assange',
    lifespan: '1971–Present',
    nationality: 'Australian',
    imagePlaceholder: 'JA',
    bioDe: 'Gründer von WikiLeaks. Durch die Veröffentlichung geheimer Dokumente (Collateral Murder, Podesta-Mails) deckte er Kriegsverbrechen und Korruption auf und wurde zur Zielscheibe globaler Geheimdienste.',
    bioEn: 'Founder of WikiLeaks. By publishing classified documents (Collateral Murder, Podesta Emails), he exposed war crimes and corruption, becoming a target of global intelligence agencies.',
    focusAreas: ['Transparency', 'War Crimes', 'Cryptography', 'Journalism'],
    keyWorks: ['Cypherpunks (2012)', 'WikiLeaks Files']
  },
  {
    id: 'a50',
    name: 'Val Valerian',
    lifespan: 'Unknown',
    nationality: 'American',
    imagePlaceholder: 'VV',
    bioDe: 'Pseudonym eines ehemaligen Militärgeheimdienstlers (John Grace). Autor der "Matrix"-Buchreihe (lange vor dem Film), die technologische Gedankenkontrolle, Aliens und Realitätssimulation detailliert beschrieb.',
    bioEn: 'Pseudonym of a former military intelligence officer (John Grace). Author of the "Matrix" book series (long before the movie), detailing technological mind control, aliens, and reality simulation.',
    focusAreas: ['Matrix', 'Mind Control', 'Greys', 'Consciousness'],
    keyWorks: ['The Matrix I-IV (1988-1990s)']
  },
  {
    id: 'a52',
    name: 'Mark Dice',
    lifespan: '1977–Present',
    nationality: 'American',
    imagePlaceholder: 'MD',
    bioDe: 'Medienkommentator, der Popkultur, Werbung und Elitenarrative mit satirischem Stil kritisiert. Seine Inhalte zirkulieren stark in Online-Ökosystemen der Gegenöffentlichkeit.',
    bioEn: 'Media commentator who critiques pop culture, advertising, and elite narratives with a satirical style. His content circulates widely in alternative online ecosystems.',
    focusAreas: ['Media Critique', 'Pop Culture', 'Elite Narratives'],
    keyWorks: ['The New World Order: Facts & Fiction (2009)', 'The Resistance Manifesto (2019)']
  },
  {
    id: 'a53',
    name: 'James Corbett',
    lifespan: '1979–Present',
    nationality: 'Canadian',
    imagePlaceholder: 'JCb',
    bioDe: 'Unabhängiger Podcaster und Produzent des „Corbett Report“. Er kuratiert geopolitische und medienkritische Narrativcluster mit Fokus auf Quellenarchivierung.',
    bioEn: 'Independent podcaster and producer of “The Corbett Report”. He curates geopolitical and media-critique narrative clusters with strong source archiving focus.',
    focusAreas: ['Geopolitics', 'Media Literacy', 'OSINT Curation'],
    keyWorks: ['The Corbett Report (Series)', 'How Big Oil Conquered the World (Documentary)']
  },
  {
    id: 'a55',
    name: 'Judy Mikovits',
    lifespan: '1958–Present',
    nationality: 'American',
    imagePlaceholder: 'JMv',
    bioDe: 'Biomedizinische Akteurin, deren Aussagen in Pandemie- und Impfdebatten stark polarisierten. Ihre Narrative wurden in vielen Plattform-Fact-Checks als problematisch markiert.',
    bioEn: 'Biomedical figure whose statements became highly polarizing in pandemic and vaccine debates. Her narratives were flagged as problematic across many platform fact-checks.',
    focusAreas: ['Health Claims', 'Pandemic Narratives', 'Vaccine Discourse'],
    keyWorks: ['Plague of Corruption (2020)']
  },
  {
    id: 'a56',
    name: 'Andrew Wakefield',
    lifespan: '1957–Present',
    nationality: 'British',
    imagePlaceholder: 'AW',
    bioDe: 'Ehemaliger Mediziner, zentral in modernen Impf-Fehlinformationsnetzwerken. Sein Fall ist ein Kernbeispiel für wissenschaftsethische Kontroversen und langfristige Narrativwirkung.',
    bioEn: 'Former physician central to modern vaccine misinformation networks. His case is a core example of research ethics controversy and long-term narrative impact.',
    focusAreas: ['Vaccine Narratives', 'Public Health', 'Scientific Controversy'],
    keyWorks: ['Callous Disregard (2010)', 'Vaxxed (2016)']
  },
  {
    id: 'a57',
    name: 'Del Bigtree',
    lifespan: '1970s–Present',
    nationality: 'American',
    imagePlaceholder: 'DB',
    bioDe: 'Produzent und Moderator, der Gesundheitsnarrative über Livestream-Formate verbreitet. Hohe Reichweite über Event- und Campaign-Infrastruktur.',
    bioEn: 'Producer and host who amplifies health narratives via livestream formats. High reach through event and campaign infrastructure.',
    focusAreas: ['Health Media', 'Livestream Activism', 'Campaign Networks'],
    keyWorks: ['The HighWire (Series)', 'Vaxxed (Producer)']
  },
  {
    id: 'a58',
    name: 'Joseph Mercola',
    lifespan: '1954–Present',
    nationality: 'American',
    imagePlaceholder: 'JMe',
    bioDe: 'Unternehmer und Publizist im Health-Wellness-Sektor, häufig in Desinformationsanalysen zu Medizin- und Ernährungsclaims erwähnt.',
    bioEn: 'Entrepreneur and publisher in the health-wellness sector, frequently cited in misinformation analyses around medical and nutrition claims.',
    focusAreas: ['Alternative Health', 'Nutrition Claims', 'Medical Misinformation'],
    keyWorks: ['Mercola.com (Platform)']
  },
  {
    id: 'a59',
    name: 'Mike Adams',
    lifespan: '1967–Present',
    nationality: 'American',
    imagePlaceholder: 'MA',
    bioDe: 'Betreiber eines alternativen Mediennetzwerks mit Fokus auf Krisen-, Gesundheits- und Systemkollaps-Narrative.',
    bioEn: 'Operator of an alternative media network focused on crisis, health, and system-collapse narratives.',
    focusAreas: ['Alternative Media', 'Crisis Narratives', 'Prepper Culture'],
    keyWorks: ['NaturalNews (Platform)']
  },
  {
    id: 'a60',
    name: 'Brigitte Hamann',
    lifespan: '1960s–Present',
    nationality: 'German',
    imagePlaceholder: 'BH',
    bioDe: 'Akteurin in deutschsprachigen Milieus rund um globale Elitenarrative und alternative Finanzdeutungen. Wirksam vor allem über Eventformate.',
    bioEn: 'Figure in German-speaking milieus around global elite narratives and alternative financial framing. Influence is mainly event-driven.',
    focusAreas: ['German Alt-Media', 'Elite Narratives', 'Finance Frames'],
    keyWorks: ['Lecture Circuit Archives']
  },
  {
    id: 'a62',
    name: 'Ken Jebsen',
    lifespan: '1966–Present',
    nationality: 'German',
    imagePlaceholder: 'KJ',
    bioDe: 'Medienakteur mit starkem Fokus auf geopolitische Meta-Erzählungen. Hohe Viralität über Video- und Interviewformate.',
    bioEn: 'Media figure with strong focus on geopolitical meta-narratives. High virality through video and long-form interview formats.',
    focusAreas: ['Geopolitics', 'Longform Interviews', 'Alternative Video Media'],
    keyWorks: ['KenFM / Apolut (Platform Archive)']
  },
  {
    id: 'a63',
    name: 'Daniele Ganser',
    lifespan: '1972–Present',
    nationality: 'Swiss',
    imagePlaceholder: 'DG',
    bioDe: 'Historiker und Referent, bekannt für geopolitische Gegenlesarten und 9/11-bezogene Debatten. Starkes Event-Publikum im DACH-Raum.',
    bioEn: 'Historian and speaker known for geopolitical counter-readings and 9/11-related debate framing. Strong event audience in the DACH region.',
    focusAreas: ['9/11 Debate', 'NATO/Geopolitics', 'Public Lectures'],
    keyWorks: ['NATO’s Secret Armies (2005)', 'Illegale Kriege (2016)']
  },
  {
    id: 'a64',
    name: 'Stefan Lanka',
    lifespan: '1963–Present',
    nationality: 'German',
    imagePlaceholder: 'SL',
    bioDe: 'Akteur in virologiekritischen Netzwerken, häufig zitiert in Debatten über medizinische Grundlagen und Evidenzstandards.',
    bioEn: 'Figure in virology-skeptic networks, frequently cited in debates over medical fundamentals and evidence standards.',
    focusAreas: ['Virology Skepticism', 'Evidence Debate', 'Health Narratives'],
    keyWorks: ['Public Debate Archives']
  },
  {
    id: 'a65',
    name: 'Sherri Tenpenny',
    lifespan: '1950s–Present',
    nationality: 'American',
    imagePlaceholder: 'ST',
    bioDe: 'Ärztliche Akteurin in anti-impfbezogenen Communities, mit starker Event- und Social-Media-Präsenz.',
    bioEn: 'Medical figure in anti-vaccine communities with strong event and social media presence.',
    focusAreas: ['Vaccine Narratives', 'Health Events', 'Social Amplification'],
    keyWorks: ['Public Talks and Webcasts']
  },
  {
    id: 'a66',
    name: 'Stew Peters',
    lifespan: '1980s–Present',
    nationality: 'American',
    imagePlaceholder: 'SP',
    bioDe: 'Host und Multiplikator in digitalen Ökosystemen mit stark polarisierenden Gesundheits- und Politnarrativen.',
    bioEn: 'Host and amplifier in digital ecosystems with highly polarizing health and political narratives.',
    focusAreas: ['Alt-Video Platforms', 'Political Polarization', 'Health Narratives'],
    keyWorks: ['Stew Peters Network (Archive)']
  },
  {
    id: 'a67',
    name: 'Harald Kautz-Vella',
    lifespan: '1970s–Present',
    nationality: 'German',
    imagePlaceholder: 'HKV',
    bioDe: 'Akteur in deutschsprachigen Narrativen zu Geoengineering, Nanotechnologie und Biowaffen-Deutungen.',
    bioEn: 'Figure in German-speaking narratives around geoengineering, nanotechnology, and bioweapon framing.',
    focusAreas: ['Geoengineering', 'Nanotech Narratives', 'Biosecurity Claims'],
    keyWorks: ['Lecture and Interview Archives']
  },
  {
    id: 'a68',
    name: 'Anatoly Fomenko',
    lifespan: '1945–Present',
    nationality: 'Russian',
    imagePlaceholder: 'AF',
    bioDe: 'Mathematiker und Urheber der „Neuen Chronologie“, die große Teile der etablierten Weltgeschichte als Fälschung neu datiert.',
    bioEn: 'Mathematician and author of the “New Chronology”, re-dating large parts of established world history as fabricated.',
    focusAreas: ['Historical Revisionism', 'Chronology Theories', 'Alternative Historiography'],
    keyWorks: ['History: Fiction or Science? (Series)']
  },
  {
    id: 'a69',
    name: 'Annie Jacobsen',
    lifespan: '1967–Present',
    nationality: 'American',
    imagePlaceholder: 'AJa',
    bioDe: 'Journalistin, deren Bücher über geheime Programme (Area 51, DARPA, MKUltra-Kontexte) häufig als Einstieg in Sicherheitsnarrative genutzt werden.',
    bioEn: 'Journalist whose books on classified programs (Area 51, DARPA, MKUltra contexts) are often used as entry points into security narratives.',
    focusAreas: ['Classified Programs', 'Defense History', 'Intelligence Narratives'],
    keyWorks: ['Area 51 (2011)', 'The Pentagon’s Brain (2015)']
  },
  {
    id: 'a70',
    name: 'Laura Knight-Jadczyk',
    lifespan: '1952–Present',
    nationality: 'American',
    imagePlaceholder: 'LKJ',
    bioDe: 'Autorin in esoterisch-politischen Mischmilieus mit narrativen Clustern zu Hyperdimensionen, Geopolitik und Informationskrieg.',
    bioEn: 'Author in esoteric-political hybrid milieus with narrative clusters on hyperdimensions, geopolitics, and information warfare.',
    focusAreas: ['Esoteric Geopolitics', 'Hyperdimensional Narratives', 'Info-Warfare'],
    keyWorks: ['The Wave (Series)', 'Political Ponerology (Promotion)']
  },
];
