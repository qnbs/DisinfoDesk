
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
    shortDescription: 'Behauptung, Kondensstreifen seien ein Geo-Engineering-Programm zur Bevölkerungsreduktion oder Gedankenkontrolle. Atmosphärenphysik: Kondensstreifen sind Wasserdampf-Kondensation aus Triebwerksabgasen bei niedrigem Druck und Temperatur (NASA Earth Observatory; AMS-Stellungnahme 2018). Hält sich seit 1996 in Online-Communities, gestützt auf wechselnde Trail-Persistenz bei unterschiedlichen Luftfeuchten. Assoziiert mit Anti-Flugzeug-Aktivismus.',
    category: Category.PSEUDOSCIENCE,
    dangerLevel: DangerLevel.MEDIUM,
    popularity: 77,
    originYear: '1996',
    tags: ['Geo-Engineering', 'Regierung', 'Gift', 'Aluminium', 'Barium', 'Contrails', 'Wetterkontrolle', 'Operation Cloverleaf'],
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
    shortDescription: 'Velikovsky-inspirierte Kosmologie: Elektromagnetismus statt Gravitation als dominierende kosmische Kraft, erklärt Mythen als Plasma-Ereignisse. Widerspricht fundamentaler Physik (keine Peer-Review-Akzeptanz seit den 1970er-Jahren). Faszination durch alternative Erklärungen für Sonnenprozesse. Nischenpublikum, wissenschaftlich irrelevant.',
    category: Category.PSEUDOSCIENCE,
    dangerLevel: DangerLevel.LOW,
    popularity: 38,
    originYear: '1970er',
    tags: ['Physik', 'Velikovsky', 'Plasma', 'Kosmologie', 'Immanuel Velikovsky', 'Thunderbolts Project', 'Z-Pinch'],
    relatedIds: ['t11', 't50', 't56']
  },
  {
    id: 't19',
    title: 'Prä-Astronautik (Ancient Aliens)',
    shortDescription: 'Erich von Dänikens These (1968): Nicht-europäische Megalithen (Pyramiden, Nazca, Moai) seien von außerirdischen Besuchern errichtet worden, weil indigene Bevölkerungen sie nicht hätten bauen können. Steht im Widerspruch zu archäologischen Arbeitsbefunden — Werkzeugmarken, Steinbruch-Logistik, Bauphasen-Datierung (Lehner 1997 zur Cheops-Pyramide; Aveni zur Nazca-Geoglyphen-Forschung). Netflix-Serie etablierte das Aliens-Guy-Meme als Pop-Kultur-Ikon.',
    category: Category.PSEUDOSCIENCE,
    dangerLevel: DangerLevel.LOW,
    popularity: 88,
    originYear: '1968 (Däniken)',
    tags: ['Aliens', 'Pyramiden', 'Erich von Däniken', 'Geschichte', 'Nazca', 'Moai', 'Baalbek', 'Göbekli Tepe', 'Giorgio Tsoukalos'],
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
    tags: ['Wetter', 'Militär', 'Erdbeben', 'Frequenz', 'Ionosphäre', 'ELF', 'Tesla', 'Nick Begich', 'Geo-Engineering'],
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
    tags: ['Archäologie', 'Platon', 'Zivilisation', 'Meer', 'Santorini', 'Bimini Road', 'Helena Blavatsky', 'Ignatius Donnelly', 'Edgar Cayce'],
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
    shortDescription: 'NASA-Foto einer im Orbit verlorenen Hitzeschild-Decke (STS-88-Mission, 1998), umgedeutet als außerirdischer Überwachungssatellit mit Alter von 13.000 Jahren. Verbindet Tesla-Radiowellen-Beobachtungen (1899) und unidentifizierte Orbit-Objekte aus den 1950er Jahren. NASA dokumentierte das Objekt als verlorene Wärmedämmung (Mission-Debrief STS-88). Verlauf: visuelle Fehldeutung mit mythologischer Rückprojektion.',
    category: Category.PSEUDOSCIENCE,
    dangerLevel: DangerLevel.LOW,
    popularity: 59,
    originYear: '1950er',
    tags: ['Aliens', 'Weltraum', 'Tesla', 'NASA', 'STS-88', 'Polar Orbit', 'Thermal Blanket', 'Nikola Tesla'],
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
    tags: ['Chemie', 'Gesundheit', 'Homöopathie', 'Wasser', 'Jacques Benveniste', 'Avogadro', 'James Randi', 'Masaru Emoto'],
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
    shortDescription: 'Claim that contrails are a geoengineering program for population reduction or mind control. Atmospheric physics: contrails are water-vapour condensation from engine exhaust at low pressure and temperature (NASA Earth Observatory; AMS statement 2018). Held since 1996 in online communities, sustained by varying trail persistence at different humidities. Associated with anti-aircraft activism.',
    category: CategoryEn.PSEUDOSCIENCE,
    dangerLevel: DangerLevelEn.MEDIUM,
    popularity: 77,
    originYear: '1996',
    tags: ['Geo-Engineering', 'Government', 'Poison', 'Aluminum', 'Barium', 'Contrails', 'Weather Control', 'Operation Cloverleaf'],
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
    shortDescription: 'Velikovsky-inspired cosmology: electromagnetism instead of gravity as dominant cosmic force, explains myths as plasma events. Contradicts fundamental physics (no peer-review acceptance since the 1970s). Fascination through alternative solar process explanations. Niche audience, scientifically irrelevant.',
    category: CategoryEn.PSEUDOSCIENCE,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 38,
    originYear: '1970s',
    tags: ['Physics', 'Velikovsky', 'Plasma', 'Cosmology', 'Immanuel Velikovsky', 'Thunderbolts Project', 'Z-Pinch'],
    relatedIds: ['t11', 't50', 't56']
  },
  {
    id: 't19',
    title: 'Ancient Astronauts',
    shortDescription: 'Erich von Däniken\'s thesis (1968): non-European megaliths (pyramids, Nazca, Moai) were built by extraterrestrial visitors because indigenous populations could not have built them. Contradicts archaeological labour evidence — tool marks, quarry logistics, multi-phase construction dating (Lehner 1997 on the Great Pyramid; Aveni on Nazca geoglyph research). Netflix series cemented the Aliens-Guy meme as pop-culture iconography.',
    category: CategoryEn.PSEUDOSCIENCE,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 88,
    originYear: '1968 (Däniken)',
    tags: ['Aliens', 'Pyramids', 'Erich von Däniken', ' History', 'Nazca', 'Moai', 'Baalbek', 'Göbekli Tepe', 'Giorgio Tsoukalos'],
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
    tags: ['Weather', 'Military', 'Earthquake', 'Frequency', 'Ionosphere', 'ELF', 'Tesla', 'Nick Begich', 'Geo-Engineering'],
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
    tags: ['Archaeology', 'Plato', 'Civilization', 'Ocean', 'Santorini', 'Bimini Road', 'Helena Blavatsky', 'Ignatius Donnelly', 'Edgar Cayce'],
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
    shortDescription: 'NASA photo of a thermal blanket lost in orbit during STS-88 (1998), reinterpreted as an alien surveillance satellite said to be 13,000 years old. Combines Tesla radio-wave observations (1899) and unidentified orbital objects from the 1950s. NASA documented the object as lost thermal insulation (STS-88 mission debrief). Pattern: visual misidentification with mythological back-projection.',
    category: CategoryEn.PSEUDOSCIENCE,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 59,
    originYear: '1950s',
    tags: ['Aliens', 'Space', 'Tesla', 'NASA', 'STS-88', 'Polar Orbit', 'Thermal Blanket', 'Nikola Tesla'],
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
    tags: ['Chemistry', 'Health', 'Homeopathy', 'Water', 'Jacques Benveniste', 'Avogadro', 'James Randi', 'Masaru Emoto'],
    relatedIds: ['t29', 't69']
  }
];