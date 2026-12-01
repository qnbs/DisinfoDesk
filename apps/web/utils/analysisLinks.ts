import type { StoredAnalysis, StoredMediaAnalysis } from '../types';

/** Earlier versions stored analyses under keys such as `fc_<id>_<time>` and `ma_<id>_<time>`. */
const entryId = (recordId: string): string => recordId.replace(/^(fc|ma)_/, '').replace(/_\d+$/, '');

export const theoryPath = ({ id, data }: Pick<StoredAnalysis, 'id'> & { data?: { id?: string } }): string => `/archive/${data?.id ?? entryId(id)}`;

export const mediaPath = ({ id }: Pick<StoredMediaAnalysis, 'id'>): string => `/media/${entryId(id)}`;
