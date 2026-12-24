import { CLAIM_CONCEPTS } from '../data/claimConcepts';
import { CLAIM_PATTERNS, REAL_THINGS, SUSPICION } from '../data/claimPatterns';
import type { Language, Theory } from '../types';

/** Finds the entries that a sentence names or paraphrases. On the device, with fixed rules; it never judges. */

const normalize = (text: string): string =>
  ` ${text.toLowerCase().replace(/ß/g, 'ss').normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\p{L}\p{N}/'.-]+/gu, ' ').replace(/[.'-]+(?= |$)/g, '').trim()} `;

/**
 * Keywords of entries that people also use for other things. Alone they say nothing. Names of people and
 * institutions are among them: a sentence about Elon Musk is not about the simulation theory.
 */
const COMMON = new Set(`
  geschichte zeit kalender mittelalter ungluck betrug schifffahrt versicherung architektur rituale religion kirche vatikan macht politik
  revisionismus internet kartografie antarktis schatz literatur code raumfahrt sowjetunion funk turin krieg militar isolationismus regierung
  dokumente vertuschung flughafen bunker tunnelsystem natur schottland wasser tourismus himalaya schnee mythologie sherpa entfuhrung geheimagenten
  popkultur technologie geheim physik einstein ozean verschwinden magnetismus russland explosion tesla taiga meteorit ki manipulation chatgpt seo
  gift aluminium barium strahlung uberwachung mikrowellen frequenz sendemasten archaologie komet plasma kosmologie pyramiden pyramide wetter erdbeben
  waffe platon zivilisation meer santorini katastrophe geologie klima weltuntergang weltraum energie erde geografie esoterik chemie gesundheit elite
  globalisierung kontrolle un demografie terrorismus hologramme terror stahltrager bush wirtschaft enteignung hollywood blut bayern symbolismus konferenz
  davos okkultismus kalifornien evolution nachhaltigkeit stakeholder kult kinder lockdown stadtebau oxford verkehrswende finanzen schulden gold utopie
  brics pole expeditionen spionage matrix philosophie spiritualitat aufstieg schwingung gedachtnis ather metaphysik dimensionen damonen schweiz
  gnostik reinkarnation gehirn virus impfung ernahrung kulturkampf heilung windsor royals homoopathie yale washington kryptozoologie
  history calendar time disaster fraud maritime insurance architecture rituals church vatican power politics revisionism cartography antarctica
  treasure literature space ussr radio war military isolationism government documents cover-up airport bunkers tunnels nature scotland water tourism
  himalayas snow mythology abduction technology secret physics ocean disappearances magnetism russia meteorite ai bots poison aluminum radiation
  surveillance microwaves frequency archaeology comet cosmology pyramids pyramid weather earthquake weapon plato civilization cataclysm geology climate
  doomsday energy earth geography esoteric chemistry health globalization control demography terrorism holograms economy expropriation blood bavaria
  symbolism conference occultism california sustainability cult children transport finance debt utopia expeditions espionage philosophy spirituality
  ascension vibration memory ether metaphysics dimensions demons switzerland gnostic reincarnation brain vaccine diet healing scam homeopathy
  bill_gates elon_musk albert_einstein john_kerry richard_nixon will_smith karl_der_grosse charlemagne papst_franziskus pope_francis
  washington_d.c oliver_stone nikola_tesla george_h.w._bush alex_jones cold_war kalter_krieg middle_ages new_age pop_culture popkultur
  bush_family bush-familie smart_cities free_energy freie_energie old_maps alte_karten holy_grail heiliger_gral pacific_northwest climate
  ancient_tech antike_technologie secret_society geheimbund internet_culture internetkultur magic owl bacon ottoman_empire osmanisches_reich nasa cia fbi usa wef studio filmstudio
`.trim().split(/\s+/).map((word) => word.replaceAll('_', ' ')));

/** The titles of an entry, without the part in brackets and as that part, and its keywords. */
function namesOf({ title, tags }: Theory): { titles: string[]; keywords: string[] } {
  const [, main = title, inBrackets = ''] = /^(.*?)\s*\((.*)\)\s*$/.exec(title) ?? [];
  const clean = (names: readonly string[]) =>
    [...new Set(names.map((name) => normalize(name).trim()))].filter((name) => name.length > 2 && !COMMON.has(name));
  return { titles: clean([main.replace(/^(der|die|das|the)\s+/i, ''), inBrackets]), keywords: clean(tags) };
}

type Names = ReturnType<typeof namesOf>;

/** A keyword that several entries share, such as "UFO", does not tell them apart. The title belongs to its entry anyway. */
function distinctiveNames(theories: readonly Theory[]): Map<string, Names> {
  const names = new Map(theories.map((theory) => [theory.id, namesOf(theory)]));
  const uses = new Map<string, number>();
  for (const { titles, keywords } of names.values()) {
    for (const name of new Set([...titles, ...keywords])) uses.set(name, (uses.get(name) ?? 0) + 1);
  }
  return new Map([...names].map(([id, { titles, keywords }]) => [id, { titles, keywords: keywords.filter((name) => uses.get(name) === 1) }]));
}

/** German puts "ge" or "zu" into a verb: "ausgetauscht" and "auszutauschen" are also read as "austauscht", "austauschen". */
const INFIX = /^(ab|an|auf|aus|bei|durch|ein|fern|her|hin|los|mit|nach|um|unter|vor|weg|zusammen)?(?:ge|zu)(?=\p{L}{4})/u;

interface Sentence {
  plain: string;
  /** The words, also without the infix, and the parts of words with a hyphen. */
  forms: string;
  length: number;
}

function read(text: string): Sentence {
  const plain = normalize(text);
  const words = plain.trim().split(' ');
  const parts = words.filter((word) => word.includes('-')).flatMap((word) => word.split('-'));
  return { plain, forms: ` ${[...words, ...parts, ...words.map((word) => word.replace(INFIX, '$1'))].join(' ')} `, length: words.length };
}

type Test = (sentence: Sentence) => boolean;

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Words of up to three letters have to stand alone: "ki" must not find "Kinder". */
const isWhole = (word: string) => word.endsWith('$') || word.slice(word.lastIndexOf('_') + 1).length <= 3;

function toExpression(word: string): string {
  if (word.startsWith('*')) return escapeRegExp(word.slice(1)).replace(/\\\$$/, '(?= )');
  return `(?<= )${escapeRegExp(word.replace(/\$$/, '').replaceAll('_', ' '))}${isWhole(word) ? '(?= )' : ''}`;
}

const anyOf = (words: readonly string[]): RegExp | null => words.length > 0 ? new RegExp(words.map(toExpression).join('|')) : null;

/** One group: any of its words, or with "!" in front none of them. */
function toGroup(group: string, language: Language): Test {
  const isExcluded = group.startsWith('!');
  const words = group.slice(isExcluded ? 1 : 0).split('|')
    .flatMap((word) => word.startsWith('@') ? CLAIM_CONCEPTS[language][word.slice(1)].split('|') : [word]);
  const phrases = anyOf(words.filter((word) => word.includes('_')));
  const single = anyOf(words.filter((word) => !word.includes('_')));
  return ({ plain, forms }) => Boolean(single?.test(forms) || phrases?.test(plain)) !== isExcluded;
}

interface Rules {
  isSuspicious: Test;
  patterns: ReadonlyMap<string, readonly (readonly Test[])[]>;
}

const compiled = new Map<Language, Rules>();

function rulesFor(language: Language): Rules {
  const existing = compiled.get(language);
  if (existing) return existing;
  const rules = {
    isSuspicious: toGroup(SUSPICION, language),
    patterns: new Map(Object.entries(CLAIM_PATTERNS).map(([id, byLanguage]) =>
      [id, (byLanguage[language] ?? []).map((line) => line.split(' + ').map((group) => toGroup(group, language)))])),
  };
  compiled.set(language, rules);
  return rules;
}

const nameCache = new WeakMap<readonly Theory[], Map<string, Names>>();

function namesFor(theories: readonly Theory[]): Map<string, Names> {
  const names = nameCache.get(theories) ?? distinctiveNames(theories);
  nameCache.set(theories, names);
  return names;
}

/** Whoever types only a name wants its entry. In a longer sentence, the name of a real thing is not yet a claim. */
const JUST_A_NAME = 4;

function namesIn({ plain, length }: Sentence, id: string, { titles, keywords }: Names, isSuspicious: boolean): number {
  const occurs = (name: string) => plain.includes(` ${name} `);
  const isEnough = isSuspicious || length <= JUST_A_NAME;
  const counted = [...(isEnough || !REAL_THINGS.has(id) ? titles : []), ...(isEnough ? keywords : [])];
  return counted.filter(occurs).length;
}

/** How many names and ways to say it occur in the text, by entry; entries without any are left out. */
export function matchEntries(text: string, theories: readonly Theory[], language: Language): Map<string, number> {
  const sentence = read(text);
  const names = namesFor(theories);
  const { isSuspicious, patterns } = rulesFor(language);
  const isSuspect = isSuspicious(sentence);
  const strengthOf = (id: string) =>
    namesIn(sentence, id, names.get(id) ?? { titles: [], keywords: [] }, isSuspect)
    + (patterns.get(id) ?? []).filter((line) => line.every((test) => test(sentence))).length;
  return new Map(theories.map(({ id }) => [id, strengthOf(id)] as const).filter(([, strength]) => strength > 0));
}
