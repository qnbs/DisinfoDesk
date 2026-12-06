import React from 'react';
import { CheckSquare, Clock, Cpu, FileText, Square } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ScrambleText } from '../ui/ScrambleText';
import { Badge } from '../ui/Common';
import {
  resolveSatireArchetypeLabel,
  resolveSatireOriginLabel,
  resolveSatireSubjectLabel,
} from '../../utils/satireCatalog';
import { getVaultRecordSummary, type VaultRecord } from '../../utils/vaultRecords';

const BINARY = '010101010101<>?#%_';

interface VaultRecordCardProps {
  item: VaultRecord;
  idx: number;
  isSelected: boolean;
  isChecked: boolean;
  onSelect: (id: string, trigger: HTMLButtonElement) => void;
  onToggle: (id: string) => void;
}

export const VaultRecordCard: React.FC<VaultRecordCardProps> = ({
  item,
  idx,
  isSelected,
  isChecked,
  onSelect,
  onToggle,
}) => {
  const { t } = useTranslation();
  const title = item.title || t('vault.untitled');
  const cardBorder = isSelected
    ? 'bg-accent-cyan/10 border-accent-cyan shadow-[0_0_15px_rgba(6,182,212,0.2)]'
    : 'bg-slate-900/40 border-slate-800 hover:border-slate-600 hover:bg-slate-900/80';
  const iconTone = isSelected
    ? 'bg-accent-cyan text-slate-900'
    : 'bg-slate-950 text-slate-400 group-hover:text-white';
  const checkTone = isChecked ? 'text-accent-cyan' : 'text-slate-400';

  return (
    <div
      className={`group relative rounded-lg border transition-all duration-200 overflow-hidden ${cardBorder}`}
      style={{ animationDelay: `${idx * 20}ms` }}
    >
      <button
        type="button"
        onClick={(e) => onSelect(item.id, e.currentTarget)}
        aria-current={isSelected ? 'true' : undefined}
        className="w-full p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-cyan"
      >
        <div className="flex justify-between items-start mb-2 pr-8">
          <span className={`p-1.5 rounded-md ${iconTone}`}>
            <FileText size={14} aria-hidden="true" />
          </span>
        </div>
        <span className="block text-xs font-bold text-slate-200 truncate mb-1 font-mono group-hover:text-accent-cyan transition-colors">
          <ScrambleText text={title} active={isSelected} alphabet={BINARY} step={0.5} intervalMs={30} startEmpty={false} />
        </span>
        <div className="flex justify-between items-end mt-2 pt-2 border-t border-slate-800/50">
          <span className="text-[9px] text-slate-400 font-mono truncate max-w-[80px]">{item.id}</span>
          <span className="text-[9px] text-slate-400 font-mono flex items-center gap-1">
            <Clock size={8} aria-hidden="true" />{' '}
            {new Date(item.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
          </span>
        </div>
      </button>
      <button
        type="button"
        aria-pressed={isChecked}
        aria-label={t('vault.toggleSelect', { title })}
        onClick={() => onToggle(item.id)}
        className={`absolute top-3 right-3 p-1.5 rounded outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan hover:text-accent-cyan transition-colors ${checkTone}`}
      >
        {isChecked ? <CheckSquare size={16} aria-hidden="true" /> : <Square size={16} aria-hidden="true" />}
      </button>
      {isSelected && (
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-accent-cyan/5 animate-pulse motion-reduce:animate-none pointer-events-none"
        />
      )}
    </div>
  );
};

export const RecordPreview: React.FC<{ record: VaultRecord }> = ({ record }) => {
  const { t } = useTranslation();
  if ('messages' in record) {
    return (
      <div className="space-y-4">
        <Badge label={t('vault.chatLog')} className="bg-green-500/10 text-green-400 border-green-500/30" />
        {record.messages.map((m, i) => (
          <div
            key={i}
            className={`p-3 rounded-lg text-xs ${m.role === 'user' ? 'bg-slate-800 ml-8 border border-slate-700' : 'bg-slate-900 mr-8 border border-slate-800'}`}
          >
            <div className="font-bold text-[9px] mb-1 opacity-50 uppercase">{m.role}</div>
            <div className="text-slate-300 whitespace-pre-wrap">{m.text}</div>
          </div>
        ))}
      </div>
    );
  }
  if ('content' in record) {
    const params = record.params;
    const formatKey = params?.format ? params.format.toLowerCase() : null;
    const metadataItems = params
      ? [
          resolveSatireOriginLabel(params.origin, t),
          resolveSatireSubjectLabel(params.subject, t),
          resolveSatireArchetypeLabel(params.archetype, t),
          Number.isFinite(params.paranoia) ? `${params.paranoia}%` : null,
          formatKey ? t(`satire.formats.${formatKey}`, { defaultValue: params.format }) : null,
        ].filter(Boolean)
      : [];
    return (
      <div className="bg-[#f4f4f5] text-black p-6 font-serif shadow-xl rounded-sm">
        <div className="mb-3 flex flex-wrap items-center gap-2">
          <div className="inline-block bg-black text-white px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-widest">
            {t('satire.ui.fictionalStamp')}
          </div>
          {metadataItems.length > 0 && (
            <div className="border border-black/25 bg-black/5 px-2 py-0.5 font-mono text-[10px] font-semibold text-black">
              {metadataItems.join(' · ')}
            </div>
          )}
        </div>
        <h2 className="font-black text-xl mb-4 uppercase border-b-2 border-black pb-2">{record.title}</h2>
        <div className="text-sm leading-relaxed whitespace-pre-wrap">{record.content}</div>
      </div>
    );
  }
  const summary = getVaultRecordSummary(record);
  return (
    <div className="space-y-4">
      <div className="bg-slate-950 border border-slate-800 p-4 rounded-lg">
        <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2 flex items-center gap-2">
          <Cpu size={12} aria-hidden="true" /> {t('vault.metadata')}
        </h4>
        <div className="grid grid-cols-2 gap-4">
          <div>
            <div className="text-[9px] text-slate-400">ID</div>
            <div className="text-xs font-mono text-slate-300">{record.id}</div>
          </div>
          <div>
            <div className="text-[9px] text-slate-400">{t('vault.size')}</div>
            <div className="text-xs font-mono text-slate-300">{JSON.stringify(record).length} B</div>
          </div>
        </div>
      </div>
      {summary && (
        <div className="bg-slate-950/50 border border-slate-800/50 p-4 rounded-lg">
          <div className="text-xs text-slate-300 leading-relaxed font-sans whitespace-pre-wrap">{summary}</div>
        </div>
      )}
    </div>
  );
};
