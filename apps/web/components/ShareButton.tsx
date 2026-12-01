import React from 'react';
import { Share2 } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../contexts/LanguageContext';
import { useToast } from '../contexts/ToastContext';
import { copyShareLink, generateShareLink } from '../services/shareService';
import type { Theory } from '../types';
import { Button } from './ui/Common';

/** Copies the share link of a theory and says whether that worked. */
export const ShareButton: React.FC<{ theory: Theory }> = ({ theory }) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const { showToast } = useToast();

  const share = async () => {
    const { id, title, shortDescription: summary, isUserCreated } = theory;
    const copied = await copyShareLink(generateShareLink({ id, title, lang: language, summary, isUserCreated }));
    showToast(t(copied ? 'shared.copied' : 'shared.copyFailed'), copied ? 'success' : 'error');
  };

  return (
    <Button variant="ghost" size="sm" onClick={() => void share()} icon={<Share2 size={14} />} className="text-xs">
      {t('shared.action')}
    </Button>
  );
};
