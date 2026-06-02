import React, { useCallback, useEffect, useState } from 'react';
import {
  Shield, Sparkles, HardDrive, Smartphone, Server, Activity, Eye, EyeOff,
  Trash2, Download, AlertOctagon, Lock, Wifi, Info, ExternalLink,
} from 'lucide-react';
import { Button, Badge } from '../../ui/Common';
import { useTranslation } from 'react-i18next';
import { useSettingsPage } from '../useSettingsPage';
import { ControlToggle, HoldButton } from '../SettingsPrimitives';
import { secureApiKeyService } from '../../../services/secureApiKeyService';
import { testProviderConnection } from '../../../services/aiProviderService';

export const DataSovereignty: React.FC = () => {
  const {
    settings,
    handleUpdate,
    handleExportData,
    handleSystemPurge,
    language,
    apiKeyInput,
    setApiKeyInput,
    apiKeySaved,
    apiKeyStatus,
    apiKeyVisible,
    setApiKeyVisible,
    apiKeyTesting,
    apiKeyFormatHint,
    saveGeminiKey,
    clearGeminiKey,
  } = useSettingsPage();
  const { t } = useTranslation();

  const [xaiKeyInput, setXaiKeyInput] = useState('');
  const [xaiKeySaved, setXaiKeySaved] = useState(false);
  const [anthropicKeyInput, setAnthropicKeyInput] = useState('');
  const [anthropicKeySaved, setAnthropicKeySaved] = useState(false);
  const [providerKeyTesting, setProviderKeyTesting] = useState<string | null>(null);
  const [providerKeyStatus, setProviderKeyStatus] = useState<Record<string, string>>({});

  useEffect(() => {
    secureApiKeyService
      .hasProviderKey('xai')
      .then(setXaiKeySaved)
      .catch(() => setXaiKeySaved(false));
    secureApiKeyService
      .hasProviderKey('anthropic')
      .then(setAnthropicKeySaved)
      .catch(() => setAnthropicKeySaved(false));
  }, []);

  const saveProviderKey = useCallback(
    async (provider: 'xai' | 'anthropic', key: string) => {
      const { valid } = secureApiKeyService.validateKeyFormat(key, provider);
      if (!valid) {
        setProviderKeyStatus((prev) => ({
          ...prev,
          [provider]: language === 'de' ? 'Ungültiges Format.' : 'Invalid format.',
        }));
        return;
      }
      setProviderKeyTesting(provider);
      try {
        const testResult = await testProviderConnection(provider, key);
        if (!testResult.ok && testResult.error === 'INVALID_KEY') {
          setProviderKeyStatus((prev) => ({
            ...prev,
            [provider]: language === 'de' ? 'Key ungültig.' : 'Key invalid.',
          }));
          setProviderKeyTesting(null);
          return;
        }
        await secureApiKeyService.setProviderKey(provider, key);
        if (provider === 'xai') {
          setXaiKeySaved(true);
          setXaiKeyInput('');
        } else {
          setAnthropicKeySaved(true);
          setAnthropicKeyInput('');
        }
        setProviderKeyStatus((prev) => ({
          ...prev,
          [provider]:
            language === 'de' ? '✓ Verschlüsselt gespeichert.' : '✓ Encrypted & saved.',
        }));
      } catch {
        setProviderKeyStatus((prev) => ({
          ...prev,
          [provider]: language === 'de' ? 'Fehler beim Speichern.' : 'Save failed.',
        }));
      } finally {
        setProviderKeyTesting(null);
      }
    },
    [language],
  );

  const clearProviderKey = useCallback(
    async (provider: 'xai' | 'anthropic') => {
      await secureApiKeyService.clearProviderKey(provider);
      if (provider === 'xai') setXaiKeySaved(false);
      else setAnthropicKeySaved(false);
      setProviderKeyStatus((prev) => ({
        ...prev,
        [provider]: language === 'de' ? 'Key entfernt.' : 'Key removed.',
      }));
    },
    [language],
  );

  const renderProviderKeyInput = ({
    provider,
    label,
    placeholder,
    value,
    onChange,
    saved,
  }: {
    provider: 'xai' | 'anthropic';
    label: string;
    placeholder: string;
    value: string;
    onChange: (v: string) => void;
    saved: boolean;
  }) => {
    const guideContent =
      provider === 'xai'
        ? {
            title:
              language === 'de'
                ? 'Anleitung: xAI Grok API-Key erstellen'
                : 'Guide: Create xAI Grok API Key',
            steps:
              language === 'de'
                ? [
                    '1. Öffne <a>https://console.x.ai</a> und melde dich an',
                    '2. Navigiere zu "API Keys" im Dashboard',
                    '3. Klicke "Create API Key"',
                    '4. Kopiere den Key (beginnt mit xai-...) und füge ihn oben ein',
                  ]
                : [
                    '1. Open <a>https://console.x.ai</a> and sign in',
                    '2. Navigate to "API Keys" in dashboard',
                    '3. Click "Create API Key"',
                    '4. Copy the key (starts with xai-...) and paste above',
                  ],
            url: 'https://console.x.ai',
            free:
              language === 'de'
                ? '⚡ $25 Free Credits für neue Accounts'
                : '⚡ $25 Free Credits for new accounts',
          }
        : {
            title:
              language === 'de'
                ? 'Anleitung: Anthropic Claude API-Key erstellen'
                : 'Guide: Create Anthropic Claude API Key',
            steps:
              language === 'de'
                ? [
                    '1. Öffne <a>https://console.anthropic.com</a>',
                    '2. Erstelle ein Konto oder melde dich an',
                    '3. Gehe zu "API Keys" → "Create Key"',
                    '4. Kopiere den Key (beginnt mit sk-ant-...) und füge ihn oben ein',
                  ]
                : [
                    '1. Open <a>https://console.anthropic.com</a>',
                    '2. Create an account or sign in',
                    '3. Go to "API Keys" → "Create Key"',
                    '4. Copy the key (starts with sk-ant-...) and paste above',
                  ],
            url: 'https://console.anthropic.com',
            free:
              language === 'de'
                ? '⚡ $5 Free Credits für neue Accounts'
                : '⚡ $5 Free Credits for new accounts',
          };

    return (
      <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4">
        <label className="text-xs font-bold text-slate-300 uppercase tracking-widest mb-2 block flex items-center gap-2">
          <Shield
            size={14}
            className={provider === 'xai' ? 'text-orange-400' : 'text-amber-400'}
          />{' '}
          {label}
        </label>
        <input
          type="password"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm text-white placeholder:text-slate-500 font-mono focus:border-accent-cyan focus:ring-1 focus:ring-accent-cyan/30 transition-colors"
        />
        <div className="flex flex-wrap items-center gap-2 mt-3">
          <Button
            variant="secondary"
            size="sm"
            onClick={() => saveProviderKey(provider, value)}
            disabled={providerKeyTesting === provider || !value.trim()}
            icon={
              providerKeyTesting === provider ? (
                <Wifi size={14} className="animate-pulse" />
              ) : (
                <Lock size={14} />
              )
            }
          >
            {providerKeyTesting === provider
              ? language === 'de'
                ? 'Validiere...'
                : 'Validating...'
              : language === 'de'
                ? 'Key speichern'
                : 'Save key'}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => clearProviderKey(provider)}
            disabled={!saved}
            icon={<Trash2 size={14} />}
          >
            {language === 'de' ? 'Key löschen' : 'Delete key'}
          </Button>
          <Badge
            label={
              saved
                ? '🔐 KeyVault'
                : language === 'de'
                  ? 'Nicht konfiguriert'
                  : 'Not configured'
            }
            className={
              saved
                ? 'bg-green-900/30 text-green-400 border-green-700/40'
                : 'bg-slate-900 text-slate-400 border-slate-700'
            }
          />
        </div>
        {providerKeyStatus[provider] && (
          <p
            className={`text-[11px] mt-2 ${providerKeyStatus[provider].startsWith('✓') ? 'text-green-400' : 'text-slate-400'}`}
          >
            {providerKeyStatus[provider]}
          </p>
        )}
        <details className="mt-3 group">
          <summary className="flex items-center gap-2 cursor-pointer text-[11px] text-accent-cyan hover:text-white transition-colors select-none">
            <Info size={12} />
            {guideContent.title}
          </summary>
          <div className="mt-2 p-3 bg-slate-900/60 border border-slate-800 rounded-lg text-[10px] text-slate-400 space-y-1.5 leading-relaxed">
            {guideContent.steps.map((step, i) => (
              <p key={i}>
                {step.includes('<a>') ? (
                  <>
                    {step.split('<a>')[0]}
                    <a
                      href={guideContent.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-accent-cyan hover:underline inline-flex items-center gap-1"
                    >
                      {step.split('<a>')[1].split('</a>')[0]} <ExternalLink size={9} />
                    </a>
                    {step.split('</a>')[1] || ''}
                  </>
                ) : (
                  step
                )}
              </p>
            ))}
            <p className="text-yellow-400/70">{guideContent.free}</p>
          </div>
        </details>
      </div>
    );
  };

  return (
    <div className="space-y-8 animate-fade-in">
      {!apiKeySaved &&
        !xaiKeySaved &&
        !anthropicKeySaved &&
        settings.aiProvider !== 'local' &&
        settings.aiProvider !== 'chrome' && (
          <div className="bg-gradient-to-r from-violet-950/40 to-slate-950/40 border border-violet-500/30 rounded-xl p-4 flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <Sparkles size={20} className="text-violet-400 shrink-0" />
              <div>
                <p className="text-xs font-bold text-violet-300">
                  {language === 'de' ? 'Kein API-Key? Kein Problem!' : 'No API Key? No Problem!'}
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  {language === 'de'
                    ? 'Nutze die Browser-KI kostenlos und ohne Registrierung — direkt lokal auf deinem Gerät.'
                    : 'Use Browser AI for free, no registration — runs locally on your device.'}
                </p>
              </div>
            </div>
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                handleUpdate('aiProvider', 'local');
                handleUpdate('aiModelVersion', 'local-phi3');
              }}
              icon={<Sparkles size={14} />}
              className="shrink-0 border-violet-500/50 text-violet-300 hover:bg-violet-500/10"
            >
              {language === 'de' ? 'Aktivieren' : 'Activate'}
            </Button>
          </div>
        )}

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-6 flex flex-col justify-center items-center relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-br from-blue-900/10 to-transparent pointer-events-none" />
          <HardDrive size={48} className="text-blue-500 mb-4 opacity-80" />
          <div className="text-2xl font-black text-white font-display">
            {t('settings.labels.localVault')}
          </div>
          <div className="text-xs text-blue-400 font-mono mt-2">
            {t('settings.labels.indexedDbEncrypted')}
          </div>
        </div>
        <div className="bg-slate-950/50 border border-slate-800 rounded-xl p-6 space-y-4">
          <ControlToggle
            label={t('settings.labels.incognito')}
            description={t('settings.labels.incognitoDesc')}
            checked={settings.incognitoMode}
            onChange={(v) => handleUpdate('incognitoMode', v)}
            icon={<Smartphone size={18} />}
          />
          <ControlToggle
            label={t('settings.labels.autoArchiveChats')}
            description={t('settings.labels.autoArchiveDesc')}
            checked={settings.autoArchive}
            onChange={(v) => handleUpdate('autoArchive', v)}
            icon={<Server size={18} />}
          />
          <ControlToggle
            label={t('settings.labels.telemetryEnabled')}
            description={t('settings.labels.telemetryEnabledDesc')}
            checked={settings.telemetryEnabled}
            onChange={(v) => handleUpdate('telemetryEnabled', v)}
            icon={<Activity size={18} />}
          />
        </div>
      </div>

      <div className="space-y-4 pt-4 border-t border-slate-800">
        <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4">
          <label className="text-xs font-bold text-slate-300 uppercase tracking-widest mb-2 block flex items-center gap-2">
            <Shield size={14} className="text-accent-cyan" /> Gemini API Key (BYOK)
          </label>
          <p className="text-[11px] text-yellow-300 mb-3 leading-relaxed">
            {language === 'de'
              ? '🔒 Sicherheitshinweis: Der API-Key wird ausschließlich lokal in einem dedizierten IndexedDB-KeyVault gespeichert und mit AES-256-GCM verschlüsselt. Niemals im Quellcode, in .env oder in localStorage.'
              : '🔒 Security notice: The API key is stored exclusively in a dedicated IndexedDB KeyVault, encrypted with AES-256-GCM. Never in source code, .env, or localStorage.'}
          </p>
          <div className="relative">
            <input
              type={apiKeyVisible ? 'text' : 'password'}
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder="AIza..."
              aria-label="Gemini API Key"
              autoComplete="off"
              spellCheck={false}
              className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 pr-10 text-sm text-white placeholder:text-slate-500 font-mono focus:border-accent-cyan focus:ring-1 focus:ring-accent-cyan/30 transition-colors"
            />
            <button
              type="button"
              onClick={() => setApiKeyVisible(!apiKeyVisible)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-500 hover:text-slate-300 transition-colors p-1"
              aria-label={apiKeyVisible ? 'Hide API key' : 'Show API key'}
            >
              {apiKeyVisible ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {apiKeyFormatHint && (
            <p className="text-[11px] text-amber-400 mt-1.5 font-mono">{apiKeyFormatHint}</p>
          )}
          <div className="flex flex-wrap items-center gap-2 mt-3">
            <Button
              variant="secondary"
              size="sm"
              onClick={saveGeminiKey}
              disabled={apiKeyTesting || !apiKeyInput.trim()}
              icon={
                apiKeyTesting ? (
                  <Wifi size={14} className="animate-pulse" />
                ) : (
                  <Lock size={14} />
                )
              }
            >
              {apiKeyTesting
                ? language === 'de'
                  ? 'Validiere...'
                  : 'Validating...'
                : language === 'de'
                  ? 'Key speichern'
                  : 'Save key'}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearGeminiKey}
              disabled={!apiKeySaved}
              icon={<Trash2 size={14} />}
            >
              {language === 'de' ? 'Key löschen' : 'Delete key'}
            </Button>
            <Badge
              label={
                apiKeySaved
                  ? language === 'de'
                    ? '🔐 Verschlüsselt im KeyVault'
                    : '🔐 Encrypted in KeyVault'
                  : language === 'de'
                    ? 'Nicht konfiguriert'
                    : 'Not configured'
              }
              className={
                apiKeySaved
                  ? 'bg-green-900/30 text-green-400 border-green-700/40'
                  : 'bg-slate-900 text-slate-400 border-slate-700'
              }
            />
          </div>
          {apiKeyStatus && (
            <p
              className={`text-[11px] mt-2 ${apiKeyStatus.startsWith('✓') ? 'text-green-400' : 'text-slate-400'}`}
            >
              {apiKeyStatus}
            </p>
          )}
          <div className="mt-3 p-2.5 bg-slate-900/50 border border-slate-800/50 rounded-lg">
            <p className="text-[10px] text-slate-500 leading-relaxed">
              {language === 'de'
                ? '💡 Empfehlung: Erstelle einen dedizierten API-Key in Google AI Studio, beschränke ihn auf deine Domain (*.github.io) und aktiviere Rate-Limits.'
                : '💡 Recommendation: Create a dedicated API key in Google AI Studio, restrict it to your domain (*.github.io) and enable rate limits.'}
            </p>
          </div>
          <details className="mt-3 group">
            <summary className="flex items-center gap-2 cursor-pointer text-[11px] text-accent-cyan hover:text-white transition-colors select-none">
              <Info size={12} />
              {language === 'de'
                ? 'Anleitung: Gemini API-Key erstellen'
                : 'Guide: Create Gemini API Key'}
            </summary>
            <div className="mt-2 p-3 bg-slate-900/60 border border-slate-800 rounded-lg text-[10px] text-slate-400 space-y-1.5 leading-relaxed">
              <p>
                {language === 'de' ? '1. Öffne' : '1. Open'}{' '}
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent-cyan hover:underline inline-flex items-center gap-1"
                >
                  Google AI Studio <ExternalLink size={9} />
                </a>
              </p>
              <p>
                {language === 'de'
                  ? '2. Melde dich mit deinem Google-Konto an'
                  : '2. Sign in with your Google account'}
              </p>
              <p>
                {language === 'de'
                  ? '3. Klicke "Create API Key" und wähle ein Projekt'
                  : '3. Click "Create API Key" and select a project'}
              </p>
              <p>
                {language === 'de'
                  ? '4. Kopiere den Key (beginnt mit AIza...) und füge ihn oben ein'
                  : '4. Copy the key (starts with AIza...) and paste it above'}
              </p>
              <p className="text-yellow-400/70">
                {language === 'de'
                  ? '⚡ Kostenlos: 15 Anfragen/Minute, 1.500/Tag im Free-Tier'
                  : '⚡ Free: 15 requests/min, 1,500/day on free tier'}
              </p>
            </div>
          </details>
        </div>

        {renderProviderKeyInput({
          provider: 'xai',
          label: 'xAI Grok API Key',
          placeholder: 'xai-...',
          value: xaiKeyInput,
          onChange: setXaiKeyInput,
          saved: xaiKeySaved,
        })}

        {renderProviderKeyInput({
          provider: 'anthropic',
          label: 'Anthropic Claude API Key',
          placeholder: 'sk-ant-...',
          value: anthropicKeyInput,
          onChange: setAnthropicKeyInput,
          saved: anthropicKeySaved,
        })}

        <Button
          onClick={handleExportData}
          variant="secondary"
          icon={<Download size={16} />}
          className="w-full h-12 bg-slate-900 hover:border-accent-cyan text-sm tracking-widest"
        >
          {t('settings.labels.exportEncryptedShard')}
        </Button>

        <div className="pt-4">
          <label className="text-xs font-bold text-red-500 uppercase tracking-widest mb-4 block flex items-center gap-2">
            <AlertOctagon size={12} /> {t('settings.labels.dangerZone')}
          </label>
          <HoldButton
            label={t('settings.labels.initiateSystemPurge')}
            sub={t('settings.labels.purgeIrreversibleSub')}
            onComplete={handleSystemPurge}
            icon={<Trash2 size={16} />}
          />
        </div>
      </div>
    </div>
  );
};
