import { Theory, Category, CategoryEn, DangerLevel, DangerLevelEn } from '../types';

export const ESOTERIC_THEORIES_DE: Theory[] = [
  {
    id: 't3',
    title: 'Reptiloide',
    shortDescription: 'David Ickes Signaturtheorie (ab 1998): Shapeshifting-Reptilien einer „Draco-Rasse" hätten Elite-Positionen infiltriert. Strukturell baut die Erzählung antisemitische Tropes (verborgene Blutlinien, weltweite Kontrolle) in Science-Fiction-Bildsprache ein; das Vorläufer-Schema der „Protokolle der Weisen von Zion" (1903) ist in der Forschung dokumentiert (Cohn 1967; Barkun, „A Culture of Conspiracy", 2003).',
    category: Category.ESOTERIC,
    dangerLevel: DangerLevel.MEDIUM,
    popularity: 48,
    originYear: '1998',
    tags: ['Aliens', 'Elite', 'David Icke', 'Shapeshifter', 'Draco', 'Blutlinien', 'Windsor', 'Royals'],
    relatedIds: ['t5', 't10', 't13', 't17', 't19', 't40', 't77']
  },
  {
    id: 't10',
    title: 'Hohle Erde',
    shortDescription: 'Hypothese eines hohlen Erdinneren mit Agartha-Zivilisation, innerer Sonne und polaren Eintrittsöffnungen. Wurzeln im 17. Jh. (Edmond Halley, 1692), popularisiert durch John Cleves Symmes (1818) und Nachkriegs-Erzählungen um Admiral Byrd. Seismische Daten zeigen einen festen Eisen-Nickel-Kern (PREM-Erdmodell, Dziewonski/Anderson 1981). Kulturell anhaltend in Verne-Tradition; einzelne Stränge zirkulieren in rechtsesoterischen Strömungen (vgl. Goodrick-Clarke 2002).',
    category: Category.ESOTERIC,
    dangerLevel: DangerLevel.LOW,
    popularity: 34,
    originYear: '17. Jh',
    tags: ['Agartha', 'Pole', 'Expeditionen', 'Edmond Halley', 'Admiral Byrd', 'Symmes Holes', 'Shambhala'],
    relatedIds: ['t1', 't3', 't11', 't39', 't51', 't56']
  },
  {
    id: 't15',
    title: 'Remote Viewing',
    shortDescription: 'CIA/DIA Project Stargate (1975-1995): Psi-Spionage-Programm mit Ingo Swann, Russell Targ. AIR-Review (1995) fand null operativen Nutzen. Legitime Parapsychologie-Forschung, aber kein Nachweis überlichtschneller Information. Kulturell: Netflix-Dokumentationen, RV-Kurse. Harmlose Pseudoskill-Industrie.',
    category: Category.ESOTERIC,
    dangerLevel: DangerLevel.LOW,
    popularity: 60,
    originYear: '1970er',
    tags: ['CIA', 'Psi-Kräfte', 'Spionage', 'Ingo Swann', 'Russell Targ', 'Stargate Project', 'Parapsychologie', 'SRI'],
    relatedIds: ['t13', 't57', 't78', 't22']
  },
  {
    id: 't22',
    title: 'Simulations-Theorie',
    shortDescription: 'Nick Bostroms Trilemma (Philosophical Quarterly, 2003): eine fortgeschrittene Zivilisation würde mit hoher Wahrscheinlichkeit Ahnen-Simulationen ausführen — daher sei eine der drei Annahmen falsch. Populärwissenschaftlich von Elon Musk und im Matrix-Filmkanon übernommen. Bostrom selbst weist auf die epistemische Nichtfalsifizierbarkeit hin. In esoterischer Rezeption häufig mit gnostischen Erlösungsmotiven verbunden.',
    category: Category.ESOTERIC,
    dangerLevel: DangerLevel.LOW,
    popularity: 83,
    originYear: '2003 (Bostrom)',
    tags: ['Matrix', 'Philosophie', 'Technologie', 'KI', 'Nick Bostrom', 'Elon Musk', 'Quantenmechanik', 'Solipsismus'],
    relatedIds: ['t6', 't47', 't57', 't77', 't62']
  },
  {
    id: 't28',
    title: 'Planet Nibiru (Planet X)',
    shortDescription: 'Zecharia Sitchins Sumerologie-Auslegung (ab 1976): ein zwölfter Planet („Nibiru") mit 3.600-Jahre-Orbit als Heimat der Anunnaki. Nancy Lieder (ZetaTalk) sagte für 2003 eine Kollision voraus und verschob diese später auf 2012. Ein zusätzlicher massereicher Körper im inneren Sonnensystem wäre durch Bahnstörungen anderer Planeten messbar (vgl. Brown/Batygin 2016 zur Suche nach Planet Nine). Apokalyptisches Datum wird periodisch neu gesetzt.',
    category: Category.ESOTERIC,
    dangerLevel: DangerLevel.LOW,
    popularity: 58,
    originYear: '1995',
    tags: ['Weltraum', 'Weltuntergang', 'NASA', 'Sumerer', 'Zecharia Sitchin', 'Anunnaki', '2012', 'Nancy Lieder'],
    relatedIds: ['t1', 't12', 't56', 't19', 't51']
  },
  {
    id: 't38',
    title: 'Nordics (Plejader)',
    shortDescription: 'Contactee-Bewegung der 1950er-Jahre um George Adamski und Billy Meier: Berichte über blonde, menschenähnliche Außerirdische, die vor einem nuklearen Krieg warnen. Spätere Channeling-Literatur (Barbara Marciniak) verband das Motiv mit New-Age-Eschatologie. Carl Jung interpretierte UFO-Erscheinungen als kollektive Projektion archetypischer Idealfiguren („Ein moderner Mythus", 1958). Die markierte Phänotypie (blond, blauäugig) ist in der Forschung als Idealisierungsmuster diskutiert worden.',
    category: Category.ESOTERIC,
    dangerLevel: DangerLevel.LOW,
    popularity: 54,
    originYear: '1950er',
    tags: ['Aliens', 'Spiritualität', 'Channeling', 'Kontaktler', 'George Adamski', 'Billy Meier', 'Barbara Marciniak', 'Plejaden'],
    relatedIds: ['t19', 't3', 't78', 't57', 't15']
  },
  {
    id: 't39',
    title: 'Aldebaran & Vril',
    shortDescription: 'Behauptung, eine Vril-Gesellschaft habe im Nationalsozialismus mit Hilfe von Wesen vom Stern Aldebaran Flugscheiben gebaut, und Nationalsozialisten seien auf einen Stützpunkt in Neuschwabenland entkommen. Das Wort Vril stammt aus einem Roman von 1871. Die Gesellschaft erfanden Louis Pauwels und Jacques Bergier 1960 weitgehend frei; die Verbindung mit Aldebaran und Flugscheiben verbreitete ab 1992 die Schrift „Das Vril-Projekt“ aus dem rechtsextremen Untergrund. Einen geheimen Stützpunkt in der Antarktis gab es nicht. Die Erzählung verklärt den Nationalsozialismus und enthält antisemitische Motive.',
    category: Category.ESOTERIC,
    dangerLevel: DangerLevel.EXTREME,
    popularity: 64,
    originYear: '1992 (Vril-Projekt)',
    tags: ['Nazi-Okkultismus', 'UFO', 'Vril', 'Geschichte', 'Thule-Gesellschaft', 'Haunebu', 'Neuschwabenland', 'Die Glocke'],
    relatedIds: ['t10', 't11', 't50', 't38', 't40']
  },
  {
    id: 't40',
    title: 'Draconier (Draco-Allianz)',
    shortDescription: 'Reptiloid-Militarismus-Trope: Alpha-Draconis-Eroberer als kosmische Antagonisten (vs. wohlwollende Nordics/Plejader). Stewart Swerdlow, Alex Collier populär. Manichäische Alien-Soap-Opera mit Exopolitik-Jargon. Psychologisch: Gut-Böse-Projektion im Kosmos. Gefährlich nur durch Othering-Potenzial.',
    category: Category.ESOTERIC,
    dangerLevel: DangerLevel.MEDIUM,
    popularity: 57,
    originYear: '1990er',
    tags: ['Aliens', 'Krieg', 'Reptiloide', 'Exopolitik', 'Alpha Draconis', 'Stewart Swerdlow', 'Alex Collier'],
    relatedIds: ['t3', 't37', 't5', 't39', 't77']
  },
  {
    id: 't57',
    title: 'Akasha Chronik',
    shortDescription: 'Theosophisches Konzept (Helena Blavatsky, Rudolf Steiner): Äther-„Bibliothek“ aller Ereignisse, zugänglich durch Hellsehen. Verbindet indische Akasha-Philosophie mit viktorianischem Spiritismus. Edgar Cayce popularisierte „Readings“. Epistemisch nicht prüfbar, spirituell funktional (Sinnstiftung). Harmlose Esoterik.',
    category: Category.ESOTERIC,
    dangerLevel: DangerLevel.LOW,
    popularity: 66,
    originYear: '19. Jh (Theosophie)',
    tags: ['Spiritualität', 'Gedächtnis', 'Äther', 'Metaphysik', 'Helena Blavatsky', 'Rudolf Steiner', 'Edgar Cayce', 'Theosophie'],
    relatedIds: ['t15', 't22', 't38', 't78']
  },
  {
    id: 't62',
    title: 'CERN Portale',
    shortDescription: 'LHC als interdimensionales Tor-Experiment: Gotthard-Tunnel-Zeremonie (2016) + Shiva-Statue = „Dämon-Beschwörung“. Technisch: Higgs-Boson-Entdeckung, kein Portal-Mechanismus. Verbindet Physik-Analphabetismus mit christlichem Apokalyptismus. Harmlose Anti-Wissenschaft-Paranoia.',
    category: Category.ESOTERIC,
    dangerLevel: DangerLevel.LOW,
    popularity: 67,
    originYear: '2008',
    tags: ['Physik', 'Dimensionen', 'Dämonen', 'Schweiz', 'Higgs-Boson', 'Strangelets', 'Schwarze Löcher', 'Gotthard-Tunnel'],
    relatedIds: ['t22', 't12', 't77']
  },
  {
    id: 't77',
    title: 'Gefängnisplanet (Prison Planet)',
    shortDescription: 'Vorstellung, die Erde sei ein Gefängnis, in dem nichtmenschliche Wesen, die Archonten, Seelen durch Wiedergeburt festhalten und von ihren Gefühlen („Loosh“) zehren; auch das Jenseits gilt als Täuschung. Archonten und ein niederer Schöpfergott stammen aus gnostischen Texten der Spätantike. Der Gedanke, dass Wesen Gefühlsenergie ernten, geht vor allem auf Bücher von Robert Monroe zurück, etwa von 1985; heute verbreitet er sich in esoterischen Online-Foren. Es handelt sich um Glaubensaussagen, die sich nicht überprüfen lassen.',
    category: Category.ESOTERIC,
    dangerLevel: DangerLevel.HIGH,
    popularity: 71,
    originYear: '1985 (Monroe)',
    tags: ['Gnostik', 'Archonten', 'Reinkarnation', 'Matrix', 'Lichttunnel', 'Demiurg', 'Loosh', 'Robert Monroe'],
    relatedIds: ['t22', 't3', 't57', 't40']
  },
  {
    id: 't78',
    title: 'Starseeds',
    shortDescription: 'New-Age-Identitätskonstrukt: Inkarnierte außerirdische Seelen (Plejaden, Sirius, Arcturus) mit Mission, Erd-Schwingung anzuheben. Bietet Sinnstiftung für Entfremdung („Ich gehöre nicht hierher“). Kommerzialisiert durch Coaching/Channeling-Industrie. Harmlose Selbstmystifizierung, finanziell ausbeutbar.',
    category: Category.ESOTERIC,
    dangerLevel: DangerLevel.LOW,
    popularity: 85,
    originYear: '1970er',
    tags: ['New Age', 'Aliens', 'Aufstieg', 'Spiritualität', 'Channeling', 'Lichtarbeiter', 'Indigo-Kinder', 'Schwingung'],
    relatedIds: ['t38', 't57', 't77', 't15']
  },
  // HEALTH
  {
    id: 't29',
    title: 'Fluorid & Zirbeldrüse',
    shortDescription: 'Behauptung, Fluorid im Trinkwasser oder in Zahnpasta verkalke die Zirbeldrüse, das „Dritte Auge“, und mache Menschen gefügig. Fluorid lagert sich tatsächlich in der Zirbeldrüse ab; dass dies dem Menschen schadet, ist nicht belegt. Davon zu trennen ist eine echte Debatte: Eine US-Behörde bringt höhere Mengen, über 1,5 Milligramm je Liter, mit niedrigeren IQ-Werten bei Kindern in Verbindung; für die in den USA empfohlenen 0,7 Milligramm reichen die Daten nicht aus. Der Nutzen der Trinkwasserfluoridierung ist heute möglicherweise kleiner als früher.',
    category: Category.HEALTH,
    dangerLevel: DangerLevel.MEDIUM,
    popularity: 65,
    originYear: '1950er',
    tags: ['Wasser', 'Gehirn', 'Spiritualität', 'Gift', 'Zirbeldrüse', 'Drittes Auge', 'Kalzifizierung'],
    relatedIds: ['t2', 't6']
  },
  {
    id: 't48',
    title: 'Corona-Plandemie („Scamdemic“)',
    shortDescription: 'Sammelbegriff für die Behauptung, die COVID-19-Pandemie sei geplant oder erfunden worden, um Lockdowns, Impfungen oder einen „Great Reset“ durchzusetzen. Als Belege gelten Anhängern die Übung Event 201 (Oktober 2019) und die Patentanmeldung WO2020060606. Die Übung war ausdrücklich keine Vorhersage; die Anmeldung stammt von Microsoft und beschreibt ein Kryptowährungssystem ohne Bezug zu Impfungen. Das Wort „Plandemic“ war auf Twitter seit Januar 2020 verbreitet, im Mai 2020 folgte ein Film gleichen Namens. Wie das Virus entstand, ist nicht abschließend geklärt; das belegt keinen Plan.',
    category: Category.HEALTH,
    dangerLevel: DangerLevel.EXTREME,
    popularity: 98,
    originYear: '2020',
    tags: ['Virus', 'Impfung', 'Bill Gates', 'Kontrolle', 'Event 201', 'mRNA', 'Lockdown', 'Great Reset'],
    relatedIds: ['t20', 't6', 't5', 't47']
  },
  {
    id: 't68',
    title: 'Insekten-Agenda („Eat ze Bugs“)',
    shortDescription: 'Behauptung, eine globale Elite wolle Menschen zwingen, Insekten statt Fleisch zu essen. Der Spruch „I will not eat the bugs“ tauchte 2019 im Forum 4chan auf und wurde später Teil von Verschwörungserzählungen der Corona-Zeit über den „Great Reset“; wann genau das begann, ist schwer zu bestimmen. Ab 2023 griffen ihn Politiker in mehreren Ländern auf. Wahr ist: Die EU hat einige Insekten als Lebensmittel zugelassen, und manche Fachleute werben für sie als Eiweißquelle. Eine Pflicht zum Verzehr gibt es nicht, und Lebensmittel mit Insekten müssen gekennzeichnet sein.',
    category: Category.HEALTH,
    dangerLevel: DangerLevel.MEDIUM,
    popularity: 85,
    originYear: '2019 (4chan)',
    tags: ['Ernährung', 'WEF', 'Kulturkampf', 'Gesundheit', 'Klaus Schwab', 'Novel Food', 'Acheta domesticus', 'Proteinwende'],
    relatedIds: ['t20', 't64']
  },
  {
    id: 't70',
    title: 'MedBeds',
    shortDescription: 'Behauptung, es gebe geheime medizinische Betten, die jede Krankheit heilen, Gliedmaßen nachwachsen lassen und Menschen um Jahrzehnte verjüngen, und Militär oder Pharmaindustrie hielten sie zurück. Frühe Fassungen stammen von 2018, seit 2020 ist die Erzählung mit QAnon und NESARA/GESARA verbunden. Öffentlich zugängliche Belege für solche Geräte gibt es nicht. In Facebook-Gruppen werden Registrierungsgebühren für angebliche Termine verlangt; einzelne Firmen verkaufen Produkte unter diesem Namen.',
    category: Category.HEALTH,
    dangerLevel: DangerLevel.HIGH,
    popularity: 75,
    originYear: '2018',
    tags: ['Technologie', 'Heilung', 'NESARA', 'Betrug', 'QAnon', 'Quantenheilung', 'Pharma-Unterdrückung'],
    relatedIds: ['t75', 't47']
  }
];

export const ESOTERIC_THEORIES_EN: Theory[] = [
  {
    id: 't3',
    title: 'Reptilians',
    shortDescription: 'David Icke\'s signature theory (since 1998): shape-shifting reptilians of a "Draco race" are said to have infiltrated elite positions. Structurally, the narrative ports antisemitic tropes (hidden bloodlines, worldwide control) into science-fiction imagery; the precursor schema of "The Protocols of the Elders of Zion" (1903) is documented in the literature (Cohn 1967; Barkun, "A Culture of Conspiracy", 2003).',
    category: CategoryEn.ESOTERIC,
    dangerLevel: DangerLevelEn.MEDIUM,
    popularity: 48,
    originYear: '1998',
    tags: ['Aliens', 'Elite', 'David Icke', 'Shapeshifter', 'Draco', 'Bloodlines', 'Windsor', 'Royals'],
    relatedIds: ['t5', 't10', 't13', 't17', 't19', 't40', 't77']
  },
  {
    id: 't10',
    title: 'Hollow Earth',
    shortDescription: 'Hypothesis of a hollow Earth with an Agartha civilization, inner sun, and polar openings. Roots in the 17th century (Edmond Halley, 1692), popularized by John Cleves Symmes (1818) and post-war Admiral Byrd narratives. Seismic data show a solid iron–nickel core (PREM Earth model, Dziewonski/Anderson 1981). Culturally durable in the Verne tradition; some strands circulate in right-wing esoteric milieus (Goodrick-Clarke 2002).',
    category: CategoryEn.ESOTERIC,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 34,
    originYear: '17th C',
    tags: ['Agartha', 'Poles', 'Expeditions', 'Edmond Halley', 'Admiral Byrd', 'Symmes Holes', 'Shambhala'],
    relatedIds: ['t1', 't3', 't11', 't39', 't51', 't56']
  },
  {
    id: 't15',
    title: 'Remote Viewing',
    shortDescription: 'CIA/DIA Project Stargate (1975–1995): Psi espionage program with Ingo Swann, Russell Targ. AIR review (1995) found zero operational value. Legitimate parapsychology research but no evidence of superluminal information. Culturally: Netflix documentaries, RV courses. Harmless pseudo-skill industry.',
    category: CategoryEn.ESOTERIC,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 60,
    originYear: '1970s',
    tags: ['CIA', 'Psi Powers', 'Espionage', 'Ingo Swann', 'Russell Targ', 'Stargate Project', 'Parapsychology', 'SRI'],
    relatedIds: ['t13', 't57', 't78', 't22']
  },
  {
    id: 't22',
    title: 'Simulation Theory',
    shortDescription: 'Nick Bostrom\'s trilemma (Philosophical Quarterly, 2003): a sufficiently advanced civilization would likely run ancestor simulations — so one of three assumptions must be false. Popularised by Elon Musk and the Matrix film canon. Bostrom himself notes the epistemic unfalsifiability. In esoteric reception, frequently combined with gnostic salvation motifs.',
    category: CategoryEn.ESOTERIC,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 83,
    originYear: '2003 (Bostrom)',
    tags: ['Matrix', 'Philosophy', 'Technology', 'AI', 'Nick Bostrom', 'Elon Musk', 'Quantum Mechanics', 'Solipsism'],
    relatedIds: ['t6', 't47', 't57', 't77', 't62']
  },
  {
    id: 't28',
    title: 'Planet Nibiru (Planet X)',
    shortDescription: 'Zecharia Sitchin\'s Sumerian reading (since 1976): a twelfth planet ("Nibiru") with a 3,600-year orbit as home of the Anunnaki. Nancy Lieder (ZetaTalk) predicted a 2003 collision, later rescheduled to 2012. An additional massive body in the inner solar system would be detectable via orbital perturbations of other planets (cf. Brown/Batygin 2016 on the search for Planet Nine). The apocalyptic date is periodically reset.',
    category: CategoryEn.ESOTERIC,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 58,
    originYear: '1995',
    tags: ['Space', 'Doomsday', 'NASA', 'Sumerian', 'Zecharia Sitchin', 'Anunnaki', '2012', 'Nancy Lieder'],
    relatedIds: ['t1', 't12', 't56', 't19', 't51']
  },
  {
    id: 't38',
    title: 'Nordics (Pleiadians)',
    shortDescription: '1950s contactee movement around George Adamski and Billy Meier: reports of blonde, human-like extraterrestrials warning against nuclear war. Later channeling literature (Barbara Marciniak) tied the motif to New Age eschatology. Carl Jung read UFO encounters as a collective projection of archetypal ideal figures ("Flying Saucers: A Modern Myth", 1958). The marked phenotype (blonde, blue-eyed) has been discussed in the literature as an idealisation pattern.',
    category: CategoryEn.ESOTERIC,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 54,
    originYear: '1950s',
    tags: ['Aliens', 'Spirituality', 'Channeling', 'Contactee', 'George Adamski', 'Billy Meier', 'Barbara Marciniak', 'Pleiades'],
    relatedIds: ['t19', 't3', 't78', 't57', 't15']
  },
  {
    id: 't39',
    title: 'Aldebaran & Vril',
    shortDescription: 'Claim that under National Socialism a Vril Society built flying disks with the help of beings from the star Aldebaran, and that Nazis escaped to a base in Neuschwabenland. The word vril comes from a novel of 1871. Louis Pauwels and Jacques Bergier largely invented the society in 1960; the link with Aldebaran and flying disks was spread from 1992 by the text "Das Vril-Projekt" from the far-right underground. There was no secret base in Antarctica. The narrative glorifies National Socialism and contains antisemitic motifs.',
    category: CategoryEn.ESOTERIC,
    dangerLevel: DangerLevelEn.EXTREME,
    popularity: 64,
    originYear: '1992 (Vril-Projekt)',
    tags: ['Nazi Occultism', 'UFO', 'Vril', 'History', 'Thule Society', 'Haunebu', 'Neuschwabenland', 'Die Glocke'],
    relatedIds: ['t10', 't11', 't50', 't38', 't40']
  },
  {
    id: 't40',
    title: 'Draconians (Draco Alliance)',
    shortDescription: 'Reptilian militarism trope: Alpha Draconis conquerors as cosmic antagonists (vs. benevolent Nordics/Pleiadians). Stewart Swerdlow, Alex Collier popularized. Manichaean alien soap opera with exopolitics jargon. Psychologically: good-evil projection into the cosmos. Dangerous only through othering potential.',
    category: CategoryEn.ESOTERIC,
    dangerLevel: DangerLevelEn.MEDIUM,
    popularity: 57,
    originYear: '1990s',
    tags: ['Aliens', 'War', 'Reptilians', 'Exopolitics', 'Alpha Draconis', 'Stewart Swerdlow', 'Alex Collier'],
    relatedIds: ['t3', 't37', 't5', 't39', 't77']
  },
  {
    id: 't57',
    title: 'Akashic Records',
    shortDescription: 'Theosophical concept (Helena Blavatsky, Rudolf Steiner): etheric "library" of all events, accessible through clairvoyance. Connects Indian Akasha philosophy with Victorian spiritualism. Edgar Cayce popularized "readings." Epistemically untestable, spiritually functional (meaning-making). Harmless esotericism.',
    category: CategoryEn.ESOTERIC,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 66,
    originYear: '19th C (Theosophy)',
    tags: ['Spirituality', 'Memory', 'Ether', 'Metaphysics', 'Helena Blavatsky', 'Rudolf Steiner', 'Edgar Cayce', 'Theosophy'],
    relatedIds: ['t15', 't22', 't38', 't78']
  },
  {
    id: 't62',
    title: 'CERN Portals',
    shortDescription: 'LHC as interdimensional gate experiment: Gotthard Tunnel ceremony (2016) + Shiva statue = "demon summoning." Technically: Higgs boson discovery, no portal mechanism. Combines physics illiteracy with Christian apocalypticism. Harmless anti-science paranoia.',
    category: CategoryEn.ESOTERIC,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 67,
    originYear: '2008',
    tags: ['Physics', 'Dimensions', 'Demons', 'Switzerland', 'Higgs Boson', 'Strangelets', 'Black Holes', 'Gotthard Tunnel'],
    relatedIds: ['t22', 't12', 't77']
  },
  {
    id: 't77',
    title: 'Prison Planet',
    shortDescription: 'Idea that Earth is a prison in which non-human beings, the archons, hold souls through reincarnation and feed on their emotions ("loosh"); the afterlife, too, is regarded as a deception. Archons and a lesser creator god come from Gnostic texts of late antiquity. The idea of beings harvesting emotional energy goes back mainly to books by Robert Monroe, such as one of 1985; today it spreads in esoteric online communities. These are statements of belief that cannot be tested.',
    category: CategoryEn.ESOTERIC,
    dangerLevel: DangerLevelEn.HIGH,
    popularity: 71,
    originYear: '1985 (Monroe)',
    tags: ['Gnostic', 'Archons', 'Reincarnation', 'Matrix', 'Light Tunnel', 'Demiurge', 'Loosh', 'Robert Monroe'],
    relatedIds: ['t22', 't3', 't57', 't40']
  },
  {
    id: 't78',
    title: 'Starseeds',
    shortDescription: 'New Age identity construct: incarnated extraterrestrial souls (Pleiades, Sirius, Arcturus) with mission to raise Earth\'s vibration. Provides meaning for alienation ("I don\'t belong here"). Commercialized through coaching/channeling industry. Harmless self-mystification, financially exploitable.',
    category: CategoryEn.ESOTERIC,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 85,
    originYear: '1970s',
    tags: ['New Age', 'Aliens', 'Ascension', 'Spirituality', 'Channeling', 'Lightworkers', 'Indigo Children', 'Vibration'],
    relatedIds: ['t38', 't57', 't77', 't15']
  },
  // HEALTH
  {
    id: 't29',
    title: 'Fluoride & Pineal Gland',
    shortDescription: 'Claim that fluoride in drinking water or toothpaste calcifies the pineal gland, the "third eye," and makes people docile. Fluoride does accumulate in the pineal gland; that this harms people has not been shown. A genuine debate is separate from this: a US agency associates higher amounts, above 1.5 milligrams per liter, with lower IQ in children; for the 0.7 milligrams recommended in the United States, the data are insufficient. The benefit of water fluoridation today may be smaller than it used to be.',
    category: CategoryEn.HEALTH,
    dangerLevel: DangerLevelEn.MEDIUM,
    popularity: 65,
    originYear: '1950s',
    tags: ['Water', 'Brain', 'Spirituality', 'Poison', 'Pineal Gland', 'Third Eye', 'Calcification'],
    relatedIds: ['t2', 't6']
  },
  {
    id: 't48',
    title: 'Corona Plandemic (“Scamdemic”)',
    shortDescription: 'Umbrella term for the claim that the COVID-19 pandemic was planned or invented to impose lockdowns, vaccination, or a "Great Reset." Proponents cite the exercise Event 201 (October 2019) and the patent application WO2020060606. The exercise was explicitly not a prediction; the application was filed by Microsoft and describes a cryptocurrency system with no reference to vaccines. The word "plandemic" circulated on Twitter from January 2020, and a film of that name followed in May 2020. How the virus originated has not been conclusively settled; that is not evidence of a plan.',
    category: CategoryEn.HEALTH,
    dangerLevel: DangerLevelEn.EXTREME,
    popularity: 98,
    originYear: '2020',
    tags: ['Virus', 'Vaccine', 'Bill Gates', 'Control', 'Event 201', 'mRNA', 'Lockdown', 'Great Reset'],
    relatedIds: ['t20', 't6', 't5', 't47']
  },
  {
    id: 't68',
    title: 'Insect Agenda (“Eat ze Bugs”)',
    shortDescription: 'Claim that a global elite wants to force people to eat insects instead of meat. The phrase "I will not eat the bugs" surfaced on the forum 4chan in 2019 and later became part of COVID-era conspiracy theories about the "Great Reset"; exactly when that began is hard to determine. From 2023, politicians in several countries took it up. It is true that the EU has approved some insects as food, and that some experts promote them as a source of protein. Nobody is obliged to eat them, and food that contains insects must be labeled.',
    category: CategoryEn.HEALTH,
    dangerLevel: DangerLevelEn.MEDIUM,
    popularity: 85,
    originYear: '2019 (4chan)',
    tags: ['Diet', 'WEF', 'Culture War', 'Health', 'Klaus Schwab', 'Novel Food', 'Acheta domesticus', 'Protein Transition'],
    relatedIds: ['t20', 't64']
  },
  {
    id: 't70',
    title: 'MedBeds',
    shortDescription: 'Claim that secret medical beds can cure any disease, regrow limbs, and make people decades younger, and that the military or the pharmaceutical industry withholds them. Early versions date from 2018; since 2020 the narrative has been tied to QAnon and NESARA/GESARA. There is no publicly available evidence that such devices exist. Facebook groups ask for registration fees for supposed appointments, and some companies sell products under this name.',
    category: CategoryEn.HEALTH,
    dangerLevel: DangerLevelEn.HIGH,
    popularity: 75,
    originYear: '2018',
    tags: ['Technology', 'Healing', 'NESARA', 'Scam', 'QAnon', 'Quantum Healing', 'Pharma Suppression'],
    relatedIds: ['t75', 't47']
  }
];
