import React, { useEffect, useState } from 'react';
import { Chrome, Download, CheckCircle2, AlertTriangle, RefreshCw } from 'lucide-react';
import type { Language } from '../../types';
import {
  inspectChromeBuiltInCapabilities,
  subscribeChromeDownloadProgress,
  testChromeBuiltInConnection,
  type ChromeBuiltInCapabilities,
} from '../../services/chromeBuiltInService';
import { Button } from '../ui/Common';

interface ChromeBuiltInPanelProps {
  language: Language;
  modelId: string;
}

export const ChromeBuiltInPanel: React.FC<ChromeBuiltInPanelProps> = ({ language, modelId }) => {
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

  const handleTest = async () => {
    setTesting(true);
    setTestOk(null);
    const result = await testChromeBuiltInConnection(language);
    setTestOk(result.ok);
    setTesting(false);
    void refresh();
  };

  const de = language === 'de';

  return (
    <div className="bg-gradient-to-br from-sky-950/30 to-slate-950/30 border border-sky-500/30 rounded-xl p-5 space-y-4">
      <div className="flex items-start gap-3">
        <Chrome size={22} className="text-sky-400 mt-0.5 shrink-0" aria-hidden />
        <div>
          <h4 className="text-sm font-bold text-sky-300 mb-1">
            {de ? 'Chrome Built-in AI (Gemini Nano)' : 'Chrome Built-in AI (Gemini Nano)'}
          </h4>
          <p className="text-[11px] text-slate-400 leading-relaxed">
            {de
              ? 'Läuft vollständig on-device über die Prompt API (LanguageModel). Kein API-Key, keine Cloud-Verbindung. Chrome 138+ Desktop; Flag: chrome://flags/#prompt-api-for-gemini-nano'
              : 'Runs fully on-device via the Prompt API (LanguageModel). No API key, no cloud connection. Chrome 138+ desktop; flag: chrome://flags/#prompt-api-for-gemini-nano'}
          </p>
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
            <Download size={12} /> {de ? 'Modell-Download' : 'Model download'}
          </div>
          <div className="h-2 bg-slate-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-sky-500 transition-all duration-300"
              style={{ width: `${Math.min(100, downloadPercent)}%` }}
            />
          </div>
          <p className="text-[10px] text-slate-500">{downloadPercent}%</p>
        </div>
      )}

      <div className="flex flex-wrap gap-2">
        <Button
          variant="secondary"
          size="sm"
          icon={<RefreshCw size={14} className={testing ? 'animate-spin' : ''} />}
          onClick={() => void refresh()}
        >
          {de ? 'Status prüfen' : 'Check status'}
        </Button>
        <Button variant="primary" size="sm" onClick={() => void handleTest()} disabled={testing}>
          {de ? 'Verbindung testen' : 'Test connection'}
        </Button>
      </div>

      {testOk === true && (
        <p className="text-[10px] text-green-400">{de ? 'Test erfolgreich.' : 'Test passed.'}</p>
      )}
      {testOk === false && (
        <p className="text-[10px] text-red-400">
          {de ? 'Test fehlgeschlagen — Flag/Browser prüfen.' : 'Test failed — check flag/browser.'}
        </p>
      )}
    </div>
  );
};
