import type { SeedAuthor } from './authorSeed';

/**
 * Living people whose profile was checked fact by fact against at least two sources (#139, owner direction of
 * 2026-12-02: living public figures are not excluded as such, but qualified one by one). A profile states what the
 * sources document about public statements and events, and attributes judgements to whoever made them. No specialist
 * has reviewed these profiles yet; the app says so. Profiles still unchecked stay in authors.unreviewed.ts.
 */
export const CHECKED_LIVING_AUTHORS: SeedAuthor[] = [
  {
    id: 'a5',
    name: 'David Icke',
    lifespan: '1952–',
    nationality: 'British',
    imagePlaceholder: 'DI',
    bioDe:
      'Ehemaliger Fußballspieler und Sportmoderator der BBC (unter anderem „Grandstand“), der nach seinem Austritt aus der Green Party 1991 zu einem der bekanntesten Verschwörungserzähler der englischsprachigen Welt wurde. Er behauptet, eine interdimensionale Rasse reptilienartiger Wesen lenke die Menschheit. Kritiker bezeichnen zentrale Teile seiner Bücher als antisemitisch. Im November 2022 verhängten die Niederlande gegen ihn ein zweijähriges Einreiseverbot, das für den ganzen Schengen-Raum gilt; die Behörden sahen eine Gefahr für die öffentliche Ordnung.',
    bioEn:
      'Former footballer and BBC sports presenter (among others on "Grandstand") who, after leaving the Green Party in 1991, became one of the best-known conspiracy narrators of the English-speaking world. He claims that an inter-dimensional race of reptilian beings steers humanity. Critics describe central parts of his books as antisemitic. In November 2022 the Netherlands barred him from entering for two years, a ban that covers the whole Schengen area; the authorities saw a threat to public order.',
    focusAreas: ['Reptilians', 'NWO', 'Spirituality'],
    keyWorks: ["The Robots' Rebellion (1994)", 'And the Truth Shall Set You Free (1995)', 'The Biggest Secret (1999)'],
    sources: [
      { label: 'Wikipedia: David Icke', url: 'https://en.wikipedia.org/wiki/David_Icke' },
      { label: 'Euronews, 4 November 2022: Icke banned from dozens of European countries', url: 'https://www.euronews.com/2022/11/04/david-icke-uk-conspiracy-theorist-banned-from-dozens-of-european-countries' },
    ],
    checkedOn: '2026-12-02',
  },
  {
    id: 'a19',
    name: 'Graham Hancock',
    lifespan: '1950–',
    nationality: 'British',
    imagePlaceholder: 'GH',
    bioDe:
      'Britischer Autor und früherer Journalist, der die Idee einer hochentwickelten, am Ende der letzten Eiszeit untergegangenen Zivilisation populär gemacht hat, vor allem mit „Fingerprints of the Gods“ (1995) und der Netflix-Serie „Ancient Apocalypse“ (2022). Die Archäologie weist die These mangels Belegen zurück. Im Dezember 2022 forderte die Society for American Archaeology Netflix auf, die Serie als Science-Fiction statt als Dokumentation einzuordnen.',
    bioEn:
      'British author and former journalist who popularised the idea of an advanced civilisation lost at the end of the last Ice Age, above all in "Fingerprints of the Gods" (1995) and the Netflix series "Ancient Apocalypse" (2022). Archaeology rejects the thesis for lack of evidence. In December 2022 the Society for American Archaeology urged Netflix to classify the series as science fiction rather than as a documentary.',
    focusAreas: ['Lost Civilizations', 'Pseudoarchaeology', 'Ancient Apocalypse'],
    keyWorks: ['The Sign and the Seal (1992)', 'Fingerprints of the Gods (1995)', 'Magicians of the Gods (2015)', 'Ancient Apocalypse (Netflix, 2022)'],
    sources: [
      { label: 'Wikipedia: Graham Hancock', url: 'https://en.wikipedia.org/wiki/Graham_Hancock' },
      { label: 'University of Alberta Folio, 14 December 2022: "Ancient Apocalypse" is more fiction than fact, say experts', url: 'https://www.ualberta.ca/en/folio/2022/12/ancient-apocalypse-is-more-fiction-than-fact-say-experts.html' },
    ],
    checkedOn: '2026-12-02',
  },
  {
    id: 'a27',
    name: 'Alex Jones',
    lifespan: '1974–',
    nationality: 'American',
    imagePlaceholder: 'AJ',
    bioDe:
      'US-amerikanischer Radiomoderator der extremen Rechten und Gründer von Infowars (1999). Er verbreitete die Behauptung, der Amoklauf an der Sandy-Hook-Grundschule 2012 sei inszeniert gewesen. 2022 verurteilten ihn Geschworene in Texas und Connecticut wegen Verleumdung zu Schadenersatz an Angehörige der Opfer, allein in Connecticut zu 965 Millionen Dollar, insgesamt zu rund 1,5 Milliarden Dollar. Im Dezember 2022 meldete er Privatinsolvenz an. Bereits 2018 hatten große Plattformen seine Inhalte entfernt.',
    bioEn:
      'American far-right radio host and founder of Infowars (1999). He spread the claim that the 2012 shooting at Sandy Hook Elementary School was staged. In 2022 juries in Texas and Connecticut ordered him to pay defamation damages to relatives of the victims: $965 million in Connecticut alone, about $1.5 billion in total. In December 2022 he filed for personal bankruptcy. Major platforms had removed his content in 2018.',
    focusAreas: ['Media', 'NWO', 'Sandy Hook'],
    keyWorks: ['Infowars (since 1999)', 'The Alex Jones Show'],
    sources: [
      { label: 'Wikipedia: Alex Jones', url: 'https://en.wikipedia.org/wiki/Alex_Jones' },
      { label: 'PBS NewsHour, 12 October 2022: Alex Jones ordered to pay $965 million to Sandy Hook families', url: 'https://www.pbs.org/newshour/nation/alex-jones-ordered-to-pay-965-million-to-sandy-hook-families' },
    ],
    checkedOn: '2026-12-02',
  },
  {
    id: 'a28',
    name: 'Bob Lazar',
    lifespan: '1959–',
    nationality: 'American',
    imagePlaceholder: 'BL',
    bioDe:
      'US-Amerikaner, der 1989 in Interviews mit dem Reporter George Knapp aus Las Vegas behauptete, an einem geheimen Ort namens S-4 nahe Area 51 an außerirdischen Flugobjekten gearbeitet zu haben. Er gab außerdem an, Masterabschlüsse des MIT und des Caltech zu besitzen; beide Hochschulen haben keine Unterlagen über ihn. Belege für seine Behauptungen hat er nicht vorgelegt.',
    bioEn:
      'American who claimed in 1989, in interviews with the Las Vegas reporter George Knapp, to have worked on extraterrestrial craft at a secret site called S-4 near Area 51. He also claimed master\'s degrees from MIT and Caltech; neither institution has a record of him. He has provided no evidence for his claims.',
    focusAreas: ['Area 51', 'Element 115'],
    keyWorks: ['The Lazar Tape (1991)', 'Dreamland: An Autobiography (2019)'],
    sources: [
      { label: 'Wikipedia: Bob Lazar', url: 'https://en.wikipedia.org/wiki/Bob_Lazar' },
      { label: 'Skeptic, 23 April 2026: The Strange Case of Bob Lazar', url: 'https://www.skeptic.com/article/the-strange-case-of-bob-lazar/' },
    ],
    checkedOn: '2026-12-02',
  },
  {
    id: 'a56',
    name: 'Andrew Wakefield',
    lifespan: '1956–',
    nationality: 'British',
    imagePlaceholder: 'AW',
    bioDe:
      'Früherer britischer Arzt, dessen Aufsatz in „The Lancet“ von 1998 einen Zusammenhang zwischen der MMR-Impfung und Autismus nahelegte. Das General Medical Council befand 2010, er habe bei seiner Forschung unehrlich und verantwortungslos gehandelt; „The Lancet“ zog den Aufsatz im Februar 2010 vollständig zurück, und im Mai 2010 wurde er wegen schwerwiegenden beruflichen Fehlverhaltens aus dem britischen Ärzteregister gestrichen. Seither tritt er in der Impfgegner-Bewegung auf, unter anderem als Regisseur des Films „Vaxxed“ (2016).',
    bioEn:
      'Former British doctor whose 1998 paper in "The Lancet" suggested a link between the MMR vaccine and autism. In 2010 the General Medical Council found that he had acted dishonestly and irresponsibly in his research; "The Lancet" fully retracted the paper in February 2010, and in May 2010 he was struck off the UK medical register for serious professional misconduct. He has since been active in the anti-vaccine movement, among other things as director of the film "Vaxxed" (2016).',
    focusAreas: ['Vaccine Narratives', 'Research Misconduct'],
    keyWorks: ['Lancet paper (1998, retracted 2010)', 'Vaxxed (2016)'],
    sources: [
      { label: 'Wikipedia: Andrew Wakefield', url: 'https://en.wikipedia.org/wiki/Andrew_Wakefield' },
      { label: 'RTÉ, 25 May 2010: MMR doctor struck off medical register', url: 'https://www.rte.ie/news/2010/0524/131382-wakefielda' },
    ],
    checkedOn: '2026-12-02',
  },
  {
    id: 'a15',
    name: 'Jacques Vallée',
    lifespan: '1939–',
    nationality: 'French',
    imagePlaceholder: 'JV',
    bioDe:
      'Französischer Informatiker, Astronom und Autor. In den 1960er- und 1970er-Jahren arbeitete er als Astronom und an frühen Computernetzen; am Institute for the Future leitete er ein Netzwerkprojekt der National Science Foundation, aus dem eines der ersten Konferenzsysteme im ARPANET hervorging. Als UFO-Forscher stellt er seit Ende der 1960er-Jahre die These infrage, UFOs seien außerirdische Besucher; in „Passport to Magonia“ (1969) verglich er moderne UFO-Berichte mit älteren Volkssagen. Er war das Vorbild für den französischen Wissenschaftler Lacombe im Film „Unheimliche Begegnung der dritten Art“ (1977).',
    bioEn:
      'French computer scientist, astronomer and author. In the 1960s and 1970s he worked as an astronomer and on early computer networks; at the Institute for the Future he led a National Science Foundation networking project from which one of the earliest conferencing systems on the ARPANET emerged. As a UFO researcher he has questioned since the late 1960s that UFOs are extraterrestrial visitors; in "Passport to Magonia" (1969) he compared modern UFO reports with older folklore. He was the model for the French scientist Lacombe in the film "Close Encounters of the Third Kind" (1977).',
    focusAreas: ['UFOs', 'Folklore', 'Computer Networks'],
    keyWorks: ['Passport to Magonia (1969)', 'Five Arguments Against the Extraterrestrial Origin of Unidentified Flying Objects (1990)'],
    sources: [
      { label: 'Wikipedia: Jacques Vallée', url: 'https://en.wikipedia.org/wiki/Jacques_Vall%C3%A9e' },
      { label: 'The Debrief, 7 October 2022: Jacques Vallée, the pursuit of unidentified aerial phenomena', url: 'https://thedebrief.org/jacques-vallee-the-pursuit-of-unidentified-aerial-phenomena-and-impossible-futures/' },
    ],
    checkedOn: '2026-12-02',
  },
  {
    id: 'a37',
    name: 'Whitley Strieber',
    lifespan: '1945–',
    nationality: 'American',
    imagePlaceholder: 'WS',
    bioDe:
      'US-amerikanischer Autor von Horror- und Fantasyromanen, darunter „The Wolfen“ (1978) und „The Hunger“ (1981), die beide verfilmt wurden. In „Communion“ (1987), seinem ersten Sachbuch, beschreibt er, was er für Begegnungen mit nichtmenschlichen Besuchern hält, darunter eine Entführung aus seiner Hütte im Bundesstaat New York Ende 1985. Das Buch stand an der Spitze der Bestsellerlisten, und Hunderte Leser schrieben ihm von ähnlichen Erlebnissen. Nachprüfen lässt sich sein Bericht nicht.',
    bioEn:
      'American writer of horror and fantasy novels, among them "The Wolfen" (1978) and "The Hunger" (1981), both of which were filmed. In "Communion" (1987), his first non-fiction book, he describes what he believes were encounters with non-human visitors, including an abduction from his cabin in upstate New York at the end of 1985. The book topped the bestseller lists, and hundreds of readers wrote to him about similar experiences. His account cannot be checked.',
    focusAreas: ['Abductions', 'Horror Fiction'],
    keyWorks: ['The Wolfen (1978)', 'The Hunger (1981)', 'Communion (1987)'],
    sources: [
      { label: 'Wikipedia: Whitley Strieber', url: 'https://en.wikipedia.org/wiki/Whitley_Strieber' },
      { label: 'Encyclopedia.com: Strieber, Whitley (1945–)', url: 'https://encyclopedia.com/science/encyclopedias-almanacs-transcripts-and-maps/strieber-whitley-1945' },
    ],
    checkedOn: '2026-12-02',
  },
  {
    id: 'a55',
    name: 'Judy Mikovits',
    lifespan: '1958–',
    nationality: 'American',
    imagePlaceholder: 'JM',
    bioDe:
      'US-amerikanische frühere Forscherin. Sie war Mitautorin eines Aufsatzes in „Science“ von 2009, der das Retrovirus XMRV mit dem Chronischen Erschöpfungssyndrom in Verbindung brachte. Andere Labore konnten den Befund nicht bestätigen, er beruhte wahrscheinlich auf einer Verunreinigung, und im Dezember 2011 zog „Science“ den Aufsatz vollständig zurück, ohne Zustimmung aller Autoren. Ihr Institut entließ sie 2011. Seither tritt sie in der Impfgegner-Bewegung auf; das Video „Plandemic“ (2020), in dem sie Behauptungen über COVID-19 aufstellte, die Faktenprüfer als falsch einstuften, entfernten YouTube, Facebook und Vimeo.',
    bioEn:
      'American former research scientist. She co-authored a 2009 paper in "Science" that linked the retrovirus XMRV to chronic fatigue syndrome. Other laboratories could not replicate the finding, which was probably due to contamination, and in December 2011 "Science" retracted the paper in full, without the consent of all authors. Her institute dismissed her in 2011. She has since been active in the anti-vaccine movement; the video "Plandemic" (2020), in which she made claims about COVID-19 that fact-checkers rated false, was removed by YouTube, Facebook and Vimeo.',
    focusAreas: ['Vaccine Narratives', 'Retracted Research'],
    keyWorks: ['Plague (2014, with Kent Heckenlively)', 'Plague of Corruption (2020)'],
    sources: [
      { label: 'Wikipedia: Judy Mikovits', url: 'https://en.wikipedia.org/wiki/Judy_Mikovits' },
      { label: 'Scientific American, 22 December 2011: Journal retracts paper that linked chronic fatigue syndrome to retrovirus', url: 'https://www.scientificamerican.com/blog/observations/journal-retracts-paper-that-linked-chronic-fatigue-syndrome-to-retrovirus/' },
    ],
    checkedOn: '2026-12-02',
  },
  {
    id: 'a63',
    name: 'Daniele Ganser',
    lifespan: '1972–',
    nationality: 'Swiss',
    imagePlaceholder: 'DG',
    bioDe:
      'Schweizer Historiker und Autor. Sein Buch „NATO-Geheimarmeen in Europa“ (englisch 2005) behandelt die Stay-behind-Netze des Kalten Krieges; andere Historiker kritisierten seinen Umgang mit den Quellen. Er stellt die Ergebnisse der 9/11-Kommission öffentlich infrage; laut Wikipedia beendeten diese Zweifel seine Anstellung an einer Universität. Der Amerikanist Michael Butter nennt ihn den bekanntesten Verschwörungstheoretiker im deutschsprachigen Raum. Seine Vorträge füllen große Säle; im April 2023 veranstaltete die Universität Basel zu seinem Vortrag über den Krieg in der Ukraine eine Gegenveranstaltung, deren Mitorganisator sagte, Gansers Erzählungen folgten russischer Kriegspropaganda.',
    bioEn:
      'Swiss historian and author. His book "NATO\'s Secret Armies" (2005) is about the stay-behind networks of the Cold War; other historians criticised his handling of sources. He publicly questions the conclusions of the 9/11 Commission; according to Wikipedia, these doubts ended his employment at a university. The Americanist Michael Butter calls him the best-known conspiracy theorist in the German-speaking world. His talks fill large halls; in April 2023 the University of Basel held a counter-event to his lecture on the war in Ukraine, whose co-organiser said that Ganser\'s narratives follow Russian war propaganda.',
    focusAreas: ['9/11 Debate', 'NATO/Geopolitics', 'Public Lectures'],
    keyWorks: ["NATO's Secret Armies (2005)", 'Imperium USA (2020)'],
    sources: [
      { label: 'Wikipedia: Daniele Ganser', url: 'https://en.wikipedia.org/wiki/Daniele_Ganser' },
      { label: 'SRF, 24 April 2023: Historiker wollen Daniele Ganser die Bühne nicht überlassen', url: 'https://www.srf.ch/news/schweiz/umstrittener-auftritt-in-basel-historiker-wollen-daniele-ganser-die-buehne-nicht-ueberlassen' },
    ],
    checkedOn: '2026-12-02',
  },
];
