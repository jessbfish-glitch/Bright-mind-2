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
import TarotStudio from '@/pages/TarotStudio';
import SongwritingStudio from '@/pages/SongwritingStudio';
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
              <Route path="/studio/tarot" element={<RequireAuth><TarotStudio /></RequireAuth>} />
              <Route path="/studio/songwriting" element={<RequireAuth><SongwritingStudio /></RequireAuth>} />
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
