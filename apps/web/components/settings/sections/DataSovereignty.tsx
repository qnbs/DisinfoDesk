import React, { useCallback, useEffect, useState } from 'react';
import {
  Shield, HardDrive, Eye, EyeOff,
  Trash2, Download, AlertOctagon, Lock, Wifi, Info, ExternalLink,
} from 'lucide-react';
import { Button, Badge } from '../../ui/Common';
import { useTranslation } from 'react-i18next';
import { useKeyFieldFocus } from '../../../hooks/useKeyFieldFocus';
import { useSettingsPage } from '../useSettingsPage';
import { OpenRouterSignIn } from '../OpenRouterSignIn';
import { PersistentStorage } from '../PersistentStorage';
import { RestoreExport } from '../RestoreExport';
import { ControlToggle, HoldButton } from '../SettingsPrimitives';
import { secureApiKeyService } from '../../../services/secureApiKeyService';
import { testProviderConnection } from '../../../services/aiProviderService';

const PRICING_URLS = {
  gemini: 'https://ai.google.dev/gemini-api/docs/pricing',
  xai: 'https://docs.x.ai/docs/models',
  anthropic: 'https://platform.claude.com/docs/en/about-claude/pricing',
  openrouter: 'https://openrouter.ai/models',
} as const;

/** The providers whose key is entered in the same form. */
const KEY_FORMS = {
  xai: { label: 'xAI Grok API Key', placeholder: 'xai-...', guideUrl: 'https://console.x.ai', tone: 'text-orange-400' },
  anthropic: { label: 'Anthropic Claude API Key', placeholder: 'sk-ant-...', guideUrl: 'https://console.anthropic.com', tone: 'text-amber-400' },
  openrouter: { label: 'OpenRouter API Key', placeholder: 'sk-or-...', guideUrl: 'https://openrouter.ai/settings/keys', tone: 'text-violet-300' },
} as const;
type FormProvider = keyof typeof KEY_FORMS;
const FORM_PROVIDERS = Object.keys(KEY_FORMS) as FormProvider[];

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
  useKeyFieldFocus();

  const [keyInputs, setKeyInputs] = useState<Partial<Record<FormProvider, string>>>({});
  const [keysSaved, setKeysSaved] = useState<Partial<Record<FormProvider, boolean>>>({});
  const [providerKeyTesting, setProviderKeyTesting] = useState<string | null>(null);
  const [providerKeyStatus, setProviderKeyStatus] = useState<Record<string, string>>({});

  useEffect(() => {
    for (const provider of FORM_PROVIDERS) {
      const settle = (saved: boolean) => setKeysSaved((prev) => ({ ...prev, [provider]: saved }));
      secureApiKeyService.hasProviderKey(provider).then(settle, () => settle(false));
    }
  }, []);

  const saveProviderKey = useCallback(
    async (provider: FormProvider, key: string) => {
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
        setKeysSaved((prev) => ({ ...prev, [provider]: true }));
        setKeyInputs((prev) => ({ ...prev, [provider]: '' }));
        setProviderKeyStatus((prev) => ({
          ...prev,
          [provider]: t(testResult.ok ? 'settings.apiKeys.encryptedSaved' : 'settings.apiKeys.connectionTestFailed'),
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

  const markSignedIn = useCallback(() => setKeysSaved((prev) => ({ ...prev, openrouter: true })), []);

  const clearProviderKey = useCallback(
    async (provider: FormProvider) => {
      await secureApiKeyService.clearProviderKey(provider);
      setKeysSaved((prev) => ({ ...prev, [provider]: false }));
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

  const renderProviderKeyInput = (provider: FormProvider) => {
    const { label, placeholder, guideUrl, tone } = KEY_FORMS[provider];
    const value = keyInputs[provider] ?? '';
    const saved = keysSaved[provider] ?? false;
    const status = providerKeyStatus[provider] ?? '';
    const guideNs = `settings.guides.${provider}` as const;
    const guideSteps = (['step1', 'step2', 'step3', 'step4'] as const).map((key) =>
      t(`${guideNs}.${key}`),
    );

    return (
      <div key={provider} className="bg-slate-950/60 border border-slate-800 rounded-xl p-4">
        {provider === 'openrouter' && <OpenRouterSignIn onSignedIn={markSignedIn} />}
        <label htmlFor={`${provider}-api-key`} className="text-xs font-bold text-slate-300 uppercase tracking-widest mb-2 block flex items-center gap-2">
          <Shield
            size={14}
            className={tone}
          />{' '}
          {label}
        </label>
        <input
          id={`${provider}-api-key`}
          type="password"
          value={value}
          onChange={({ target }) => setKeyInputs((prev) => ({ ...prev, [provider]: target.value }))}
          placeholder={placeholder}
          autoComplete="off"
          spellCheck={false}
          className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 text-sm text-white placeholder:text-slate-400 font-mono focus:border-accent-cyan focus:ring-1 focus:ring-accent-cyan/30 transition-colors"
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
        {/* Always present: a live region added together with its text is often not announced. */}
        <p
          role="status"
          className={`text-[11px] ${status && 'mt-2'} ${status.startsWith('✓') ? 'text-green-400' : 'text-slate-400'}`}
        >
          {status}
        </p>
        <details className="mt-3 group">
          <summary className="flex items-center gap-2 cursor-pointer text-[11px] text-accent-cyan hover:text-white transition-colors select-none">
            <Info size={12} />
            {t(`${guideNs}.title`)}
          </summary>
          <div className="mt-2 p-3 bg-slate-900/60 border border-slate-800 rounded-lg text-[10px] text-slate-400 space-y-1.5 leading-relaxed">
            {guideSteps.map((step, i) => (
              <p key={i}>{renderGuideStep(step, guideUrl)}</p>
            ))}
            <p className="text-yellow-400">{renderGuideStep(t(`${guideNs}.free`), PRICING_URLS[provider])}</p>
          </div>
        </details>
      </div>
    );
  };

  return (
    <div className="space-y-8 animate-fade-in">
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-4">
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
            label={t('settings.labels.autoClearCache')}
            description={t('settings.labels.autoClearCacheDesc')}
            checked={settings.autoClearCache}
            onChange={(v) => handleUpdate('autoClearCache', v)}
            icon={<Trash2 size={18} />}
          />
        </div>
      </div>

      <div className="space-y-4 pt-4 border-t border-slate-800">
        <div className="bg-slate-950/60 border border-slate-800 rounded-xl p-4">
          <label htmlFor="gemini-api-key" className="text-xs font-bold text-slate-300 uppercase tracking-widest mb-2 block flex items-center gap-2">
            <Shield size={14} className="text-accent-cyan" aria-hidden="true" /> Gemini API Key (BYOK)
          </label>
          <p className="text-[11px] text-yellow-300 mb-3 leading-relaxed">
            {t('settings.apiKeys.securityNotice')}
          </p>
          <div className="relative">
            <input
              id="gemini-api-key"
              type={apiKeyVisible ? 'text' : 'password'}
              value={apiKeyInput}
              onChange={(e) => setApiKeyInput(e.target.value)}
              placeholder="AQ.… / AIza…"
              aria-invalid={apiKeyInput.trim() !== '' && !secureApiKeyService.validateKeyFormat(apiKeyInput).valid}
              aria-describedby={apiKeyFormatHint ? 'gemini-api-key-hint' : undefined}
              autoComplete="off"
              spellCheck={false}
              className="w-full bg-slate-900 border border-slate-700 rounded px-3 py-2 pr-10 text-sm text-white placeholder:text-slate-400 font-mono focus:border-accent-cyan focus:ring-1 focus:ring-accent-cyan/30 transition-colors"
            />
            <button
              type="button"
              onClick={() => setApiKeyVisible(!apiKeyVisible)}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-300 transition-colors p-1"
              aria-label={apiKeyVisible ? t('settings.apiKeys.hideApiKey') : t('settings.apiKeys.showApiKey')}
            >
              {apiKeyVisible ? <EyeOff size={16} /> : <Eye size={16} />}
            </button>
          </div>
          {apiKeyFormatHint && (
            <p id="gemini-api-key-hint" className="text-[11px] text-amber-400 mt-1.5 font-mono">{apiKeyFormatHint}</p>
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
          {/* Always present: a live region added together with its text is often not announced. */}
          <p
            role="status"
            className={`text-[11px] ${apiKeyStatus && 'mt-2'} ${apiKeyStatus.startsWith('✓') ? 'text-green-400' : 'text-slate-400'}`}
          >
            {apiKeyStatus}
          </p>
          <div className="mt-3 p-2.5 bg-slate-900/50 border border-slate-800/50 rounded-lg">
            <p className="text-[10px] text-slate-400 leading-relaxed">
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
              <p className="text-yellow-400">{renderGuideStep(t('settings.guides.gemini.free'), PRICING_URLS.gemini)}</p>
            </div>
          </details>
        </div>

        {FORM_PROVIDERS.map(renderProviderKeyInput)}

        <PersistentStorage />

        <Button
          onClick={handleExportData}
          variant="secondary"
          icon={<Download size={16} />}
          className="w-full h-12 bg-slate-900 hover:border-accent-cyan text-sm tracking-widest"
        >
          {t('settings.labels.exportEncryptedShard')}
        </Button>

        <RestoreExport />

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
