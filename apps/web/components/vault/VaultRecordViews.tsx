import React from 'react';
import { CheckSquare, Clock, Cpu, FileText, Square } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { StoredAnalysis, StoredChat, StoredMediaAnalysis, StoredSatire } from '../../types';
import { ScrambleText } from '../ui/ScrambleText';
import { MadeByNote } from '../ui/MadeByNote';
import { Badge } from '../ui/Common';
import {
  resolveSatireArchetypeLabel,
  resolveSatireOriginLabel,
  resolveSatireSubjectLabel,
} from '../../utils/satireCatalog';
import { formatVaultBytes, getVaultRecordSummary, type VaultRecord } from '../../utils/vaultRecords';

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
      className={`group relative overflow-hidden rounded-lg border transition-all duration-200 motion-reduce:transition-none ${cardBorder}`}
      style={{ animationDelay: `${idx * 20}ms` }}
    >
      <button
        type="button"
        onClick={(e) => onSelect(item.id, e.currentTarget)}
        aria-current={isSelected ? 'true' : undefined}
        className="w-full p-4 text-left outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-cyan"
      >
        <div className="mb-2 flex items-start justify-between pr-11">
          <span className={`rounded-md p-1.5 ${iconTone}`}>
            <FileText size={14} aria-hidden="true" />
          </span>
        </div>
        <span className="mb-1 block truncate pr-9 font-mono text-xs font-bold text-slate-200 transition-colors group-hover:text-accent-cyan">
          <ScrambleText text={title} active={isSelected} alphabet={BINARY} step={0.5} intervalMs={30} startEmpty={false} />
        </span>
        <div className="mt-2 flex items-end justify-between gap-2 border-t border-slate-800/50 pt-2">
          <span className="min-w-0 truncate font-mono text-[10px] text-slate-400">{item.id}</span>
          <span className="flex shrink-0 items-center gap-1 font-mono text-[10px] tabular-nums text-slate-400">
            <Clock size={10} aria-hidden="true" />{' '}
            {new Date(item.timestamp).toLocaleDateString(undefined, { month: 'short', day: 'numeric' })}
          </span>
        </div>
      </button>
      <button
        type="button"
        aria-pressed={isChecked}
        aria-label={t('vault.toggleSelect', { title })}
        onClick={() => onToggle(item.id)}
        className={`absolute top-1.5 right-1.5 flex min-h-11 min-w-11 items-center justify-center rounded-lg outline-none transition-colors hover:text-accent-cyan focus-visible:ring-2 focus-visible:ring-accent-cyan ${checkTone}`}
      >
        {isChecked ? <CheckSquare size={16} aria-hidden="true" /> : <Square size={16} aria-hidden="true" />}
      </button>
      {isSelected && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 animate-pulse bg-accent-cyan/5 motion-reduce:animate-none"
        />
      )}
    </div>
  );
};

const ChatRecordPreview: React.FC<{ record: StoredChat }> = ({ record }) => {
  const { t } = useTranslation();
  return (
    <div className="space-y-4">
      <Badge label={t('vault.chatLog')} className="border-green-500/30 bg-green-500/10 text-green-400" />
      {record.messages.map((m, i) => (
        <div
          key={i}
          className={`rounded-lg border p-3 text-xs ${m.role === 'user' ? 'ml-8 border-slate-700 bg-slate-800' : 'mr-8 border-slate-800 bg-slate-900'}`}
        >
          <div className="mb-1 text-[10px] font-bold tracking-wider text-slate-400 uppercase">{m.role}{m.origin === 'rules' && <> · {t('chat.deterministicAssistant')}</>}</div>
          <div className="whitespace-pre-wrap text-slate-300">{m.text}</div>
        </div>
      ))}
    </div>
  );
};

const SatireRecordPreview: React.FC<{ record: StoredSatire }> = ({ record }) => {
  const { t } = useTranslation();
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
    <div className="rounded-sm bg-[#f4f4f5] p-6 font-serif text-black shadow-xl">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div className="inline-block bg-black px-2.5 py-1 font-mono text-[10px] font-bold tracking-widest text-white uppercase">
          {t('satire.ui.fictionalStamp')}
        </div>
        {metadataItems.length > 0 && (
          <div className="border border-black/25 bg-black/5 px-2 py-0.5 font-mono text-[10px] font-semibold text-black">
            {metadataItems.join(' · ')}
          </div>
        )}
      </div>
      <h2 className="mb-4 border-b-2 border-black pb-2 text-xl font-black uppercase">{record.title}</h2>
      <div className="text-sm leading-relaxed whitespace-pre-wrap">{record.content}</div>
      <MadeByNote madeBy={record.madeBy} className="mt-4 border-t border-black/25 pt-2 font-mono" />
    </div>
  );
};

const AnalysisRecordPreview: React.FC<{ record: StoredAnalysis | StoredMediaAnalysis }> = ({ record }) => {
  const { t } = useTranslation();
  const summary = getVaultRecordSummary(record);
  const byteSize = new Blob([JSON.stringify(record)]).size;

  return (
    <div className="space-y-4">
      <div className="rounded-lg border border-slate-800 bg-slate-950 p-4">
        <h4 className="mb-2 flex items-center gap-2 text-[10px] font-bold tracking-widest text-slate-400 uppercase">
          <Cpu size={12} aria-hidden="true" /> {t('vault.metadata')}
        </h4>
        <div className="grid grid-cols-2 gap-4">
          <div className="min-w-0">
            <div className="text-[10px] text-slate-400">ID</div>
            <div className="truncate font-mono text-xs text-slate-200" title={record.id}>{record.id}</div>
          </div>
          <div>
            <div className="text-[10px] text-slate-400">{t('vault.size')}</div>
            <div className="font-mono text-xs tabular-nums text-slate-200">{formatVaultBytes(byteSize)}</div>
          </div>
        </div>
      </div>
      {summary && (
        <div className="rounded-lg border border-slate-800/80 bg-slate-950/60 p-4">
          <div className="font-sans text-xs leading-relaxed whitespace-pre-wrap text-slate-200">{summary}</div>
        </div>
      )}
    </div>
  );
};

export const RecordPreview: React.FC<{ record: VaultRecord }> = ({ record }) => {
  if ('messages' in record) return <ChatRecordPreview record={record} />;
  if ('content' in record) return <SatireRecordPreview record={record} />;
  return <AnalysisRecordPreview record={record} />;
};
