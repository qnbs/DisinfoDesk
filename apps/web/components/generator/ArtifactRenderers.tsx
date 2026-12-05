import React from 'react';
import { Radio, Skull } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { ScrambleText } from '../ui/ScrambleText';
import { useReducedMotion } from '../ui/useReducedMotion';
import type { SatireFormat } from '../../store/slices/satireSlice';

const PAPER_TEXTURE =
  "data:image/svg+xml,%3Csvg width='100%25' height='100%25' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='noise'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.5' numOctaves='3' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23noise)' opacity='0.05'/%3E%3C/svg%3E";

const WAVEFORM_BARS = [24, 52, 38, 76, 44, 88, 62, 32, 70, 94, 56, 40, 82, 48, 64, 30] as const;

/** Adaptive reveal step so long generated bodies finish decoding in ~0.9s instead of tens of seconds. */
const revealStep = (text: string) => Math.max(1, Math.ceil(text.length / 45));

export interface ArtifactRendererProps {
  readonly title: string;
  readonly content: string;
}

export const ClassifiedArtifact: React.FC<ArtifactRendererProps> = ({ title, content }) => {
  const { t } = useTranslation();
  const body = content.substring(1);

  return (
    <div className="relative min-h-[400px] overflow-hidden rounded-sm border border-slate-400 bg-[#e5e5e5] p-4 font-mono text-black shadow-2xl sm:min-h-[560px] sm:p-8 md:p-10">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-40 mix-blend-multiply"
        style={{ backgroundImage: `url("${PAPER_TEXTURE}")` }}
      />

      <div className="relative z-10 mb-6 flex items-end justify-between gap-3 border-b-2 border-black pb-4">
        <div className="min-w-0">
          <div className="mb-1 text-xs font-bold tracking-widest uppercase">{t('satire.artifacts.department')}</div>
          <div className="break-words text-2xl leading-none font-black tracking-tighter uppercase sm:text-3xl">
            <ScrambleText text={title} step={revealStep(title)} />
          </div>
        </div>
        <div className="shrink-0 -rotate-12 border-2 border-red-700 px-2 py-1 text-xs font-bold text-red-700 uppercase">
          {t('satire.artifacts.topSecret')}
        </div>
      </div>

      <div className="relative z-10 columns-1 gap-8 text-sm leading-relaxed font-bold whitespace-pre-wrap break-words opacity-90 md:columns-2">
        <span className="float-left mr-2 text-4xl font-black">&ldquo;{content.charAt(0)}</span>
        <ScrambleText text={body} step={revealStep(body)} />
      </div>

      <div className="relative z-10 mt-12 flex flex-wrap justify-between gap-2 border-t border-black pt-4 text-[10px] font-bold tracking-widest uppercase">
        <span>{t('satire.ui.authOmega')}</span>
        <span>{t('satire.ui.fictionalStamp')}</span>
        <span>{t('satire.ui.destructionProtocol')}</span>
      </div>

      <div
        aria-hidden="true"
        className="pointer-events-none absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 -rotate-45 text-8xl font-black whitespace-nowrap text-black opacity-[0.04] sm:text-9xl"
      >
        CONFIDENTIAL
      </div>
    </div>
  );
};

export const DarkNetArtifact: React.FC<ArtifactRendererProps> = ({ title, content }) => {
  const { t } = useTranslation();

  return (
    <div className="appearance-dark-island relative min-h-[560px] rounded-md border-l-4 border-accent-purple bg-[#1a1b1e] p-5 font-sans text-slate-300 shadow-2xl sm:p-6">
      <div className="mb-4 flex items-center justify-between gap-3 border-b border-white/10 pb-4">
        <div className="flex gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-purple-600 to-blue-600 font-bold text-white">
            <Skull size={20} aria-hidden="true" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-sm font-bold text-white">TruthSeeker_99</span>
              <span className="rounded bg-accent-purple/20 px-1.5 text-xs font-semibold text-accent-purple">OP</span>
            </div>
            <div className="text-[10px] text-slate-400">ID: X7z99A · {t('satire.ui.fictionalStamp')}</div>
          </div>
        </div>
      </div>

      <h2 className="mb-4 break-words text-xl font-bold text-white">
        <ScrambleText text={title} step={revealStep(title)} />
      </h2>

      <div className="overflow-hidden rounded border border-white/5 bg-[#2a2b2e] p-4 font-mono text-sm leading-relaxed whitespace-pre-wrap break-words text-green-400 shadow-inner">
        <span className="text-purple-400">{`${t('satire.artifacts.forumPreamble')}\n\n`}</span>
        <ScrambleText text={content} step={revealStep(content)} />
      </div>

      <div className="mt-6 space-y-3">
        <div className="flex gap-2">
          <div aria-hidden="true" className="h-6 w-6 shrink-0 rounded-full bg-slate-700" />
          <div className="flex-1 rounded bg-[#2a2b2e] p-2 text-xs text-slate-300">
            <span className="mb-1 block font-bold text-slate-400">Anon1337</span>
            {t('satire.forumReplies.first')}
          </div>
        </div>
        <div className="flex gap-2">
          <div aria-hidden="true" className="h-6 w-6 shrink-0 rounded-full bg-slate-700" />
          <div className="flex-1 rounded bg-[#2a2b2e] p-2 text-xs text-slate-300">
            <span className="mb-1 block font-bold text-slate-400">RedPillDispenser</span>
            {t('satire.forumReplies.second')}
          </div>
        </div>
      </div>
    </div>
  );
};

export const TabloidArtifact: React.FC<ArtifactRendererProps> = ({ title, content }) => {
  const { t } = useTranslation();

  return (
    <div className="relative min-h-[560px] overflow-hidden bg-white p-4 font-serif text-black shadow-2xl sm:p-6">
      <div aria-hidden="true" className="texture-weave pointer-events-none absolute inset-0 opacity-50 mix-blend-multiply" />

      <div className="relative z-10 mb-4 border-b-4 border-black pb-2 text-center">
        <h1 className="text-4xl font-black tracking-tighter text-red-700 uppercase italic sm:text-5xl" style={{ textShadow: '2px 2px 0px black' }}>
          THE DAILY TRUTH
        </h1>
        <div className="mt-2 flex flex-wrap justify-between gap-2 border-t-2 border-black pt-1 text-xs font-bold uppercase">
          <span>Vol. 666</span>
          <span>{t('satire.ui.fictionalStamp')}</span>
          <span>{t('satire.artifacts.priceSanity')}</span>
        </div>
      </div>

      <h2 className="relative z-10 mb-4 break-words text-center text-3xl leading-none font-black uppercase sm:text-4xl">
        <ScrambleText text={title} step={revealStep(title)} />
      </h2>

      <div className="relative z-10 columns-1 gap-4 text-justify font-sans text-xs leading-relaxed break-words sm:columns-2">
        <p className="whitespace-pre-wrap first-letter:float-left first-letter:mr-1 first-letter:text-4xl first-letter:font-black">
          <ScrambleText text={content} step={revealStep(content)} />
        </p>
      </div>

      <div className="relative z-10 mt-8 -rotate-1 border-4 border-black bg-yellow-300 p-4 text-center text-xl font-black uppercase shadow-[4px_4px_0px_rgba(0,0,0,1)]">
        {t('satire.artifacts.exclusiveReport')}
      </div>
    </div>
  );
};

/** Late-night pirate radio / fringe podcast transcript genre (#372). */
export const BroadcastArtifact: React.FC<ArtifactRendererProps> = ({ title, content }) => {
  const { t } = useTranslation();
  const still = useReducedMotion();

  return (
    <div className="appearance-dark-island relative min-h-[560px] overflow-hidden rounded-xl border border-amber-500/35 bg-[#0f131a] p-5 font-mono text-slate-200 shadow-2xl sm:p-7">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top_right,rgba(245,158,11,0.12),transparent_55%)]"
      />

      {/* Tuner header */}
      <div className="relative z-10 mb-5 flex flex-wrap items-center justify-between gap-3 border-b border-slate-800 pb-4">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-amber-400/40 bg-amber-500/15 text-amber-300">
            <Radio size={16} aria-hidden="true" />
          </span>
          <div>
            <div className="text-xs font-bold tracking-[0.2em] text-amber-300 uppercase">
              {t('satire.broadcast.station')}
            </div>
            <div className="text-[11px] text-slate-400">{t('satire.broadcast.band')}</div>
          </div>
        </div>
        <span className="inline-flex items-center gap-2 rounded-full border border-red-400/40 bg-red-950/60 px-3 py-1 text-[10px] font-bold tracking-widest text-red-300 uppercase">
          <span
            aria-hidden="true"
            className={`h-2 w-2 rounded-full bg-red-400 ${still ? '' : 'animate-pulse'}`}
          />
          {t('satire.broadcast.onAir')}
        </span>
      </div>

      {/* Decorative audio spectrum — calm bars under prefers-reduced-motion */}
      <div aria-hidden="true" className="relative z-10 mb-5 flex h-12 items-end gap-1.5 rounded-lg border border-slate-800/80 bg-slate-950/80 px-3 py-2">
        {WAVEFORM_BARS.map((height, index) => (
          <span
            key={index}
            className={`flex-1 rounded-t-sm ${index % 3 === 0 ? 'bg-amber-400/75' : 'bg-accent-cyan/60'} ${still ? '' : 'animate-pulse'}`}
            style={{
              height: `${height}%`,
              animationDelay: still ? undefined : `${index * 90}ms`,
            }}
          />
        ))}
      </div>

      <h2 className="relative z-10 mb-4 break-words font-display text-xl font-bold tracking-wide text-white uppercase sm:text-2xl">
        <ScrambleText text={title} step={revealStep(title)} />
      </h2>

      <div className="relative z-10 rounded-lg border border-slate-800 bg-slate-950/75 p-4 text-sm leading-relaxed whitespace-pre-wrap break-words text-slate-200">
        <ScrambleText text={content} step={revealStep(content)} />
      </div>

      <div className="relative z-10 mt-6 flex flex-wrap items-center justify-between gap-2 border-t border-slate-800 pt-4 text-[10px] tracking-widest text-slate-400 uppercase">
        <span>{t('satire.broadcast.transcriptLabel')}</span>
        <span className="text-amber-300">{t('satire.ui.fictionalStamp')}</span>
      </div>
    </div>
  );
};

export const ArtifactDocument: React.FC<{
  readonly format: SatireFormat;
  readonly title: string;
  readonly content: string;
}> = ({ format, title, content }) => {
  switch (format) {
    case 'FORUM':
      return <DarkNetArtifact title={title} content={content} />;
    case 'ARTICLE':
      return <TabloidArtifact title={title} content={content} />;
    case 'BROADCAST':
      return <BroadcastArtifact title={title} content={content} />;
    case 'LEAK':
    default:
      return <ClassifiedArtifact title={title} content={content} />;
  }
};
