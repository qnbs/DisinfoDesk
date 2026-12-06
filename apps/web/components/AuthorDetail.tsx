
import React, {
  createContext, useContext
} from 'react';
import { useLanguage } from '../contexts/LanguageContext';
import { useTranslation } from 'react-i18next';
import type { AuthorSource } from '../types';
import { pickLocalized, toLocaleTag } from '../utils/localizedContent';
import {
  PageFrame, PageHeader, Card, Button, Badge
} from './ui/Common';
import {
  ArrowLeft, User, Book, Globe, Search, Link2
} from 'lucide-react';
import { useLocation, useNavigate, useParams } from 'react-router-dom';
import { useAppSelector } from '../store/hooks';
import { selectAuthorById } from '../store/slices/authorsSlice';
import { RootState } from '../store/store';
import { getCollectionReturnLocation } from '@/hooks/useCollectionRestoration';

// --- 1. Logic Hook ---

const useAuthorDetailLogic = () => {
    const { language } = useLanguage();
  const { t } = useTranslation();
    const navigate = useNavigate();
  const location = useLocation();
    const { authorId } = useParams<{ authorId: string }>();
  const returnLocation = getCollectionReturnLocation(location.state);
    
    // UI State
    const author = useAppSelector((state: RootState) => selectAuthorById(state, authorId || ''));

    const onBack = () => {
        if (returnLocation?.route === 'authors') {
            navigate(returnLocation.identity, { replace: true, state: location.state });
        } else {
            navigate('/authors', { replace: true });
        }
    };
    const onSearchRelated = () => navigate('/archive');

    return { t, language, author, onBack, onSearchRelated };
};

const AuthorDetailContext = createContext<ReturnType<typeof useAuthorDetailLogic> | undefined>(undefined);
const useAuthorDetail = () => {
    const ctx = useContext(AuthorDetailContext);
    if (!ctx) throw new Error('useAuthorDetail missing provider');
    return ctx;
};

// --- 2. Advanced Sub-Components ---

// --- 3. Main Sections ---

const DetailHeader: React.FC = () => {
    const { author, t, onBack } = useAuthorDetail();
    if (!author) return null;
    return (
        <PageHeader 
            title={author.name}
            icon={User}
            actions={<Button variant="ghost" onClick={onBack} size="sm" icon={<ArrowLeft size={16} />}>{t('detail.back')}</Button>}
        />
    );
};

const DetailContent: React.FC = () => {
    const { author, t, language, onSearchRelated } = useAuthorDetail();
    if (!author) return <div className="text-center p-20 text-red-500 font-mono">{t('authors.detail.fileMissing')}</div>;

    return (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 animate-fade-in">
            {/* Left Column: Bio Card */}
            <div className="lg:col-span-4 space-y-6">
                <Card className="p-0 bg-slate-900 border-slate-800 overflow-hidden relative group">
                    <div className="h-64 overflow-hidden relative">
                        <img src={author.imageUrl} alt="" className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-110" />
                        <div className="absolute inset-0 bg-gradient-to-t from-slate-900 via-transparent to-transparent" />
                        <div className="absolute bottom-4 left-4 right-4">
                            <div className="flex items-center justify-between">
                                <Badge label={author.nationality} className="appearance-dark-island bg-slate-950 backdrop-blur border-white/20 text-white" />
                                <div className="text-white font-mono font-bold text-shadow-lg">{author.lifespan}</div>
                            </div>
                        </div>
                    </div>
                    <div className="p-6 space-y-6 relative bg-slate-900">
                        <div>
                            <h4 className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-3 flex items-center gap-2"><Book size={12}/> {t('authors.works')}</h4>
                            <ul className="space-y-2">
                                {author.keyWorks.map((work, i) => (
                                    <li key={i} className="text-sm text-slate-300 pl-3 border-l-2 border-slate-700 hover:border-accent-cyan hover:text-white transition-colors cursor-default py-1">
                                        {work}
                                    </li>
                                ))}
                            </ul>
                        </div>
                    </div>
                </Card>
            </div>

            {/* Right Column: Tabs & Content */}
            <div className="lg:col-span-8">
                <div className="space-y-6 animate-fade-in">
                        <Card className="p-4 border-yellow-700/40 bg-yellow-950/20">
                            <p className="text-xs text-yellow-200 mb-2">
                                {/* The ISO date is midnight UTC; formatted in UTC, it stays the recorded day in every time zone. */}
                                {author.checkedOn
                                    ? t('authors.detail.checked', { date: new Intl.DateTimeFormat(toLocaleTag(language), { dateStyle: 'long', timeZone: 'UTC' }).format(new Date(author.checkedOn)) })
                                    : t('authors.detail.unreviewed')}
                            </p>
                            <p className="text-xs text-yellow-200">{pickLocalized(language, author.disclaimerDe, author.disclaimerEn)}</p>
                        </Card>
                        <Card variant="glass" className="p-8">
                            <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none"><Globe size={120} /></div>
                            <h3 className="text-lg font-bold text-white mb-6 border-b border-white/5 pb-4 flex items-center gap-2"><User size={20} className="text-accent-cyan"/> {t('authors.detail.profileSummary')}</h3>
                            <div className="prose prose-invert max-w-none text-slate-300 leading-loose font-sans text-base">
                                <p className="whitespace-pre-line">{pickLocalized(language, author.bioDe, author.bioEn)}</p>
                            </div>
                        </Card>
                        {author.sources && author.sources.length > 0 && <AuthorSources sources={author.sources} />}
                        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            <Card className="p-6 border-slate-800 bg-slate-900/50">
                                <h4 className="text-[10px] font-bold text-slate-400 uppercase mb-3">{t('authors.detail.focusAreas')}</h4>
                                <div className="flex flex-wrap gap-2">
                                    {author.focusAreas.map(area => <Badge key={area} label={area} className="bg-slate-800 border-slate-700 text-slate-400" />)}
                                </div>
                            </Card>
                            <Card className="p-6 bg-gradient-to-br from-slate-900 to-slate-950 border-slate-800 flex flex-col" contentClassName="flex flex-1 items-center justify-center">
                                <Button variant="secondary" size="sm" icon={<Search size={14} />} className="text-xs" onClick={onSearchRelated}>{t('authors.detail.searchDatabaseForAuthor')}</Button>
                            </Card>
                        </div>
                </div>
            </div>
        </div>
    );
};

/** The sources that the facts of the profile were checked against (#139). */
const AuthorSources: React.FC<{ sources: AuthorSource[] }> = ({ sources }) => {
    const { t } = useTranslation();
    return (
        <Card className="p-6 border-slate-800 bg-slate-900/50">
            <h4 className="text-[10px] font-bold text-slate-400 uppercase mb-3 flex items-center gap-2">
                <Link2 size={12} className="text-accent-cyan" aria-hidden="true" /> {t('authors.detail.sources')}
            </h4>
            <ul className="space-y-2 text-sm">
                {sources.map(({ label, url }) => (
                    <li key={url}>
                        <a href={url} target="_blank" rel="noopener noreferrer" className="text-accent-cyan underline-offset-2 hover:underline">{label}</a>
                    </li>
                ))}
            </ul>
        </Card>
    );
};

export const AuthorDetail: React.FC = () => (
    <AuthorDetailContext.Provider value={useAuthorDetailLogic()}>
        <PageFrame>
            <DetailHeader />
            <DetailContent />
        </PageFrame>
    </AuthorDetailContext.Provider>
);
