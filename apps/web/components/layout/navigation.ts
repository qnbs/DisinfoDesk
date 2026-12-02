import {
  Activity, Database, Edit3, Feather, Film, HelpCircle, LayoutDashboard, type LucideIcon, MessageSquare, Scroll, SearchCheck, Settings,
  Shield, ShieldAlert, Skull, FileText,
} from 'lucide-react';

interface Page {
  /** Key of the name in `nav.json`. */
  id: string;
  path: string;
  Icon: LucideIcon;
}

/**
 * Every page of the app, by what it is for. `__tests__/components/Layout.test.tsx` compares it with the routes. The icons
 * follow owner direction (#302, #304): the scroll for The Archive, the feather for the Author Library, the pulse for
 * Virality, the skull for the Generator.
 */
export const NAV_GROUPS = [
  { id: 'research', pages: [
    { id: 'dashboard', path: '/', Icon: LayoutDashboard },
    { id: 'archive', path: '/archive', Icon: Scroll },
    { id: 'dangerous', path: '/dangerous', Icon: ShieldAlert },
    { id: 'authors', path: '/authors', Icon: Feather },
    { id: 'media', path: '/media', Icon: Film },
  ] },
  { id: 'examine', pages: [
    { id: 'factcheck', path: '/factcheck', Icon: SearchCheck },
    { id: 'chat', path: '/chat', Icon: MessageSquare },
    { id: 'analyses', path: '/analyses', Icon: FileText },
  ] },
  { id: 'explore', pages: [
    { id: 'virality', path: '/virality', Icon: Activity },
    { id: 'generator', path: '/satire', Icon: Skull },
    { id: 'editor', path: '/editor', Icon: Edit3 },
  ] },
  { id: 'app', pages: [
    { id: 'database', path: '/database', Icon: Database },
    { id: 'settings', path: '/settings', Icon: Settings },
    { id: 'help', path: '/help', Icon: HelpCircle },
    { id: 'privacy', path: '/privacy', Icon: Shield },
  ] },
] as const satisfies readonly { id: string; pages: readonly Page[] }[];

/** Small flourishes of single icons, played when their link is pointed at or focused. Reduced motion stops them. */
export const ICON_FLOURISH: Readonly<Record<string, string>> = { generator: 'nav-rattle' };

/** Pages whose navigation shows an emoji instead of the icon: the Generator's skull (#302). */
export const NAV_EMOJI: Readonly<Record<string, string>> = { generator: '💀' };

/**
 * The bar at the bottom of small screens, in this order (owner direction, #302): the five places to explore. Every other
 * page is in the menu. The bar shows the short names of `nav.short`.
 */
export const MOBILE_PAGES: readonly string[] = ['dashboard', 'archive', 'authors', 'media', 'generator'];
