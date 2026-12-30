import React, { useId } from 'react';
import { ExternalLink, Info, Library } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import type { ClaimRelation, Language, TheorySource } from '../../types';
import { pickLocalized, toLocaleTag } from '../../utils/localizedContent';
import { toWebUrl } from '../../utils/sourceAttribution';
import { SectionPanel } from '../ui/Common';

const RELATION_CHIP_CLASSES: Readonly<Record<ClaimRelation, string>> = {
  supports: 'border-amber-400/35 bg-amber-400/10 text-amber-300',
  refutes: 'border-accent-cyan/35 bg-accent-cyan/10 text-accent-cyan',
  contextualizes: 'border-slate-700 bg-slate-900/80 text-slate-200',
  documents_narrative: 'border-accent-purple/35 bg-accent-purple/10 text-accent-purple',
  lead: 'border-slate-700 bg-slate-900/60 text-slate-300',
};

/** An impossible date such as 2026-99-99 would make format() throw; then the date is left out. */
function formatCheckedDay(checkedOn: string | undefined, day: Intl.DateTimeFormat): string | null {
  if (!checkedOn) return null;
  const checked = new Date(checkedOn);
  return Number.isNaN(checked.getTime()) ? null : day.format(checked);
}

function formatMetadata(source: TheorySource): string {
  return [
    source.authors,
    source.publisher,
    source.publishedYear,
    source.doi ? `doi:${source.doi}` : null,
  ]
    .filter(Boolean)
    .join(' · ');
}

const SourceMetaBadges: React.FC<{ source: TheorySource }> = ({ source }) => {
  const { t } = useTranslation();
  const hasAny = Boolean(source.kind || source.claimRelation || source.verificationStatus === 'CONTESTED');
  if (!hasAny) return null;

  return (
    <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
      {source.kind && (
        <span className="font-mono text-[10px] font-bold tracking-widest text-accent-cyan uppercase">
          {t(`detail.sourceKind.${source.kind}`)}
        </span>
      )}
      {source.claimRelation && (
        <span
          className={`rounded-md border px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider uppercase ${RELATION_CHIP_CLASSES[source.claimRelation]}`}
        >
          {t(`detail.claimRelation.${source.claimRelation}`)}
        </span>
      )}
      {source.verificationStatus === 'CONTESTED' && (
        <span className="rounded-md border border-amber-400/40 bg-amber-400/10 px-2 py-0.5 font-mono text-[10px] font-semibold tracking-wider text-amber-300 uppercase">
          {t('detail.sourceStatus.CONTESTED')}
        </span>
      )}
    </div>
  );
};

const SourceNoteBox: React.FC<{ label: string; text: string }> = ({ label, text }) => (
  <p className="mt-2 flex items-start gap-1.5 rounded-md border border-slate-800 bg-slate-950/60 px-2.5 py-2 text-xs leading-relaxed text-slate-300">
    <Info size={13} aria-hidden="true" className="mt-0.5 shrink-0 text-slate-400" />
    <span>
      <strong className="font-mono text-[10px] tracking-wider text-slate-300 uppercase">
        {label}:
      </strong>{' '}
      {text}
    </span>
  </p>
);

const ReferenceItem: React.FC<{ source: TheorySource; index: number; language: Language; day: Intl.DateTimeFormat }> = ({ source, index, language, day }) => {
  const { t } = useTranslation();
  const note = pickLocalized(language, source.noteDe, source.noteEn);
  const claimScope = pickLocalized(language, source.claimScopeDe, source.claimScopeEn);
  const limitations = pickLocalized(language, source.limitationsDe, source.limitationsEn);
  const checkedDay = formatCheckedDay(source.checkedOn, day);
  const meta = formatMetadata(source);
  const safeHref = toWebUrl(source.url);
  const title = pickLocalized(language, source.titleDe, source.titleEn);

  return (
    <li
      id={`ref-${index + 1}`}
      tabIndex={-1}
      className="scroll-mt-6 rounded-lg border border-slate-800/80 bg-slate-900/45 p-4 transition-colors hover:border-slate-700/90 focus:outline-none focus:ring-2 focus:ring-accent-cyan motion-reduce:transition-none"
    >
      <div className="border-l-2 border-accent-cyan/45 pl-3.5">
        <SourceMetaBadges source={source} />
        {safeHref ? (
          <a
            href={safeHref}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-baseline gap-1.5 font-medium text-slate-100 underline-offset-2 hover:text-accent-cyan hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
          >
            <span>{title}</span>
            <ExternalLink size={12} aria-hidden="true" className="shrink-0 text-slate-400" />
          </a>
        ) : (
          <span className="font-medium text-slate-100">{title}</span>
        )}
        {meta && <p className="mt-1 font-mono text-[11px] text-slate-400">{meta}</p>}
        {claimScope && <SourceNoteBox label={t('detail.claimScopeLabel')} text={claimScope} />}
        {note && <p className="mt-2 max-w-prose text-sm leading-relaxed text-slate-200">{note}</p>}
        {limitations && <SourceNoteBox label={t('detail.sourceLimitationsLabel')} text={limitations} />}
        {checkedDay && (
          <p className="mt-2 font-mono text-[11px] text-slate-400">
            {t('detail.checkedOn', { date: checkedDay })}
          </p>
        )}
      </div>
    </li>
  );
};

/**
 * Curated annotated bibliography for an archive entry (#368, #401, #221): displays source kind,
 * claim-relative role, verified publication metadata, verbatim passage note, explicit scope
 * limitations, and the UTC day the source was opened and read.
 */
export const TheoryReferences: React.FC<{ references: readonly TheorySource[]; language: Language }> = ({ references, language }) => {
  const { t } = useTranslation();
  const headingId = useId();
  const day = new Intl.DateTimeFormat(toLocaleTag(language), { dateStyle: 'medium', timeZone: 'UTC' });

  return (
    <SectionPanel
      headingId={headingId}
      eyebrow={t('detail.bibliographyEyebrow')}
      title={t('detail.furtherReading')}
      icon={Library}
      accent="cyan"
      badge={(
        <span className="rounded-full border border-accent-cyan/30 bg-accent-cyan/10 px-2 py-0.5 font-mono text-[10px] font-bold tabular-nums text-accent-cyan">
          {references.length}
        </span>
      )}
    >
      <ol id="curated-references" tabIndex={-1} className="scroll-mt-6 space-y-4 focus:outline-none focus:ring-2 focus:ring-accent-cyan">
        {references.map((source, index) => (
          <ReferenceItem key={source.url} source={source} index={index} language={language} day={day} />
        ))}
      </ol>
    </SectionPanel>
  );
};
