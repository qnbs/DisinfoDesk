
import { Theory, Category, CategoryEn, DangerLevel, DangerLevelEn } from '../types';

export const GEOPOLITICS_THEORIES_DE: Theory[] = [
  {
    id: 't5',
    title: 'New World Order (NWO)',
    shortDescription: 'Behauptung, eine geheime Elite steuere Einrichtungen wie die Vereinten Nationen, um eine totalitäre Weltregierung zu errichten. In ihrer heutigen Form entstand sie Mitte des 20. Jahrhunderts in den USA; Vorstellungen von einer Schattenmacht sind älter. George H. W. Bush gebrauchte die Worte 1990 in einer öffentlichen Rede für die Zusammenarbeit von Staaten unter der Herrschaft des Rechts. Viele Fassungen sind antisemitisch und berufen sich auf die „Protokolle der Weisen von Zion“, eine Fälschung.',
    category: Category.GEOPOLITICS,
    dangerLevel: DangerLevel.HIGH,
    popularity: 87,
    originYear: '1950er',
    tags: ['Elite', 'Globalisierung', 'Kontrolle', 'Eine-Welt-Regierung', 'George H.W. Bush', 'UN', 'Bilderberg', 'Supranationalismus'],
    relatedIds: ['t7', 't3', 't9', 't14', 't18', 't20', 't25', 't35', 't43', 't64', 't74', 't75']
  },
  {
    id: 't7',
    title: 'QAnon',
    shortDescription: 'Bewegung um anonyme, mit „Q“ gezeichnete Beiträge, die ab Oktober 2017 auf 4chan erschienen und einen geheimen Kampf Donald Trumps gegen eine satanistische Elite behaupteten, die Kinder missbrauche. Der erste Beitrag kündigte eine Verhaftung Hillary Clintons an, die ausblieb. Die Erzählung ging aus Pizzagate hervor und greift Motive der Ritualmordlegende auf. Mehrere Straftaten werden Anhängern zugeordnet, und Anhänger beteiligten sich am Sturm auf das US-Kapitol am 6. Januar 2021.',
    category: Category.GEOPOLITICS,
    dangerLevel: DangerLevel.EXTREME,
    popularity: 72,
    originYear: '2017',
    tags: ['Deep State', 'USA', 'Internetkultur', 'Radikalisierung', 'Capitol Riot', 'Chan-Boards', 'Trumpismus', 'Great Awakening'],
    relatedIds: ['t5', 't9', 't16', 't30', 't48', 't65', 't20', 't75']
  },
  {
    id: 't9',
    title: 'Großer Austausch',
    shortDescription: 'Behauptung, Regierungen oder verborgene Eliten ersetzten die weiße oder einheimische Bevölkerung Europas und Nordamerikas planmäßig durch Zuwanderung. Sie richtet sich gegen Migranten, Muslime und Juden, die häufig als Lenker dargestellt werden. Den Begriff prägte Renaud Camus 2010, der Gedanke ist mehr als hundert Jahre alt. Die Attentäter von Christchurch und El Paso (2019) und Buffalo (2022) handelten aus dieser oder einer verwandten Vorstellung heraus. Zuwanderung und Bevölkerungswandel sind belegt und politisch umstritten; einen Plan dahinter belegt keine der hier gelesenen Quellen.',
    category: Category.GEOPOLITICS,
    dangerLevel: DangerLevel.EXTREME,
    popularity: 63,
    originYear: '2010er',
    tags: ['Demografie', 'Politik', 'Rechtsradikal', 'White Genocide', 'Renaud Camus', 'Terrorismus', 'Ethno-Nationalismus', 'Identitäre'],
    relatedIds: ['t5', 't7', 't20', 't64', 't74', 't43']
  },
  {
    id: 't14',
    title: 'Project Blue Beam',
    shortDescription: 'Behauptung, NASA werde mittels Satelliten-Hologrammen eine falsche Alien-Invasion oder Messias-Rückkehr inszenieren, um globale Massenpanik und NWO-Akzeptanz zu erzwingen. Eine Hologramm-Projektion auf Atmosphärenmaßstab erfordert kohärente Lichtquellen und eine refraktive Trägerschicht, die der Atmosphäre fehlt (vgl. Optik-Lehrbücher zur Volumetrik). Quebec-Journalist Serge Monast formulierte das Motiv 1994; UAP-Hearings ab 2023 reaktivierten die Erzählung.',
    category: Category.GEOPOLITICS,
    dangerLevel: DangerLevel.MEDIUM,
    popularity: 58,
    originYear: '1994',
    tags: ['Hologramme', 'Religion', 'NWO', 'NASA', 'Serge Monast', 'False Messiah', 'HAARP', 'Alien Invasion'],
    relatedIds: ['t5', 't2', 't6', 't21', 't39', 't13', 't19']
  },
  {
    id: 't18',
    title: '9/11 Inside Job',
    shortDescription: 'Behauptung, die US-Regierung habe die Anschläge vom 11. September 2001 selbst verübt oder das World Trade Center gesprengt. Die Untersuchungskommission kam zu dem Ergebnis, dass 19 Männer im Auftrag von al-Qaida vier Flugzeuge entführten. Nach Untersuchungen der Behörde NIST brachten Einschläge und Brände die Türme zum Einsturz, Brände das Gebäude 7; für eine Sprengung fand sie keine Belege. Schwere Versäumnisse der Behörden sind dokumentiert. „Operation Northwoods“ war ein Vorschlag des Militärs von 1962 gegen Kuba, kein Beleg für 2001.',
    category: Category.GEOPOLITICS,
    dangerLevel: DangerLevel.HIGH,
    popularity: 81,
    originYear: '2001',
    tags: ['Terror', 'False Flag', 'Stahlträger', 'Bush', 'NIST-Report', 'Thermit', 'Building 7', 'PNAC', 'Inside Job'],
    relatedIds: ['t5', 't16', 't7', 't19', 't25', 't43', 't65']
  },
  {
    id: 't20',
    title: 'The Great Reset',
    shortDescription: 'Behauptung, das Weltwirtschaftsforum wolle unter dem Namen „Great Reset“ Privateigentum abschaffen und die Bevölkerung überwachen. Die Initiative gibt es: Das Forum stellte sie 2020 vor, mit allgemeinen Vorschlägen für eine gerechtere und nachhaltigere Wirtschaft nach der Pandemie. Fachleute kritisieren sie als vage und wenig schlüssig. Der Satz „You’ll own nothing, and you’ll be happy“ stammt aus einem Werbevideo des Forums zu einem Szenario von 2016, nicht aus diesem Programm. Für einen geheimen Plan nennen die Quellen keinen Beleg.',
    category: Category.GEOPOLITICS,
    dangerLevel: DangerLevel.EXTREME,
    popularity: 93,
    originYear: '2020',
    tags: ['WEF', 'Klaus Schwab', 'Wirtschaft', 'Enteignung', 'ESG', 'Stakeholder-Kapitalismus', 'Build Back Better', '4th Industrial Revolution'],
    relatedIds: ['t5', 't9', 't30', 't47', 't48', 't64', 't74', 't75', 't7']
  },
  {
    id: 't30',
    title: 'Adrenochrome',
    shortDescription: 'Behauptung, Eliten würden Kinder foltern, um aus ihrem Blut Adrenochrom zu gewinnen, das verjünge oder berausche. Adrenochrom ist ein Oxidationsprodukt von Adrenalin, lässt sich im Labor herstellen und wirkt nicht verjüngend. Die Erzählung folgt dem Muster der Ritualmordlegende, mit der Juden seit dem Mittelalter verfolgt wurden. Verbreitet wurde sie über Pizzagate und QAnon; das Motiv der Droge geht vermutlich auf „Fear and Loathing in Las Vegas“ (1971) zurück. Ein Anhänger von Pizzagate drang im Dezember 2016 bewaffnet in eine Pizzeria in Washington ein und schoss; verletzt wurde niemand.',
    category: Category.GEOPOLITICS,
    dangerLevel: DangerLevel.EXTREME,
    popularity: 68,
    originYear: '2016',
    tags: ['QAnon', 'Hollywood', 'Satanism', 'Blut', 'Pizzagate', 'Wayfair', 'Blutlibel', 'Ritualmord', 'Hunter S. Thompson'],
    relatedIds: ['t7', 't5', 't3', 't46', 't65', 't16']
  },
  {
    id: 't35',
    title: 'Die Illuminaten',
    shortDescription: 'Historischer Aufklärungsbund (Adam Weishaupt, 1776-1785) wird als unsterbliche Schattenregierung mythologisiert. Popkulturell omnipräsent (Jay-Z "Roc"-Zeichen, Dollarnote-Pyramide), funktioniert als universeller Platzhalter für Elite-Macht. Meme-hafte Virulenz bei minimalem Radikalisierungspotential.',
    category: Category.GEOPOLITICS,
    dangerLevel: DangerLevel.LOW,
    popularity: 92,
    originYear: '1776',
    tags: ['Elite', 'Bayern', 'Geheimbund', 'Popkultur', 'Adam Weishaupt', 'All-Seeing Eye', 'Symbolismus', 'Freimaurerei'],
    relatedIds: ['t5', 't34', 't20', 't43', 't45', 't46']
  },
  {
    id: 't43',
    title: 'Die Bilderberger',
    shortDescription: 'Reales informelles Forum transatlantischer Eliten (seit 1954), dessen Geheimhaltung verschwörungstheoretische Projektion begünstigt. Wird als NWO-Kabinett gedeutet, das Regierungschefs und Märkte steuert. Tatsächlich Diskussions-Chatham-House-Konferenz ohne Beschlussfassung.',
    category: Category.GEOPOLITICS,
    dangerLevel: DangerLevel.LOW,
    popularity: 76,
    originYear: '1954',
    tags: ['Elite', 'Konferenz', 'Geheim', 'Politik', 'Chatham House Rules', 'Davos', 'Transatlantiker', 'Council on Foreign Relations'],
    relatedIds: ['t5', 't20', 't35', 't64', 't46']
  },
  {
    id: 't46',
    title: 'Bohemian Grove',
    shortDescription: 'Realer exklusiver Männer-Retreat kalifornischer Eliten (seit 1872) mit theatralischer "Cremation of Care"-Zeremonie. Alex Jones\' illegale Infiltration (2000) mythologisierte das Camp als Moloch-Kult. Faktisch Mischung aus Networking, Natur und Alkohol, symbolisch überinterpretiert.',
    category: Category.GEOPOLITICS,
    dangerLevel: DangerLevel.LOW,
    popularity: 65,
    originYear: '1872',
    tags: ['Elite', 'Okkultismus', 'Rituale', 'Kalifornien', 'Alex Jones', 'Owl', 'Manhattan Project', 'Richard Nixon'],
    relatedIds: ['t5', 't30', 't34', 't35', 't43']
  },
  {
    id: 't47',
    title: 'Transhumanismus-Agenda',
    shortDescription: 'Philosophische Vision technologischer Menschheitsverbesserung (Bostrom, Kurzweil) wird als dystopisches Cyborg-Versklavungsprogramm fehlgedeutet. Verbindet Ängste vor KI, Chip-Implantaten, mRNA-Technologie und "Seelenverlust". Neuralink und CRISPR als angebliche NWO-Werkzeuge.',
    category: Category.GEOPOLITICS,
    dangerLevel: DangerLevel.MEDIUM,
    popularity: 71,
    originYear: '2000er',
    tags: ['Technologie', 'KI', 'Evolution', 'Kontrolle', 'Ray Kurzweil', 'Neuralink', 'CRISPR', 'Singularity', 'Brain-Computer Interface'],
    relatedIds: ['t6', 't20', 't22', 't48', 't74', 't64']
  },
  {
    id: 't64',
    title: 'Agenda 2030',
    shortDescription: 'Behauptung, die Nachhaltigkeitsziele der Vereinten Nationen seien ein Plan für Enteignung, Zwang und eine Weltregierung. Die Agenda 2030 ist ein öffentlicher Beschluss der Generalversammlung von 2015 mit 17 Zielen. Sie ist rechtlich nicht bindend, überlässt die Umsetzung den Staaten und nennt den Zugang zu Eigentum an Land als Ziel. Folgenlos ist sie deshalb nicht: Auch unverbindliche Beschlüsse können das Handeln von Staaten beeinflussen. Ähnliche Behauptungen gibt es seit der Agenda 21 von 1992.',
    category: Category.GEOPOLITICS,
    dangerLevel: DangerLevel.HIGH,
    popularity: 85,
    originYear: '2015',
    tags: ['UN', 'NWO', 'Nachhaltigkeit', 'Kontrolle', 'SDGs', 'Agenda 21', 'IPCC', 'Smart Cities', 'Stakeholder', 'Public-Private Partnership'],
    relatedIds: ['t20', 't5', 't74', 't47', 't9']
  },
  {
    id: 't65',
    title: 'The Finders Cult',
    shortDescription: 'Obskurer Kult (1987 in Florida verhaftet), dessen FBI-Akten CIA-Verbindungen suggerierten. Dient als historischer "Beweis"-Ankerpunkt für QAnon-Narrative über institutionalisierten Kindesmissbrauch. Tatsächliche Fakten unklar, FBI-Akten 2019 teilweise freigegeben, aber inkonsistent.',
    category: Category.GEOPOLITICS,
    dangerLevel: DangerLevel.MEDIUM,
    popularity: 52,
    originYear: '1987',
    tags: ['CIA', 'Kult', 'Kinder', 'Deep State', 'FBI', 'Tallahassee', 'FOIA', 'Marion Pettie'],
    relatedIds: ['t7', 't30', 't18', 't5']
  },
  {
    id: 't74',
    title: '15-Minuten-Städte',
    shortDescription: 'Behauptung, das Konzept der 15-Minuten-Stadt diene dazu, Menschen in ihren Vierteln einzusperren und ihre Wege zu überwachen. Das Konzept von 2016 beschreibt, dass Alltagsziele zu Fuß oder mit dem Rad in 15 Minuten erreichbar sein sollen; Verbote, das Viertel zu verlassen, enthält es nicht. In Oxford wurde es ab 2022 mit Verkehrsfiltern verwechselt, die Autofahrten auf sechs Straßen zeitweise beschränken; 2023 folgten Proteste. Forschende halten andere Bedenken für prüfenswert, etwa steigende Mieten und Verdrängung.',
    category: Category.GEOPOLITICS,
    dangerLevel: DangerLevel.EXTREME,
    popularity: 91,
    originYear: '2022',
    tags: ['Klima', 'Lockdown', 'Städtebau', 'WEF', 'ULEZ', 'C40 Cities', 'Smart Cities', 'Verkehrswende', 'Oxford', 'Low Traffic Neighbourhoods'],
    relatedIds: ['t20', 't64', 't5', 't9', 't47']
  },
  {
    id: 't75',
    title: 'NESARA / GESARA',
    shortDescription: 'Millenaristische Fantasie eines geheimen "National Economic Security and Recovery Act", der Schuldenerlasse, UBI und Goldstandard bringt. Von Harvey Barnard (1990er) erfunden, von Shaini Goodwin kultisch ausgebaut, von QAnon als "White Hat"-Operation vereinnahmt. Finanziell gefährdend für vulnerable Gläubige.',
    category: Category.GEOPOLITICS,
    dangerLevel: DangerLevel.MEDIUM,
    popularity: 66,
    originYear: '2000',
    tags: ['Finanzen', 'Schulden', 'Gold', 'Utopie', 'White Hats', 'Debt Jubilee', 'Quantum Financial System', 'BRICS', 'RV/GCR'],
    relatedIds: ['t7', 't5', 't20', 't35']
  }
];

export const GEOPOLITICS_THEORIES_EN: Theory[] = [
  {
    id: 't5',
    title: 'New World Order (NWO)',
    shortDescription: 'Claim that a secret elite steers institutions such as the United Nations to establish a totalitarian world government. In its present form it arose in the United States in the mid-20th century; ideas of a shadow power are older. George H. W. Bush used the words in a public speech in 1990 for cooperation among states under the rule of law. Many versions are antisemitic and rely on the "Protocols of the Elders of Zion," a forgery.',
    category: CategoryEn.GEOPOLITICS,
    dangerLevel: DangerLevelEn.HIGH,
    popularity: 87,
    originYear: '1950s',
    tags: ['Elite', 'Globalization', 'Control', 'One World Government', 'George H.W. Bush', 'UN', 'Bilderberg', 'Supranationalism'],
    relatedIds: ['t7', 't3', 't9', 't14', 't18', 't20', 't25', 't35', 't43', 't64', 't74', 't75']
  },
  {
    id: 't7',
    title: 'QAnon',
    shortDescription: 'Movement around anonymous posts signed "Q" that appeared on 4chan from October 2017 and claimed that Donald Trump was secretly fighting a satanic elite that abuses children. The first post announced the arrest of Hillary Clinton, which did not happen. The narrative grew out of Pizzagate and takes up motifs of the blood libel. Several crimes have been linked to adherents, and adherents took part in the storming of the US Capitol on January 6, 2021.',
    category: CategoryEn.GEOPOLITICS,
    dangerLevel: DangerLevelEn.EXTREME,
    popularity: 72,
    originYear: '2017',
    tags: ['Deep State', 'USA', 'Internet Culture', 'Radicalization', 'Capitol Riot', 'Chan Boards', 'Trumpism', 'Great Awakening'],
    relatedIds: ['t5', 't9', 't16', 't30', 't48', 't65', 't20', 't75']
  },
  {
    id: 't9',
    title: 'Great Replacement',
    shortDescription: 'Claim that governments or hidden elites deliberately replace the white or native population of Europe and North America through immigration. It targets migrants, Muslims, and Jews, who are often portrayed as directing it. Renaud Camus coined the term in 2010; the idea is more than a hundred years old. The attackers of Christchurch and El Paso (2019) and Buffalo (2022) acted on this or a related notion. Immigration and population change are documented and politically contested; none of the sources read here shows a plan behind them.',
    category: CategoryEn.GEOPOLITICS,
    dangerLevel: DangerLevelEn.EXTREME,
    popularity: 63,
    originYear: '2010s',
    tags: ['Demography', 'Politics', 'Far-right', 'White Genocide', 'Renaud Camus', 'Terrorism', 'Ethno-Nationalism', 'Identitarian'],
    relatedIds: ['t5', 't7', 't20', 't64', 't74', 't43']
  },
  {
    id: 't14',
    title: 'Project Blue Beam',
    shortDescription: 'Claim that NASA will stage a fake alien invasion or messiah return via satellite holograms to force global mass panic and NWO acceptance. Atmospheric-scale holographic projection would require coherent light sources and a refractive medium that the atmosphere does not provide (cf. textbook volumetric optics). Quebec journalist Serge Monast formulated the motif in 1994; UAP hearings from 2023 reactivated the narrative.',
    category: CategoryEn.GEOPOLITICS,
    dangerLevel: DangerLevelEn.MEDIUM,
    popularity: 58,
    originYear: '1994',
    tags: ['Holograms', 'Religion', 'NWO', 'NASA', 'Serge Monast', 'False Messiah', 'HAARP', 'Alien Invasion'],
    relatedIds: ['t5', 't2', 't6', 't21', 't39', 't13', 't19']
  },
  {
    id: 't18',
    title: '9/11 Inside Job',
    shortDescription: 'Claim that the US government carried out the attacks of September 11, 2001, itself or demolished the World Trade Center with explosives. The commission of inquiry found that 19 men acting for al-Qaeda hijacked four airplanes. According to investigations by the agency NIST, impacts and fires brought down the towers, and fires brought down Building 7; it found no evidence of a demolition. Serious failures of the authorities are documented. "Operation Northwoods" was a military proposal of 1962 against Cuba, not evidence about 2001.',
    category: CategoryEn.GEOPOLITICS,
    dangerLevel: DangerLevelEn.HIGH,
    popularity: 81,
    originYear: '2001',
    tags: ['Terror', 'False Flag', 'Steel Beams', 'Bush', 'NIST Report', 'Thermite', 'Building 7', 'PNAC', 'Inside Job'],
    relatedIds: ['t5', 't16', 't7', 't19', 't25', 't43', 't65']
  },
  {
    id: 't20',
    title: 'The Great Reset',
    shortDescription: 'Claim that the World Economic Forum intends to abolish private property and monitor the population under the name "Great Reset." The initiative exists: the forum presented it in 2020, with general proposals for a fairer and more sustainable economy after the pandemic. Scholars criticize it as vague and not very coherent. The line "You’ll own nothing, and you’ll be happy" comes from a promotional video of the forum about a scenario from 2016, not from this program. The sources name no evidence of a secret plan.',
    category: CategoryEn.GEOPOLITICS,
    dangerLevel: DangerLevelEn.EXTREME,
    popularity: 93,
    originYear: '2020',
    tags: ['WEF', 'Klaus Schwab', 'Economy', 'Expropriation', 'ESG', 'Stakeholder Capitalism', 'Build Back Better', '4th Industrial Revolution'],
    relatedIds: ['t5', 't9', 't30', 't47', 't48', 't64', 't74', 't75', 't7']
  },
  {
    id: 't30',
    title: 'Adrenochrome',
    shortDescription: 'Claim that elites torture children to obtain adrenochrome from their blood as a rejuvenating or psychedelic drug. Adrenochrome is an oxidation product of adrenaline, can be made in a laboratory, and has no rejuvenating effect. The narrative follows the pattern of the blood libel, which has been used to persecute Jews since the Middle Ages. It spread through Pizzagate and QAnon; the drug motif probably goes back to "Fear and Loathing in Las Vegas" (1971). In December 2016 a believer in Pizzagate entered a pizzeria in Washington armed and fired a rifle; nobody was injured.',
    category: CategoryEn.GEOPOLITICS,
    dangerLevel: DangerLevelEn.EXTREME,
    popularity: 68,
    originYear: '2016',
    tags: ['QAnon', 'Hollywood', 'Satanism', 'Blood', 'Pizzagate', 'Wayfair', 'Blood Libel', 'Ritual Murder', 'Hunter S. Thompson'],
    relatedIds: ['t7', 't5', 't3', 't46', 't65', 't16']
  },
  {
    id: 't35',
    title: 'The Illuminati',
    shortDescription: 'Historical Enlightenment society (Adam Weishaupt, 1776-1785) mythologized as immortal shadow government. Ubiquitous in pop culture (Jay-Z "Roc" sign, dollar pyramid), functions as universal placeholder for elite power. Meme-like virality with minimal radicalization potential.',
    category: CategoryEn.GEOPOLITICS,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 92,
    originYear: '1776',
    tags: ['Elite', 'Bavaria', 'Secret Society', 'Pop Culture', 'Adam Weishaupt', 'All-Seeing Eye', 'Symbolism', 'Freemasonry'],
    relatedIds: ['t5', 't34', 't20', 't43', 't45', 't46']
  },
  {
    id: 't43',
    title: 'The Bilderberg Group',
    shortDescription: 'Real informal forum of transatlantic elites (since 1954) whose secrecy facilitates conspiratorial projection. Interpreted as NWO cabinet steering heads of state and markets. Actually discussion-based Chatham House conference without binding resolutions.',
    category: CategoryEn.GEOPOLITICS,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 76,
    originYear: '1954',
    tags: ['Elite', 'Conference', 'Secret', 'Politics', 'Chatham House Rules', 'Davos', 'Transatlantic', 'Council on Foreign Relations'],
    relatedIds: ['t5', 't20', 't35', 't64', 't46']
  },
  {
    id: 't46',
    title: 'Bohemian Grove',
    shortDescription: 'Real exclusive men\'s retreat of Californian elites (since 1872) with theatrical "Cremation of Care" ceremony. Alex Jones\' illegal infiltration (2000) mythologized the camp as Moloch cult. Factually mix of networking, nature, and alcohol, symbolically over-interpreted.',
    category: CategoryEn.GEOPOLITICS,
    dangerLevel: DangerLevelEn.LOW,
    popularity: 65,
    originYear: '1872',
    tags: ['Elite', 'Occultism', 'Rituals', 'California', 'Alex Jones', 'Owl', 'Manhattan Project', 'Richard Nixon'],
    relatedIds: ['t5', 't30', 't34', 't35', 't43']
  },
  {
    id: 't47',
    title: 'Transhumanism Agenda',
    shortDescription: 'Philosophical vision of technological human enhancement (Bostrom, Kurzweil) misinterpreted as dystopian cyborg enslavement program. Combines fears of AI, chip implants, mRNA technology, and "soul loss". Neuralink and CRISPR as alleged NWO tools.',
    category: CategoryEn.GEOPOLITICS,
    dangerLevel: DangerLevelEn.MEDIUM,
    popularity: 71,
    originYear: '2000s',
    tags: ['Technology', 'AI', 'Evolution', 'Control', 'Ray Kurzweil', 'Neuralink', 'CRISPR', 'Singularity', 'Brain-Computer Interface'],
    relatedIds: ['t6', 't20', 't22', 't48', 't74', 't64']
  },
  {
    id: 't64',
    title: 'Agenda 2030',
    shortDescription: 'Claim that the Sustainable Development Goals of the United Nations are a plan for expropriation, coercion, and a world government. The 2030 Agenda is a public resolution of the General Assembly from 2015 with 17 goals. It is not legally binding, leaves implementation to the states, and names access to ownership of land as a target. That does not make it inconsequential: non-binding resolutions can influence what states do. Similar claims have circulated since Agenda 21 of 1992.',
    category: CategoryEn.GEOPOLITICS,
    dangerLevel: DangerLevelEn.HIGH,
    popularity: 85,
    originYear: '2015',
    tags: ['UN', 'NWO', 'Sustainability', 'Control', 'SDGs', 'Agenda 21', 'IPCC', 'Smart Cities', 'Stakeholder', 'Public-Private Partnership'],
    relatedIds: ['t20', 't5', 't74', 't47', 't9']
  },
  {
    id: 't65',
    title: 'The Finders Cult',
    shortDescription: 'Obscure cult (arrested 1987 in Florida) whose FBI files suggested CIA connections. Serves as historical "proof" anchor point for QAnon narratives about institutionalized child abuse. Actual facts unclear, FBI files partially released 2019 but inconsistent.',
    category: CategoryEn.GEOPOLITICS,
    dangerLevel: DangerLevelEn.MEDIUM,
    popularity: 52,
    originYear: '1987',
    tags: ['CIA', 'Cult', 'Children', 'Deep State', 'FBI', 'Tallahassee', 'FOIA', 'Marion Pettie'],
    relatedIds: ['t7', 't30', 't18', 't5']
  },
  {
    id: 't74',
    title: '15-Minute Cities',
    shortDescription: 'Claim that the concept of the 15-minute city serves to lock people into their neighborhoods and to monitor their movements. The concept from 2016 describes everyday destinations being within 15 minutes on foot or by bicycle; it contains no ban on leaving the neighborhood. In Oxford it was confused from 2022 with traffic filters, which restrict car journeys on six roads at certain hours; protests followed in 2023. Researchers consider other concerns worth examining, such as gentrification and displacement.',
    category: CategoryEn.GEOPOLITICS,
    dangerLevel: DangerLevelEn.EXTREME,
    popularity: 91,
    originYear: '2022',
    tags: ['Climate', 'Lockdown', 'Urban Planning', 'WEF', 'ULEZ', 'C40 Cities', 'Smart Cities', 'Transport', 'Oxford', 'Low Traffic Neighbourhoods'],
    relatedIds: ['t20', 't64', 't5', 't9', 't47']
  },
  {
    id: 't75',
    title: 'NESARA / GESARA',
    shortDescription: 'Millenarian fantasy of a secret "National Economic Security and Recovery Act" bringing debt forgiveness, UBI, and gold standard. Invented by Harvey Barnard (1990s), cultically expanded by Shaini Goodwin, appropriated by QAnon as "White Hat" operation. Financially endangering vulnerable believers.',
    category: CategoryEn.GEOPOLITICS,
    dangerLevel: DangerLevelEn.MEDIUM,
    popularity: 66,
    originYear: '2000',
    tags: ['Finance', 'Debt', 'Gold', 'Utopia', 'White Hats', 'Debt Jubilee', 'Quantum Financial System', 'BRICS', 'RV/GCR'],
    relatedIds: ['t7', 't5', 't20', 't35']
  }
];