import type { MediaSource } from '../types';

export const wiki = (language: 'de' | 'en', title: string, page: string): MediaSource =>
  ({ title: `Wikipedia (${language}): ${title}`, url: `https://${language}.wikipedia.org/wiki/${page}` });
