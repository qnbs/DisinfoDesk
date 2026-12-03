import React, { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { APP_BUILD_STAMP } from '@/config/appInfo';
import { dbService } from '@/services/dbService';
import { Licenses } from './Licenses';

const Fact: React.FC<{ label: string; value: string }> = ({ label, value }) => (
  <div className="bg-slate-900/50 p-3 rounded border border-slate-800 flex justify-between gap-4">
    <dt className="text-slate-400">{label}</dt>
    <dd className="text-white">{value}</dd>
  </div>
);

/** Shows values the app actually knows; anything unavailable is shown as such. */
export const SystemDiagnostics: React.FC = () => {
  const { t } = useTranslation();
  const unknown = t('settings.labels.notAvailable');
  const [storage, setStorage] = useState({ records: unknown, usage: unknown });

  useEffect(() => {
    dbService.getStorageStats()
      .then(({ totalRecords }) => setStorage((prev) => ({ ...prev, records: String(totalRecords) })))
      .catch(() => undefined);
    dbService.checkQuota()
      .then(({ usage, available }) => {
        if (available > 0) setStorage((prev) => ({ ...prev, usage: `${(usage / 1024 / 1024).toFixed(1)} MB` }));
      })
      .catch(() => undefined);
  }, []);

  return (
    <>
    <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs font-mono animate-fade-in">
      <Fact label={t('settings.labels.appVersion')} value={APP_BUILD_STAMP} />
      <Fact label={t('settings.labels.react')} value={React.version} />
      <Fact label={t('settings.labels.storedRecords')} value={storage.records} />
      <Fact label={t('settings.labels.storageUsage')} value={storage.usage} />
    </dl>
    <Licenses />
    </>
  );
};
