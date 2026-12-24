import React, { useEffect, useState } from 'react';
import { Cpu, Database, KeyRound, Tag, Wifi, WifiOff, type LucideIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { APP_BUILD_DATE, APP_BUILD_SHA, APP_BUILD_STAMP, APP_VERSION } from '@/config/appInfo';
import { PROVIDER_NAMES } from '@/config/providerNames';
import { secureApiKeyService } from '@/services/secureApiKeyService';
import { useAppSelector } from '../../store/hooks';
import type { AIProvider } from '../../types';
import { useOnline } from '../layout/hooks';
import { cn } from '../ui/Common';


const NEEDS_KEY: ReadonlySet<AIProvider> = new Set(['gemini', 'xai', 'anthropic', 'openrouter']);

/** Whether a key is stored for the provider: null while checking, undefined if the provider needs none. */
function useKeyStored(provider: AIProvider): boolean | null | undefined {
  const needsKey = NEEDS_KEY.has(provider);
  const [known, setKnown] = useState<{ provider: AIProvider; stored: boolean } | null>(null);
  useEffect(() => {
    if (!needsKey) return undefined;
    let current = true;
    const settle = (stored: boolean) => {
      if (current) setKnown({ provider, stored });
    };
    secureApiKeyService.hasProviderKey(provider).then(settle, () => settle(false));
    return () => {
      current = false;
    };
  }, [provider, needsKey]);
  if (!needsKey) return undefined;
  return known?.provider === provider ? known.stored : null;
}

const Chip: React.FC<{
  Icon: LucideIcon;
  label: string;
  value: string;
  detail?: string;
  title?: string;
  tone: string;
  live?: boolean;
}> = ({ Icon, label, value, detail, title, tone, live }) => (
  <li title={title} className="flex min-w-0 items-center gap-2 rounded-lg border border-slate-800/90 bg-slate-900/70 px-3 py-1.5">
    <Icon size={12} aria-hidden="true" className={cn('shrink-0', tone)} />
    <span className="text-slate-400">{label}</span>
    <span className={cn('truncate font-semibold tabular-nums', tone)}>{value}</span>
    {detail && <span className="tabular-nums text-slate-400">({detail})</span>}
    {live && <span aria-hidden="true" className="h-1.5 w-1.5 shrink-0 animate-pulse rounded-full bg-green-400 shadow-[0_0_6px_rgba(74,222,128,0.9)] motion-reduce:animate-none" />}
  </li>
);

/** The state of this app, as it is: connection, provider, key, catalog, version. Nothing here is measured or invented. */
export const StatusStrip: React.FC<{ entries: number }> = ({ entries }) => {
  const { t } = useTranslation();
  const online = useOnline();
  const provider: AIProvider = useAppSelector((state) => state.settings.config.aiProvider);
  const key = useKeyStored(provider);
  const keyState = key === null ? 'checking' : key ? 'stored' : 'missing';
  return (
    // Polite live region: going offline and the settled key check are announced.
    <ul
      aria-label={t('dashboard.status.label')}
      aria-live="polite"
      className="flex animate-fade-in flex-wrap items-center gap-2 rounded-2xl border border-slate-800/80 bg-slate-950/65 p-3 font-mono text-[11px] tracking-wider uppercase backdrop-blur-md motion-reduce:animate-none"
    >
      <Chip Icon={online ? Wifi : WifiOff} label={t('dashboard.status.network')} value={t(online ? 'dashboard.status.online' : 'dashboard.status.offline')} tone={online ? 'text-green-400' : 'text-amber-300'} live={online} />
      <Chip Icon={Cpu} label={t('dashboard.status.provider')} value={PROVIDER_NAMES[provider]} tone="text-accent-purple" />
      {key !== undefined && <Chip Icon={KeyRound} label={t('dashboard.status.key')} value={t(`dashboard.status.${keyState}`)} tone={key ? 'text-green-400' : 'text-amber-300'} />}
      <Chip Icon={Database} label={t('dashboard.status.catalog')} value={t('dashboard.status.entries', { count: entries })} tone="text-accent-cyan" />
      <Chip Icon={Tag} label={t('dashboard.status.version')} value={APP_VERSION} detail={`${APP_BUILD_SHA} · ${APP_BUILD_DATE}`} title={APP_BUILD_STAMP} tone="text-slate-200" />
    </ul>
  );
};
