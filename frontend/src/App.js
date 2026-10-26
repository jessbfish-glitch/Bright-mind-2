import { BrowserRouter, Route, Routes, Navigate, useLocation } from 'react-router-dom';
import { Toaster } from '@/components/ui/sonner';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { PrefsProvider } from '@/contexts/PrefsContext';
import { AppSettingsProvider, useAppSettings } from '@/contexts/AppSettingsContext';
import { SubscriptionProvider, useSubscription } from '@/contexts/SubscriptionContext';
import { UnderConstructionBanner } from '@/components/UnderConstructionBanner';
import AuthPage from '@/pages/AuthPage';
import ForgotPasswordPage from '@/pages/ForgotPasswordPage';
import ResetPasswordPage from '@/pages/ResetPasswordPage';
import ChatPage from '@/pages/ChatPage';
import SharedView from '@/pages/SharedView';
import SharedSnapshotView from '@/pages/SharedSnapshotView';
import HelpPage from '@/pages/HelpPage';
import AdminPage from '@/pages/AdminPage';
import StudiosHome from '@/pages/StudiosHome';
import StudioPage from '@/pages/StudioPage';
import PaywallPage from '@/pages/PaywallPage';
import PaymentSuccessPage from '@/pages/PaymentSuccessPage';
import PaymentCancelPage from '@/pages/PaymentCancelPage';
import BillingPage from '@/pages/BillingPage';
import MemoryPage from '@/pages/MemoryPage';
import CheckInsPage from '@/pages/CheckInsPage';
import PatternsPage from '@/pages/PatternsPage';
import GoalsPage from '@/pages/GoalsPage';
import HistoryQueryPage from '@/pages/HistoryQueryPage';

// Tarot Studio — themed landing + 5 themed sub-pages
import TarotHome from '@/pages/tarot/TarotHome';
import {
  TarotLearnPage,
  TarotPullPage,
  TarotInterpretPage,
  StarChartPage,
  SpiritQuizPage,
  CustomBoardPage,
} from '@/pages/tarot/TarotSubPages';

// Songwriting Studio ("Music Studio") — themed landing + themed sub-pages + Music mock
import SongwritingHome from '@/pages/songwriting/SongwritingHome';
import { LyricsPage } from '@/pages/songwriting/SongwritingSubPages';
import MusicStudio from '@/pages/songwriting/MusicStudio';
import NotationStudioWrapper from '@/pages/songwriting/NotationStudioWrapper';

// Writing Studio — themed landing + 5 themed sub-pages (Journal, Fiction, Memoir, Article, Poetry)
import WritingHome from '@/pages/writing/WritingHome';
import {
  WritingJournalPage,
  WritingFictionPage,
  WritingMemoirPage,
  WritingArticlePage,
  WritingPoetryPage,
} from '@/pages/writing/WritingSubPages';
import BookBuilderPage from '@/pages/writing/BookBuilderPage';

// Analysis Studio — themed landing + 3 themed sub-pages
import AnalysisHome from '@/pages/analysis/AnalysisHome';
import {
  AnalysisConversationsPage,
  AnalysisImagesPage,
  AnalysisDocumentsPage,
} from '@/pages/analysis/AnalysisSubPages';
import LiveConversationPage from '@/pages/analysis/LiveConversationPage';

// Animal Kingdom Studio — themed landing + 3 sub-pages
import AnimalKingdomHome from '@/pages/animalkingdom/AnimalKingdomHome';
import PetsPage from '@/pages/animalkingdom/PetsPage';
import WildlifePage from '@/pages/animalkingdom/WildlifePage';
import CommunityPage from '@/pages/animalkingdom/CommunityPage';

// Shopping Studio — themed landing + 3 sub-pages
import ShoppingHome from '@/pages/shopping/ShoppingHome';
import ProductsPage from '@/pages/shopping/ProductsPage';
import ComparePage from '@/pages/shopping/ComparePage';

// Self Improvement Studio — themed landing + 5 sub-pages
import SelfImprovementHome from '@/pages/selfimprovement/SelfImprovementHome';
import OverviewPage from '@/pages/selfimprovement/OverviewPage';
import RedFlagsPage from '@/pages/selfimprovement/RedFlagsPage';
import EncouragementPage from '@/pages/selfimprovement/EncouragementPage';
import BetterMePage from '@/pages/selfimprovement/BetterMePage';
import ResourcesPage from '@/pages/selfimprovement/ResourcesPage';
import TimelinePage from '@/pages/selfimprovement/TimelinePage';
import CareerPathsPage from '@/pages/selfimprovement/CareerPathsPage';
import GettingToKnowYouPage from '@/pages/selfimprovement/GettingToKnowYouPage';
import SelfImprovementPeoplePage from '@/pages/selfimprovement/PeoplePage';
import DontSugarcoatPage from '@/pages/selfimprovement/DontSugarcoatPage';
import RunningPlansPage from '@/pages/selfimprovement/RunningPlansPage';

// Reminders & Schedule Studio — single themed page (quick add + calendar/agenda)
import SchedulePage from '@/pages/schedule/SchedulePage';
import ScheduleAlarmWatcher from '@/components/ScheduleAlarmWatcher';

// Financial Studio — themed landing + 3 sub-pages
import FinancialHome from '@/pages/financial/FinancialHome';
import BillBreakdownPage from '@/pages/financial/BillBreakdownPage';
import BudgetPage from '@/pages/financial/BudgetPage';
import FinancialResourcesPage from '@/pages/financial/FinancialResourcesPage';

// Face Analysis Studio — single themed page (consent → scan → AI read)
import FaceAnalysisHome from '@/pages/faceanalysis/FaceAnalysisHome';
import MakeupGuidePage from '@/pages/faceanalysis/MakeupGuidePage';
import BeautySummaryPage from '@/pages/faceanalysis/BeautySummaryPage';
import SkinStudioHome from '@/pages/skinstudio/SkinStudioHome';
import SkinPlanPage from '@/pages/skinstudio/SkinPlanPage';
import SkinProductsPage from '@/pages/skinstudio/ProductsPage';
import SkinRoutinePage from '@/pages/skinstudio/RoutinePage';
import FaceInsightsPage from '@/pages/skinstudio/FaceInsightsPage';
import PersonalLibraryHome from '@/pages/library/PersonalLibraryHome';

import SparkleCaret from '@/components/SparkleCaret';
import InstallPromptBanner from '@/components/InstallPromptBanner';
import '@/App.css';

const RequireAuth = ({ children }) => {
  const { user } = useAuth();
  if (!user) return <Navigate to="/auth" replace />;
  return children;
};

// Auth + active subscription (or trial). Non-subscribed users get sent to /paywall.
// Admins always bypass both the subscription gate and Studio Freeze below —
// they need to keep managing/testing a studio even while it's frozen for everyone else.
const RequirePro = ({ children }) => {
  const { user } = useAuth();
  const { sub, loading } = useSubscription();
  const { settings } = useAppSettings();
  const location = useLocation();
  if (!user) return <Navigate to="/auth" replace />;
  if (loading) return null;
  if (user.is_admin) return children;
  if (!sub?.is_active) return <Navigate to="/paywall" replace />;
  if (location.pathname.startsWith('/studio/')) {
    const studioKey = location.pathname.split('/')[2];
    const freeze = settings?.frozen_studios?.[studioKey];
    if (freeze?.frozen) return <UnderConstructionBanner message={freeze.message} />;
  }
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
          <SubscriptionProvider>
          <BrowserRouter>
            <SparkleCaret />
            <Routes>
              <Route path="/share/:token" element={<SharedView />} />
              <Route path="/note/:token" element={<SharedSnapshotView />} />
              <Route path="/help" element={<HelpPage />} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/auth" element={<RedirectIfAuthed><AuthPage /></RedirectIfAuthed>} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />

              {/* Paywall + Stripe return pages — auth-required but sub-free. */}
              <Route path="/paywall" element={<RequireAuth><PaywallPage /></RequireAuth>} />
              <Route path="/billing" element={<RequireAuth><BillingPage /></RequireAuth>} />
              <Route path="/memory" element={<RequireAuth><MemoryPage /></RequireAuth>} />
              <Route path="/checkins" element={<RequireAuth><CheckInsPage /></RequireAuth>} />
              <Route path="/patterns" element={<RequireAuth><PatternsPage /></RequireAuth>} />
              <Route path="/goals" element={<RequireAuth><GoalsPage /></RequireAuth>} />
              <Route path="/history" element={<RequireAuth><HistoryQueryPage /></RequireAuth>} />
              <Route path="/payment/success" element={<RequireAuth><PaymentSuccessPage /></RequireAuth>} />
              <Route path="/payment/cancel"  element={<RequireAuth><PaymentCancelPage /></RequireAuth>} />

              <Route path="/" element={<RequirePro><StudiosHome /></RequirePro>} />

              {/* Tarot Studio: landing + themed sub-pages */}
              <Route path="/studio/tarot"           element={<RequirePro><TarotHome /></RequirePro>} />
              <Route path="/studio/tarot/learn"     element={<RequirePro><TarotLearnPage /></RequirePro>} />
              <Route path="/studio/tarot/pull"      element={<RequirePro><TarotPullPage /></RequirePro>} />
              <Route path="/studio/tarot/interpret" element={<RequirePro><TarotInterpretPage /></RequirePro>} />
              <Route path="/studio/tarot/chart"     element={<RequirePro><StarChartPage /></RequirePro>} />
              <Route path="/studio/tarot/quiz"      element={<RequirePro><SpiritQuizPage /></RequirePro>} />
              <Route path="/studio/tarot/custom"    element={<RequirePro><CustomBoardPage /></RequirePro>} />

              {/* Songwriting Studio ("Music Studio"): landing + themed sub-pages */}
              <Route path="/studio/songwriting"         element={<RequirePro><SongwritingHome /></RequirePro>} />
              <Route path="/studio/songwriting/lyrics"  element={<RequirePro><LyricsPage /></RequirePro>} />
              <Route path="/studio/songwriting/music"   element={<RequirePro><MusicStudio /></RequirePro>} />
              <Route path="/studio/songwriting/notation" element={<RequirePro><NotationStudioWrapper /></RequirePro>} />

              {/* Writing Studio: landing + themed sub-pages */}
              <Route path="/studio/writing"         element={<RequirePro><WritingHome /></RequirePro>} />
              <Route path="/studio/writing/journal" element={<RequirePro><WritingJournalPage /></RequirePro>} />
              <Route path="/studio/writing/fiction" element={<RequirePro><WritingFictionPage /></RequirePro>} />
              <Route path="/studio/writing/memoir"  element={<RequirePro><WritingMemoirPage /></RequirePro>} />
              <Route path="/studio/writing/article" element={<RequirePro><WritingArticlePage /></RequirePro>} />
              <Route path="/studio/writing/poetry"  element={<RequirePro><WritingPoetryPage /></RequirePro>} />
              <Route path="/studio/writing/book-builder" element={<RequirePro><BookBuilderPage /></RequirePro>} />
              <Route path="/studio/writing/book-builder/:projectId" element={<RequirePro><BookBuilderPage /></RequirePro>} />
              {/* Legacy link safety net — Poetry used to live under Songwriting */}
              <Route path="/studio/songwriting/poetry" element={<Navigate to="/studio/writing/poetry" replace />} />

              {/* Analysis Studio: landing + themed sub-pages */}
              <Route path="/studio/analysis"               element={<RequirePro><AnalysisHome /></RequirePro>} />
              <Route path="/studio/analysis/conversations" element={<RequirePro><AnalysisConversationsPage /></RequirePro>} />
              <Route path="/studio/analysis/images"        element={<RequirePro><AnalysisImagesPage /></RequirePro>} />
              <Route path="/studio/analysis/documents"     element={<RequirePro><AnalysisDocumentsPage /></RequirePro>} />
              <Route path="/studio/analysis/people"        element={<Navigate to="/studio/selfimprovement/people" replace />} />
              <Route path="/studio/analysis/live"          element={<RequirePro><LiveConversationPage /></RequirePro>} />

              {/* Animal Kingdom Studio: landing + themed sub-pages */}
              <Route path="/studio/animalkingdom"           element={<RequirePro><AnimalKingdomHome /></RequirePro>} />
              <Route path="/studio/animalkingdom/pets"      element={<RequirePro><PetsPage /></RequirePro>} />
              <Route path="/studio/animalkingdom/wildlife"  element={<RequirePro><WildlifePage /></RequirePro>} />
              <Route path="/studio/animalkingdom/community" element={<RequirePro><CommunityPage /></RequirePro>} />

              {/* Shopping Studio: landing + themed sub-pages */}
              <Route path="/studio/shopping"          element={<RequirePro><ShoppingHome /></RequirePro>} />
              <Route path="/studio/shopping/products" element={<RequirePro><ProductsPage /></RequirePro>} />
              <Route path="/studio/shopping/compare"  element={<RequirePro><ComparePage /></RequirePro>} />

              <Route path="/studio/selfimprovement"              element={<RequirePro><SelfImprovementHome /></RequirePro>} />
              <Route path="/studio/selfimprovement/overview"     element={<RequirePro><OverviewPage /></RequirePro>} />
              <Route path="/studio/selfimprovement/redflags"     element={<RequirePro><RedFlagsPage /></RequirePro>} />
              <Route path="/studio/selfimprovement/encouragement" element={<RequirePro><EncouragementPage /></RequirePro>} />
              <Route path="/studio/selfimprovement/better"       element={<RequirePro><BetterMePage /></RequirePro>} />
              <Route path="/studio/selfimprovement/resources"    element={<RequirePro><ResourcesPage /></RequirePro>} />
              <Route path="/studio/selfimprovement/timeline"     element={<RequirePro><TimelinePage /></RequirePro>} />
              <Route path="/studio/selfimprovement/career"       element={<RequirePro><CareerPathsPage /></RequirePro>} />
              <Route path="/studio/selfimprovement/gtky"         element={<RequirePro><GettingToKnowYouPage /></RequirePro>} />
              <Route path="/studio/selfimprovement/gtky/:profileId" element={<RequirePro><GettingToKnowYouPage /></RequirePro>} />
              <Route path="/studio/selfimprovement/people"       element={<RequirePro><SelfImprovementPeoplePage /></RequirePro>} />
              <Route path="/studio/selfimprovement/no-sugarcoat" element={<RequirePro><DontSugarcoatPage /></RequirePro>} />
              <Route path="/studio/selfimprovement/plans"        element={<RequirePro><RunningPlansPage /></RequirePro>} />

              {/* Reminders & Schedule Studio: single themed page */}
              <Route path="/studio/schedule" element={<RequirePro><SchedulePage /></RequirePro>} />

              {/* Financial Studio: landing + themed sub-pages */}
              <Route path="/studio/financial"           element={<RequirePro><FinancialHome /></RequirePro>} />
              <Route path="/studio/financial/bills"     element={<RequirePro><BillBreakdownPage /></RequirePro>} />
              <Route path="/studio/financial/budget"    element={<RequirePro><BudgetPage /></RequirePro>} />
              <Route path="/studio/financial/resources" element={<RequirePro><FinancialResourcesPage /></RequirePro>} />

              {/* Face Analysis Studio: single themed page */}
              <Route path="/studio/faceanalysis" element={<RequirePro><FaceAnalysisHome /></RequirePro>} />
              <Route path="/studio/faceanalysis/makeup" element={<RequirePro><MakeupGuidePage /></RequirePro>} />
              <Route path="/studio/faceanalysis/summary" element={<RequirePro><BeautySummaryPage /></RequirePro>} />

              {/* Skin Studio: landing + themed sub-pages (moved out of Shopping) */}
              <Route path="/studio/skinstudio"          element={<RequirePro><SkinStudioHome /></RequirePro>} />
              <Route path="/studio/skinstudio/plan"     element={<RequirePro><SkinPlanPage /></RequirePro>} />
              <Route path="/studio/skinstudio/products" element={<RequirePro><SkinProductsPage /></RequirePro>} />
              <Route path="/studio/skinstudio/routine"  element={<RequirePro><SkinRoutinePage /></RequirePro>} />
              <Route path="/studio/skinstudio/results"  element={<RequirePro><FaceInsightsPage /></RequirePro>} />

              {/* Personal Library: visual gallery of everything saved, not a chat */}
              <Route path="/studio/library" element={<RequirePro><PersonalLibraryHome /></RequirePro>} />

              <Route path="/studio/:key" element={<RequirePro><StudioPage /></RequirePro>} />
              <Route path="/c/:convId" element={<RequirePro><ChatPage /></RequirePro>} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
            <ScheduleAlarmWatcher />
            <InstallPromptBanner />
            <Toaster richColors closeButton position="top-right" />
          </BrowserRouter>
          </SubscriptionProvider>
        </AuthProvider>
      </PrefsProvider>
    </AppSettingsProvider>
  );
}

export default App;
