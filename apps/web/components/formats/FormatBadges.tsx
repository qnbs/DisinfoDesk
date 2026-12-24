import React from 'react';
import { useTranslation } from 'react-i18next';
import type { OnlineFormat } from '../../types/formats';
import { Badge } from '../ui/Common';

const BADGE = 'border-slate-700 bg-slate-800 text-slate-200';

/** The kind of a format and what else is worth knowing before opening it. */
export const FormatBadges: React.FC<{ format: OnlineFormat }> = ({ format }) => {
  const { t } = useTranslation();
  return (
    <div className="flex flex-wrap gap-2">
      <Badge label={t(`mediaPage.formats.kind.${format.kind}`)} className={BADGE} />
      {format.traits?.map((trait) => <Badge key={trait} label={t(`mediaPage.formats.trait.${trait}`)} className={BADGE} />)}
    </div>
  );
};
