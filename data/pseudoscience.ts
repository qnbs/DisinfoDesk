
import { Theory, Category, CategoryEn, DangerLevel, DangerLevelEn } from '../types';

export const PSEUDOSCIENCE_THEORIES_DE: Theory[] = [
  {
    id: 't1',
    title: 'Die flache Erde',
    shortDescription: 'Behauptung einer flachen Erdscheibe mit Antarktis-Eiswand als Rand. Steht im Widerspruch zu Satellitendaten, kommerzieller Navigation, GPS-Geometrie und ~2400 Jahren astronomischer Messung (Eratosthenes, ca. 240 v. Chr.). Persistiert seit ~2010 in YouTube-Communities; Argumentationen berufen sich oft auf direkte Sinneserfahrung ohne Berücksichtigung von Krümmungseffekten über Distanz (NOAA Bedford-Level-Re-Test 2015).',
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
    shortDescription: 'Behauptung, 5G-Mobilfunk wirke als Gedankenkontrolle-Vektor oder Auslöser von COVID-19. Mikrowellen-Frequenzen tragen keine semantischen Signale (IEEE-Standards; WHO-Stellungnahme 2020 zu nicht-ionisierender Strahlung). Kulturell wirksam: über 200 UK-Sendemasten 2020 in Brand gesetzt (Ofcom-Statistik). Höhepunkt 2019-2020, seit 2024 rückläufig. Verbindet Technophobie mit NWO-Narrativen.',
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
    videoUrl: 'https://www.youtube.com/watch?v=l78s2s7xDwU',
    relatedIds: ['t10', 't12', 't19', 't51', 't56', 't50', 't39']
  },
  {
    id: 't12',
    title: 'Elektrisches Universum',
    shortDescription: 'Velikovsky-inspirierte Kosmologie: Elektromagnetismus statt Gravitation als dominierende kosmische Kraft, erklärt Mythen als Plasma-Ereignisse. Widerspricht fundamentaler Physik (keine Peer-Review-Akzeptanz seit 50 Jahren). Faszination durch alternative Erklärungen für Sonnenprozesse. Nischenpublikum, wissenschaftlich irrelevant.',
    category: Category.PSEUDOSCIENCE,
    dangerLevel: DangerLevel.LOW,
    popularity: 38,
    originYear: '1970er',
    tags: ['Physik', 'Velikovsky', 'Plasma', 'Kosmologie', 'Immanuel Velikovsky', 'Thunderbolts Project', 'Z-Pinch'],
    videoUrl: 'https://www.youtube.com/watch?v=2g3Yc7g7gEw',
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
    videoUrl: 'https://www.youtube.com/watch?v=k3t1q6Z7w7o',
    relatedIds: ['t3', 't11', 't17', 't51', 't39', 't50', 't66']
  },
  {
    id: 't21',
    title: 'HAARP',
    shortDescription: 'Ionosphären-Forschungsanlage in Alaska als Superwaffe umgedeutet: angeblich Wetter-/Erdbebenkontrolle, Gedankenmanipulation. Technisch übertrieben (3,6 MW Leistung ≈ Radiosender), symbolisch mächtig (sichtbare Antennen-Arrays). Prototyp der Geo-Engineering-Angst, Vorbild für 5G/Chemtrails-Narrative.',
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
    shortDescription: 'Platons politische Allegorie (Timaios/Kritias, ca. 360 v. Chr.) über Hybris einer Seemacht, häufig als historischer Bericht gelesen. Vorgeschlagene Lokalisierungen (Santorini, Antarktis, Bahamas) stützen sich nicht auf archäologische Funde. Theosophie (Blavatsky, 1888) integrierte Atlantis als „Wurzelrasse" in ein rassentheoretisches Schema — eine Linie, die später von völkischen und esoterischen Strömungen aufgenommen wurde. Eine der populärsten Einstiegs-Theorien.',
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
    shortDescription: 'Alfred Watkins\' Beobachtung (1921) gerader Linien zwischen Menhiren, Kirchen und Hügeln in der englischen Landschaft. Statistisch erklärt durch Punktdichte und Auswahlbias: bei genügend Punkten lassen sich beliebig viele Linien ziehen (Forrest 1976; Williamson/Bellamy 1983). Die New-Age-Bewegung interpretierte die Linien als Erdenergie-Kanäle und verband sie mit „Sacred Geometry".',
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
    shortDescription: 'Jacques Benvenistes Studie (Nature, 1988) postulierte, Wasser speichere Molekülinformationen auch nach Verdünnung unter die Avogadro-Konstante. Eine durch Nature beauftragte Nachprüfung mit James Randi und Walter Stewart fand keine Replikation; Nature stellte die Ergebnisse 1988 öffentlich in Frage. Die Hypothese dient als Bezugspunkt für Homöopathie-Apologetik. Korreliert mit dokumentierten Verzögerungen evidenzbasierter Behandlungen (Cochrane-Übersichtsarbeit 2014).',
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
    shortDescription: 'Claim of a flat Earth disk with an Antarctic ice wall as its edge. Contradicts satellite data, commercial navigation, GPS geometry, and ~2,400 years of astronomical measurement (Eratosthenes, ca. 240 BCE). Persists since ~2010 in YouTube communities; arguments often rely on direct sensory experience without accounting for curvature effects over distance (NOAA Bedford Level re-test 2015).',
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
    shortDescription: 'Claim that 5G mobile networks act as a mind-control vector or trigger COVID-19. Microwave frequencies do not carry semantic signals (IEEE standards; WHO statement 2020 on non-ionizing radiation). Culturally consequential: over 200 UK cell towers were torched in 2020 (Ofcom statistics). Peaked 2019-2020, declining since 2024. Combines technophobia with NWO narratives.',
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
    videoUrl: 'https://www.youtube.com/watch?v=l78s2s7xDwU',
    relatedIds: ['t10', 't12', 't19', 't51', 't56', 't50', 't39']
  },
  {
    id: 't12',
    title: 'Electric Universe',
    shortDescription: 'Velikovsky-inspired cosmology: electromagnetism instead of gravity as dominant cosmic force, explains myths as plasma events. Contradicts fundamental physics (no peer-review acceptance for 50 years). Fascination through alternative solar process explanations. Niche audience, scientifically irrelevant.',
    category: CategoryEn.PSEUDOSCIENCE,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 38,
    originYear: '1970s',
    tags: ['Physics', 'Velikovsky', 'Plasma', 'Cosmology', 'Immanuel Velikovsky', 'Thunderbolts Project', 'Z-Pinch'],
    videoUrl: 'https://www.youtube.com/watch?v=2g3Yc7g7gEw',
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
    videoUrl: 'https://www.youtube.com/watch?v=k3t1q6Z7w7o',
    relatedIds: ['t3', 't11', 't17', 't51', 't39', 't50', 't66']
  },
  {
    id: 't21',
    title: 'HAARP',
    shortDescription: 'Ionosphere research facility in Alaska reinterpreted as superweapon: allegedly weather/earthquake control, mind manipulation. Technically exaggerated (3.6 MW power ≈ radio station), symbolically powerful (visible antenna arrays). Prototype of geoengineering fear, template for 5G/chemtrails narratives.',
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
    shortDescription: 'Plato\'s political allegory (Timaeus/Critias, ca. 360 BCE) about the hubris of a sea power, often read as a historical report. Proposed locations (Santorini, Antarctica, Bahamas) are not supported by archaeological finds. Theosophy (Blavatsky, 1888) integrated Atlantis as a "Root Race" within a racialised schema — a thread later picked up by völkisch and esoteric currents. Among the most popular gateway theories.',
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
    shortDescription: 'Alfred Watkins\' observation (1921) of straight alignments between menhirs, churches, and hills in the English landscape. Statistically explained by point density and selection bias: with enough points, arbitrarily many lines can be drawn (Forrest 1976; Williamson/Bellamy 1983). The New Age movement reinterpreted the lines as earth-energy channels and tied them to "Sacred Geometry".',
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
    shortDescription: 'Jacques Benveniste\'s Nature study (1988) claimed water stores molecular information even after dilution below the Avogadro constant. A Nature-commissioned re-test with James Randi and Walter Stewart found no replication; Nature publicly questioned the result the same year. The hypothesis is cited in homeopathy apologetics. Correlates with documented delays of evidence-based treatment (Cochrane review 2014).',
    category: CategoryEn.PSEUDOSCIENCE,
    dangerLevel: DangerLevelEn.MEDIUM,
    popularity: 69,
    originYear: '1988 (Benveniste)',
    tags: ['Chemistry', 'Health', 'Homeopathy', 'Water', 'Jacques Benveniste', 'Avogadro', 'James Randi', 'Masaru Emoto'],
    relatedIds: ['t29', 't69']
  }
];