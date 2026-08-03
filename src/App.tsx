import React, { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import { AuthProvider } from './lib/auth';
import { PlayerProvider } from './lib/player';
import { ToastProvider } from './components/ToastContext';
import { ConfirmProvider } from './components/ConfirmContext';
import { AppShell } from './layouts/AppShell';
import { ProtectedRoute } from './components/ProtectedRoute';
import { AdminRoute } from './components/AdminRoute';
import { ErrorBoundary } from './components/ErrorBoundary';

// Lazy loading heavy pages for optimal bundle size and initial page load speed
const Home = lazy(() => import('./pages/Home'));
const Explore = lazy(() => import('./pages/Explore'));
const AlbumUniverse = lazy(() => import('./pages/AlbumUniverse'));
const ArtistPage = lazy(() => import('./pages/ArtistPage'));
const TrackPage = lazy(() => import('./pages/TrackPage'));
const ConnectionMap = lazy(() => import('./pages/ConnectionMap'));
const LoreIndex = lazy(() => import('./pages/LoreIndex'));
const LoreEntryPage = lazy(() => import('./pages/LoreEntry'));
const TheoriesIndex = lazy(() => import('./pages/TheoriesIndex'));
const TheoryPage = lazy(() => import('./pages/TheoryPage'));
const ContributorsIndex = lazy(() => import('./pages/ContributorsIndex'));
const ContributorProfile = lazy(() => import('./pages/ContributorProfile'));
const MyWorld = lazy(() => import('./pages/MyWorld'));
const AdminCMS = lazy(() => import('./pages/AdminCMS'));
const StyleGuide = lazy(() => import('./pages/StyleGuide'));
const SearchPage = lazy(() => import('./pages/SearchPage'));
const MusicNewsPage = lazy(() => import('./pages/MusicNews'));
const ContentIntelligenceDashboard = lazy(() => import('./pages/ContentIntelligenceDashboard').then(m => ({ default: m.ContentIntelligenceDashboard })));
const Login = lazy(() => import('./pages/Login'));
const Register = lazy(() => import('./pages/Register'));
const NotFoundPage = lazy(() => import('./pages/NotFoundPage'));

function PageLoader() {
  return (
    <div className="min-h-[60vh] flex flex-col items-center justify-center p-8 space-y-4" role="status" aria-label="Loading page">
      <div className="w-10 h-10 border-2 border-[var(--ink)] border-t-transparent animate-spin" />
      <p className="meta animate-pulse">DECRYPTING ARCHIVE SIGNALS...</p>
    </div>
  );
}

export function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <ToastProvider>
          <ConfirmProvider>
            <PlayerProvider>
            <BrowserRouter>
            <AppShell>
              <Suspense fallback={<PageLoader />}>
                <Routes>
                  <Route path="/" element={<Home />} />
                  <Route path="/explore" element={<Explore />} />
                  <Route path="/cip" element={<ContentIntelligenceDashboard />} />
                  <Route path="/news" element={<MusicNewsPage />} />
                  <Route path="/album/:id" element={<AlbumUniverse />} />
                  <Route path="/artist/:id" element={<ArtistPage />} />
                  <Route path="/track/:id" element={<TrackPage />} />
                  <Route path="/connections" element={<ConnectionMap />} />
                  <Route path="/lore" element={<LoreIndex />} />
                  <Route path="/lore/:id" element={<LoreEntryPage />} />
                  <Route path="/theories" element={<TheoriesIndex />} />
                  <Route path="/theory/:id" element={<TheoryPage />} />
                  <Route path="/contributors" element={<ContributorsIndex />} />
                  <Route path="/c/:handle" element={<ContributorProfile />} />
                  <Route
                    path="/my-world"
                    element={
                      <ProtectedRoute>
                        <MyWorld />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/admin"
                    element={
                      <AdminRoute>
                        <AdminCMS />
                      </AdminRoute>
                    }
                  />
                  <Route
                    path="/style-guide"
                    element={
                      <AdminRoute>
                        <StyleGuide />
                      </AdminRoute>
                    }
                  />
                  <Route path="/search" element={<SearchPage />} />
                  <Route path="/login" element={<Login />} />
                  <Route path="/register" element={<Register />} />
                  <Route path="*" element={<NotFoundPage />} />
                </Routes>
              </Suspense>
            </AppShell>
          </BrowserRouter>
        </PlayerProvider>
      </ConfirmProvider>
    </ToastProvider>
    </AuthProvider>
  </ErrorBoundary>
);
}

export default App;
