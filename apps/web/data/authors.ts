import { Author } from '../types';
import type { SeedAuthor } from './authorSeed';
import { CHECKED_LIVING_AUTHORS } from './authors.checked';

/**
 * People whose year of death is recorded. Living people whose profile has been checked against sources are in
 * authors.checked.ts; the others, and people of whom it is not known, are in authors.unreviewed.ts, which is not
 * part of the app (#162, #139).
 */
export const DECEASED_AUTHORS: SeedAuthor[] = [
  {
    id: 'a18',
    name: 'Erich von Däniken',
    lifespan: '1935–2026',
    nationality: 'Swiss',
    imagePlaceholder: 'ED',
    bioDe:
      'Schweizer Autor, dessen Buch „Erinnerungen an die Zukunft“ (1968, englisch „Chariots of the Gods?“) die These von außerirdischen Besuchern in der Frühgeschichte zum weltweiten Bestseller machte. 1970 verurteilte ihn ein Schweizer Gericht wegen Veruntreuung, Betrugs und Urkundenfälschung zu dreieinhalb Jahren Gefängnis, von denen er eines verbüßte. Später räumte er ein, die von ihm beschriebene Höhle in Ecuador nie betreten zu haben. Die Archäologie weist seine Deutungen zurück; Carl Sagan schrieb 1980, er kenne keine Bücher, die so voller logischer und sachlicher Fehler seien. Er starb im Januar 2026 im Alter von 90 Jahren.',
    bioEn:
      'Swiss author whose book "Chariots of the Gods?" (1968) made the idea of extraterrestrial visitors in prehistory a worldwide bestseller. In 1970 a Swiss court sentenced him to three and a half years in prison for embezzlement, fraud and forgery, of which he served one. He later admitted that he had never been inside the Ecuadorian cave he had described. Archaeology rejects his interpretations; Carl Sagan wrote in 1980 that he knew of no books "so riddled with logical and factual errors". He died in January 2026, aged 90.',
    focusAreas: ['Ancient Astronauts', 'Pseudoarchaeology'],
    keyWorks: ['Chariots of the Gods? (1968)', 'Arrival of the Gods (1998)'],
    sources: [
      { label: 'Wikipedia: Erich von Däniken', url: 'https://en.wikipedia.org/wiki/Erich_von_D%C3%A4niken' },
      { label: 'swissinfo.ch, 11 January 2026: Erich von Däniken has died', url: 'https://www.swissinfo.ch/eng/culture/the-german-language-writer-erich-von-d%c3%a4niken-has-died/90756950' },
    ],
    checkedOn: '2026-12-02',
  },
  {
    id: 'a1',
    name: 'Antony C. Sutton',
    lifespan: '1925–2002',
    nationality: 'British-American',
    imagePlaceholder: 'AS',
    bioDe: 'Antony Cyril Sutton war ein Ökonom und Historiker, der vor allem für seine detaillierten Studien über die Unterstützung westlicher Wall-Street-Banken für totalitäre Regime bekannt ist. Er argumentierte, dass westliche Technologie und Finanzierung sowohl den Aufstieg der Sowjetunion als auch Nazi-Deutschlands ermöglichten.',
    bioEn: 'Antony Cyril Sutton was an economist and historian best known for his detailed studies of Western Wall Street banking support for totalitarian regimes. He argued that Western technology and financing enabled the rise of both the Soviet Union and Nazi Germany.',
    focusAreas: ['Economics', 'History', 'Wall Street', 'Secret Societies'],
    keyWorks: [
      'Wall Street and the Bolshevik Revolution (1974)',
      'Wall Street and the Rise of Hitler (1976)',
      'America\'s Secret Establishment: An Introduction to the Order of Skull & Bones (1983)'
    ]
  },
  {
    id: 'a2',
    name: 'Gary Allen',
    lifespan: '1936–1986',
    nationality: 'American',
    imagePlaceholder: 'GA',
    bioDe: 'Gary Allen war ein konservativer Journalist und Aktivist der John Birch Society. Sein Buch "Die Insider" verkaufte sich millionenfach und popularisierte die Theorie, dass eine kleine Gruppe internationaler Bankiers (u.a. Rockefeller) die Weltpolitik steuert, um eine sozialistische Weltregierung zu errichten.',
    bioEn: 'Gary Allen was a conservative journalist and activist for the John Birch Society. His book "None Dare Call It Conspiracy" sold millions and popularized the theory that a small group of international bankers (including Rockefeller) control world politics to establish a socialist world government.',
    focusAreas: ['Politics', 'NWO', 'Banking'],
    keyWorks: [
      'None Dare Call It Conspiracy (1971)',
      'The Rockefeller File (1976)'
    ]
  },
  {
    id: 'a3',
    name: 'Carroll Quigley',
    lifespan: '1910–1977',
    nationality: 'American',
    imagePlaceholder: 'CQ',
    bioDe: 'Quigley war Historiker an der Georgetown University und Mentor von Bill Clinton. Er ist kein klassischer Verschwörungstheoretiker, aber sein Werk "Tragedy and Hope" wird oft zitiert, da er darin die Existenz eines anglo-amerikanischen Elite-Netzwerks (Round Table Groups) bestätigte, dem er nahestand, dessen Ziele er jedoch nicht als bösartig ansah.',
    bioEn: 'Quigley was a historian at Georgetown University and mentor to Bill Clinton. He is not a classic conspiracy theorist, but his work "Tragedy and Hope" is often cited because he confirmed the existence of an Anglo-American elite network (Round Table Groups), which he was close to, but whose goals he did not view as malicious.',
    focusAreas: ['History', 'Geopolitics', 'Academia'],
    keyWorks: [
      'Tragedy and Hope: A History of the World in Our Time (1966)',
      'The Anglo-American Establishment (1981)'
    ]
  },
  {
    id: 'a4',
    name: 'William Cooper',
    lifespan: '1943–2001',
    nationality: 'American',
    imagePlaceholder: 'WC',
    bioDe: 'William "Bill" Cooper war ein ehemaliger Marinegeheimdienstler und Radiomoderator. Sein Buch "Behold a Pale Horse" ist eine Bibel der modernen Verschwörungskultur, die UFOs, JFK und die Neue Weltordnung verbindet. Er sagte angeblich 9/11 voraus (Juni 2001) und starb bei einer Schießerei mit der Polizei.',
    bioEn: 'William "Bill" Cooper was a former Naval Intelligence Briefing Team member and radio host. His book "Behold a Pale Horse" is a bible of modern conspiracy culture, linking UFOs, JFK, and the New World Order. He allegedly predicted 9/11 (June 2001) and died in a shootout with police.',
    focusAreas: ['UFOs', 'NWO', 'Secret Government', 'Milab'],
    keyWorks: [
      'Behold a Pale Horse (1991)'
    ]
  },
  {
    id: 'a6',
    name: 'Jim Marrs',
    lifespan: '1943–2017',
    nationality: 'American',
    imagePlaceholder: 'JM',
    bioDe: 'Jim Marrs war ein Journalist der New York Times Bestsellerliste. Sein Buch "Crossfire" war eine Hauptquelle für Oliver Stones Film "JFK". Er schrieb umfassend über UFOs, Telepathie, Geheimbünde und Nazi-Technologie.',
    bioEn: 'Jim Marrs was a New York Times bestselling journalist. His book "Crossfire" was a primary source for Oliver Stone\'s film "JFK". He wrote extensively on UFOs, telepathy, secret societies, and Nazi technology.',
    focusAreas: ['JFK', 'UFOs', 'Secret Societies', 'Remote Viewing'],
    keyWorks: [
      'Crossfire: The Plot That Killed Kennedy (1989)',
      'Rule by Secrecy (2000)',
      'Alien Agenda (1997)'
    ]
  },
  {
    id: 'a10',
    name: 'Eustace Mullins',
    lifespan: '1923–2010',
    nationality: 'American',
    imagePlaceholder: 'EM',
    bioDe: 'Ein Protegé des Dichters Ezra Pound. Mullins schrieb das erste Buch, das die Federal Reserve als Verschwörung darstellte. Sein Werk ist oft antisemitisch geprägt und konzentriert sich auf die "biologische" Kriegsführung gegen die Menschheit.',
    bioEn: 'A protégé of poet Ezra Pound. Mullins wrote the first book depicting the Federal Reserve as a conspiracy. His work is often antisemitic and focuses on "biological" warfare against humanity.',
    focusAreas: ['Banking', 'Health', 'Federal Reserve'],
    keyWorks: [
      'The Secrets of the Federal Reserve (1952)',
      'Murder by Injection (1988)'
    ]
  },
  {
    id: 'a14',
    name: 'Zecharia Sitchin',
    lifespan: '1920–2010',
    nationality: 'Azerbaijani-American',
    imagePlaceholder: 'ZS',
    bioDe: 'Übersetzte sumerische Keilschrifttafeln (umstritten) und behauptete, die Menschheit sei von den Anunnaki vom Planeten Nibiru als Arbeitssklaven gentechnisch erschaffen worden.',
    bioEn: 'Translated Sumerian cuneiform tablets (controversially) and claimed humanity was genetically engineered by the Anunnaki from the planet Nibiru to serve as slave labor.',
    focusAreas: ['Ancient Aliens', 'Sumerian', 'Nibiru', 'Anunnaki'],
    keyWorks: [
      'The 12th Planet (1976)',
      'The Stairway to Heaven (1980)'
    ]
  },
  {
    id: 'a16',
    name: 'John Keel',
    lifespan: '1930–2009',
    nationality: 'American',
    imagePlaceholder: 'JK',
    bioDe: 'Journalist und Forscher des Paranormalen. Er prägte den Begriff "Ultraterrestrials" und untersuchte den Mothman-Mythos. Für Keel sind UFOs, Geister und Monster Manifestationen derselben manipulativen Kraft.',
    bioEn: 'Journalist and researcher of the paranormal. He coined the term "Ultraterrestrials" and investigated the Mothman myth. For Keel, UFOs, ghosts, and monsters are manifestations of the same manipulative force.',
    focusAreas: ['Mothman', 'Ultraterrestrials', 'Fortiana'],
    keyWorks: [
      'The Mothman Prophecies (1975)',
      'Operation Trojan Horse (1970)'
    ]
  },
  {
    id: 'a17',
    name: 'John Mack',
    lifespan: '1929–2004',
    nationality: 'American',
    imagePlaceholder: 'JMa',
    bioDe: 'Psychiater an der Harvard Medical School und Pulitzer-Preisträger. Er untersuchte Hunderte Fälle von angeblichen Alien-Entführungen und kam zu dem Schluss, dass das Phänomen real ist und eine spirituelle Transformation darstellt.',
    bioEn: 'Psychiatrist at Harvard Medical School and Pulitzer Prize winner. He investigated hundreds of cases of alleged alien abductions and concluded that the phenomenon is real and represents a spiritual transformation.',
    focusAreas: ['Abductions', 'Psychiatry', 'Spirituality'],
    keyWorks: [
      'Abduction: Human Encounters with Aliens (1994)'
    ]
  },
  {
    id: 'a30',
    name: 'Jordan Maxwell',
    lifespan: '1940–2022',
    nationality: 'American',
    imagePlaceholder: 'JMx',
    bioDe: 'Ein Pionier der Verschwörungsforschung, spezialisiert auf geheime Symbole, Wortursprünge (Etymologie) und das "Maritime Recht". Mentor vieler moderner Autoren.',
    bioEn: 'A pioneer of conspiracy research specializing in secret symbols, etymology, and "Maritime Law". Mentor to many modern authors.',
    focusAreas: ['Occult Symbols', 'Maritime Law', 'Religion'],
    keyWorks: ['Matrix of Power (2000)', 'Zeitgeist (Consultant)']
  },
  {
    id: 'a31',
    name: 'Charles Fort',
    lifespan: '1874–1932',
    nationality: 'American',
    imagePlaceholder: 'CF',
    bioDe: 'Der Urvater der Anomalistik. Fort sammelte Berichte über wissenschaftlich nicht erklärbare Phänomene (Froschregen, Poltergeister) und kritisierte den Dogmatismus der Wissenschaft. Seine Arbeit begründete die "Forteana".',
    bioEn: 'The founding father of anomalistics. Fort compiled records of scientifically unexplained phenomena (rains of frogs, poltergeists) and criticized scientific dogmatism. His work laid the foundation for "Forteana".',
    focusAreas: ['Anomalistics', 'Paranormal', 'Science Critique'],
    keyWorks: ['The Book of the Damned (1919)', 'New Lands (1923)']
  },
  {
    id: 'a32',
    name: 'Philip K. Dick',
    lifespan: '1928–1982',
    nationality: 'American',
    imagePlaceholder: 'PKD',
    bioDe: 'Visionärer Sci-Fi-Autor, dessen Werke (Blade Runner, Minority Report) oft die Realität als Simulation oder Täuschung in Frage stellten. Seine "Exegesis" beschreibt persönliche mystische Erfahrungen einer höheren Intelligenz (VALIS).',
    bioEn: 'Visionary sci-fi author whose works (Blade Runner, Minority Report) often questioned reality as a simulation or deception. His "Exegesis" details personal mystical experiences with a higher intelligence (VALIS).',
    focusAreas: ['Simulation Theory', 'Gnosticism', 'Paranoia', 'AI'],
    keyWorks: ['VALIS (1981)', 'A Scanner Darkly (1977)', 'The Exegesis']
  },
  {
    id: 'a33',
    name: 'Robert Anton Wilson',
    lifespan: '1932–2007',
    nationality: 'American',
    imagePlaceholder: 'RAW',
    bioDe: 'Autor, Futurist und Agnostiker. Mitautor der Illuminatus!-Trilogie. Er propagierte den "Modell-Agnostizismus" – die Idee, dass das Gehirn seine eigene Realität konstruiert (Realitätstunnel) und Verschwörungen oft Projektionen sind.',
    bioEn: 'Author, futurist, and agnostic. Co-author of the Illuminatus! Trilogy. He promoted "model agnosticism" – the idea that the brain constructs its own reality (reality tunnels) and that conspiracies are often projections.',
    focusAreas: ['Discordianism', 'Consciousness', 'Quantum Psychology', 'Illuminati'],
    keyWorks: ['The Illuminatus! Trilogy (1975)', 'Cosmic Trigger (1977)', 'Prometheus Rising (1983)']
  },
  {
    id: 'a34',
    name: 'Aleister Crowley',
    lifespan: '1875–1947',
    nationality: 'British',
    imagePlaceholder: 'ACr',
    bioDe: 'Okkultist und Gründer der Religion Thelema. Er bezeichnete sich selbst als "Das Große Tier 666". Seine Lehren beeinflussten moderne Geheimbünde und die Popkultur massiv, oft fälschlicherweise mit Satanismus gleichgesetzt.',
    bioEn: 'Occultist and founder of the religion Thelema. He referred to himself as "The Great Beast 666". His teachings heavily influenced modern secret societies and pop culture, often mistakenly equated with Satanism.',
    focusAreas: ['Occult', 'Magick', 'Secret Societies', 'Thelema'],
    keyWorks: ['The Book of the Law (1904)', 'Magick in Theory and Practice (1929)']
  },
  {
    id: 'a35',
    name: 'Helena Blavatsky',
    lifespan: '1831–1891',
    nationality: 'Russian-American',
    imagePlaceholder: 'HPB',
    bioDe: 'Mitbegründerin der Theosophischen Gesellschaft. Ihre Lehren über "Wurzelrassen", Atlantis und aufgestiegene Meister (Mahatmas) bildeten die Basis für spätere New-Age-Bewegungen und Ariosophie-Theorien.',
    bioEn: 'Co-founder of the Theosophical Society. Her teachings on "root races", Atlantis, and ascended masters (Mahatmas) formed the basis for later New Age movements and Ariosophy theories.',
    focusAreas: ['Theosophy', 'Esoteric History', 'Atlantis', 'Root Races'],
    keyWorks: ['The Secret Doctrine (1888)', 'Isis Unveiled (1877)']
  },
  {
    id: 'a36',
    name: 'Stanton Friedman',
    lifespan: '1934–2019',
    nationality: 'American-Canadian',
    imagePlaceholder: 'SF',
    bioDe: 'Nuklearphysiker und der erste zivile Forscher, der sich ernsthaft mit dem Roswell-Zwischenfall befasste. Er argumentierte wissenschaftlich für die extraterrestrische Herkunft von UFOs und kritisierte das "Lacher-Curtain" der Regierung.',
    bioEn: 'Nuclear physicist and the first civilian researcher to seriously investigate the Roswell incident. He argued scientifically for the extraterrestrial origin of UFOs and criticized the government\'s "laughter curtain".',
    focusAreas: ['UFOs', 'Roswell', 'MJ-12', 'Physics'],
    keyWorks: ['Crash at Corona (1992)', 'Top Secret/Majic (1996)']
  },
  {
    id: 'a39',
    name: 'Serge Monast',
    lifespan: '1945–1996',
    nationality: 'Canadian',
    imagePlaceholder: 'SM',
    bioDe: 'Journalist aus Québec, der die Details des "Project Blue Beam" enthüllte. Er behauptete, die NASA plane eine gefälschte Wiederkunft Christi mittels Hologrammen. Er starb unter mysteriösen Umständen.',
    bioEn: 'Québec journalist who exposed the details of "Project Blue Beam". He claimed NASA plans a faked Second Coming of Christ using holograms. He died under mysterious circumstances.',
    focusAreas: ['Project Blue Beam', 'NWO', 'Masonic Conspiracies'],
    keyWorks: ['Project Blue Beam (NASA) (1994)']
  },
  {
    id: 'a42',
    name: 'Aldous Huxley',
    lifespan: '1894–1963',
    nationality: 'British',
    imagePlaceholder: 'AH',
    bioDe: 'Schriftsteller und Philosoph. Sein Roman "Schöne neue Welt" und seine Essays über Psychedelika (Pforten der Wahrnehmung) und Propaganda (Brave New World Revisited) sind Standardwerke der Systemkritik.',
    bioEn: 'Writer and philosopher. His novel "Brave New World" and his essays on psychedelics (The Doors of Perception) and propaganda (Brave New World Revisited) are standard works of system criticism.',
    focusAreas: ['Dystopia', 'Social Engineering', 'Psychedelics', 'Consciousness'],
    keyWorks: ['Brave New World (1932)', 'The Doors of Perception (1954)']
  },
  {
    id: 'a43',
    name: 'George Orwell',
    lifespan: '1903–1950',
    nationality: 'British',
    imagePlaceholder: 'GO',
    bioDe: 'Eigentlich Eric Arthur Blair. Sein Werk "1984" prägte Begriffe wie "Big Brother" und "Gedankenverbrechen". Er warnte vor totalitärer Überwachung und der Manipulation von Sprache und Wahrheit.',
    bioEn: 'Born Eric Arthur Blair. His work "1984" coined terms like "Big Brother" and "Thoughtcrime". He warned of totalitarian surveillance and the manipulation of language and truth.',
    focusAreas: ['Totalitarianism', 'Surveillance', 'Propaganda', 'Language Control'],
    keyWorks: ['1984 (1949)', 'Animal Farm (1945)']
  },
  {
    id: 'a44',
    name: 'Hunter S. Thompson',
    lifespan: '1937–2005',
    nationality: 'American',
    imagePlaceholder: 'HST',
    bioDe: 'Begründer des Gonzo-Journalismus. Seine extremen Reportagen über die amerikanische Politik und Kultur deuteten oft auf tiefere, dunklere Korruption hin (z.B. Andeutungen über Elite-Pädophilie in Washington).',
    bioEn: 'Founder of Gonzo journalism. His extreme reporting on American politics and culture often hinted at deeper, darker corruption (e.g., allusions to elite pedophilia in Washington).',
    focusAreas: ['Politics', 'Drugs', 'Counterculture', 'Corruption'],
    keyWorks: ['Fear and Loathing in Las Vegas (1971)', 'Hell\'s Angels (1966)']
  },
  {
    id: 'a45',
    name: 'Terence McKenna',
    lifespan: '1946–2000',
    nationality: 'American',
    imagePlaceholder: 'TMK',
    bioDe: 'Ethnobotaniker und Mystiker. Er entwickelte die "Timewave Zero"-Theorie (Ende der Zeit 2012) und sprach über den Kontakt mit Maschinen-Elfen durch DMT. Eine Ikone der psychedelischen Gegenkultur.',
    bioEn: 'Ethnobotanist and mystic. He developed the "Timewave Zero" theory (end of time in 2012) and spoke of contact with machine elves via DMT. An icon of the psychedelic counterculture.',
    focusAreas: ['Psychedelics', 'Timewave Zero', 'Consciousness', 'Evolution'],
    keyWorks: ['Food of the Gods (1992)', 'The Archaic Revival (1991)']
  },
  {
    id: 'a46',
    name: 'Nikola Tesla',
    lifespan: '1856–1943',
    nationality: 'Serbian-American',
    imagePlaceholder: 'NT',
    bioDe: 'Erfinder des Wechselstroms. Um ihn ranken sich Mythen über "Freie Energie", Todesstrahlen und die Beschlagnahmung seiner Unterlagen durch das FBI nach seinem Tod (Trump-Verbindung).',
    bioEn: 'Inventor of alternating current. Myths surround him regarding "Free Energy", death rays, and the seizure of his papers by the FBI after his death (Trump connection).',
    focusAreas: ['Free Energy', 'Physics', 'Suppressed Tech', 'Wireless Power'],
    keyWorks: ['My Inventions (Autobiography)']
  },
  {
    id: 'a47',
    name: 'Stanley Kubrick',
    lifespan: '1928–1999',
    nationality: 'American',
    imagePlaceholder: 'SK',
    bioDe: 'Regisseur, dem nachgesagt wird, er habe die Mondlandung inszeniert. Sein letzter Film "Eyes Wide Shut" gilt vielen als Enthüllung echter Elite-Rituale, wofür er angeblich ermordet wurde.',
    bioEn: 'Director rumored to have staged the moon landing. His final film "Eyes Wide Shut" is considered by many as an exposure of real elite rituals, for which he was allegedly murdered.',
    focusAreas: ['Film', 'Symbolism', 'Moon Landing', 'Elite Rituals'],
    keyWorks: ['2001: A Space Odyssey (1968)', 'Eyes Wide Shut (1999)']
  },
  {
    id: 'a48',
    name: 'H.P. Lovecraft',
    lifespan: '1890–1937',
    nationality: 'American',
    imagePlaceholder: 'HPL',
    bioDe: 'Autor von Horror-Fiction. Sein Cthulhu-Mythos über "Große Alte", die vor den Menschen die Erde beherrschten, beeinflusste moderne Theorien über antike Astronauten und okkulte Dimensionen massiv.',
    bioEn: 'Horror fiction author. His Cthulhu Mythos about "Great Old Ones" ruling Earth before humans heavily influenced modern theories about ancient astronauts and occult dimensions.',
    focusAreas: ['Cosmic Horror', 'Ancient Gods', 'Occult', 'Forbidden Knowledge'],
    keyWorks: ['The Call of Cthulhu (1928)', 'The Shadow over Innsmouth (1936)']
  },
  {
    id: 'a49',
    name: 'L. Ron Hubbard',
    lifespan: '1911–1986',
    nationality: 'American',
    imagePlaceholder: 'LRH',
    bioDe: 'Science-Fiction-Autor und Gründer von Scientology. Seine Verbindungen zum Okkultisten Jack Parsons (Babalon Working) und seine Lehren über außerirdische Zivilisationen (Xenu) sind zentral für viele Verschwörungsnarrative.',
    bioEn: 'Science fiction author and founder of Scientology. His connections to occultist Jack Parsons (Babalon Working) and teachings on extraterrestrial civilizations (Xenu) are central to many conspiracy narratives.',
    focusAreas: ['Scientology', 'Occult', 'Mind Control', 'Aliens'],
    keyWorks: ['Dianetics (1950)']
  },
  {
    id: 'a51',
    name: 'Jim Keith',
    lifespan: '1949–1999',
    nationality: 'American',
    imagePlaceholder: 'JKt',
    bioDe: 'Autor und Herausgeber, der in den 1990ern über Technokratie, Überwachung und soziale Kontrolle publizierte. Seine Arbeiten werden häufig in Debatten über „Silent Weapons“-Narrative zitiert.',
    bioEn: 'Author and editor who published on technocracy, surveillance, and social control in the 1990s. His work is often cited in debates around “Silent Weapons” narratives.',
    focusAreas: ['Technocracy', 'Surveillance', 'Social Engineering'],
    keyWorks: ['Mind Control, World Control (1997)', 'Mass Control: Engineering Human Consciousness (1999)']
  },
  {
    id: 'a54',
    name: 'Rosa Koire',
    lifespan: '1966–2021',
    nationality: 'American',
    imagePlaceholder: 'RK',
    bioDe: 'Aktivistin, die „Agenda 21“-Interpretationen in lokale Politikdebatten einbrachte. Ihre Vorträge beeinflussten kommunale Netzwerke und Anti-Planungs-Narrative.',
    bioEn: 'Activist who introduced “Agenda 21” interpretations into local policy debates. Her talks influenced municipal networks and anti-planning narratives.',
    focusAreas: ['Agenda 21', 'Urban Planning', 'Governance Narratives'],
    keyWorks: ['Behind the Green Mask (2011)']
  },
  {
    id: 'a61',
    name: 'Udo Ulfkotte',
    lifespan: '1960–2017',
    nationality: 'German',
    imagePlaceholder: 'UU',
    bioDe: 'Journalist, dessen Medienkritik-These über Einflussnetzwerke in Nachrichtenredaktionen in vielen alternativen Kanälen verbreitet wurde.',
    bioEn: 'Journalist whose media-critique thesis about influence networks in newsrooms spread widely across alternative channels.',
    focusAreas: ['Media Critique', 'Influence Networks', 'Press Trust'],
    keyWorks: ['Gekaufte Journalisten (2014)']
  },
];

const DEFAULT_DISCLAIMER_DE = 'Nur für Bildungszwecke – keine medizinische, rechtliche oder psychologische Beratung. Immer eigenständig verifizieren.';
const DEFAULT_DISCLAIMER_EN = 'Educational simulation tool only – not medical, legal or psychological advice. Always verify independently.';
const LIVING_DISCLAIMER_DE = 'Lebende Person. Das Profil gibt nur wieder, was die genannten Quellen über öffentliche Äußerungen und Ereignisse belegen; Bewertungen sind ihren Urhebern zugeschrieben.';
const LIVING_DISCLAIMER_EN = 'Living person. The profile states only what the listed sources document about public statements and events; judgements are attributed to those who made them.';

/**
 * The profiles contain only what was entered above. Nothing is derived from it: timelines,
 * reach, affiliations, rhetoric, debunkings and links to media used to be generated from
 * templates and stated things about real people that nobody had researched (#162).
 */
export const AUTHORS_DATA: Author[] = [
  ...DECEASED_AUTHORS.map((author) => ({ ...author, disclaimerDe: DEFAULT_DISCLAIMER_DE, disclaimerEn: DEFAULT_DISCLAIMER_EN })),
  ...CHECKED_LIVING_AUTHORS.map((author) => ({ ...author, disclaimerDe: LIVING_DISCLAIMER_DE, disclaimerEn: LIVING_DISCLAIMER_EN })),
];
