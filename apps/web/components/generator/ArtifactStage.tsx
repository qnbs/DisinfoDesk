import React from 'react';
import { useTranslation } from 'react-i18next';
import type { SatireFormat } from '../../store/slices/satireSlice';
import { cn } from '../ui/Common';

/** A memo on paper: a stamp, a heading and redacted lines. */
const MemoSilhouette: React.FC<{ headline: string }> = ({ headline }) => (
  <div className="relative h-full rounded-sm bg-[#f1ede3] p-5 text-left font-serif text-slate-900">
    <div className="mb-3 flex items-start justify-between border-b-2 border-slate-900 pb-2">
      <div className="space-y-1">
        <div className="h-1.5 w-24 bg-slate-900/70" />
        <p className="font-sans text-sm leading-tight font-black tracking-tight uppercase">{headline}</p>
      </div>
      <span className="-rotate-12 border-2 border-red-700 px-1.5 py-0.5 font-sans text-[9px] font-bold tracking-widest text-red-700 uppercase">TOP SECRET</span>
    </div>
    {[92, 78, 85, 60, 88, 70].map((width, i) => (
      <div key={`memo-line-${i}`} className="mb-2 flex gap-1.5">
        <div className="h-1.5 rounded-sm bg-slate-900/25" style={{ width: `${width * 0.55}%` }} />
        {i % 2 === 0 && <div className="h-1.5 rounded-sm bg-slate-900" style={{ width: `${width * 0.35}%` }} />}
      </div>
    ))}
  </div>
);

/** A thread in a dark forum: posts with avatars and green prompt lines. */
const ForumSilhouette: React.FC<{ headline: string }> = ({ headline }) => (
  <div className="relative h-full rounded-sm border border-slate-700 bg-slate-950 p-4 text-left font-mono">
    <p className="mb-3 truncate text-xs font-bold text-green-400">&gt; {headline}</p>
    {[0, 1, 2].map((post) => (
      <div key={post} className="mb-3 flex gap-2">
        <div className="h-6 w-6 shrink-0 rounded bg-slate-800" />
        <div className="flex-1 space-y-1.5">
          <div className="h-1.5 w-16 bg-slate-600" />
          <div className="h-1.5 bg-green-400/50" style={{ width: `${80 - post * 15}%` }} />
          <div className="h-1.5 bg-slate-700" style={{ width: `${60 + post * 10}%` }} />
        </div>
      </div>
    ))}
  </div>
);

/** A tabloid front page: the masthead and columns. */
const TabloidSilhouette: React.FC<{ headline: string }> = ({ headline }) => (
  <div className="relative h-full rounded-sm bg-white p-4 text-center font-serif text-slate-900">
    <p className="border-b-4 border-slate-900 pb-1 font-sans text-xl leading-none font-black tracking-tighter text-red-700 uppercase italic">The Daily Truth</p>
    <p className="my-3 font-sans text-sm leading-tight font-black uppercase">{headline}</p>
    <div className="grid grid-cols-3 gap-2">
      {[0, 1, 2].map((column) => (
        <div key={column} className="space-y-1.5">
          {[90, 75, 95, 60].map((width) => <div key={width} className="h-1.5 bg-slate-900/25" style={{ width: `${width}%` }} />)}
        </div>
      ))}
    </div>
  </div>
);

/** A pirate radio / fringe broadcast transcript: tuner bar, waveform bars, and subject headline. */
const BroadcastSilhouette: React.FC<{ headline: string }> = ({ headline }) => (
  <div className="appearance-dark-island relative h-full rounded-sm border border-amber-500/40 bg-[#0f131a] p-4 text-left font-mono text-slate-200">
    <div className="mb-2 flex items-center justify-between border-b border-slate-800 pb-1.5 text-[9px] font-bold tracking-widest uppercase">
      <span className="text-amber-300">108.4 MHz</span>
      <span className="text-red-300">ON AIR</span>
    </div>
    <div className="mb-3 flex h-7 items-end gap-1 rounded bg-slate-950 px-2 py-1">
      {[30, 65, 45, 90, 55, 80, 35, 70, 50, 85].map((height, i) => (
        <span key={`bar-${i}`} className="flex-1 rounded-t-sm bg-amber-400/70" style={{ height: `${height}%` }} />
      ))}
    </div>
    <p className="mb-2 truncate text-xs font-bold text-white uppercase">{headline}</p>
    {[88, 72, 80, 64].map((width, i) => (
      <div key={`broadcast-line-${i}`} className="mb-1.5 h-1.5 rounded-sm bg-slate-700" style={{ width: `${width}%` }} />
    ))}
  </div>
);

const SILHOUETTES: Record<SatireFormat, React.FC<{ headline: string }>> = {
  LEAK: MemoSilhouette,
  FORUM: ForumSilhouette,
  ARTICLE: TabloidSilhouette,
  BROADCAST: BroadcastSilhouette,
};

interface StageProps {
  format: SatireFormat;
  /** Labels of the chosen subject and archetype, as the deck shows them. */
  subject: string;
  archetype: string;
  /** The chosen reality distortion, 0–100. */
  distortion: number;
}

/**
 * The studio's printer bay (#371): before anything is fabricated it shows the shape of the chosen artifact, with the
 * chosen subject as its headline, peeking out of a lit slot, and the fabrication order: the four choices of the deck,
 * nothing else. It changes with every choice. The silhouette is decoration; the order and the text are read out.
 */
export const ArtifactStage: React.FC<StageProps> = ({ format, subject, archetype, distortion }) => {
  const { t } = useTranslation();
  const Silhouette = SILHOUETTES[format];
  const order: [string, string, string?][] = [
    [t('satire.params.subject'), subject],
    [t('satire.params.archetype'), archetype],
    [t('satire.params.paranoia'), `${distortion}%`, distortion > 80 ? 'text-red-500' : 'text-accent-cyan'],
    [t('satire.ui.outputFormat'), t(`satire.formats.${format.toLowerCase()}`)],
  ];
  return (
    <div className="relative flex h-full min-h-[520px] flex-col items-center overflow-hidden rounded-2xl border border-slate-800 bg-slate-950/60 px-6 pt-10 pb-8 backdrop-blur-sm">
      <div aria-hidden="true" className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(34,211,238,0.10),transparent_60%)]" />
      <div aria-hidden="true" className="relative z-10 h-3 w-4/5 rounded-full border border-accent-cyan/40 bg-black shadow-[0_0_24px_rgba(34,211,238,0.35)]">
        <div className="absolute inset-x-6 top-1/2 h-px -translate-y-1/2 bg-gradient-to-r from-transparent via-accent-cyan to-transparent animate-pulse motion-reduce:animate-none" />
      </div>
      <div aria-hidden="true" className="relative -mt-1 w-[72%] max-w-sm animate-float motion-reduce:animate-none">
        <div className={cn('h-72 overflow-hidden rounded-b-sm shadow-[0_20px_50px_rgba(0,0,0,0.6)] [mask-image:linear-gradient(to_bottom,black_70%,transparent)]')}>
          <Silhouette headline={subject} />
        </div>
      </div>
      <div className="relative z-10 mt-auto w-full max-w-sm text-center">
        <div className="mb-6 rounded-lg border border-dashed border-slate-700/80 bg-slate-950/70 px-4 py-3 text-left font-mono text-[11px]">
          <p className="mb-2 tracking-[0.25em] text-accent-purple uppercase">{t('satire.ui.workOrder')}</p>
          <dl className="space-y-1">
            {order.map(([label, value, tone]) => (
              <div key={label} className="flex items-baseline gap-2">
                <dt className="shrink-0 tracking-wider text-slate-400 uppercase">{label}</dt>
                <span aria-hidden="true" className="min-w-4 flex-1 border-b border-dotted border-slate-700" />
                <dd className={cn('truncate font-bold', tone ?? 'text-slate-200')}>{value}</dd>
              </div>
            ))}
          </dl>
        </div>
        <p className="font-display text-lg font-bold tracking-[0.2em] text-slate-300 uppercase">{t('satire.ui.outputBufferEmpty')}</p>
        <p className="mx-auto mt-2 max-w-xs font-mono text-xs text-slate-400">{t('satire.ui.outputBufferHint')}</p>
      </div>
    </div>
  );
};
