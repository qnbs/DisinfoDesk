import React from 'react';
import { useTranslation } from 'react-i18next';
import type { MadeBy } from '../../types';
import { madeByParts } from '../../utils/madeBy';
import { cn } from './Common';

/** Which model wrote a text, who ran it and what it cost, as reported. Nothing is shown if nothing is known. */
export const MadeByNote: React.FC<{ madeBy?: MadeBy; className?: string }> = ({ madeBy, className }) => {
  const { i18n: { language } } = useTranslation();
  if (!madeBy) return null;
  return <p className={cn('text-xs wrap-anywhere', className)}>{madeByParts(madeBy, language === 'en' ? 'en' : 'de').join(' · ')}</p>;
};
