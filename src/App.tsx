import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Layout from './components/Layout';
import Home from './pages/Home';
import CategoryPage from './pages/CategoryPage';
import AllToolsPage from './pages/AllToolsPage';
import ToolPage from './pages/ToolPage';
import ActionPage from './pages/ActionPage';
import NotFound from './pages/NotFound';
import { SearchProvider } from './lib/searchContext';
import { ThemeProvider } from './lib/themeContext';
import { WorkspaceProvider } from './lib/workspaceContext';
import { useI18n } from './lib/i18n';
import { tr } from './lib/i18n';

<<<<<<< HEAD
=======

>>>>>>> 5ee53d1f42b1653c5dd6737d732ef75cfa85db6a
const Privacy = lazy(() => import('./pages/Privacy'));
const About = lazy(() => import('./pages/About'));
const Support = lazy(() => import('./pages/Support'));
const Credits = lazy(() => import('./pages/Credits'));
const AppDownload = lazy(() => import('./pages/AppDownload'));

<<<<<<< HEAD
const VideoEditorWorkspace = lazy(() => import('./tools/video/editor/Workspace'));

export default function App() {
=======

const VideoEditorWorkspace = lazy(() => import('./tools/video/editor/Workspace'));

export default function App() {

>>>>>>> 5ee53d1f42b1653c5dd6737d732ef75cfa85db6a
  useI18n();
  return (
    <BrowserRouter>
      <ThemeProvider>
        <WorkspaceProvider>
          <SearchProvider>
            <Routes>
              <Route
                path="/editor/video/:id"
                element={
                  <Suspense fallback={<div className="grid min-h-screen place-items-center text-sm text-ink-3">{tr("Opening editor…")}</div>}>
                    <VideoEditorWorkspace />
                  </Suspense>
                }
              />
              <Route
                path="*"
                element={
                  <Layout>
                    <Suspense fallback={<div className="min-h-[60vh]" />}>
                    <Routes>
                      <Route path="/" element={<Home />} />
                      <Route path="/privacy" element={<Privacy />} />
                      <Route path="/about" element={<About />} />
                      <Route path="/support" element={<Support />} />
                      <Route path="/credits" element={<Credits />} />
                      <Route path="/app" element={<AppDownload />} />
                      <Route path="/tools" element={<AllToolsPage />} />
                      <Route path="/tools/:category" element={<CategoryPage />} />
                      <Route path="/tools/:category/:slug" element={<ToolPage />} />
                      <Route path="/:action" element={<ActionPage />} />
                      <Route path="*" element={<NotFound />} />
                    </Routes>
                    </Suspense>
                  </Layout>
                }
              />
            </Routes>
          </SearchProvider>
        </WorkspaceProvider>
      </ThemeProvider>
    </BrowserRouter>
  );
}
