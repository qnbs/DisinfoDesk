import React from 'react';
import { Feather } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { AUTHORS_FULL } from '../data/enriched';
import { Card } from './ui/Common';

interface LinkedAuthorsProps {
  ids: string[] | undefined;
  onOpen: (id: string) => void;
}

/** People connected with a media item. Profiles that are hidden until their review are not listed. */
export const LinkedAuthors: React.FC<LinkedAuthorsProps> = ({ ids = [], onOpen }) => {
  const { t } = useTranslation();
  const authors = AUTHORS_FULL.filter(({ id }) => ids.includes(id));
  if (authors.length === 0) return null;
  return (
    <Card className="p-6">
      <h3 className="text-xs font-bold text-slate-400 mb-4 uppercase tracking-wider flex items-center gap-2">
        <Feather size={14} aria-hidden="true" /> {t('mediaPage.detail.linkedAuthors')}
      </h3>
      <div className="flex flex-wrap gap-2">
        {authors.map(({ id, name }) => (
          <button
            key={id}
            type="button"
            onClick={() => onOpen(id)}
            className="px-3 py-2 rounded bg-slate-900 hover:bg-accent-cyan/10 border border-slate-800 hover:border-accent-cyan text-xs text-slate-300 hover:text-accent-cyan transition-all"
          >
            {name}
          </button>
        ))}
      </div>
    </Card>
  );
};
