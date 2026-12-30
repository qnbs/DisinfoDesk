import React, { Suspense, useCallback, useEffect, useLayoutEffect, useRef } from 'react';
import { useTranslation } from 'react-i18next';
import { WifiOff, X } from 'lucide-react';
import { Outlet, useLocation, useNavigationType } from 'react-router-dom';
import { APP_VERSION } from '@/config/appInfo';
import { LAST_SEEN_VERSION_KEY } from '../config/storageNames';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import { syncStaticData } from '../store/slices/theoriesSlice';
import { dismissUpdateModal, hideUpdateModal, setSearchOpen, showUpdateModal } from '../store/slices/uiSlice';
import { readItem, writeItem } from '../utils/safeStorage';
import { isConsentGateOpen } from '../utils/consentPolicy';
import { ConsentGuard } from './ConsentGuard';
import { Ambience } from './layout/Ambience';
import { useInstallPrompt, useMenu, useOnline, useSearchShortcut } from './layout/hooks';
import { MobileNavigation, ShellHeader } from './layout/MobileBars';
import { MobileNavSheet } from './layout/MobileNavSheet';
import { Sidebar } from './layout/Sidebar';
import { OnboardingTour } from './OnboardingTour';
import { cn } from './ui/Common';
import { getCollectionReturnLocation, hasCollectionSnapshot } from '@/hooks/useCollectionRestoration';

function usePageScrollReset(
  page: React.RefObject<HTMLDivElement | null>,
  locationKey: string,
  pathname: string,
  shouldReset: boolean,
): void {
  useLayoutEffect(() => {
    if (!shouldReset) return;
    page.current?.scrollTo?.(0, 0);
  }, [locationKey, page, pathname, shouldReset]);
}

interface PageScrollPreservationOptions {
  navigationType: ReturnType<typeof useNavigationType>;
  isCollectionReturn: boolean;
  entryKey: string;
  identity: string;
}

function shouldPreservePageScroll({
  navigationType,
  isCollectionReturn,
  entryKey,
  identity,
}: PageScrollPreservationOptions): boolean {
  return isCollectionReturn
    || (navigationType === 'POP' && hasCollectionSnapshot(entryKey, identity));
}

const OmniSearch = React.lazy(() => import('./OmniSearch').then((m) => ({ default: m.OmniSearch })));
const WhatsNewModal = React.lazy(() => import('./ui/WhatsNewModal').then((m) => ({ default: m.WhatsNewModal })));

/** The address holds the route after the #, so following the link would leave the page. */
const SkipLink: React.FC<{ target: React.RefObject<HTMLElement | null> }> = ({ target }) => {
  const { t } = useTranslation();
  const skip = (event: React.MouseEvent) => {
    event.preventDefault();
    target.current?.focus();
  };
  return (
    <a href="#main-content" onClick={skip} className="sr-only focus:not-sr-only focus:absolute focus:top-4 focus:left-4 focus:z-9999 focus:rounded-lg focus:bg-accent-cyan focus:px-4 focus:py-2 focus:font-semibold focus:text-slate-950">
      {t('layout.skip')}
    </a>
  );
};

const OfflineNotice: React.FC = () => {
  const { t } = useTranslation();
  const isOnline = useOnline();
  return (
    <div role="status">
      {!isOnline && (
        <p className="flex items-center justify-center gap-2 border-b border-amber-400/40 bg-amber-950/85 px-4 py-2 text-center font-mono text-xs tracking-wider text-amber-100 uppercase backdrop-blur-xl">
          <WifiOff size={14} aria-hidden="true" className="shrink-0 animate-pulse" />
          <span className="text-inherit">{t('layout.offline')}</span>
        </p>
      )}
    </div>
  );
};

/** Two rings that turn against each other while a page loads. */
const Loading: React.FC = () => {
  const { t } = useTranslation();
  return (
    <div role="status" aria-live="polite" className="flex min-h-[400px] animate-fade-in flex-col items-center justify-center gap-4">
      <div aria-hidden="true" className="relative h-14 w-14">
        <div className="absolute inset-0 rounded-full border-2 border-slate-800" />
        <div className="absolute inset-0 animate-spin rounded-full border-t-2 border-accent-cyan" />
        <div className="absolute inset-1.5 animate-spin-reverse rounded-full border-t border-accent-purple/60" />
        <div className="absolute inset-0 rounded-full bg-accent-cyan/5 blur-xl" />
      </div>
      <p className="animate-pulse font-mono text-[11px] tracking-[0.2em] text-slate-400 uppercase">{t('common.loading')}</p>
    </div>
  );
};

/** Isolates a lazy shell modal so a failed chunk never replaces the active route. */
class ModalChunkBoundary extends React.Component<
  { resetKey: string | boolean; onError?: () => void; children: React.ReactNode },
  { hasError: boolean; prevResetKey: string | boolean }
> {
  override state = { hasError: false, prevResetKey: this.props.resetKey };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  static getDerivedStateFromProps(
    props: { resetKey: string | boolean },
    state: { hasError: boolean; prevResetKey: string | boolean },
  ) {
    if (props.resetKey !== state.prevResetKey) {
      return { hasError: false, prevResetKey: props.resetKey };
    }
    return null;
  }

  override componentDidCatch() {
    this.props.onError?.();
  }

  override render() {
    return this.state.hasError ? null : this.props.children;
  }
}

const SearchLoadingFallback: React.FC<{ onClose: () => void }> = ({ onClose }) => {
  const { t } = useTranslation();

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div
      role="status"
      aria-live="polite"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
      className="fixed inset-0 z-50 flex items-start justify-center bg-slate-950/60 pt-24 backdrop-blur-xs"
    >
      <div className="flex items-center gap-3 rounded-xl border border-slate-700/80 bg-slate-900/95 px-4 py-3 font-mono text-xs tracking-wider text-slate-200 uppercase shadow-2xl">
        <span aria-hidden="true" className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-slate-600 border-t-accent-cyan" />
        <span>{t('common.loading')}</span>
        <button
          type="button"
          onClick={onClose}
          aria-label={t('common.close')}
          className="ml-1 inline-flex h-6 w-6 items-center justify-center rounded-md text-slate-400 transition-colors hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-accent-cyan"
        >
          <X size={14} aria-hidden="true" />
        </button>
      </div>
    </div>
  );
};

const SearchOverlay: React.FC = () => {
  const dispatch = useAppDispatch();
  const isSearchOpen = useAppSelector((state) => state.ui.isSearchOpen);
  const closeSearch = useCallback(() => dispatch(setSearchOpen(false)), [dispatch]);

  if (!isSearchOpen) return null;

  return (
    <ModalChunkBoundary resetKey={isSearchOpen} onError={closeSearch}>
      <Suspense fallback={<SearchLoadingFallback onClose={closeSearch} />}>
        <OmniSearch isOpen={isSearchOpen} onClose={closeSearch} />
      </Suspense>
    </ModalChunkBoundary>
  );
};

/** What is new, once per version after an update — never on first visit or after clearing all data (#611). */
const News: React.FC = () => {
  const dispatch = useAppDispatch();
  const { isOpen } = useAppSelector((state) => state.ui.updateModal);
  const hasConsent = useAppSelector((state) => isConsentGateOpen(state.settings.config));
  const closeModal = useCallback(() => dispatch(hideUpdateModal()), [dispatch]);

  useEffect(() => {
    if (!hasConsent) return;
    const seen = readItem(LAST_SEEN_VERSION_KEY);
    if (!seen) {
      writeItem(LAST_SEEN_VERSION_KEY, APP_VERSION);
      return;
    }
    if (seen !== APP_VERSION) dispatch(showUpdateModal());
  }, [dispatch, hasConsent]);

  if (!hasConsent || !isOpen) return null;

  const dismiss = () => {
    writeItem(LAST_SEEN_VERSION_KEY, APP_VERSION);
    dispatch(dismissUpdateModal(APP_VERSION));
  };
  return (
    <ModalChunkBoundary resetKey={isOpen} onError={closeModal}>
      <Suspense fallback={null}>
        <WhatsNewModal isOpen={isOpen} onClose={closeModal} onDismiss={dismiss} />
      </Suspense>
    </ModalChunkBoundary>
  );
};

function useShellActions(
  menu: ReturnType<typeof useMenu>,
  main: React.RefObject<HTMLElement | null>,
) {
  const dispatch = useAppDispatch();
  const isSearchOpen = useAppSelector((state) => state.ui.isSearchOpen);
  const { close: closeMenu } = menu;
  // The search lies above the menu; two things that Escape closes must not be open at once.
  const openSearch = useCallback(() => {
    closeMenu();
    dispatch(setSearchOpen(true));
  }, [closeMenu, dispatch]);
  const toggleSearch = useCallback(() => {
    if (isSearchOpen) {
      dispatch(setSearchOpen(false));
      return;
    }
    closeMenu();
    dispatch(setSearchOpen(true));
  }, [closeMenu, dispatch, isSearchOpen]);
  // Move focus to a connected shell element before closing the mobile sheet so modal close restores focus.
  const openReleaseNotes = useCallback(() => {
    if (menu.isOpen) (menu.button.current ?? main.current)?.focus();
    closeMenu();
    dispatch(showUpdateModal());
  }, [closeMenu, dispatch, main, menu.button, menu.isOpen]);
  // On small screens the sheet disappears together with the link that had the focus.
  const afterNavigation = useCallback(() => {
    if (menu.isOpen) main.current?.focus();
    closeMenu();
  }, [closeMenu, main, menu.isOpen]);

  return { openSearch, toggleSearch, openReleaseNotes, afterNavigation };
}

/** Bars, menu and the page. Nothing here records which pages are visited. */
export const Layout: React.FC = () => {
  const dispatch = useAppDispatch();
  const location = useLocation();
  const navigationType = useNavigationType();
  const { pathname } = location;
  const identity = `${location.pathname}${location.search}`;
  const returnLocation = getCollectionReturnLocation(location.state);
  const isCollectionReturn = returnLocation?.identity === identity;
  const shouldResetPageScroll = !shouldPreservePageScroll({
    navigationType,
    isCollectionReturn,
    entryKey: location.key,
    identity,
  });
  const page = useRef<HTMLDivElement>(null);
  const main = useRef<HTMLElement>(null);
  const menu = useMenu(pathname);
  const install = useInstallPrompt();
  const reducedMotion = useAppSelector((state) => state.settings.config.reducedMotion);
  const { openSearch, toggleSearch, openReleaseNotes, afterNavigation } = useShellActions(menu, main);

  useSearchShortcut(toggleSearch);
  useEffect(() => void dispatch(syncStaticData()), [dispatch]);
  usePageScrollReset(page, location.key, pathname, shouldResetPageScroll);

  return (
    // `isolate`: the ambience lies behind the content but in front of this background.
    <div className={cn('relative isolate flex h-dvh flex-col overflow-hidden bg-mystic-dark font-sans text-slate-200 md:flex-row', reducedMotion && 'motion-reduce')}>
      <Ambience />
      <SkipLink target={main} />
      <OnboardingTour />
      <SearchOverlay />
      <News />
      <Sidebar onNavigate={afterNavigation} onInstall={install} onShowReleaseNotes={openReleaseNotes} />
      <div className="flex min-h-0 w-full min-w-0 flex-1 flex-col">
        <ShellHeader onOpenCommandPalette={openSearch} inert={menu.isOpen} />
        {/* min-w-0: no page may widen the layout beyond the window; wide content scrolls or wraps inside the page.
            The page keeps the height of the bottom dock free: its 58px row, its 1px border and the safe-area inset. */}
        <main
          ref={main}
          id="main-content"
          tabIndex={-1}
          aria-hidden={menu.isOpen || undefined}
          className={cn(
            'flex min-h-0 w-full min-w-0 flex-1 flex-col pt-[calc(3.5rem+env(safe-area-inset-top))] outline-none md:pt-0',
            menu.isOpen && 'pointer-events-none select-none md:pointer-events-auto md:select-auto',
          )}
        >
          <OfflineNotice />
          <div
            ref={page}
            id="route-scroll-container"
            tabIndex={0}
            className={cn(
              'custom-scrollbar flex-1 overscroll-contain pb-[calc(3.75rem+1px+env(safe-area-inset-bottom))] outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-accent-cyan/70 md:pb-0',
              menu.isOpen ? 'overflow-hidden md:overflow-y-auto' : 'overflow-y-auto',
            )}
          >
            <Suspense fallback={<Loading />}>
              <ConsentGuard><Outlet /></ConsentGuard>
            </Suspense>
          </div>
        </main>
      </div>
      <MobileNavigation isMenuOpen={menu.isOpen} onToggleMenu={menu.toggle} menuButton={menu.button} />
      <MobileNavSheet
        isOpen={menu.isOpen}
        onClose={menu.dismiss}
        onNavigate={afterNavigation}
        onInstall={install}
        onShowReleaseNotes={openReleaseNotes}
      />
    </div>
  );
};
