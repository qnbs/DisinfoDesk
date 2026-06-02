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
          [provider]: t('settings.apiKeys.invalidFormatShort'),
        }));
        return;
      }
      setProviderKeyTesting(provider);
      try {
        const testResult = await testProviderConnection(provider, key);
        if (!testResult.ok && testResult.error === 'INVALID_KEY') {
          setProviderKeyStatus((prev) => ({
            ...prev,
            [provider]: t('settings.apiKeys.keyInvalidShort'),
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
          [provider]: t('settings.apiKeys.encryptedSaved'),
        }));
      } catch {
        setProviderKeyStatus((prev) => ({
          ...prev,
          [provider]: t('settings.apiKeys.saveFailedShort'),
        }));
      } finally {
        setProviderKeyTesting(null);
      }
    },
    [t],
  );

  const clearProviderKey = useCallback(
    async (provider: 'xai' | 'anthropic') => {
      await secureApiKeyService.clearProviderKey(provider);
      if (provider === 'xai') setXaiKeySaved(false);
      else setAnthropicKeySaved(false);
      setProviderKeyStatus((prev) => ({
        ...prev,
        [provider]: t('settings.apiKeys.providerKeyRemoved'),
      }));
    },
    [t],
  );

  const renderGuideStep = (step: string, url: string) => {
    if (!step.includes('<a>')) return step;
    const [before, rest] = step.split('<a>');
    const [linkText, after = ''] = rest.split('</a>');
    return (
      <>
        {before}
        <a
          href={url}
          target="_blank"
          rel="noopener noreferrer"
          className="text-accent-cyan hover:underline inline-flex items-center gap-1"
        >
          {linkText} <ExternalLink size={9} />
        </a>
        {after}
      </>
    );
  };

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
    const guideNs = `settings.guides.${provider}` as const;
    const guideUrl = provider === 'xai' ? 'https://console.x.ai' : 'https://console.anthropic.com';
    const guideSteps = (['step1', 'step2', 'step3', 'step4'] as const).map((key) =>
      t(`${guideNs}.${key}`),
    );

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
              ? t('settings.apiKeys.validating')
              : t('settings.apiKeys.saveKey')}
          </Button>
          <Button
            variant="ghost"
            size="sm"
            onClick={() => clearProviderKey(provider)}
            disabled={!saved}
            icon={<Trash2 size={14} />}
          >
            {t('settings.apiKeys.deleteKey')}
          </Button>
          <Badge
            label={
              saved
                ? t('settings.apiKeys.keyVaultBadge')
                : t('settings.apiKeys.notConfigured')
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
            {t(`${guideNs}.title`)}
          </summary>
          <div className="mt-2 p-3 bg-slate-900/60 border border-slate-800 rounded-lg text-[10px] text-slate-400 space-y-1.5 leading-relaxed">
            {guideSteps.map((step, i) => (
              <p key={i}>{renderGuideStep(step, guideUrl)}</p>
            ))}
            <p className="text-yellow-400/70">{t(`${guideNs}.free`)}</p>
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
                  {t('settings.apiKeys.noApiKeyBannerTitle')}
                </p>
                <p className="text-[10px] text-slate-400 mt-0.5">
                  {t('settings.apiKeys.noApiKeyBannerDesc')}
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
              {t('settings.apiKeys.activate')}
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
            {t('settings.apiKeys.securityNotice')}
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
              aria-label={apiKeyVisible ? t('settings.apiKeys.hideApiKey') : t('settings.apiKeys.showApiKey')}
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
                ? t('settings.apiKeys.validating')
                : t('settings.apiKeys.saveKey')}
            </Button>
            <Button
              variant="ghost"
              size="sm"
              onClick={clearGeminiKey}
              disabled={!apiKeySaved}
              icon={<Trash2 size={14} />}
            >
              {t('settings.apiKeys.deleteKey')}
            </Button>
            <Badge
              label={
                apiKeySaved
                  ? t('settings.apiKeys.encryptedInKeyVault')
                  : t('settings.apiKeys.notConfigured')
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
              {t('settings.apiKeys.geminiRecommendation')}
            </p>
          </div>
          <details className="mt-3 group">
            <summary className="flex items-center gap-2 cursor-pointer text-[11px] text-accent-cyan hover:text-white transition-colors select-none">
              <Info size={12} />
              {t('settings.guides.gemini.title')}
            </summary>
            <div className="mt-2 p-3 bg-slate-900/60 border border-slate-800 rounded-lg text-[10px] text-slate-400 space-y-1.5 leading-relaxed">
              <p>
                {t('settings.guides.gemini.step1Prefix')}{' '}
                <a
                  href="https://aistudio.google.com/apikey"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-accent-cyan hover:underline inline-flex items-center gap-1"
                >
                  {t('settings.guides.gemini.step1Link')} <ExternalLink size={9} />
                </a>
              </p>
              <p>{t('settings.guides.gemini.step2')}</p>
              <p>{t('settings.guides.gemini.step3')}</p>
              <p>{t('settings.guides.gemini.step4')}</p>
              <p className="text-yellow-400/70">{t('settings.guides.gemini.free')}</p>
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
