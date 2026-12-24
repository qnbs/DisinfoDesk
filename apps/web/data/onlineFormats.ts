import type { FormatEpisode, OnlineFormat } from '../types/formats';

const youTube = (id: string): string => `https://www.youtube.com/watch?v=${id}`;

/**
 * Channels, podcasts and shows, chosen by the owner. Title, date and length of every episode come from the page of
 * the official channel, opened on the day in `checkedOn`. Nobody has watched the episodes for this list, so a note says
 * only what the official title and description say. At most three episodes per entry of the archive.
 */
export const ONLINE_FORMATS: readonly OnlineFormat[] = [
  {
    id: 'the-why-files',
    name: 'The Why Files',
    kind: 'STORY',
    makers: 'AJ Gentile',
    since: 2020,
    language: 'en',
    platforms: [
      { name: 'YouTube', url: 'https://www.youtube.com/@TheWhyFiles' },
      { name: 'Podcast', url: 'https://www.iheart.com/podcast/1319-the-why-files-operation-p-98737389/' },
    ],
    aboutDe: 'Unterhaltungsformat über Legenden, Rätsel und Verschwörungserzählungen. AJ Gentile erzählt, der animierte Goldfisch Hecklefish spielt den Gläubigen und stellt Zwischenfragen. Dazu gehört der Podcast „The Why Files: Operation Podcast“.',
    aboutEn: 'Entertainment about legends, mysteries and conspiracy narratives. AJ Gentile tells the story, the animated goldfish Hecklefish plays the believer and interrupts with questions. The podcast "The Why Files: Operation Podcast" belongs to it.',
    strengthsDe: 'Nach eigener Darstellung folgen auf die Legende logische und wissenschaftliche Gegenargumente.',
    strengthsEn: 'By its own account, the legend is followed by logical and scientific counterpoints.',
    limitsDe: 'Zuerst kommt die Legende: Wer früh abschaltet, verpasst die Einordnung. Manche Titel klingen wie eine Bestätigung. Eine unabhängige Prüfung der Folgen haben wir nicht gefunden.',
    limitsEn: 'The legend comes first: whoever stops early misses the context. Some titles sound like a confirmation. We found no independent check of the episodes.',
    sources: [
      { title: 'PR Newswire, 26 June 2023: The Why Files', url: 'https://www.prnewswire.com/news-releases/the-why-files-engaging-audiences-in-the-world-of-mysteries-myths-and-legends-301862653.html', isOwnStatement: true },
      { title: 'Podcastle: How The Why Files Always Makes Conspiracy Content Go Viral', url: 'https://podcastle.ai/blog/the-why-files' },
    ],
    checkedOn: '2026-12-24',
    episodes: [
      {
        id: 'twf-philadelphia', title: 'The Philadelphia Experiment - The truth about invisibility, teleportation and time travel',
        date: '2021-02-04', seconds: 772, url: youTube('TNKZz-C0EOc'), theoryIds: ['t44'], guests: [], role: 'LEGEND',
        noteDe: 'Erzählt die Legende um die USS Eldridge. Die Beschreibung nimmt sie gleich zurück: „Actually, they didn\'t master anything.“',
        noteEn: 'Tells the legend of the USS Eldridge. The description takes it back at once: "Actually, they didn\'t master anything."',
      },
      {
        id: 'twf-roswell', title: 'The Truth about Roswell: Decoding Decades of Deception',
        date: '2023-06-22', seconds: 2915, url: youTube('rih9-80p0Ec'), theoryIds: ['t17'], guests: [], role: 'LEGEND',
        noteDe: 'Beginnt mit der Sichtung von Kenneth Arnold im Juni 1947 und führt zu den Ereignissen von Roswell. Wie die Folge endet, sagt die Beschreibung nicht.',
        noteEn: 'Starts with the sighting by Kenneth Arnold in June 1947 and leads to the events of Roswell. The description does not say how the episode ends.',
      },
      {
        id: 'twf-cryptids', title: 'Creatures & Cryptid Files Vol 1: Bigfoot, Loch Ness Monster, and El Chupacabra',
        date: '2024-03-02', seconds: 3149, url: youTube('-1p0mvfzPS8'), theoryIds: ['t31', 't32'], guests: [], role: 'LEGEND',
        noteDe: 'Berichte und Aufnahmen zu drei Fabelwesen, darunter der Patterson-Gimlin-Film. Wie die Folge sie bewertet, sagt die Beschreibung nicht.',
        noteEn: 'Reports and footage of three creatures, among them the Patterson-Gimlin film. The description does not say how the episode judges them.',
      },
      {
        id: 'twf-nibiru', title: 'Annunaki | Gods from Planet Nibiru and the Makers of Man',
        date: '2024-04-05', seconds: 3767, url: youTube('vZBRMcUkqNA'), theoryIds: ['t28'], guests: [], role: 'LEGEND',
        noteDe: 'Erzählt die Legende von den Göttern des Planeten Nibiru. Titel und Beschreibung klingen wie eine Bestätigung und nennen keine Auflösung.',
        noteEn: 'Tells the legend of the gods from the planet Nibiru. Title and description sound like a confirmation and mention no resolution.',
      },
      {
        id: 'twf-majestic-12', title: 'Majestic 12 | Secret Documents Expose UFO Cover-Up Vol. 1',
        date: '2025-09-04', seconds: 2944, url: youTube('s9VoC8MoeUs'), theoryIds: ['t13'], guests: [], role: 'LEGEND',
        noteDe: 'Der Titel klingt wie eine Bestätigung. Laut Beschreibung führten die Dokumente aber nicht zum Beweis, sondern zu einer Desinformationskampagne.',
        noteEn: 'The title sounds like a confirmation. According to the description, the documents led to a disinformation campaign instead of proof.',
      },
    ],
  },
  {
    id: 'joe-rogan-experience',
    name: 'The Joe Rogan Experience',
    kind: 'TALK',
    makers: 'Joe Rogan',
    since: 2009,
    language: 'en',
    platforms: [
      { name: 'YouTube', url: 'https://www.youtube.com/@joerogan' },
      { name: 'Spotify', url: 'https://open.spotify.com/show/4rOoJ6Egrf8K2IrywzwOMk' },
    ],
    aboutDe: 'Gesprächspodcast des Komikers Joe Rogan, eine der meistgehörten Sendungen auf Spotify. Die Gespräche dauern oft mehrere Stunden. Gäste aus Unterhaltung, Politik und Wissenschaft vertreten ihre eigenen Ansichten.',
    aboutEn: 'Talk podcast by the comedian Joe Rogan, one of the most popular shows on Spotify. The conversations often last several hours. Guests from entertainment, politics and science state their own views.',
    strengthsDe: 'Gäste haben Zeit, ihre Sicht auszuführen. Manchmal kommt Widerspruch: 2024 stritt der Archäologe Flint Dibble dort mit Graham Hancock.',
    strengthsEn: 'Guests have time to explain their view. Sometimes there is opposition: in 2024 the archaeologist Flint Dibble argued there with Graham Hancock.',
    limitsDe: 'Aussagen von Gästen werden nicht durchgehend geprüft. Anfang 2022 forderten mehr als tausend Fachleute aus Medizin und Wissenschaft in einem offenen Brief, dass Spotify gegen Falschaussagen zu Corona vorgeht. Anlass war ein Gespräch mit Robert Malone.',
    limitsEn: 'Statements by guests are not checked throughout. In early 2022, more than a thousand doctors, scientists and health professionals asked Spotify in an open letter to act against false claims about COVID-19. The occasion was a conversation with Robert Malone.',
    sources: [
      { title: 'NPR/KQED, January 2022: What the Joe Rogan podcast controversy says about the online misinformation ecosystem', url: 'https://www.kqed.org/arts/13908465/what-the-joe-rogan-podcast-controversy-says-about-the-online-misinformation-ecosystem' },
      { title: 'Sapiens, Flint Dibble: Why I Talked to Pseudoarchaeologist Graham Hancock on Joe Rogan', url: 'https://www.sapiens.org/archaeology/graham-hancock-joe-rogan-archaeology/' },
      { title: 'Wikipedia: The Joe Rogan Experience', url: 'https://en.wikipedia.org/wiki/The_Joe_Rogan_Experience' },
    ],
    checkedOn: '2026-12-24',
    episodes: [
      {
        id: 'jre-1315', title: '#1315 - Bob Lazar & Jeremy Corbell',
        date: '2019-06-20', seconds: 8084, url: youTube('BEWz4SXfyCQ'), theoryIds: ['t42'], role: 'GUEST_CLAIMS',
        guests: [{ name: 'Bob Lazar', authorId: 'a28' }, { name: 'Jeremy Corbell' }],
        noteDe: 'Lazar sagt, er habe nahe Area 51 an außerirdischer Technik gearbeitet. Corbell hat einen Dokumentarfilm über ihn gedreht. Ein Gast mit Gegenposition ist nicht angekündigt.',
        noteEn: 'Lazar says that he worked on extraterrestrial technology near Area 51. Corbell made a documentary about him. No guest with an opposing view is announced.',
      },
      {
        id: 'jre-2136', title: '#2136 - Graham Hancock & Flint Dibble',
        date: '2024-04-16', seconds: 16018, url: youTube('-DL1_EMIw6w'), theoryIds: ['t51', 't11'], role: 'BOTH_SIDES',
        guests: [{ name: 'Graham Hancock', authorId: 'a19' }, { name: 'Flint Dibble' }],
        noteDe: 'Hancock vertritt die Idee einer Hochkultur, die in der Eiszeit unterging. Der Archäologe Dibble widerspricht ihm.',
        noteEn: 'Hancock argues for an advanced civilization that perished in the Ice Age. The archaeologist Dibble disagrees with him.',
      },
      {
        id: 'jre-2141', title: '#2141 - Bart Sibrel',
        date: '2024-04-25', seconds: 11314, url: youTube('P7xu0t9dTbI'), theoryIds: ['t4'], role: 'GUEST_CLAIMS',
        guests: [{ name: 'Bart Sibrel' }],
        noteDe: 'Sibrel hat Filme gedreht, die die Echtheit der Mondlandungen bestreiten. Ein Gast mit Gegenposition ist nicht angekündigt.',
        noteEn: 'Sibrel made films that dispute the authenticity of the Moon landings. No guest with an opposing view is announced.',
      },
      {
        id: 'jre-2479', title: '#2479 - Bob Lazar & Luigi Vendittelli',
        date: '2026-04-03', seconds: 10778, url: youTube('Lb_1d68vx-g'), theoryIds: ['t42'], role: 'GUEST_CLAIMS',
        guests: [{ name: 'Bob Lazar', authorId: 'a28' }, { name: 'Luigi Vendittelli' }],
        noteDe: 'Lazar wiederholt seine Darstellung. Vendittelli ist Regisseur eines Films über ihn. Ein Gast mit Gegenposition ist nicht angekündigt.',
        noteEn: 'Lazar repeats his account. Vendittelli directed a film about him. No guest with an opposing view is announced.',
      },
    ],
  },
  {
    id: 'danny-jones-podcast',
    name: 'Danny Jones Podcast',
    kind: 'TALK',
    makers: 'Danny Jones',
    since: 2018,
    language: 'en',
    platforms: [
      { name: 'YouTube', url: 'https://www.youtube.com/@dannyjones' },
      { name: 'Apple Podcasts', url: 'https://podcasts.apple.com/podcast/id1441238966' },
    ],
    aboutDe: 'Gesprächspodcast des Filmemachers Danny Jones aus der Gegend von Tampa in Florida, 2018 unter dem Namen „Koncrete“ gestartet. Gäste vertreten in mehrstündigen Gesprächen ihre eigenen Ansichten.',
    aboutEn: 'Talk podcast by the filmmaker Danny Jones from the Tampa area in Florida, started in 2018 under the name "Koncrete". Guests state their own views in conversations of several hours.',
    strengthsDe: 'Ausführliche Gespräche auch mit Fachleuten, etwa dem Archäologen Flint Dibble. Der Journalist Sean Naylor lobte nach seinem Besuch die Fragen.',
    strengthsEn: 'Long conversations also with experts, such as the archaeologist Flint Dibble. The journalist Sean Naylor praised the questions after his visit.',
    limitsDe: 'Manche Titel geben die Behauptung eines Gastes wie eine Tatsache wieder. Eine unabhängige Prüfung der Folgen haben wir nicht gefunden.',
    limitsEn: 'Some titles state the claim of a guest like a fact. We found no independent check of the episodes.',
    sources: [
      { title: 'Julian Dorey Podcast #102: description of the guest Danny Jones', url: 'https://podcasts.apple.com/us/podcast/102-who-was-the-cias-enhanced-interrogation-fall-guy/id1531416289?i=1000564949904' },
      { title: "The High Side: Sean's guest appearance on The Danny Jones Podcast", url: 'https://thehighside.substack.com/p/seans-guest-appearance-on-the-danny' },
    ],
    checkedOn: '2026-12-24',
    episodes: [
      {
        id: 'djp-223', title: '#223 - Disturbing CIA Document Finally Confirms JFK Coverup | John Newman',
        date: '2024-02-12', seconds: 10561, url: youTube('fMpZI-VKIPU'), theoryIds: ['t16'], role: 'GUEST_CLAIMS',
        guests: [{ name: 'John Newman' }],
        noteDe: 'Newman war Nachrichtenoffizier der US-Armee. Der Titel behauptet, ein CIA-Dokument bestätige eine Vertuschung. Ein Gast mit Gegenposition ist nicht angekündigt.',
        noteEn: 'Newman was an intelligence officer of the US Army. The title claims that a CIA document confirms a cover-up. No guest with an opposing view is announced.',
      },
      {
        id: 'djp-229', title: '#229 - CIA StarGate Spy: Remote Viewing Mars, Nazi Occult & Space Warfare | David Morehouse',
        date: '2024-03-18', seconds: 13997, url: youTube('qeF_Xcc1Dfw'), theoryIds: ['t15'], role: 'GUEST_CLAIMS',
        guests: [{ name: 'David Morehouse' }],
        noteDe: 'Morehouse wird als früherer „Remote Viewer“ des US-Militärs vorgestellt und spricht über das Fernsehen mit dem Geist. Ein Gast mit Gegenposition ist nicht angekündigt.',
        noteEn: 'Morehouse is introduced as a former "remote viewer" of the US military and talks about remote viewing. No guest with an opposing view is announced.',
      },
      {
        id: 'djp-264', title: "#264 - Atlantis, Ancient Egypt & Graham Hancock's Lost Civilization | Flint Dibble",
        date: '2024-10-07', seconds: 11829, url: youTube('_7dpIUudULs'), theoryIds: ['t51'], role: 'GUEST_DISPUTES',
        guests: [{ name: 'Flint Dibble' }],
        noteDe: 'Der Archäologe Dibble spricht über Platons Atlantis und über die Thesen von Graham Hancock, denen er widerspricht.',
        noteEn: "The archaeologist Dibble talks about Plato's Atlantis and about the theses of Graham Hancock, with which he disagrees.",
      },
      {
        id: 'djp-273', title: '#273 - Knights Templar: Vatican is Covering up Bones of Jesus Christ | Tim Hogan',
        date: '2024-12-09', seconds: 11340, url: youTube('-T38tBm54vs'), theoryIds: ['t54'], role: 'GUEST_CLAIMS',
        guests: [{ name: 'Tim Hogan' }],
        noteDe: 'Hogan wird als Großmeister der Tempelritter vorgestellt. Der Titel gibt eine Behauptung über den Vatikan wie eine Tatsache wieder. Ein Gast mit Gegenposition ist nicht angekündigt.',
        noteEn: 'Hogan is introduced as Grand Master of the Knights Templar. The title states a claim about the Vatican like a fact. No guest with an opposing view is announced.',
      },
    ],
  },
];

export interface EpisodeWithFormat {
  readonly format: OnlineFormat;
  readonly episode: FormatEpisode;
}

const episodesWhere = (matches: (episode: FormatEpisode) => boolean): EpisodeWithFormat[] =>
  ONLINE_FORMATS.flatMap((format) => format.episodes.filter(matches).map((episode) => ({ format, episode })));

export const episodesOfTheory = (theoryId: string): EpisodeWithFormat[] =>
  episodesWhere(({ theoryIds }) => theoryIds.includes(theoryId));

export const episodesOfAuthor = (authorId: string): EpisodeWithFormat[] =>
  episodesWhere(({ guests }) => guests.some((guest) => guest.authorId === authorId));
