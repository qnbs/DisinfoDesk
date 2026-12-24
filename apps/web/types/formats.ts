/** STORY: a legend is told and then put into context. TALK: guests state their own views, not everything is checked. */
export type FormatKind = 'STORY' | 'TALK';

/** What an episode does with the claim, as far as the official title and description show it. */
export type EpisodeRole = 'LEGEND' | 'GUEST_CLAIMS' | 'GUEST_DISPUTES' | 'BOTH_SIDES';

export interface EpisodeGuest {
  readonly name: string;
  readonly authorId?: string;
}

export interface FormatEpisode {
  readonly id: string;
  readonly title: string;
  /** Day of publication on the official channel (YYYY-MM-DD). */
  readonly date: string;
  readonly seconds: number;
  readonly url: string;
  readonly theoryIds: readonly string[];
  readonly guests: readonly EpisodeGuest[];
  readonly role: EpisodeRole;
  readonly noteDe: string;
  readonly noteEn: string;
}

export interface FormatSource {
  readonly title: string;
  readonly url: string;
  /** The makers of the format speak here about themselves. */
  readonly isOwnStatement?: boolean;
}

/** A channel, podcast or show. It is something to watch or listen to, never evidence for a claim. */
export interface OnlineFormat {
  readonly id: string;
  readonly name: string;
  readonly kind: FormatKind;
  readonly makers: string;
  readonly since: number;
  readonly language: 'de' | 'en';
  readonly platforms: readonly { readonly name: string; readonly url: string }[];
  readonly aboutDe: string;
  readonly aboutEn: string;
  readonly strengthsDe: string;
  readonly strengthsEn: string;
  readonly limitsDe: string;
  readonly limitsEn: string;
  readonly sources: readonly FormatSource[];
  readonly checkedOn: string;
  readonly episodes: readonly FormatEpisode[];
}
