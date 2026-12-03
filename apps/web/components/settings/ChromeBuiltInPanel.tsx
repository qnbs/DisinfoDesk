import React, { useEffect, useState } from 'react';
import { Globe, Download, CheckCircle2, AlertTriangle, RefreshCw } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import {
  inspectChromeBuiltInCapabilities,
  subscribeChromeDownloadProgress,
  testChromeBuiltInConnection,
  type ChromeBuiltInCapabilities,
} from '../../services/chromeBuiltInService';
import { useLanguage } from '../../contexts/LanguageContext';
import type { HybridExecutionMode } from '../../services/hybrid/types';
import { Button } from '../ui/Common';

interface ChromeBuiltInPanelProps {
  modelId: string;
  mode?: HybridExecutionMode;
}

export const ChromeBuiltInPanel: React.FC<ChromeBuiltInPanelProps> = ({ modelId, mode = 'selected-provider' }) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const [caps, setCaps] = useState<ChromeBuiltInCapabilities | null>(null);
  const [downloadPercent, setDownloadPercent] = useState<number | null>(null);
  const [testing, setTesting] = useState(false);
  const [testOk, setTestOk] = useState<boolean | null>(null);

  const chromeModel =
    modelId === 'chrome-gemini-nano-multilingual'
      ? 'chrome-gemini-nano-multilingual'
      : 'chrome-gemini-nano';

  useEffect(() => {
    let cancelled = false;
    inspectChromeBuiltInCapabilities(language, chromeModel).then((result) => {
      if (!cancelled) setCaps(result);
    });
    const unsub = subscribeChromeDownloadProgress((p) => {
      setDownloadPercent(p.percent);
    });
    return () => {
      cancelled = true;
      unsub();
    };
  }, [language, chromeModel, modelId]);

  const refresh = async () => {
    const result = await inspectChromeBuiltInCapabilities(language, chromeModel);
    setCaps(result);
  };

  const allowsDownload = mode === 'selected-provider' || mode === 'opt-in-hybrid';
  const needsDownload = caps?.availability === 'downloadable';
  const canTest = mode !== 'heuristics-only' && (caps?.availability === 'available' || (allowsDownload && needsDownload));

  const handleTest = async () => {
    setTesting(true);
    setTestOk(null);
    const result = await testChromeBuiltInConnection(language, chromeModel, needsDownload);
    setTestOk(result.ok);
    setTesting(false);
    void refresh();
  };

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
        <Button variant="primary" size="sm" onClick={() => void handleTest()} disabled={testing || !canTest}>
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
