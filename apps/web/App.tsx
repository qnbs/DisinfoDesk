
import React, { useLayoutEffect } from 'react';
import { receiveSignIn } from './services/openRouter/signIn';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Layout } from './components/Layout';
import { RouteError } from './components/RouteError';
import { UpdateNotice } from './components/UpdateNotice';
import { AppearanceController } from '@/components/AppearanceController';
import { GlobalEffects } from '@/components/GlobalEffects';
import { LanguageProvider } from './contexts/LanguageContext';
import { SettingsProvider } from './contexts/SettingsContext';
import { ToastProvider } from './contexts/ToastContext';
import { getCollectionReturnLocation } from '@/hooks/useCollectionRestoration';
import {
  createHashRouter, RouterProvider, Navigate, ScrollRestoration, useLocation, useNavigationType
} from 'react-router-dom';

// Lazy Load Components
const Dashboard = React.lazy(() => import('./components/Dashboard').then(module => ({ default: module.Dashboard })));
const TheoryList = React.lazy(() => import('./components/TheoryList').then(module => ({ default: module.TheoryList })));
const TheoryDetail = React.lazy(() => import('./components/TheoryDetail').then(module => ({ default: module.TheoryDetail })));
const TheoryEditor = React.lazy(() => import('./components/TheoryEditor').then(module => ({ default: module.TheoryEditor })));
const MediaDetail = React.lazy(() => import('./components/MediaDetail').then(module => ({ default: module.MediaDetail })));
const FormatDetail = React.lazy(() => import('./components/formats/FormatDetail').then(module => ({ default: module.FormatDetail })));
const DebunkChat = React.lazy(() => import('./components/DebunkChat').then(module => ({ default: module.DebunkChat })));
const SatireGenerator = React.lazy(() => import('./components/SatireGenerator').then(module => ({ default: module.SatireGenerator })));
const Settings = React.lazy(() => import('./components/Settings').then(module => ({ default: module.Settings })));
const Help = React.lazy(() => import('./components/Help').then(module => ({ default: module.Help })));
const DangerousNarratives = React.lazy(() => import('./components/DangerousNarratives').then(module => ({ default: module.DangerousNarratives })));
const ViralAnalysis = React.lazy(() => import('./components/ViralAnalysis').then(module => ({ default: module.ViralAnalysis })));
const MediaCulture = React.lazy(() => import('./components/MediaCulture').then(module => ({ default: module.MediaCulture })));
const DatabaseManager = React.lazy(() => import('./components/DatabaseManager').then(module => ({ default: module.DatabaseManager })));
const AuthorLibrary = React.lazy(() => import('./components/AuthorLibrary').then(module => ({ default: module.AuthorLibrary })));
const AuthorDetail = React.lazy(() => import('./components/AuthorDetail').then(module => ({ default: module.AuthorDetail })));
const SharedView = React.lazy(() => import('./components/SharedView'));
const MyAnalyses = React.lazy(() => import('./components/MyAnalyses').then(module => ({ default: module.MyAnalyses })));
const FactCheckWizard = React.lazy(() => import('./components/FactCheckWizard').then(module => ({ default: module.FactCheckWizard })));
const PrivacyPolicy = React.lazy(() => import('./components/PrivacyPolicy').then(module => ({ default: module.PrivacyPolicy })));

const RouteScrollController: React.FC = () => {
  const location = useLocation();
  const navigationType = useNavigationType();
  const returnLocation = getCollectionReturnLocation(location.state);
  const isCollectionReturn = returnLocation?.identity === `${location.pathname}${location.search}`;

  useLayoutEffect(() => {
    if (navigationType === 'POP' || isCollectionReturn) return;
    const scrollContainer = document.getElementById('route-scroll-container');
    if (scrollContainer) scrollContainer.scrollTop = 0;
  }, [isCollectionReturn, location.key, navigationType]);

  return null;
};

// Router Configuration
// The router reads the address as soon as it is created, so the way back from OpenRouter must be handled before.
receiveSignIn();

const router = createHashRouter([
  {
    path: "/",
    element: (
      <GlobalEffects>
        <Layout />
        <RouteScrollController />
        <ScrollRestoration />
      </GlobalEffects>
    ),
    errorElement: <RouteError />,
    children: [
      {
        index: true,
        element: <Dashboard />
      },
      {
        path: "archive",
        element: <TheoryList />,
      },
      {
        path: "archive/:theoryId",
        element: <TheoryDetail />,
      },
      {
        path: "editor",
        element: <TheoryEditor />
      },
      {
        path: "editor/:theoryId",
        element: <TheoryEditor />
      },
      {
        path: "media",
        element: <MediaCulture />,
      },
      {
        path: "media/formats/:formatId",
        element: <FormatDetail />,
      },
      {
        path: "media/:mediaId",
        element: <MediaDetail />,
      },
      {
        path: "authors",
        element: <AuthorLibrary />,
      },
      {
        path: "authors/:authorId",
        element: <AuthorDetail />,
      },
      {
        path: "dangerous",
        element: <DangerousNarratives />,
      },
      {
        path: "virality",
        element: <ViralAnalysis />,
      },
      {
        path: "chat",
        element: <DebunkChat />,
      },
      {
        path: "satire",
        element: <SatireGenerator />,
      },
      {
        path: "database",
        element: <DatabaseManager />,
      },
      {
        path: "settings",
        element: <Settings />,
      },
      {
        path: "help",
        element: <Help />,
      },
      {
        path: "shared",
        element: <SharedView />,
      },
      {
        path: "analyses",
        element: <MyAnalyses />,
      },
      {
        path: "factcheck",
        element: <FactCheckWizard />,
      },
      {
        path: "privacy",
        element: <PrivacyPolicy />,
      },
      {
        path: "*",
        element: <Navigate to="/" replace />
      }
    ]
  }
]);

const App: React.FC = () => {
  return (
    // Redux Provider is in index.tsx
    <ErrorBoundary>
      <ToastProvider>
        <SettingsProvider>
          <LanguageProvider>
            <AppearanceController />
            <RouterProvider router={router} />
            <UpdateNotice />
          </LanguageProvider>
        </SettingsProvider>
      </ToastProvider>
    </ErrorBoundary>
  );
};

export default App;
