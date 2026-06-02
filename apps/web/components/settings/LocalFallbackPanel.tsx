import React, { useCallback, useEffect, useState } from 'react';
import {
  Sparkles, Download, CheckCircle2, AlertTriangle, RefreshCw,
} from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  getLocalFallbackStatus,
  setLoadProgress,
  preloadFallbackModels,
} from '../../services/localFallbackService';
import { Button } from '../ui/Common';

function normalizeProgress(value: number): number {
  return value <= 1 ? Math.round(value * 100) : Math.round(value);
}

export const LocalFallbackPanel: React.FC = () => {
  const { t } = useTranslation();
  const [downloadPercent, setDownloadPercent] = useState<number | null>(null);
  const [statusText, setStatusText] = useState('');
  const [fallbackStatus, setFallbackStatus] = useState(() => getLocalFallbackStatus());
  const [preloading, setPreloading] = useState(false);

  const refreshStatus = useCallback(() => {
    setFallbackStatus(getLocalFallbackStatus());
  }, []);

  useEffect(() => {
    setLoadProgress((progress) => {
      setStatusText(progress.status);
      if (typeof progress.progress === 'number') {
        setDownloadPercent(normalizeProgress(progress.progress));
      }
      refreshStatus();
    });
    return () => setLoadProgress(null);
  }, [refreshStatus]);

  useEffect(() => {
    const interval = setInterval(refreshStatus, 750);
    return () => clearInterval(interval);
  }, [refreshStatus]);

  const handlePreload = async () => {
    setPreloading(true);
    setDownloadPercent(0);
    try {
      await preloadFallbackModels();
    } finally {
      setPreloading(false);
      refreshStatus();
    }
  };

  const showProgressBar =
    downloadPercent !== null &&
    downloadPercent < 100 &&
    (fallbackStatus.loading || preloading);

  return (
    <div className="bg-gradient-to-br from-violet-950/30 to-slate-950/30 border border-violet-500/30 rounded-xl p-5 space-y-4">
      <div className="flex items-start gap-3">
        <Sparkles size={20} className="text-violet-400 mt-0.5 shrink-0" aria-hidden />
        <div>
          <h4 className="text-sm font-bold text-violet-300 mb-1">
            {t('settings.neural.localTitle')}
          </h4>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            {t('settings.neural.localDesc')}
          </p>
        </div>
      </div>

      <div className="flex items-center gap-2 text-xs font-mono text-slate-300 bg-slate-900/60 border border-slate-800 rounded-lg px-3 py-2">
        {fallbackStatus.available ? (
          <CheckCircle2 size={14} className="text-green-400 shrink-0" />
        ) : (
          <AlertTriangle size={14} className="text-amber-400 shrink-0" />
        )}
        <span>
          {fallbackStatus.available
            ? t('settings.neural.localAvailable')
            : t('settings.neural.localUnavailable')}
        </span>
      </div>

      {fallbackStatus.modelsLoaded.length > 0 && (
        <p className="text-[10px] text-green-400">
          {t('settings.neural.modelsReady', { count: fallbackStatus.modelsLoaded.length })}
        </p>
      )}

      {fallbackStatus.error && (
        <p className="text-[10px] text-red-400">{fallbackStatus.error}</p>
      )}

      {showProgressBar && (
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[10px] text-violet-300 uppercase tracking-wider">
            <Download size={12} aria-hidden />
            {t('settings.neural.modelDownload')}
          </div>
          <div
            className="h-2 bg-slate-800 rounded-full overflow-hidden"
            role="progressbar"
            aria-valuenow={downloadPercent ?? 0}
            aria-valuemin={0}
            aria-valuemax={100}
          >
            <div
              className="h-full bg-violet-500 transition-all duration-300"
              style={{ width: `${Math.min(100, downloadPercent ?? 0)}%` }}
            />
          </div>
          <p className="text-[10px] text-slate-500">
            {downloadPercent}%
            {statusText ? ` — ${statusText}` : ''}
          </p>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
        <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3 text-center">
          <div className="text-violet-400 text-lg font-bold">100%</div>
          <div className="text-[9px] text-slate-500 uppercase tracking-wider">
            {t('settings.neural.statPrivate')}
          </div>
        </div>
        <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3 text-center">
          <div className="text-violet-400 text-lg font-bold">0€</div>
          <div className="text-[9px] text-slate-500 uppercase tracking-wider">
            {t('settings.neural.statCost')}
          </div>
        </div>
        <div className="bg-slate-900/60 border border-slate-800 rounded-lg p-3 text-center">
          <div className="text-violet-400 text-lg font-bold">Offline</div>
          <div className="text-[9px] text-slate-500 uppercase tracking-wider">
            {t('settings.neural.statCapable')}
          </div>
        </div>
      </div>

      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size="sm"
          icon={<RefreshCw size={14} className={preloading ? 'animate-spin' : ''} />}
          onClick={() => void handlePreload()}
          disabled={preloading || !fallbackStatus.available}
        >
          {t('settings.neural.preloadModels')}
        </Button>
      </div>

      <p className="text-[10px] text-slate-500 leading-relaxed">
        {t('settings.neural.localNote')}
      </p>
    </div>
  );
};
