import { useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Search, Cpu, Brain, Eye, Cpu as CpuIcon, Lock } from 'lucide-react';
import type { ReactNode } from 'react';
import '../../i18n/pages/help';

export type HelpTab = 'GUIDE' | 'DANGER_LEVELS' | 'GLOSSARY' | 'FAQ' | 'DOCS';

export interface GlossaryTerm {
  term: string;
  definition: string;
  category: 'Psychology' | 'Disinformation' | 'Tech' | 'Protocol';
  relatedRoute?: string;
}

export interface FAQItem {
  q: string;
  a: string;
  complexity: 'LOW' | 'MED' | 'HIGH';
}

export interface DocSection {
  id: string;
  title: string;
  icon: ReactNode;
  content: {
    subtitle: string;
    text: string;
    details?: string[];
    codeSnippet?: string;
  }[];
}

export interface DangerProtocolInfo {
  label: string;
  desc: string;
  protocol: string;
  color: string;
  border: string;
  bg: string;
}

const GUIDE_STEP_ICONS: Record<number, ReactNode> = {
  1: <Search size={20} />,
  2: <Cpu size={20} />,
  3: <Brain size={20} />,
  4: <Eye size={20} />,
};

const DOC_ICONS: Record<string, ReactNode> = {
  CORE: <CpuIcon size={18} />,
  INTELLIGENCE: <Brain size={18} />,
  VAULT: <Lock size={18} />,
};

const THREAT_STYLES: Record<
  string,
  Pick<DangerProtocolInfo, 'color' | 'border' | 'bg'>
> = {
  LOW: {
    color: 'text-green-400',
    border: 'border-green-500/30',
    bg: 'bg-green-500/10',
  },
  MEDIUM: {
    color: 'text-yellow-400',
    border: 'border-yellow-500/30',
    bg: 'bg-yellow-500/10',
  },
  HIGH: {
    color: 'text-orange-400',
    border: 'border-orange-500/30',
    bg: 'bg-orange-500/10',
  },
  EXTREME: {
    color: 'text-red-500',
    border: 'border-red-500/50',
    bg: 'bg-red-500/10',
  },
};

type RawGuideStep = { id: number; title: string; desc: string };
type RawGlossary = GlossaryTerm;
type RawFaq = FAQItem;
type RawDoc = {
  id: string;
  title: string;
  content: DocSection['content'];
};
type RawDanger = Record<string, { label: string; desc: string; protocol: string }>;

export function useHelpContent() {
  const { t } = useTranslation();

  return useMemo(() => {
    const tabs = t('help.content.tabs', { returnObjects: true }) as Record<HelpTab, string>;

    const rawSteps = t('help.content.guide.steps', { returnObjects: true }) as RawGuideStep[];
    const guide = {
      intro: t('help.content.guide.intro'),
      steps: rawSteps.map((step) => ({
        ...step,
        icon: GUIDE_STEP_ICONS[step.id] ?? <Search size={20} />,
      })),
    };

    const rawDanger = t('help.content.dangerProtocols', { returnObjects: true }) as RawDanger;
    const dangerProtocols = Object.fromEntries(
      Object.entries(rawDanger).map(([key, info]) => [
        key,
        { ...info, ...THREAT_STYLES[key] },
      ]),
    ) as Record<string, DangerProtocolInfo>;

    const glossary = t('help.content.glossaryItems', { returnObjects: true }) as RawGlossary[];

    const faq = t('help.content.faqItems', { returnObjects: true }) as RawFaq[];

    const rawDocs = t('help.content.docSections', { returnObjects: true }) as RawDoc[];
    const docs: DocSection[] = rawDocs.map((doc) => ({
      ...doc,
      icon: DOC_ICONS[doc.id] ?? <CpuIcon size={18} />,
    }));

    return { tabs, guide, dangerProtocols, glossary, faq, docs };
  }, [t]);
}
