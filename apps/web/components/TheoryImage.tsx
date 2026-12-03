import React, { useState } from 'react';
import { Image as ImageIcon } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../contexts/LanguageContext';
import { useSettings } from '../contexts/SettingsContext';
import { useToast } from '../contexts/ToastContext';
import { aiConfigFromSettings, generateTheoryImageRouted } from '../services/aiOrchestrationService';
import { executionSignal, planForTask } from '../services/hybrid/executionAccess';
import { namedProviderError } from '../utils/providerErrors';
import type { Theory } from '../types';
import { Destination } from './TheoryAnalysis';
import { AIDisclaimer, Button } from './ui/Common';

/** A picture on request. It is an illustration and says so, because it could be taken for a record. */
export const TheoryImage: React.FC<{ theory: Theory }> = ({ theory }) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { settings } = useSettings();
  const { showToast } = useToast();
  const [image, setImage] = useState<string | null>(null);
  const [isRunning, setIsRunning] = useState(false);
  if (settings.aiProvider !== 'gemini') return null;
  const available = planForTask('generateImage', aiConfigFromSettings(settings)).primary === 'provider';

  const create = async () => {
    const signal = executionSignal();
    setIsRunning(true);
    try {
      const result = await generateTheoryImageRouted(theory, language, aiConfigFromSettings(settings, { signal }));
      signal.throwIfAborted();
      if (!result) throw new Error('NO_IMAGE');
      setImage(result);
    } catch (error) {
      if (!signal.aborted) showToast(namedProviderError((error as Error).message, language) ?? t('detail.image.failed'), 'error');
    } finally {
      setIsRunning(false);
    }
  };

  return (
    <section aria-labelledby="image" className="space-y-3 rounded-xl border border-slate-800 bg-slate-900/40 p-5">
      <h2 id="image" className="text-lg font-semibold text-white">{t('detail.image.title')}</h2>
      {image && (
        <figure>
          <img src={image} alt={t('detail.image.alt', { title: theory.title })} className="w-full rounded-lg" />
          <figcaption className="mt-2 text-sm font-medium text-amber-200">{t('detail.image.mark')}</figcaption>
          <AIDisclaimer />
        </figure>
      )}
      {available ? <Destination provider={settings.aiProvider} /> : <p>{t('services.routing.policyUnavailable')}</p>}
      <Button variant="secondary" size="sm" onClick={() => void create()} disabled={isRunning || !available} isLoading={isRunning} icon={<ImageIcon size={16} />}>
        {t('detail.image.create')}
      </Button>
    </section>
  );
};
