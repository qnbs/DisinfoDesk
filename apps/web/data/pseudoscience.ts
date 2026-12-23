
import { Theory, Category, CategoryEn, DangerLevel, DangerLevelEn } from '../types';

export const PSEUDOSCIENCE_THEORIES_DE: Theory[] = [
  {
    id: 't1',
    title: 'Die flache Erde',
    shortDescription: 'Behauptung, die Erde sei eine flache Scheibe, meist mit einer Eiswand am Rand. Schon griechische Gelehrte erkannten die Kugelform, und Eratosthenes berechnete im 3. Jahrhundert v. Chr. den Umfang; Bilder aus dem All bestätigen sie. Im 19. Jahrhundert belebte der Brite Samuel Rowbotham die Idee neu, 1956 entstand eine Gesellschaft dafür. Heute verbreitet sie sich vor allem über YouTube. Anhänger meinen es nach Beobachtung von Forschenden ernst; oft spielen Misstrauen und die Suche nach Sinn eine Rolle.',
    category: Category.PSEUDOSCIENCE,
    dangerLevel: DangerLevel.LOW,
    popularity: 58,
    originYear: '19. Jh (Wiederaufleben)',
    tags: ['NASA', 'Eiswand', 'Schwerkraft-Lüge', 'Perspektive', 'Bedford Level', 'Eratosthenes', 'CGI', 'Firmament'],
    videoUrl: 'https://www.youtube.com/watch?v=VNqNnUJVcVs',
    relatedIds: ['t4', 't10', 't56', 't21', 't14', 't19']
  },
  {
    id: 't2',
    title: 'Chemtrails',
    shortDescription: 'Behauptung, die Streifen hinter Flugzeugen seien versprühte Chemikalien, etwa um das Wetter, die Bevölkerung oder das Denken zu steuern. Kondensstreifen entstehen, wenn Wasserdampf aus den Triebwerken in kalter Luft zu Eis gefriert. In trockener Luft verschwinden sie schnell, in feuchter können sie sich ausbreiten und lange bleiben. In einer Befragung von 77 Fachleuten für Atmosphäre und Geochemie sagten 76, sie hätten keine Belege für ein geheimes Sprühprogramm gefunden. Flugzeuge versprühen durchaus Stoffe, etwa beim Löschen und in der Landwirtschaft, aber offen und aus geringer Höhe.',
    category: Category.PSEUDOSCIENCE,
    dangerLevel: DangerLevel.MEDIUM,
    popularity: 77,
    originYear: '1996',
    tags: ['Geo-Engineering', 'Regierung', 'Gift', 'Aluminium', 'Barium', 'Contrails', 'Wetterkontrolle'],
    relatedIds: ['t5', 't6', 't14', 't21', 't29', 't64']
  },
  {
    id: 't6',
    title: '5G Gedankenkontrolle',
    shortDescription: 'Behauptung, der Mobilfunkstandard 5G steuere Gedanken, mache krank oder habe COVID-19 ausgelöst. Faktenprüfer fanden keinen Zusammenhang zwischen 5G und dem Coronavirus; Iran etwa hatte einen frühen schweren Ausbruch, aber kein 5G. Unterhalb der geltenden Grenzwerte erwartet das Bundesamt für Strahlenschutz keine gesundheitlichen Wirkungen, sieht für höhere Frequenzen aber noch Forschungsbedarf. 2020 wurden in mehreren Ländern Sendemasten angezündet, im Vereinigten Königreich auch Techniker bedroht.',
    category: Category.PSEUDOSCIENCE,
    dangerLevel: DangerLevel.LOW,
    popularity: 52,
    originYear: '2019',
    tags: ['Technologie', 'Strahlung', 'Überwachung', 'COVID-19', 'Mikrowellen', 'Frequenz', 'Wuhan', 'Sendemasten'],
    relatedIds: ['t2', 't14', 't22', 't47', 't20']
  },
  {
    id: 't11',
    title: 'Younger Dryas Impakt',
    shortDescription: 'Graham Hancocks Hypothese einer Komet-zerstörten Hochzivilisation (12.800 BP) zur Erklärung megalithischer Architektur. Enthält legitime Debatte (YD-Boundary-Layer), aber spekuliert weit über Datenlage (keine Zivilisations-Fossilien). Netflix-Mainstream via „Ancient Apocalypse". Wissenschaftlich dubios, kulturell einflussreich.',
    category: Category.PSEUDOSCIENCE,
    dangerLevel: DangerLevel.LOW,
    popularity: 79,
    originYear: '2000er (Hancock)',
    tags: ['Archäologie', 'Graham Hancock', 'Atlantis', 'Komet', 'Göbekli Tepe', 'Younger Dryas', 'Randall Carlson', 'Black Mat'],
    relatedIds: ['t10', 't12', 't19', 't51', 't56', 't50', 't39']
  },
  {
    id: 't12',
    title: 'Elektrisches Universum',
    shortDescription: 'Behauptung, Elektrizität präge das Weltall und die Schwerkraft spiele kaum eine Rolle: Sterne seien elektrische Entladungen, und Zeichen in alter Kunst zeigten solche Vorgänge am Himmel. Vertreten wird sie von einer losen Gemeinschaft um das Thunderbolts Project. 2015 fragte der Autor Michael Shermer auf ihrer Tagung, ob sich damit Flugbahnen von Raumsonden genauer berechnen lassen als mit der Gravitationstheorie. Die Antwort war Nein. Der Physiker und Nobelpreisträger Hannes Alfvén, auf den sich Anhänger berufen, hat die zentralen Ideen nie vertreten.',
    category: Category.PSEUDOSCIENCE,
    dangerLevel: DangerLevel.LOW,
    popularity: 38,
    originYear: '1970er',
    tags: ['Physik', 'Plasma', 'Kosmologie', 'Thunderbolts Project'],
    relatedIds: ['t11', 't50', 't56']
  },
  {
    id: 't19',
    title: 'Prä-Astronautik (Ancient Aliens)',
    shortDescription: 'Behauptung, Außerirdische hätten beim Bau alter Monumente wie der Pyramiden geholfen. Bekannt machte sie Erich von Däniken 1968 mit einem Bestseller; später griff sie die Fernsehserie „Ancient Aliens“ auf. In Gizeh sind Steinbrüche, Bäckereien, Unterkünfte und Inschriften von Arbeitstrupps gefunden worden. Sie zeigen, wie Menschen die Pyramiden bauten. Kritisiert wird auch die Haltung dahinter: Sie traut außereuropäischen Gesellschaften ihre eigenen Leistungen nicht zu.',
    category: Category.PSEUDOSCIENCE,
    dangerLevel: DangerLevel.LOW,
    popularity: 88,
    originYear: '1968 (Däniken)',
    tags: ['Aliens', 'Pyramiden', 'Erich von Däniken', 'Geschichte', 'Nazca', 'Moai', 'Göbekli Tepe'],
    relatedIds: ['t3', 't11', 't17', 't51', 't39', 't50', 't66']
  },
  {
    id: 't21',
    title: 'HAARP',
    shortDescription: 'Behauptung, die Forschungsanlage HAARP in Alaska steuere das Wetter, löse Erdbeben aus oder beeinflusse Gedanken. HAARP sendet Kurzwellen in die Ionosphäre, um diese Schicht der oberen Atmosphäre zu erforschen. Die untere Atmosphäre, in der das Wetter entsteht, nimmt diese Wellen nicht auf. Dass Luftwaffe und Marine der USA die Anlage bis 2014 betrieben, nährt den Verdacht; seit 2015 gehört die Ausrüstung der Universität von Alaska in Fairbanks.',
    category: Category.PSEUDOSCIENCE,
    dangerLevel: DangerLevel.MEDIUM,
    popularity: 68,
    originYear: '1990er',
    tags: ['Wetter', 'Militär', 'Erdbeben', 'Frequenz', 'Ionosphäre', 'ELF', 'Tesla', 'Geo-Engineering'],
    relatedIds: ['t2', 't6', 't14', 't22', 't47']
  },
  {
    id: 't50',
    title: 'Der Gizeh-Todesstern',
    shortDescription: 'Joseph P. Farrells techno-mystische These: Große Pyramide als „phasenkonjugierte Haubitze" – antike Plasmawaffe für kosmische Kriege. Mischt Festkörperphysik-Jargon mit Däniken-Spekulation. Null archäologische Evidenz für Waffensysteme. Prototyp für „Antike Hochtechnologie"-Genre. Nischenpublikum, Fringe-Physik.',
    category: Category.PSEUDOSCIENCE,
    dangerLevel: DangerLevel.LOW,
    popularity: 52,
    originYear: '2001 (Buch)',
    tags: ['Physik', 'Waffe', 'Antike Technologie', 'Plasma', 'Farrell', 'Tesla', 'Pyramide', 'Phase-Conjugation'],
    videoUrl: '', 
    relatedIds: ['t19', 't12', 't21', 't11', 't39', 't55', 't69']
  },
  {
    id: 't51',
    title: 'Atlantis',
    shortDescription: 'Vorstellung, die Insel Atlantis sei eine wirkliche, untergegangene Hochkultur gewesen. Die einzigen Zeugnisse sind Platons Dialoge Timaios und Kritias, um 360 v. Chr.; viele Fachleute halten die Geschichte für erfunden, um philosophische Gedanken zu veranschaulichen. Gesucht wurde die Insel vom Mittelmeer bis zur Antarktis. Vulkanausbrüche und Fluten der Antike könnten die Erzählung angeregt haben, belegen aber kein Atlantis.',
    category: Category.PSEUDOSCIENCE,
    dangerLevel: DangerLevel.LOW,
    popularity: 95,
    originYear: '360 v. Chr.',
    tags: ['Archäologie', 'Platon', 'Zivilisation', 'Meer', 'Santorini'],
    relatedIds: ['t11', 't19', 't21', 't10', 't52', 't56', 't39', 't69']
  },
  {
    id: 't56',
    title: 'Polsprung (Erdkrustenverschiebung)',
    shortDescription: 'Charles Hapgoods Hypothese (1958, Einstein-endorsed) einer rapiden Lithosphären-Rotation über Asthenosphäre. Erklärt angeblich Mammut-Funde in Permafrost und Polwanderung. Geologisch widerlegt (Plattentektonik erklärt langsame Drift). 2012-Weltuntergangswelle reaktivierte Interesse. Apokalyptisches Potenzial, wissenschaftlich obsolet.',
    category: Category.PSEUDOSCIENCE,
    dangerLevel: DangerLevel.LOW,
    popularity: 63,
    originYear: '1958 (Hapgood)',
    tags: ['Katastrophe', 'Geologie', 'Klima', 'Weltuntergang', 'Charles Hapgood', 'Albert Einstein', 'Plattentektonik', '2012'],
    relatedIds: ['t1', 't11', 't28', 't51', 't12']
  },
  {
    id: 't66',
    title: 'Black Knight Satellit',
    shortDescription: 'Behauptung, ein außerirdischer Satellit umkreise seit rund 13.000 Jahren die Erde. Das bekannteste Bild stammt von der Shuttle-Mission STS-88 im Jahr 1998 und zeigt eine Wärmeschutzdecke, die sich bei einem Außeneinsatz löste und davontrieb. Die Astronauten sprachen im Funk darüber. Die Legende verbindet das Bild nachträglich mit anderen Ereignissen: mit Signalen, die Nikola Tesla empfing, mit Meldungen über unbekannte Objekte in den 1950er Jahren und mit einer Idee von Duncan Lunan aus dem Jahr 1973. Er zog sie nach wenigen Jahren zurück.',
    category: Category.PSEUDOSCIENCE,
    dangerLevel: DangerLevel.LOW,
    popularity: 59,
    originYear: '1950er',
    tags: ['Aliens', 'Weltraum', 'Tesla', 'NASA', 'STS-88', 'Thermal Blanket', 'Nikola Tesla'],
    relatedIds: ['t17', 't19', 't13', 't51']
  },
  {
    id: 't69',
    title: 'Ley-Linien',
    shortDescription: 'Behauptung, alte Stätten lägen auf geraden Linien, die eine verborgene Ordnung oder Energie anzeigen. Alfred Watkins deutete solche Linien in der englischen Landschaft ab 1921 als vorgeschichtliche Wege. Erst in den 1960er Jahren machte unter anderem John Michell daraus Bahnen unbekannter Energie; gemessen wurde diese nie. Gerade Linien entstehen auch zwischen zufällig verteilten Punkten. Eine statistische Prüfung einer bekannten Linie nahe London fand nichts, was über Zufall hinausgeht.',
    category: Category.PSEUDOSCIENCE,
    dangerLevel: DangerLevel.LOW,
    popularity: 55,
    originYear: '1921',
    tags: ['Energie', 'Erde', 'Geografie', 'Esoterik', 'Alfred Watkins', 'Geomantie', 'Sacred Geometry', 'Dragon Lines'],
    relatedIds: ['t10', 't51', 't76', 't50']
  },
  {
    id: 't76',
    title: 'Wassergedächtnis',
    shortDescription: 'Behauptung, Wasser behalte die Wirkung eines Stoffes, auch wenn es so stark verdünnt wurde, dass kein Molekül davon übrig ist. Eine Arbeitsgruppe um Jacques Benveniste berichtete dies 1988 in Nature. Bei einer Nachprüfung unter der Aufsicht von John Maddox, James Randi und Walter Stewart bestätigte sich das Ergebnis im Blindversuch nicht; auch ein britisches Team fand 1993 keinen solchen Effekt. Die Studie wurde nie zurückgezogen und wird zur Begründung der Homöopathie angeführt.',
    category: Category.PSEUDOSCIENCE,
    dangerLevel: DangerLevel.MEDIUM,
    popularity: 69,
    originYear: '1988 (Benveniste)',
    tags: ['Chemie', 'Gesundheit', 'Homöopathie', 'Wasser', 'Jacques Benveniste', 'Avogadro', 'James Randi'],
    relatedIds: ['t29', 't69']
  }
];

export const PSEUDOSCIENCE_THEORIES_EN: Theory[] = [
  {
    id: 't1',
    title: 'Flat Earth',
    shortDescription: 'Claim that Earth is a flat disk, usually with an ice wall at its edge. Greek scholars already recognized its spherical shape, and Eratosthenes calculated the circumference in the 3rd century BC; images from space confirm it. In the 19th century, the British writer Samuel Rowbotham revived the idea, and a society for it was founded in 1956. Today it spreads mainly through YouTube. According to researchers, adherents are sincere; distrust and the search for meaning often play a part.',
    category: CategoryEn.PSEUDOSCIENCE,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 58,
    originYear: '19th C (Revival)',
    tags: ['NASA', 'Ice Wall', 'Gravity Lie', 'Perspective', 'Bedford Level', 'Eratosthenes', 'CGI', 'Firmament'],
    videoUrl: 'https://www.youtube.com/watch?v=VNqNnUJVcVs',
    relatedIds: ['t4', 't10', 't56', 't21', 't14', 't19']
  },
  {
    id: 't2',
    title: 'Chemtrails',
    shortDescription: 'Claim that the trails behind aircraft are sprayed chemicals, for example to control the weather, the population or thought. Contrails form when water vapor from the engines freezes to ice in cold air. In dry air they vanish quickly; in humid air they can spread and last for a long time. In a survey of 77 experts on the atmosphere and geochemistry, 76 said they had found no evidence of a secret spraying program. Aircraft do spray substances, for example in firefighting and farming, but openly and from low altitude.',
    category: CategoryEn.PSEUDOSCIENCE,
    dangerLevel: DangerLevelEn.MEDIUM,
    popularity: 77,
    originYear: '1996',
    tags: ['Geo-Engineering', 'Government', 'Poison', 'Aluminum', 'Barium', 'Contrails', 'Weather Control'],
    relatedIds: ['t5', 't6', 't14', 't21', 't29', 't64']
  },
  {
    id: 't6',
    title: '5G Mind Control',
    shortDescription: 'Claim that the mobile standard 5G controls thoughts, makes people ill, or triggered COVID-19. Fact checkers found no connection between 5G and the coronavirus; Iran, for example, had an early severe outbreak but no 5G. Below the limits in force, the German radiation protection office expects no effects on health, but still sees a need for research on higher frequencies. In 2020, masts were set on fire in several countries, and engineers were threatened in the United Kingdom.',
    category: CategoryEn.PSEUDOSCIENCE,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 52,
    originYear: '2019',
    tags: ['Technology', 'Radiation', 'Surveillance', 'COVID-19', 'Microwaves', 'Frequency', 'Wuhan', 'Cell Towers'],
    relatedIds: ['t2', 't14', 't22', 't47', 't20']
  },
  {
    id: 't11',
    title: 'Younger Dryas Impact',
    shortDescription: 'Graham Hancock\'s hypothesis of a comet-destroyed advanced civilization (12,800 BP) explaining megalithic architecture. Contains legitimate debate (YD Boundary Layer) but speculates far beyond data (no civilization fossils). Netflix mainstream via "Ancient Apocalypse". Scientifically dubious, culturally influential.',
    category: CategoryEn.PSEUDOSCIENCE,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 79,
    originYear: '2000s (Hancock)',
    tags: ['Archaeology', 'Graham Hancock', 'Atlantis', 'Comet', 'Göbekli Tepe', 'Younger Dryas', 'Randall Carlson', 'Black Mat'],
    relatedIds: ['t10', 't12', 't19', 't51', 't56', 't50', 't39']
  },
  {
    id: 't12',
    title: 'Electric Universe',
    shortDescription: 'Claim that electricity shapes the universe and gravity hardly matters: stars are said to be electrical discharges, and symbols in ancient art to show such events in the sky. It is held by a loose community around the Thunderbolts Project. In 2015, the author Michael Shermer asked at their conference whether it allows spacecraft flight paths to be calculated more accurately than with gravitational theory. The answer was no. The physicist and Nobel laureate Hannes Alfvén, whom proponents cite, never proposed the central ideas.',
    category: CategoryEn.PSEUDOSCIENCE,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 38,
    originYear: '1970s',
    tags: ['Physics', 'Plasma', 'Cosmology', 'Thunderbolts Project'],
    relatedIds: ['t11', 't50', 't56']
  },
  {
    id: 't19',
    title: 'Ancient Astronauts',
    shortDescription: 'Claim that extraterrestrials helped to build ancient monuments such as the pyramids. Erich von Däniken made it known in 1968 with a bestseller; later the television series “Ancient Aliens” took it up. At Giza, quarries, bakeries, barracks and graffiti of work crews have been found. They show how people built the pyramids. The attitude behind the claim is criticized as well: it does not credit non-European societies with their own achievements.',
    category: CategoryEn.PSEUDOSCIENCE,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 88,
    originYear: '1968 (Däniken)',
    tags: ['Aliens', 'Pyramids', 'Erich von Däniken', ' History', 'Nazca', 'Moai', 'Göbekli Tepe'],
    relatedIds: ['t3', 't11', 't17', 't51', 't39', 't50', 't66']
  },
  {
    id: 't21',
    title: 'HAARP',
    shortDescription: 'Claim that the research facility HAARP in Alaska controls the weather, triggers earthquakes, or influences thoughts. HAARP transmits shortwave signals into the ionosphere in order to study this layer of the upper atmosphere. The lower atmosphere, where weather forms, does not absorb these waves. That the US Air Force and Navy ran the facility until 2014 feeds the suspicion; since 2015, the equipment has belonged to the University of Alaska Fairbanks.',
    category: CategoryEn.PSEUDOSCIENCE,
    dangerLevel: DangerLevelEn.MEDIUM,
    popularity: 68,
    originYear: '1990s',
    tags: ['Weather', 'Military', 'Earthquake', 'Frequency', 'Ionosphere', 'ELF', 'Tesla', 'Geo-Engineering'],
    relatedIds: ['t2', 't6', 't14', 't22', 't47']
  },
  {
    id: 't50',
    title: 'Giza Death Star',
    shortDescription: 'Joseph P. Farrell\'s techno-mystical thesis: Great Pyramid as "phase-conjugate howitzer" – ancient plasma weapon for cosmic wars. Mixes solid-state physics jargon with Däniken speculation. Zero archaeological evidence for weapon systems. Prototype for "Ancient High-Tech" genre. Niche audience, fringe physics.',
    category: CategoryEn.PSEUDOSCIENCE,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 52,
    originYear: '2001 (Book)',
    tags: ['Physics', 'Weapon', 'Ancient Tech', 'Plasma', 'Farrell', 'Tesla', 'Pyramid', 'Phase-Conjugation'],
    videoUrl: '', 
    relatedIds: ['t19', 't12', 't21', 't11', 't39', 't55', 't69']
  },
  {
    id: 't51',
    title: 'Atlantis',
    shortDescription: 'Idea that the island of Atlantis was a real advanced civilization that sank. The only testimony is Plato’s dialogues Timaeus and Critias, from around 360 BC; many scholars think the story was invented to illustrate philosophical ideas. The island has been sought from the Mediterranean to Antarctica. Volcanic eruptions and floods of antiquity may have inspired the narrative, but they are not evidence of an Atlantis.',
    category: CategoryEn.PSEUDOSCIENCE,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 95,
    originYear: '360 BC',
    tags: ['Archaeology', 'Plato', 'Civilization', 'Ocean', 'Santorini'],
    relatedIds: ['t11', 't19', 't21', 't10', 't52', 't56', 't39', 't69']
  },
  {
    id: 't56',
    title: 'Pole Shift (Crustal Displacement)',
    shortDescription: 'Charles Hapgood\'s hypothesis (1958, Einstein-endorsed) of rapid lithosphere rotation over asthenosphere. Allegedly explains mammoth permafrost finds and polar wandering. Geologically refuted (plate tectonics explains slow drift). 2012 doomsday wave reactivated interest. Apocalyptic potential, scientifically obsolete.',
    category: CategoryEn.PSEUDOSCIENCE,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 63,
    originYear: '1958 (Hapgood)',
    tags: ['Cataclysm', 'Geology', 'Climate', 'Doomsday', 'Charles Hapgood', 'Albert Einstein', 'Plate Tectonics', '2012'],
    relatedIds: ['t1', 't11', 't28', 't51', 't12']
  },
  {
    id: 't66',
    title: 'Black Knight Satellite',
    shortDescription: 'Claim that an alien satellite has been orbiting Earth for about 13,000 years. The best-known picture comes from shuttle mission STS-88 in 1998 and shows a thermal cover that came loose during a spacewalk and drifted away. The astronauts talked about it over the radio. The legend connects the picture in hindsight with other events: signals that Nikola Tesla received, reports of unknown objects in the 1950s, and an idea by Duncan Lunan from 1973. He withdrew it within a few years.',
    category: CategoryEn.PSEUDOSCIENCE,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 59,
    originYear: '1950s',
    tags: ['Aliens', 'Space', 'Tesla', 'NASA', 'STS-88', 'Thermal Blanket', 'Nikola Tesla'],
    relatedIds: ['t17', 't19', 't13', 't51']
  },
  {
    id: 't69',
    title: 'Ley Lines',
    shortDescription: 'Claim that ancient sites lie on straight lines that indicate a hidden order or energy. From 1921, Alfred Watkins interpreted such lines in the English landscape as prehistoric tracks. Only in the 1960s did John Michell and others turn them into channels of unknown energy, which has never been measured. Straight lines also arise between randomly scattered points. A statistical test of a well-known line near London found nothing beyond chance.',
    category: CategoryEn.PSEUDOSCIENCE,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 55,
    originYear: '1921',
    tags: ['Energy', 'Earth', 'Geography', 'Esoteric', 'Alfred Watkins', 'Geomancy', 'Sacred Geometry', 'Dragon Lines'],
    relatedIds: ['t10', 't51', 't76', 't50']
  },
  {
    id: 't76',
    title: 'Water Memory',
    shortDescription: 'Claim that water keeps the effect of a substance even when it has been diluted so far that no molecule of it is left. A group around Jacques Benveniste reported this in Nature in 1988. In a re-test supervised by John Maddox, James Randi, and Walter Stewart, the result was not confirmed under blind conditions; a British team also found no such effect in 1993. The study was never retracted and is cited to justify homeopathy.',
    category: CategoryEn.PSEUDOSCIENCE,
    dangerLevel: DangerLevelEn.MEDIUM,
    popularity: 69,
    originYear: '1988 (Benveniste)',
    tags: ['Chemistry', 'Health', 'Homeopathy', 'Water', 'Jacques Benveniste', 'Avogadro', 'James Randi'],
    relatedIds: ['t29', 't69']
  }
];