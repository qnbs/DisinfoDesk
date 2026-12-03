import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';

type PrivacySection = {
  title: string;
  content: string;
  details: string[];
};

/** The whole privacy notice. Also shown before consent, because nobody can agree to what they cannot read. */
export const PrivacySections: React.FC<{ headingLevel?: 'h2' | 'h3' }> = ({ headingLevel = 'h2' }) => {
  const { t } = useTranslation();
  const sections = useMemo(() => t('privacy.sections', { returnObjects: true }) as PrivacySection[], [t]);
  const Heading = headingLevel;

  return (
    <div className="space-y-8">
      {sections.map(({ title, content, details }) => (
        <section key={title}>
          <Heading className="mb-2 text-base font-semibold text-white">{title}</Heading>
          <p className="text-sm leading-relaxed text-slate-300">{content}</p>
          <ul className="mt-3 list-disc space-y-1.5 pl-5 text-sm text-slate-400">
            {details.map((detail) => <li key={detail}>{detail}</li>)}
          </ul>
        </section>
      ))}
    </div>
  );
};
