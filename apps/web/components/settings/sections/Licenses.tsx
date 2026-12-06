import React, { useRef, useState } from 'react';
import { useTranslation } from 'react-i18next';

/** Project license and notices plus build-generated JavaScript notices; desktop builds also include Rust notices. */
const FILES = [
  'LICENSE-APACHE-2.0.txt', 'NOTICE.txt',
  'THIRD-PARTY-JAVASCRIPT.txt', 'workbox-MIT.txt', 'inter-OFL.txt', 'space-grotesk-OFL.txt', 'fira-code-OFL.txt',
  ...(import.meta.env.MODE === 'desktop' ? ['THIRD-PARTY-RUST.txt'] : []),
];

type Content = { file: string; text: string } | null;

/** License texts of everything that is part of the app, readable offline and on desktop. */
export const Licenses: React.FC = () => {
  const { t } = useTranslation();
  const [content, setContent] = useState<Content>(null);
  const [pending, setPending] = useState<string | null>(null);
  const latest = useRef<string | null>(null);

  const show = async (file: string) => {
    latest.current = file;
    setPending(file);
    const text = await fetch(`${import.meta.env.BASE_URL}licenses/${file}`)
      .then((response) => (response.ok ? response.text() : Promise.reject(new Error(String(response.status)))))
      .catch(() => t('settings.licenses.unavailable'));
    // A slow answer must not replace what was requested afterwards.
    if (latest.current !== file) return;
    setPending(null);
    setContent({ file, text });
  };

  return (
    <section className="mt-6 space-y-3" aria-labelledby="licenses-heading">
      <h4 id="licenses-heading" className="text-xs font-bold text-slate-300">{t('settings.licenses.title')}</h4>
      <p className="text-xs text-slate-400">{t('settings.licenses.intro')}</p>
      <div className="flex flex-wrap gap-2">
        {FILES.map((file) => (
          <button
            key={file}
            type="button"
            aria-pressed={(pending ?? content?.file) === file}
            onClick={() => void show(file)}
            className="min-h-[44px] px-3 py-2 rounded border border-slate-700 text-xs text-slate-200 hover:border-accent-cyan focus-visible:ring-2 focus-visible:ring-accent-cyan outline-none"
          >
            {file}
          </button>
        ))}
      </div>
      <p role="status" className="text-xs text-slate-400">{pending ? t('common.loading') : ''}</p>
      {content && (
        <pre
          tabIndex={0}
          aria-label={content.file}
          className="appearance-dark-island max-h-96 overflow-auto whitespace-pre-wrap break-words rounded border border-slate-800 bg-slate-950 p-3 text-[11px] text-slate-300"
        >
          {content.text}
        </pre>
      )}
    </section>
  );
};
