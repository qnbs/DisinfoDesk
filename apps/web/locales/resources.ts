import type { Language } from '../types';

import deAnalyses from './de/analyses.json';
import deA11y from './de/a11y.json';
import deAuthors from './de/authors.json';
import deChat from './de/chat.json';
import deCommon from './de/common.json';
import deDangerPage from './de/dangerPage.json';
import deDashboard from './de/dashboard.json';
import deDetail from './de/detail.json';
import deEditor from './de/editor.json';
import deFactCheck from './de/factCheck.json';
import deHelp from './de/help.json';
import deLayout from './de/layout.json';
import deList from './de/list.json';
import deMediaPage from './de/mediaPage.json';
import deNav from './de/nav.json';
import deOnboarding from './de/onboarding.json';
import dePrivacy from './de/privacy.json';
import deSatire from './de/satire.json';
import deSearch from './de/search.json';
import deSettings from './de/settings.json';
import deVault from './de/vault.json';
import deViralPage from './de/viralPage.json';
import deWhatsNew from './de/whatsNew.json';
import enAnalyses from './en/analyses.json';
import enA11y from './en/a11y.json';
import enAuthors from './en/authors.json';
import enChat from './en/chat.json';
import enCommon from './en/common.json';
import enDangerPage from './en/dangerPage.json';
import enDashboard from './en/dashboard.json';
import enDetail from './en/detail.json';
import enEditor from './en/editor.json';
import enFactCheck from './en/factCheck.json';
import enHelp from './en/help.json';
import enLayout from './en/layout.json';
import enList from './en/list.json';
import enMediaPage from './en/mediaPage.json';
import enNav from './en/nav.json';
import enOnboarding from './en/onboarding.json';
import enPrivacy from './en/privacy.json';
import enSatire from './en/satire.json';
import enSearch from './en/search.json';
import enSettings from './en/settings.json';
import enVault from './en/vault.json';
import enViralPage from './en/viralPage.json';
import enWhatsNew from './en/whatsNew.json';

export const translations = {
  de: {
    analyses: deAnalyses,
    a11y: deA11y,
    authors: deAuthors,
    chat: deChat,
    common: deCommon,
    dangerPage: deDangerPage,
    dashboard: deDashboard,
    detail: deDetail,
    editor: deEditor,
    factCheck: deFactCheck,
    help: deHelp,
    layout: deLayout,
    list: deList,
    mediaPage: deMediaPage,
    nav: deNav,
    onboarding: deOnboarding,
    privacy: dePrivacy,
    satire: deSatire,
    search: deSearch,
    settings: deSettings,
    vault: deVault,
    viralPage: deViralPage,
    whatsNew: deWhatsNew,
  },
  en: {
    analyses: enAnalyses,
    a11y: enA11y,
    authors: enAuthors,
    chat: enChat,
    common: enCommon,
    dangerPage: enDangerPage,
    dashboard: enDashboard,
    detail: enDetail,
    editor: enEditor,
    factCheck: enFactCheck,
    help: enHelp,
    layout: enLayout,
    list: enList,
    mediaPage: enMediaPage,
    nav: enNav,
    onboarding: enOnboarding,
    privacy: enPrivacy,
    satire: enSatire,
    search: enSearch,
    settings: enSettings,
    vault: enVault,
    viralPage: enViralPage,
    whatsNew: enWhatsNew,
  },
} as const;

export type TranslationLocale = (typeof translations)[Language];
export const translationNamespaces = Object.keys(translations.de) as (keyof typeof translations.de)[];
