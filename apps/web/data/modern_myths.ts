import { Theory, Category, CategoryEn, DangerLevel, DangerLevelEn } from '../types';

export const MODERN_MYTHS_THEORIES_DE: Theory[] = [
  {
    id: 't8',
    title: 'Bielefeld-Verschwörung',
    shortDescription: 'Achim Helds Usenet-Post (1994): „Bielefeld gibt es nicht“ — Deutschlands erfolgreichstes satirisches Gedankenexperiment. Parodiert Verschwörungslogik durch konsequente Anwendung: Wer Bielefeld kennt, ist eingeweiht; wer es nicht kennt, bestätigt die These. Angela Merkels Augenzwinkern (2012) adelte den Metawitz. Prototyp der Internet-Era-Conspiracy-Satire (Birds Aren\'t Real).',
    category: Category.MODERN_MYTHS,
    dangerLevel: DangerLevel.LOW,
    popularity: 95,
    originYear: '1994',
    tags: ['Satire', 'Deutschland', 'Internet', 'Usenet', 'Achim Held', 'Metawitz', 'Parodie', 'Universitätsstadt'],
    relatedIds: ['t23']
  },
  {
    id: 't13',
    title: 'Majestic 12 (MJ-12)',
    shortDescription: 'Angebliches Geheimkomitee unter US-Präsident Truman, das abgestürzte Raumschiffe verheimlicht haben soll. Grundlage sind Papiere, deren Echtheit nicht belegt ist. Das US-Nationalarchiv durchsuchte die Akten von Luftwaffe, Generalstab und Nationalem Sicherheitsrat und fand keinen Hinweis auf eine solche Gruppe. Bei einem Memo vom 14. Juli 1954 fehlen Briefkopf und Wasserzeichen; der angebliche Verfasser Robert Cutler war an diesem Tag auf Auslandsreise.',
    category: Category.MODERN_MYTHS,
    dangerLevel: DangerLevel.MEDIUM,
    popularity: 60,
    originYear: '1984',
    tags: ['UFO', 'Regierung', 'Dokumente', 'Vertuschung', 'Truman', 'Stanton Friedman', 'AFOSI', 'Cutler-Twining-Memo'],
    relatedIds: ['t17', 't3', 't4', 't15', 't19', 't37']
  },
  {
    id: 't17',
    title: 'Roswell-Zwischenfall',
    shortDescription: 'Behauptung, 1947 sei bei Roswell in New Mexico ein außerirdisches Raumschiff abgestürzt und die Regierung habe Wrack und Insassen versteckt. Tatsächlich barg das Militär dort Trümmer. Die US-Luftwaffe ordnete sie 1994 einem Ballonversuch namens Mogul zu, der damals geheim war. Hinweise auf außerirdisches Material oder Leichen fand sie in den Akten nicht. Die anfängliche Geheimhaltung ist also echt, belegt aber keinen Besuch aus dem All.',
    category: Category.MODERN_MYTHS,
    dangerLevel: DangerLevel.LOW,
    popularity: 98,
    originYear: '1947',
    tags: ['UFO', 'Aliens', 'Area 51', 'Militär', 'Jesse Marcel', 'Project Mogul', 'Alien Autopsy', 'David Grusch'],
    relatedIds: ['t13', 't3', 't19', 't37', 't42']
  },
  {
    id: 't23',
    title: 'Vögel sind nicht real',
    shortDescription: 'Peter McIndoes Performance-Art-Bewegung (2017): Alle Vögel wurden 1959–2001 durch CIA-Überwachungsdrohnen ersetzt, die auf Stromleitungen „aufladen“. Geniale Satire, die konspiratives Denken durch Überaffirmation entlarvt. Van-Touren, Merch-Shop, Rallies — ironischer Aktivismus als Gen-Z-Medienkunst. Bewies, dass Verschwörungsästhetik selbst ohne Inhalt Anhänger generiert.',
    category: Category.MODERN_MYTHS,
    dangerLevel: DangerLevel.LOW,
    popularity: 80,
    originYear: '2017',
    tags: ['Satire', 'Überwachung', 'Internetkultur', 'Drohnen', 'Peter McIndoe', 'CIA', 'Performance Art', 'Gen Z'],
    relatedIds: ['t8', 't6']
  },
  {
    id: 't25',
    title: 'Denver International Airport',
    shortDescription: 'DIA (1995): Baukosten-Explosion ($2→4,8 Mrd.), freimaurerischer Grundstein, Leo Tangumas apokalyptische Wandgemälde, „Bl ucifer“-Skulptur (deren Schöpfer sie tötete) und unterirdische Tunnelsysteme. Flughafen spielt ironisch mit: Alien-Schilder in Bauabschnitten. Ideale Projektionsfläche — real genug zum Staunen, banal genug zum Debunken.',
    category: Category.MODERN_MYTHS,
    dangerLevel: DangerLevel.MEDIUM,
    popularity: 60,
    originYear: '1994',
    tags: ['Flughafen', 'Freimaurer', 'NWO', 'Bunker', 'Blucifer', 'Leo Tanguma', 'Tunnelsystem', 'Gargoylen'],
    relatedIds: ['t5', 't3', 't34']
  },
  {
    id: 't27',
    title: 'Paul is Dead',
    shortDescription: 'Proto-Internet-Verschwörung (1969): „Paul starb beim Autounfall, Faul ersetzte ihn.“ Russ Gibb (WKNR) + Drake-Universität-Studenten analysierten Abbey-Road-Cover (Paul barfuß = Leichnam), „Turn me on, dead man“ (Revolution 9 rückwärts). Erste crowdsourcete Textanalyse-Verschwörung. Unfalsifizierbar — McCartney selbst kann sich nicht „beweisen“. Archetypische Doppelgänger-Paranoia.',
    category: Category.MODERN_MYTHS,
    dangerLevel: DangerLevel.LOW,
    popularity: 85,
    originYear: '1969',
    tags: ['Musik', 'Beatles', 'Doppelgänger', 'Popkultur', 'Abbey Road', 'Revolution 9', 'William Campbell', 'Russ Gibb'],
    relatedIds: ['t4', 't63']
  },
  {
    id: 't31',
    title: 'Bigfoot (Sasquatch)',
    shortDescription: 'Patterson-Gimlin-Film (1967): 7,5 Sekunden, die eine Industrie begründeten. Kryptozoologischer Superstar — 10.000+ Sichtungen (BFRO-Datenbank), DNA-Analysen (stets Bär/Mensch), Thermalkamera-Expeditions-TV. Biologisch unmöglich: Mindestpopulation für Reproduktion (~500) hinterließe Fossilien. Verbindet Native-American-Sasquatch-Tradition mit Wildnis-Romantik.',
    category: Category.MODERN_MYTHS,
    dangerLevel: DangerLevel.LOW,
    popularity: 90,
    originYear: '1958',
    tags: ['Kryptozoologie', 'USA', 'Hominide', 'Natur', 'Patterson-Gimlin-Film', 'BFRO', 'Pacific Northwest', 'Gigantopithecus'],
    relatedIds: ['t32', 't33']
  },
  {
    id: 't32',
    title: 'Monster von Loch Ness',
    shortDescription: 'Surgeon\'s Photograph (1934; 1994 als Spielzeug-U-Boot mit Plastikkopf bekannt geworden). Sonar-Expeditionen (1987 Operation Deepscan, 2023 Largest Loch Ness Search) und eine eDNA-Analyse 2019 (Universität Otago, Gemmell et al.) ergaben hohe Aal-Konzentrationen, keine Reptilien-DNA. Eine Plesiosaurier-Population wäre in einem 6°C-See thermodynamisch nicht haltbar (Plesiosaurier-Stoffwechsel-Studien, Bernard et al., Science 2010). Schottlands meistbesuchte Sehenswürdigkeit, geschätzte £41 Mio. Jahresumsatz.',
    category: Category.MODERN_MYTHS,
    dangerLevel: DangerLevel.LOW,
    popularity: 92,
    originYear: '1933',
    tags: ['Kryptozoologie', 'Schottland', 'Plesiosaurier', 'Wasser', 'Surgeon Photo', 'eDNA', 'Operation Deepscan', 'Tourismus'],
    relatedIds: ['t31', 't33']
  },
  {
    id: 't33',
    title: 'Der Yeti',
    shortDescription: 'Himalaya-Kryptide: Tibetisch „Metoh-Kangmi“ (Schneemann), durch Eric Shiptons Fußabdruck-Foto (1951) westlich popularisiert. Reinhold Messner (1986) identifizierte Yeti als Tibetbär (Ursus arctos pruinosus) — 2017er DNA-Studie bestätigte: alle „Yeti-Proben“ = Bären. Kulturell persistent durch Sherpa-Folklore, Mountaineering-Romantik und Hollywood-Verwertung. Matterhorn der Kryptozoologie.',
    category: Category.MODERN_MYTHS,
    dangerLevel: DangerLevel.LOW,
    popularity: 85,
    originYear: '19. Jh',
    tags: ['Kryptozoologie', 'Himalaya', 'Schnee', 'Mythologie', 'Eric Shipton', 'Reinhold Messner', 'Tibetbär', 'Sherpa'],
    relatedIds: ['t31', 't10']
  },
  {
    id: 't37',
    title: 'Die Greys (Zeta Reticuli)',
    shortDescription: 'Vorstellung von kleinen, dünnen Außerirdischen mit großem Kopf und ovalen Augen, die Menschen entführen. Bekannt wurde sie durch Betty und Barney Hill, die 1961 in New Hampshire entführt worden sein wollen; Einzelheiten kamen erst später unter Hypnose hinzu. Forschende der Universität Harvard erklären solche Erinnerungen durch Schlaflähmung mit Halluzinationen, vorhandene Überzeugungen und Hypnose. Die Befragten glaubten aufrichtig daran und zeigten kaum Anzeichen psychischer Krankheit.',
    category: Category.MODERN_MYTHS,
    dangerLevel: DangerLevel.MEDIUM,
    popularity: 95,
    originYear: '1961 (Hill)',
    tags: ['Aliens', 'Entführung', 'UFO', 'Exobiologie', 'Betty & Barney Hill', 'Budd Hopkins', 'John Mack', 'Schlafparalyse'],
    relatedIds: ['t17', 't13', 't3', 't41', 't40']
  },
  {
    id: 't41',
    title: 'Men In Black (MIB)',
    shortDescription: 'Erzählung von Männern in dunklen Anzügen, die Zeugen von UFO-Sichtungen einschüchtern. 1953 behauptete der UFO-Anhänger Albert Bender, drei von ihnen hätten ihm das Veröffentlichen verboten; Belege legte er nicht vor. Der Autor Gray Barker machte daraus 1956 ein Buch. Ein Weggefährte räumte später ein, gemeinsam mit ihm weitere Geschichten erfunden zu haben. Durch Filme wurde die Figur weltbekannt.',
    category: Category.MODERN_MYTHS,
    dangerLevel: DangerLevel.LOW,
    popularity: 92,
    originYear: '1953 (Barker)',
    tags: ['UFO', 'Regierung', 'Geheimagenten', 'Popkultur', 'Albert Bender', 'Gray Barker', 'John Keel', 'Will Smith'],
    relatedIds: ['t13', 't17', 't37']
  },
  {
    id: 't42',
    title: 'Area 51 (Groom Lake)',
    shortDescription: 'Groom Lake, Nevada: Legitime USAF-Testanlage (U-2, SR-71, F-117 — alles ehemals „UFOs“). Bob Lazars S4-Behauptung (1989, Element 115, Sport Model) machte Area 51 zum UFO-Mekka. CIA bestätigte Existenz erst 2013 (FOIA). „Storm Area 51“-Facebook-Event (2019, 2M RSVPs) zeigte Meme-Potenzial. Echte Geheimhaltung nährt Spekulation, die wiederum echte Projekte tarnt.',
    category: Category.MODERN_MYTHS,
    dangerLevel: DangerLevel.LOW,
    popularity: 99,
    originYear: '1955/1989',
    tags: ['Militär', 'Aliens', 'Technologie', 'Geheim', 'Bob Lazar', 'Groom Lake', 'Storm Area 51', 'Element 115'],
    relatedIds: ['t17', 't13', 't4', 'm2']
  },
  {
    id: 't44',
    title: 'Philadelphia Experiment',
    shortDescription: 'Behauptung, die US-Marine habe 1943 das Kriegsschiff USS Eldridge in Philadelphia unsichtbar gemacht und nach Norfolk versetzt. Die Geschichte geht auf Briefe zurück, die Carl Allen in den 1950er Jahren an den UFO-Autor Morris Jessup schrieb. Nach Angaben der Marine war das Schiff von der Indienststellung im August 1943 bis Jahresende nie in Philadelphia. Mögliches Vorbild: Versuche, Schiffe für Magnetminen „unsichtbar“ zu machen.',
    category: Category.MODERN_MYTHS,
    dangerLevel: DangerLevel.LOW,
    popularity: 80,
    originYear: '1955',
    tags: ['Militär', 'Teleportation', 'Physik', 'Zeitreise', 'USS Eldridge', 'Carl Allen', 'Morris Jessup', 'Einstein'],
    relatedIds: ['t12', 't15', 't52']
  },
  {
    id: 't52',
    title: 'Das Bermuda-Dreieck',
    shortDescription: 'Behauptung, zwischen Miami, Bermuda und Puerto Rico verschwänden Schiffe und Flugzeuge auf unerklärliche Weise. Den Namen prägte Vincent Gaddis 1964 in einer Zeitschrift, Anlass war der Verlust des Marineflugs 19 im Jahr 1945. Laut der US-Behörde NOAA gibt es keinen Beleg, dass dort mehr verschwindet als in anderen großen, viel befahrenen Seegebieten. Stürme, der Golfstrom und flache Gewässer erklären viele Unglücke; einzelne Fälle bleiben ungeklärt.',
    category: Category.MODERN_MYTHS,
    dangerLevel: DangerLevel.LOW,
    popularity: 95,
    originYear: '1950',
    tags: ['Ozean', 'Verschwinden', 'Magnetismus', 'Aliens', 'Flight 19', 'Charles Berlitz', 'USS Cyclops', 'Larry Kusche'],
    relatedIds: ['t51', 't44', 't10']
  },
  {
    id: 't55',
    title: 'Tunguska-Ereignis',
    shortDescription: 'Podkamennaya-Tunguska-Fluss, 30. Juni 1908: 12-Megatonnen-Explosion plättete 2.150 km² Taiga, kein Krater. Kulik-Expedition (1927) fand Schmetterlingsmuster umgeknickter Bäume. Konsens: Steinmeteorit/Komet zerbarst in 5–10 km Höhe (Airburst). Alternativ-Erklärungen: Teslas Wardenclyffe-Strahl (zeitlich unmöglich), Miniatur-Schwarzes-Loch, Antimaterie. Apokalypse-Blaupause für Near-Earth-Object-Forschung.',
    category: Category.MODERN_MYTHS,
    dangerLevel: DangerLevel.LOW,
    popularity: 82,
    originYear: '1908',
    tags: ['Russland', 'Explosion', 'Tesla', 'UFO', 'Airburst', 'Kulik-Expedition', 'Taiga', 'Meteorit'],
    relatedIds: ['t11', 't17']
  },
  {
    id: 't61',
    title: 'Dead Internet Theory',
    shortDescription: 'Agora-Forum-These (2021, Wurzeln 2016): Internet sei seit ~2016–17 „gestorben“ — Großteil des Contents AI/Bot-generiert, echte User marginalisiert, Engagement-Metriken gefälscht. Paradoxerweise durch LLM-Explosion (ChatGPT 2022+) teilweise validiert: AI-Spam-Content explodierte. SEO-Farmen, AI-Fashion-Models, Bot-Kommentare machen These zunehmend prophetisch. Epistemische Krise als Meme.',
    category: Category.MODERN_MYTHS,
    dangerLevel: DangerLevel.MEDIUM,
    popularity: 92,
    originYear: '2016',
    tags: ['Internet', 'KI', 'Bots', 'Manipulation', 'Agora Forum', 'SEO', 'ChatGPT', 'Engagement Farming'],
    relatedIds: ['t22', 't6']
  },
  {
    id: 't63',
    title: 'Avril Lavigne Ersetzt',
    shortDescription: 'Brasilianischer Blogpost (2011, Gabriella): Avril starb 2003 nach Let-Go-Erfolg, ersetzt durch Body-Double Melissa Vandella. „Beweise“: Handschriftänderung, Muttermale, Stilwandel. Twitter-Viral 2017. Kulturell: Paul-is-Dead für Millennials, illustriert parasoziale Beziehungen und Celebrity-Ownership-Gefühl. Avril selbst reagierte amüsiert. Harmlose Popkultur-Archäologie.',
    category: Category.MODERN_MYTHS,
    dangerLevel: DangerLevel.LOW,
    popularity: 78,
    originYear: '2011',
    tags: ['Musik', 'Doppelgänger', 'Popkultur', 'Internet', 'Melissa Vandella', 'Brasilien', 'Parasoziale Beziehung', 'Let Go'],
    relatedIds: ['t27']
  },
  {
    id: 't72',
    title: 'Walt Disney Kälteschlaf',
    shortDescription: 'Urbane Legende seit Disneys Tod (15.12.1966): Sein Körper (oder Kopf) liege kryonisch konserviert unter Disneyland, speziell unter „Pirates of the Caribbean“. Tatsächlich: konventionelle Einäscherung, Forest Lawn Memorial. Erste Kryonik-Konservierung (James Bedford) war einen Monat nach Disneys Tod. Persistiert durch Disneys Technologie-Obsession und Unsterblichkeits-Metaphorik.',
    category: Category.MODERN_MYTHS,
    dangerLevel: DangerLevel.LOW,
    popularity: 85,
    originYear: '1966',
    tags: ['Disney', 'Kryonik', 'Hollywood', 'Tod', 'Forest Lawn', 'James Bedford', 'Pirates of the Caribbean', 'Einäscherung'],
    relatedIds: ['t30']
  },
  {
    id: 't73',
    title: 'Polybius (Arcade)',
    shortDescription: 'Coinop.org-Eintrag (2000): Angebliches Arcade-Game (Portland, OR, 1981) verursachte Amnesie, Schlaflosigkeit, Suizidgedanken. „Men in Black“ sammelten Spieldaten. Kein physisches Cabinet je gefunden. Wahrscheinlich Fusion realer Portland-Arcade-FBI-Razzia (1981, Glücksspiel) + Tempest-Epilepsie-Vorfälle. Perfekte Creepypasta: gruselig, unüberprüfbar, videospiel-nostalgisch.',
    category: Category.MODERN_MYTHS,
    dangerLevel: DangerLevel.LOW,
    popularity: 65,
    originYear: '2000',
    tags: ['Videospiele', 'CIA', 'Mind Control', 'Creepypasta', 'Portland', 'Coinop.org', 'Tempest', 'Arcade'],
    relatedIds: ['m10', 't15']
  }
];

export const MODERN_MYTHS_THEORIES_EN: Theory[] = [
  {
    id: 't8',
    title: 'Bielefeld Conspiracy',
    shortDescription: 'Achim Held\'s Usenet post (1994): "Bielefeld does not exist" — Germany\'s most successful satirical thought experiment. Parodies conspiracy logic through consistent application: anyone who knows Bielefeld is in on it; anyone who doesn\'t confirms the thesis. Angela Merkel\'s winking reference (2012) elevated the meta-joke. Prototype of internet-era conspiracy satire (Birds Aren\'t Real).',
    category: CategoryEn.MODERN_MYTHS,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 95,
    originYear: '1994',
    tags: ['Satire', 'Germany', 'Internet', 'Usenet', 'Achim Held', 'Meta-Joke', 'Parody', 'University City'],
    relatedIds: ['t23']
  },
  {
    id: 't13',
    title: 'Majestic 12 (MJ-12)',
    shortDescription: 'Alleged secret committee under US President Truman that is said to have concealed crashed spacecraft. It rests on papers whose authenticity is not established. The US National Archives searched the records of the Air Force, the Joint Chiefs of Staff, and the National Security Council and found no trace of such a group. A memo dated July 14, 1954, lacks a letterhead and watermark; its supposed author, Robert Cutler, was traveling abroad that day.',
    category: CategoryEn.MODERN_MYTHS,
    dangerLevel: DangerLevelEn.MEDIUM,
    popularity: 60,
    originYear: '1984',
    tags: ['UFO', 'Government', 'Documents', 'Cover-up', 'Truman', 'Stanton Friedman', 'AFOSI', 'Cutler-Twining Memo'],
    relatedIds: ['t17', 't3', 't4', 't15', 't19', 't37']
  },
  {
    id: 't17',
    title: 'Roswell Incident',
    shortDescription: 'Claim that an alien spacecraft crashed near Roswell, New Mexico, in 1947 and that the government hid the wreck and its occupants. The military did recover debris there. In 1994, the US Air Force attributed it to a balloon project named Mogul, which was secret at the time. It found no indication of extraterrestrial material or bodies in the records. The initial secrecy is therefore real, but it is not evidence of a visit from space.',
    category: CategoryEn.MODERN_MYTHS,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 98,
    originYear: '1947',
    tags: ['UFO', 'Aliens', 'Area 51', 'Military', 'Jesse Marcel', 'Project Mogul', 'Alien Autopsy', 'David Grusch'],
    relatedIds: ['t13', 't3', 't19', 't37', 't42']
  },
  {
    id: 't23',
    title: 'Birds Aren\'t Real',
    shortDescription: 'Peter McIndoe\'s performance art movement (2017): All birds were replaced 1959–2001 by CIA surveillance drones that "recharge" on power lines. Brilliant satire exposing conspiratorial thinking through over-affirmation. Van tours, merch shop, rallies — ironic activism as Gen-Z media art. Proved that conspiracy aesthetics generate followers even without substance.',
    category: CategoryEn.MODERN_MYTHS,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 80,
    originYear: '2017',
    tags: ['Satire', 'Surveillance', 'Internet Culture', 'Drones', 'Peter McIndoe', 'CIA', 'Performance Art', 'Gen Z'],
    relatedIds: ['t8', 't6']
  },
  {
    id: 't25',
    title: 'Denver International Airport',
    shortDescription: 'DIA (1995): Construction cost explosion ($2→4.8B), Masonic capstone, Leo Tanguma\'s apocalyptic murals, "Blucifer" sculpture (which killed its creator), and underground tunnel systems. Airport plays along ironically: alien signs in construction zones. Ideal projection screen — real enough to marvel at, mundane enough to debunk.',
    category: CategoryEn.MODERN_MYTHS,
    dangerLevel: DangerLevelEn.MEDIUM,
    popularity: 60,
    originYear: '1994',
    tags: ['Airport', 'Freemasons', 'NWO', 'Bunkers', 'Blucifer', 'Leo Tanguma', 'Tunnels', 'Gargoyles'],
    relatedIds: ['t5', 't3', 't34']
  },
  {
    id: 't27',
    title: 'Paul is Dead',
    shortDescription: 'Proto-internet conspiracy (1969): "Paul died in a car crash, Faul replaced him." Russ Gibb (WKNR) + Drake University students analyzed Abbey Road cover (barefoot Paul = corpse), "Turn me on, dead man" (Revolution 9 backwards). First crowdsourced textual analysis conspiracy. Unfalsifiable — McCartney himself can\'t "prove" his identity. Archetypal doppelgänger paranoia.',
    category: CategoryEn.MODERN_MYTHS,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 85,
    originYear: '1969',
    tags: ['Music', 'Beatles', 'Look-alike', 'Pop Culture', 'Abbey Road', 'Revolution 9', 'William Campbell', 'Russ Gibb'],
    relatedIds: ['t4', 't63']
  },
  {
    id: 't31',
    title: 'Bigfoot (Sasquatch)',
    shortDescription: 'Patterson-Gimlin film (1967): 7.5 seconds that founded an industry. Cryptozoological superstar — 10,000+ sightings (BFRO database), DNA analyses (always bear/human), thermal camera expedition TV. Biologically impossible: minimum breeding population (~500) would leave fossils. Combines Native American Sasquatch tradition with wilderness romanticism.',
    category: CategoryEn.MODERN_MYTHS,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 90,
    originYear: '1958',
    tags: ['Cryptozoology', 'USA', 'Hominid', 'Nature', 'Patterson-Gimlin Film', 'BFRO', 'Pacific Northwest', 'Gigantopithecus'],
    relatedIds: ['t32', 't33']
  },
  {
    id: 't32',
    title: 'Loch Ness Monster',
    shortDescription: 'Surgeon\'s Photograph (1934; revealed in 1994 as a toy submarine with a plastic head). Sonar expeditions (1987 Operation Deepscan, 2023 Largest Loch Ness Search) and a 2019 eDNA analysis (University of Otago, Gemmell et al.) returned high eel concentrations and no reptilian DNA. A plesiosaur population would not be thermodynamically viable in a 6°C lake (plesiosaur metabolism studies, Bernard et al., Science 2010). Scotland\'s most visited attraction, estimated £41M annual revenue.',
    category: CategoryEn.MODERN_MYTHS,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 92,
    originYear: '1933',
    tags: ['Cryptozoology', 'Scotland', 'Plesiosaur', 'Water', 'Surgeon Photo', 'eDNA', 'Operation Deepscan', 'Tourism'],
    relatedIds: ['t31', 't33']
  },
  {
    id: 't33',
    title: 'The Yeti',
    shortDescription: 'Himalayan cryptid: Tibetan "Metoh-Kangmi" (snowman), popularized in the West by Eric Shipton\'s footprint photo (1951). Reinhold Messner (1986) identified the Yeti as Tibetan brown bear (Ursus arctos pruinosus) — 2017 DNA study confirmed: all "Yeti samples" = bears. Culturally persistent through Sherpa folklore, mountaineering romanticism, and Hollywood. The Matterhorn of cryptozoology.',
    category: CategoryEn.MODERN_MYTHS,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 85,
    originYear: '19th C',
    tags: ['Cryptozoology', 'Himalayas', 'Snow', 'Mythology', 'Eric Shipton', 'Reinhold Messner', 'Tibetan Bear', 'Sherpa'],
    relatedIds: ['t31', 't10']
  },
  {
    id: 't37',
    title: 'The Greys (Zeta Reticuli)',
    shortDescription: 'Idea of small, thin aliens with large heads and oval eyes who abduct people. It became known through Betty and Barney Hill, who said they were abducted in New Hampshire in 1961; details were added only later under hypnosis. Researchers at Harvard University explain such memories by sleep paralysis with hallucinations, existing beliefs, and hypnosis. The people they interviewed sincerely believed it and showed little evidence of mental illness.',
    category: CategoryEn.MODERN_MYTHS,
    dangerLevel: DangerLevelEn.MEDIUM,
    popularity: 95,
    originYear: '1961 (Hill)',
    tags: ['Aliens', 'Abduction', 'UFO', 'Exobiology', 'Betty & Barney Hill', 'Budd Hopkins', 'John Mack', 'Sleep Paralysis'],
    relatedIds: ['t17', 't13', 't3', 't41', 't40']
  },
  {
    id: 't41',
    title: 'Men In Black (MIB)',
    shortDescription: 'Story of men in dark suits who intimidate witnesses of UFO sightings. In 1953, the UFO enthusiast Albert Bender claimed that three of them had forbidden him to publish; he offered no evidence. The author Gray Barker turned this into a book in 1956. A companion later admitted to having invented further stories with him. Films made the figure known worldwide.',
    category: CategoryEn.MODERN_MYTHS,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 92,
    originYear: '1953 (Barker)',
    tags: ['UFO', 'Government', 'Secret Agents', 'Pop Culture', 'Albert Bender', 'Gray Barker', 'John Keel', 'Will Smith'],
    relatedIds: ['t13', 't17', 't37']
  },
  {
    id: 't42',
    title: 'Area 51 (Groom Lake)',
    shortDescription: 'Groom Lake, Nevada: Legitimate USAF test facility (U-2, SR-71, F-117 — all former "UFOs"). Bob Lazar\'s S4 claim (1989, Element 115, Sport Model) turned Area 51 into UFO mecca. CIA confirmed existence only in 2013 (FOIA). "Storm Area 51" Facebook event (2019, 2M RSVPs) demonstrated meme potential. Real secrecy feeds speculation, which in turn camouflages real projects.',
    category: CategoryEn.MODERN_MYTHS,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 99,
    originYear: '1955/1989',
    tags: ['Military', 'Aliens', 'Technology', 'Secret', 'Bob Lazar', 'Groom Lake', 'Storm Area 51', 'Element 115'],
    relatedIds: ['t17', 't13', 't4', 'm2']
  },
  {
    id: 't44',
    title: 'Philadelphia Experiment',
    shortDescription: 'Claim that the US Navy made the warship USS Eldridge invisible in Philadelphia in 1943 and moved it to Norfolk. The story goes back to letters that Carl Allen wrote to the UFO author Morris Jessup in the 1950s. According to the Navy, the ship was never in Philadelphia between its commissioning in August 1943 and the end of that year. A possible model: experiments to make ships “invisible” to magnetic mines.',
    category: CategoryEn.MODERN_MYTHS,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 80,
    originYear: '1955',
    tags: ['Military', 'Teleportation', 'Physics', 'Time Travel', 'USS Eldridge', 'Carl Allen', 'Morris Jessup', 'Einstein'],
    relatedIds: ['t12', 't15', 't52']
  },
  {
    id: 't52',
    title: 'Bermuda Triangle',
    shortDescription: 'Claim that ships and planes vanish inexplicably between Miami, Bermuda, and Puerto Rico. Vincent Gaddis coined the name in a magazine in 1964, prompted by the loss of Navy Flight 19 in 1945. According to the US agency NOAA, there is no evidence that more disappears there than in other large, well-traveled areas of the ocean. Storms, the Gulf Stream, and shallow waters explain many accidents; individual cases remain unexplained.',
    category: CategoryEn.MODERN_MYTHS,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 95,
    originYear: '1950',
    tags: ['Ocean', 'Disappearances', 'Magnetism', 'Aliens', 'Flight 19', 'Charles Berlitz', 'USS Cyclops', 'Larry Kusche'],
    relatedIds: ['t51', 't44', 't10']
  },
  {
    id: 't55',
    title: 'Tunguska Event',
    shortDescription: 'Podkamennaya Tunguska River, June 30, 1908: 12-megaton explosion flattened 2,150 km² of taiga, no crater. Kulik expedition (1927) found butterfly pattern of felled trees. Consensus: stony meteorite/comet burst at 5–10 km altitude (airburst). Alternative explanations: Tesla\'s Wardenclyffe beam (temporally impossible), miniature black hole, antimatter. Apocalypse blueprint for Near-Earth Object research.',
    category: CategoryEn.MODERN_MYTHS,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 82,
    originYear: '1908',
    tags: ['Russia', 'Explosion', 'Tesla', 'UFO', 'Airburst', 'Kulik Expedition', 'Taiga', 'Meteorite'],
    relatedIds: ['t11', 't17']
  },
  {
    id: 't61',
    title: 'Dead Internet Theory',
    shortDescription: 'Agora forum thesis (2021, roots in 2016): Internet allegedly "died" around 2016–17 — most content AI/bot-generated, real users marginalized, engagement metrics faked. Paradoxically partially validated by LLM explosion (ChatGPT 2022+): AI spam content exploded. SEO farms, AI fashion models, bot comments make thesis increasingly prophetic. Epistemic crisis as meme.',
    category: CategoryEn.MODERN_MYTHS,
    dangerLevel: DangerLevelEn.MEDIUM,
    popularity: 92,
    originYear: '2016',
    tags: ['Internet', 'AI', 'Bots', 'Manipulation', 'Agora Forum', 'SEO', 'ChatGPT', 'Engagement Farming'],
    relatedIds: ['t22', 't6']
  },
  {
    id: 't63',
    title: 'Avril Lavigne Replaced',
    shortDescription: 'Brazilian blog post (2011, Gabriella): Avril died in 2003 after Let Go success, replaced by body double Melissa Vandella. "Evidence": handwriting changes, moles, style shift. Twitter viral 2017. Culturally: Paul is Dead for millennials, illustrates parasocial relationships and celebrity ownership psychology. Avril herself responded with amusement. Harmless pop culture archaeology.',
    category: CategoryEn.MODERN_MYTHS,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 78,
    originYear: '2011',
    tags: ['Music', 'Doppelganger', 'Pop Culture', 'Internet', 'Melissa Vandella', 'Brazil', 'Parasocial Relationship', 'Let Go'],
    relatedIds: ['t27']
  },
  {
    id: 't72',
    title: 'Walt Disney Cryogenics',
    shortDescription: 'Urban legend since Disney\'s death (Dec 15, 1966): His body (or head) lies cryonically preserved beneath Disneyland, specifically under "Pirates of the Caribbean." Actually: conventional cremation, Forest Lawn Memorial. First cryonic preservation (James Bedford) occurred one month after Disney\'s death. Persists through Disney\'s technology obsession and immortality metaphor.',
    category: CategoryEn.MODERN_MYTHS,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 85,
    originYear: '1966',
    tags: ['Disney', 'Cryonics', 'Hollywood', 'Death', 'Forest Lawn', 'James Bedford', 'Pirates of the Caribbean', 'Cremation'],
    relatedIds: ['t30']
  },
  {
    id: 't73',
    title: 'Polybius (Arcade Game)',
    shortDescription: 'Coinop.org entry (2000): Alleged arcade game (Portland, OR, 1981) caused amnesia, insomnia, suicidal thoughts. "Men in Black" collected game data. No physical cabinet ever found. Likely fusion of real Portland arcade FBI raid (1981, gambling) + Tempest epilepsy incidents. Perfect creepypasta: eerie, unverifiable, video game nostalgia. Multiple indie recreations.',
    category: CategoryEn.MODERN_MYTHS,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 65,
    originYear: '2000',
    tags: ['Video Games', 'CIA', 'Mind Control', 'Creepypasta', 'Portland', 'Coinop.org', 'Tempest', 'Arcade'],
    relatedIds: ['m10', 't15']
  }
];
