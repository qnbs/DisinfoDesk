import React from 'react';
import { ExternalLink, Search } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { useLanguage } from '../../contexts/LanguageContext';
import type { MediaItem } from '../../types';
import { mediaTitle } from '../../utils/mediaItems';
import { Badge, Card } from '../ui/Common';

type Complexity = NonNullable<MediaItem['complexity']>;

const COLORS: Record<Complexity, string> = {
  LOW: 'bg-green-500/20 text-green-400 border-green-500/50',
  MEDIUM: 'bg-cyan-500/20 text-cyan-400 border-cyan-500/50',
  HIGH: 'bg-orange-500/20 text-orange-400 border-orange-500/50',
  MINDBENDING: 'bg-purple-500/20 text-purple-400 border-purple-500/50',
};
const BADGE = 'bg-slate-800 text-slate-300 border-slate-700';

/** The line below the picture of a card: the complexity, or the type for items that nobody has rated. */
export const CardFacts: React.FC<{ item: MediaItem }> = ({ item: { type, hoaxForm, complexity } }) => {
  const { t } = useTranslation();
  return (
    <div className="flex justify-between items-center gap-2 mb-3 text-[10px] font-mono text-slate-400 border-b border-slate-800 pb-2">
      <span className="uppercase">{t(complexity ? 'mediaPage.labels.complexity' : `mediaPage.type.${type}`)}</span>
      {complexity && <span className={`px-1.5 py-0.5 rounded border ${COLORS[complexity]}`}>{complexity}</span>}
      {hoaxForm && <span>{t(`mediaPage.hoaxForm.${hoaxForm}`)}</span>}
    </div>
  );
};

export const TypeBadges: React.FC<{ item: MediaItem }> = ({ item: { type, hoaxForm } }) => {
  const { t } = useTranslation();
  return (
    <>
      <Badge label={t(`mediaPage.type.${type}`)} className={BADGE} />
      {hoaxForm && <Badge label={t(`mediaPage.hoaxForm.${hoaxForm}`)} className={BADGE} />}
    </>
  );
};

export const TitleOfMedia: React.FC<{ item: MediaItem }> = ({ item }) => {
  const { t } = useTranslation();
  const { language } = useLanguage();
  const title = mediaTitle(item, language);
  return (
    <>
      <h1 className="text-3xl md:text-5xl font-black text-white mb-4 tracking-tight leading-none drop-shadow-lg">{title}</h1>
      {title !== item.title && (
        <p className="-mt-2 mb-4 text-sm text-slate-400">{t('mediaPage.context.originalTitle')}: {item.title}</p>
      )}
    </>
  );
};

export const ComplexityOfMedia: React.FC<{ complexity: MediaItem['complexity'] }> = ({ complexity }) => {
  const { t } = useTranslation();
  if (!complexity) return null;
  return (
    <div className="mt-4 border-t border-slate-800/50 pt-6">
      <div className="text-[10px] text-slate-400 uppercase tracking-widest font-bold mb-1">{t('mediaPage.labels.complexity')}</div>
      <div className={`px-2 py-0.5 rounded border text-[10px] font-bold inline-block ${COLORS[complexity]}`}>
        {complexity} {t('mediaPage.detail.levelSuffix')}
      </div>
    </div>
  );
};

export const ArchiveTags: React.FC<{ tags: readonly string[]; onOpen: (tag: string) => void }> = ({ tags, onOpen }) => {
  const { t } = useTranslation();
  if (tags.length === 0) return null;
  return (
    <Card className="p-6">
      <h3 className="text-xs font-bold text-slate-400 mb-4 uppercase tracking-wider flex items-center gap-2">
        <ExternalLink size={14} aria-hidden="true" /> {t('mediaPage.labels.related')}
      </h3>
      <div className="flex flex-wrap gap-2">
        {tags.map((tag) => (
          <button
            key={tag}
            type="button"
            onClick={() => onOpen(tag)}
            className="px-3 py-2 rounded bg-slate-900 hover:bg-accent-cyan/10 border border-slate-800 hover:border-accent-cyan text-xs text-slate-400 hover:text-accent-cyan transition-all flex items-center gap-2 group"
          >
            <Search size={12} className="group-hover:scale-110 transition-transform" aria-hidden="true" />
            {tag}
          </button>
        ))}
      </div>
    </Card>
  );
};
