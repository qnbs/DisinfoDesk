import { Author } from '../types';

/** What has been entered about a person. */
export type SeedAuthor = Pick<Author,
  'id' |
  'name' |
  'lifespan' |
  'nationality' |
  'imagePlaceholder' |
  'bioDe' |
  'bioEn' |
  'focusAreas' |
  'keyWorks'
> & Partial<Pick<Author, 'sources' | 'checkedOn'>>;
