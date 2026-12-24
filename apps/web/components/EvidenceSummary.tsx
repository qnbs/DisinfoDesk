import React from 'react';
import { useTranslation } from 'react-i18next';
import { PROVIDER_NAMES } from '../config/providerNames';
import { isOutdated } from '../services/analysisResult';
import type { Language, TheoryDetail } from '../types';
import { evidenceStrength } from '../utils/evidenceStrength';
import { Card } from './ui/Common';

const Claims: React.FC<{ claims: string[]; language?: Language }> = ({ claims, language }) => {
  const { t } = useTranslation();
  if (claims.length === 0) return null;
  return (
    <>
      <h3 className="text-sm font-bold text-white">{t('evidence.claims')}</h3>
      <ol lang={language} className="list-decimal pl-5 space-y-1 text-sm text-slate-200">
        {claims.map((claim) => <li key={claim}>{claim}</li>)}
      </ol>
    </>
  );
};

const retrievalText = (origin: TheoryDetail['origin']): string => {
  if (!origin) return 'evidence.retrievalUnknown';
  return origin.retrieved ? 'evidence.retrieved' : 'evidence.notRetrieved';
};

/** Says what the assessment is and where it comes from, before anybody can take it for a verdict. */
const Origin: React.FC<{ detail: TheoryDetail; deterministic?: boolean }> = ({ detail, deterministic }) => {
  const { t, i18n: { language } } = useTranslation();
  if (deterministic) return <p className="text-xs text-slate-300">{t('detail.analysis.deterministic')}</p>;
  const { origin } = detail;
  const dollars = new Intl.NumberFormat(language, { style: 'currency', currency: 'USD', maximumFractionDigits: 6 });
  return (
    <div className="text-xs text-slate-300 space-y-1">
      {origin && <p>{t('evidence.origin', { provider: PROVIDER_NAMES[origin.provider] ?? origin.provider, model: origin.model })}</p>}
      {origin?.host && <p>{t('evidence.host', { host: origin.host })}</p>}
      {origin?.costUsd !== undefined && <p>{t('evidence.cost', { cost: dollars.format(origin.costUsd) })}</p>}
      <p>{t(retrievalText(origin))}</p>
      {isOutdated(detail) && <p className="text-yellow-200">{t('evidence.outdated')}</p>}
    </div>
  );
};

/** The claims of a narrative, how strong the evidence is said to be, and by whom. */
export const EvidenceSummary: React.FC<{ detail: TheoryDetail; language?: Language; deterministic?: boolean }> = ({ detail, language, deterministic }) => {
  const { t } = useTranslation();
  const { claims = [] } = detail;
  const strength = evidenceStrength(detail, Boolean(deterministic));
  return (
    <Card className="p-5" contentClassName="space-y-4">
      <Claims claims={claims} language={language} />
      {strength && (
        <dl>
          <dt className="text-sm font-bold text-white">{t(strength.heading)}</dt>
          <dd className="text-sm text-slate-200">
            {t(strength.label)}. {t(strength.text)}
          </dd>
        </dl>
      )}
      <Origin detail={detail} deterministic={deterministic} />
    </Card>
  );
};
