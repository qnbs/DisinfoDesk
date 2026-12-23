import { CLAIM_PATTERNS } from '../data/claimPatterns';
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
  ancient_tech antike_technologie secret_society geheimbund internet_culture internetkultur nasa cia fbi usa wef studio filmstudio
`.trim().split(/\s+/).map((word) => word.replaceAll('_', ' ')));

/** The names of an entry: title without the part in brackets, that part, and the keywords. */
function namesOf({ title, tags }: Theory): string[] {
  const [, main = title, inBrackets = ''] = /^(.*?)\s*\((.*)\)\s*$/.exec(title) ?? [];
  const withoutArticle = main.replace(/^(der|die|das|the)\s+/i, '');
  return [...new Set([withoutArticle, inBrackets, ...tags].map((name) => normalize(name).trim()))].filter((name) => name.length > 2 && !COMMON.has(name));
}

/** A keyword that several entries share, such as "UFO", does not tell them apart. */
function distinctiveNames(theories: readonly Theory[]): Map<string, string[]> {
  const names = new Map(theories.map((theory) => [theory.id, namesOf(theory)]));
  const uses = new Map<string, number>();
  for (const name of [...names.values()].flat()) uses.set(name, (uses.get(name) ?? 0) + 1);
  return new Map([...names].map(([id, all]) => [id, all.filter((name) => uses.get(name) === 1)]));
}

const escapeRegExp = (text: string) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const toGroup = (group: string): RegExp =>
  new RegExp(group.split('|').map((word) => {
    const plain = escapeRegExp(word.replace(/^\*/, '').replaceAll('_', ' '));
    return word.startsWith('*') ? plain : `(?<= )${plain}`;
  }).join('|'));

const compiled = new Map<Language, Map<string, RegExp[][]>>();

function patternsFor(language: Language): Map<string, RegExp[][]> {
  const existing = compiled.get(language);
  if (existing) return existing;
  const patterns = new Map(Object.entries(CLAIM_PATTERNS).map(([id, byLanguage]) =>
    [id, (byLanguage[language] ?? []).map((line) => line.split(' + ').map(toGroup))]));
  compiled.set(language, patterns);
  return patterns;
}

const nameCache = new WeakMap<readonly Theory[], Map<string, string[]>>();

function namesFor(theories: readonly Theory[]): Map<string, string[]> {
  const names = nameCache.get(theories) ?? distinctiveNames(theories);
  nameCache.set(theories, names);
  return names;
}

/** How many names and ways to say it occur in the text, by entry; entries without any are left out. */
export function matchEntries(text: string, theories: readonly Theory[], language: Language): Map<string, number> {
  const plain = normalize(text);
  const names = namesFor(theories);
  const patterns = patternsFor(language);
  const strengthOf = (id: string) =>
    (names.get(id) ?? []).filter((name) => plain.includes(` ${name} `)).length
    + (patterns.get(id) ?? []).filter((line) => line.every((group) => group.test(plain))).length;
  return new Map(theories.map(({ id }) => [id, strengthOf(id)] as const).filter(([, strength]) => strength > 0));
}
