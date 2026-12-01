import React from 'react';
import { useTranslation } from 'react-i18next';
import type { Language, TheoryDetail } from '../types';
import { Card } from './ui/Common';

/** Evidence in favour and against have the same size and look; a color would already be a verdict. */
export const EvidenceParts: React.FC<{ detail: TheoryDetail; language?: Language }> = ({ detail, language }) => {
  const { t } = useTranslation();
  const parts = [
    ['evidenceFor', detail.evidenceFor],
    ['evidenceAgainst', detail.debunking],
    ['experts', detail.scientificConsensus],
    ['uncertainty', detail.uncertainty],
  ].filter(([, text]) => text && text !== '-');

  return (
    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
      {parts.map(([key, text]) => (
        <Card key={key} variant="solid" className="p-6">
          <h3 className="mb-3 text-sm font-bold text-white">{t(`evidence.${key}`)}</h3>
          <p lang={language} className="text-slate-300 text-sm leading-relaxed whitespace-pre-wrap">{text}</p>
        </Card>
      ))}
    </div>
  );
};
