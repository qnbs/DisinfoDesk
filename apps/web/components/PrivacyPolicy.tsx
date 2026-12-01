import React from 'react';
import { useTranslation } from 'react-i18next';
import { Shield } from 'lucide-react';
import { Card, PageFrame, PageHeader } from './ui/Common';
import { PrivacySections } from './PrivacySections';

export const PrivacyPolicy: React.FC = () => {
  const { t } = useTranslation();

  return (
    <PageFrame>
      <PageHeader title={t('privacy.title')} subtitle={t('privacy.subtitle')} icon={Shield} />
      <Card className="max-w-3xl p-6 md:p-8">
        <p className="mb-8 text-sm text-slate-400">{t('privacy.lastUpdated')}: {t('privacy.updatedDate')}</p>
        <PrivacySections />
      </Card>
    </PageFrame>
  );
};
