import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Globe, Download, CheckCircle2, AlertTriangle, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  inspectChromeBuiltInCapabilities,
  subscribeChromeDownloadProgress,
  testChromeBuiltInConnection,
  type ChromeBuiltInCapabilities,
  type ChromeModelId,
} from '../../services/chromeBuiltInService';
import { useLanguage } from '../../contexts/LanguageContext';
import type { HybridExecutionMode } from '../../services/hybrid/types';
import type { Language } from '../../types';
import { Button } from '../ui/Common';

interface ChromeBuiltInPanelProps {
  modelId: string;
  mode?: HybridExecutionMode;
}

function useChromeConnection(language: Language, model: ChromeModelId, mode: HybridExecutionMode) {
  const [caps, setCaps] = useState<ChromeBuiltInCapabilities | null>(null);
  const [downloadPercent, setDownloadPercent] = useState<number | null>(null);
  const [testing, setTesting] = useState(false);
  const [testOk, setTestOk] = useState<boolean | null>(null);
  const view = useRef<AbortController | null>(null);
  const setup = useRef<AbortController | null>(null);

  const refresh = useCallback(async () => {
    const signal = view.current?.signal;
    const result = await inspectChromeBuiltInCapabilities(language, model);
    if (signal?.aborted === false) setCaps(result);
  }, [language, model]);

  useEffect(() => {
    const scope = new AbortController();
    view.current = scope;
    void refresh();
    return () => {
      scope.abort();
      view.current = null;
      setup.current?.abort();
    };
  }, [mode, refresh]);

  const test = async (needsDownload: boolean) => {
    setup.current?.abort();
    const request = new AbortController();
    setup.current = request;
    setTesting(true);
    setTestOk(null);
    const unsubscribe = subscribeChromeDownloadProgress(({ percent }) => {
      if (!request.signal.aborted) setDownloadPercent(percent);
    });
    try {
      const result = await testChromeBuiltInConnection(language, model, needsDownload, request.signal);
      if (request.signal.aborted) return;
      setTestOk(result.ok);
      void refresh();
    } finally {
      unsubscribe();
      if (setup.current === request) {
        setup.current = null;
        if (view.current) {
          setTesting(false);
          setDownloadPercent(null);
        }
      }
    }
  };

  return { caps, downloadPercent, testing, testOk, refresh, test };
}

export const ChromeBuiltInPanel: React.FC<ChromeBuiltInPanelProps> = ({ modelId, mode = 'selected-provider' }) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const model = modelId === 'chrome-gemini-nano-multilingual' ? modelId : 'chrome-gemini-nano';
  const { caps, downloadPercent, testing, testOk, refresh, test } = useChromeConnection(language, model, mode);
  const allowsDownload = mode === 'selected-provider' || mode === 'opt-in-hybrid';
  const needsDownload = caps?.availability === 'downloadable';
  const canTest = mode !== 'heuristics-only' && (caps?.availability === 'available' || (allowsDownload && needsDownload));

  return (
    <div className="bg-gradient-to-br from-sky-950/30 to-slate-950/30 border border-sky-500/30 rounded-xl p-5 space-y-4">
      <div className="flex items-start gap-3">
        <Globe size={22} className="text-sky-400 mt-0.5 shrink-0" aria-hidden />
        <div>
          <h4 className="text-sm font-bold text-sky-300 mb-1">{t('settings.chrome.title')}</h4>
          <p className="text-[11px] text-slate-400 leading-relaxed">{t('settings.chrome.desc')}</p>
        </div>
      </div>

      {caps && (
        <div className="flex items-center gap-2 text-xs font-mono text-slate-300 bg-slate-900/60 border border-slate-800 rounded-lg px-3 py-2">
          {caps.availability === 'available' ? (
            <CheckCircle2 size={14} className="text-green-400 shrink-0" />
          ) : (
            <AlertTriangle size={14} className="text-amber-400 shrink-0" />
          )}
          <span>{caps.statusMessage}</span>
        </div>
      )}

      {downloadPercent !== null && downloadPercent < 100 && (
        <div className="space-y-1">
          <div className="flex items-center gap-2 text-[10px] text-sky-300 uppercase tracking-wider">
            <Download size={12} /> {t('settings.chrome.modelDownload')}
          </div>
          <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-sky-500 transition-all duration-300"
              style={{ width: `${Math.min(100, downloadPercent)}%` }}
            />
          </div>
          <p className="text-[10px] text-slate-400">{downloadPercent}%</p>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size="sm"
          icon={<RefreshCw size={14} className={testing ? 'animate-spin' : ''} />}
          onClick={() => void refresh()}
        >
          {t('settings.chrome.checkStatus')}
        </Button>
        <Button variant="primary" size="sm" onClick={() => void test(needsDownload)} disabled={testing || !canTest}>
          {t(needsDownload ? 'settings.chrome.downloadModel' : 'settings.chrome.testConnection')}
        </Button>
      </div>

      {testOk === true && (
        <p className="text-[10px] text-green-400">{t('settings.chrome.testPassed')}</p>
      )}
      {testOk === false && (
        <p className="text-[10px] text-red-400">{t('settings.chrome.testFailed')}</p>
      )}
    </div>
  );
};
