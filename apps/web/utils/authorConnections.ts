import type { Author, Theory } from '../types';

export interface CoIndexedAuthor {
  readonly author: Author;
  readonly sharedTopics: readonly string[];
}

function normalizeForTokenMatch(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();
}

function containsNormalizedPhrase(haystack: string, phrase: string): boolean {
  if (!phrase) return false;
  return ` ${haystack} `.includes(` ${phrase} `);
}

function theoryMentionsAuthor(theory: Theory, normalizedName: string): boolean {
  if (!normalizedName) return false;
  const searchable = normalizeForTokenMatch(
    `${theory.title} ${theory.shortDescription} ${theory.tags.join(' ')}`,
  );
  return containsNormalizedPhrase(searchable, normalizedName);
}

/**
 * Finds archive narratives explicitly linked to an author or mentioning the author's full name
 * in title, summary, or tags (#376). Pure token matching without dynamic regular expressions.
 */
export function findAuthorRelatedTheories(
  author: Pick<Author, 'id' | 'name'>,
  theories: readonly Theory[],
): Theory[] {
  const normalizedName = normalizeForTokenMatch(author.name);
  const linked: Theory[] = [];
  const mentioned: Theory[] = [];
  const seen = new Set<string>();

  for (const theory of theories) {
    if (seen.has(theory.id)) continue;
    if (theory.linkedAuthorIds?.includes(author.id)) {
      seen.add(theory.id);
      linked.push(theory);
      continue;
    }
    if (theoryMentionsAuthor(theory, normalizedName)) {
      seen.add(theory.id);
      mentioned.push(theory);
    }
  }

  return [...linked, ...mentioned];
}

/**
 * Finds other profiles sharing at least one catalog focus area (#376).
 * Shared topics are catalog indexing metadata only, never evidence of a relationship or agreement.
 */
export function findCoIndexedAuthors(
  author: Pick<Author, 'id' | 'focusAreas'>,
  allAuthors: readonly Author[],
  limit = 4,
): CoIndexedAuthor[] {
  const normalizedTopics = new Set(
    author.focusAreas.map((topic) => topic.trim().toLowerCase()).filter(Boolean),
  );
  if (normalizedTopics.size === 0 || limit <= 0) return [];

  const matches: CoIndexedAuthor[] = [];
  for (const candidate of allAuthors) {
    if (candidate.id === author.id) continue;
    const sharedTopics = candidate.focusAreas.filter((topic) =>
      normalizedTopics.has(topic.trim().toLowerCase()),
    );
    if (sharedTopics.length > 0) {
      matches.push({ author: candidate, sharedTopics });
    }
  }

  matches.sort((a, b) => {
    const countDiff = b.sharedTopics.length - a.sharedTopics.length;
    if (countDiff !== 0) return countDiff;
    return a.author.name.localeCompare(b.author.name);
  });

  return matches.slice(0, limit);
}
