import React, { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Shield, Lock, Server, Eye, Database, AlertTriangle, Globe, Trash2, Mail } from 'lucide-react';
import { Card, PageHeader, PageFrame } from './ui/Common';

const SECTION_ICONS = [Shield, Database, Server, Lock, Eye, Globe, AlertTriangle, Trash2, Mail] as const;

type PrivacySection = {
  title: string;
  content: string;
  details: string[];
};

export const PrivacyPolicy: React.FC = () => {
  const { t } = useTranslation();

  const sections = useMemo(
    () => t('privacy.sections', { returnObjects: true }) as PrivacySection[],
    [t],
  );

  return (
    <PageFrame>
      <PageHeader
        title={t('privacy.title')}
        subtitle={t('privacy.subtitle')}
        icon={Shield}
      />
      <div className="text-xs font-mono text-slate-500 mb-8 uppercase tracking-widest">
        {t('privacy.lastUpdated')}: {t('privacy.updatedDate')}
      </div>
      <div className="space-y-6 max-w-4xl">
        {sections.map((section, index) => {
          const Icon = SECTION_ICONS[index] ?? Shield;
          return (
            <Card key={index} variant="glass" className="p-6 border-l-2 border-l-accent-cyan/30 hover:border-l-accent-cyan/60 transition-colors">
              <div className="flex items-start gap-4">
                <div className="p-2 rounded-lg bg-accent-cyan/10 text-accent-cyan shrink-0">
                  <Icon size={20} />
                </div>
                <div className="space-y-3 flex-1">
                  <h3 className="text-white font-bold text-sm uppercase tracking-widest font-display">{section.title}</h3>
                  <p className="text-slate-300 text-sm leading-relaxed">{section.content}</p>
                  {section.details && (
                    <ul className="space-y-1.5 mt-3">
                      {section.details.map((detail, i) => (
                        <li key={i} className="flex items-start gap-2 text-xs text-slate-400 font-mono">
                          <span className="text-accent-cyan mt-0.5 shrink-0">›</span>
                          <span>{detail}</span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
              </div>
            </Card>
          );
        })}
      </div>
    </PageFrame>
  );
};
