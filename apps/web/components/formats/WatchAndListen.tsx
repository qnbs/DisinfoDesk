import React from 'react';
import { Headphones } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { EpisodeWithFormat } from '../../data/onlineFormats';
import { SectionPanel } from '../ui/Common';
import { EpisodeList } from './EpisodeList';

/** Episodes about an entry or with a person, kept apart from the sources because they prove nothing. */
export const WatchAndListen: React.FC<{ episodes: readonly EpisodeWithFormat[]; theoryId?: string }> = ({ episodes, theoryId }) => {
  const { t } = useTranslation();
  if (episodes.length === 0) return null;
  return (
    <SectionPanel headingId="watch-and-listen" title={t('mediaPage.formats.watch')} subtitle={t('mediaPage.formats.noEvidence')} icon={Headphones} accent="purple">
      <EpisodeList episodes={episodes} theoryId={theoryId} />
    </SectionPanel>
  );
};
