import { BrowserRouter, Route, Routes, Navigate } from 'react-router-dom';
import { Toaster } from '@/components/ui/sonner';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { PrefsProvider } from '@/contexts/PrefsContext';
import { AppSettingsProvider } from '@/contexts/AppSettingsContext';
import AuthPage from '@/pages/AuthPage';
import ChatPage from '@/pages/ChatPage';
import SharedView from '@/pages/SharedView';
import AdminPage from '@/pages/AdminPage';
import StudiosHome from '@/pages/StudiosHome';
import StudioPage from '@/pages/StudioPage';

// Tarot Studio — themed landing + 5 themed sub-pages
import TarotHome from '@/pages/tarot/TarotHome';
import {
  TarotLearnPage,
  TarotPullPage,
  TarotInterpretPage,
  StarChartPage,
  SpiritQuizPage,
} from '@/pages/tarot/TarotSubPages';

// Songwriting Studio — themed landing + 2 themed sub-pages
import SongwritingHome from '@/pages/songwriting/SongwritingHome';
import { PoetryPage, LyricsPage } from '@/pages/songwriting/SongwritingSubPages';

import '@/App.css';

const RequireAuth = ({ children }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/auth" replace />;
  return children;
};

const RedirectIfAuthed = ({ children }) => {
  const { user } = useAuth();
  if (user) return <Navigate to="/" replace />;
  return children;
};

function App() {
  return (
    <AppSettingsProvider>
      <PrefsProvider>
        <AuthProvider>
          <BrowserRouter>
            <Routes>
              <Route path="/share/:token" element={<SharedView />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/auth" element={<RedirectIfAuthed><AuthPage /></RedirectIfAuthed>} />
              <Route path="/" element={<RequireAuth><StudiosHome /></RequireAuth>} />

              {/* Tarot Studio: landing + themed sub-pages */}
              <Route path="/studio/tarot"           element={<RequireAuth><TarotHome /></RequireAuth>} />
              <Route path="/studio/tarot/learn"     element={<RequireAuth><TarotLearnPage /></RequireAuth>} />
              <Route path="/studio/tarot/pull"      element={<RequireAuth><TarotPullPage /></RequireAuth>} />
              <Route path="/studio/tarot/interpret" element={<RequireAuth><TarotInterpretPage /></RequireAuth>} />
              <Route path="/studio/tarot/chart"     element={<RequireAuth><StarChartPage /></RequireAuth>} />
              <Route path="/studio/tarot/quiz"      element={<RequireAuth><SpiritQuizPage /></RequireAuth>} />

              {/* Songwriting Studio: landing + themed sub-pages */}
              <Route path="/studio/songwriting"         element={<RequireAuth><SongwritingHome /></RequireAuth>} />
              <Route path="/studio/songwriting/poetry"  element={<RequireAuth><PoetryPage /></RequireAuth>} />
              <Route path="/studio/songwriting/lyrics"  element={<RequireAuth><LyricsPage /></RequireAuth>} />

              <Route path="/studio/:key" element={<RequireAuth><StudioPage /></RequireAuth>} />
              <Route path="/c/:convId" element={<RequireAuth><ChatPage /></RequireAuth>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <Toaster richColors closeButton position="top-right" />
          </BrowserRouter>
        </AuthProvider>
      </PrefsProvider>
    </AppSettingsProvider>
  );
}

export default App;
