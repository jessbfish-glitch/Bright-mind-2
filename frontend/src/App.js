import { BrowserRouter, Route, Routes, Navigate, useLocation, useParams } from 'react-router-dom';
import { useEffect } from 'react';
import { Toaster } from '@/components/ui/sonner';
import { AuthProvider, useAuth } from '@/contexts/AuthContext';
import { PrefsProvider } from '@/contexts/PrefsContext';
import { MoodProvider } from '@/contexts/MoodContext';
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
import MemoryManagerPage from '@/pages/MemoryManagerPage';
import HistoryQueryPage from '@/pages/HistoryQueryPage';
import NotFoundPage from '@/pages/NotFoundPage';
import { PrivacyPage, TermsPage } from '@/pages/LegalPages';
import DeleteAccountPage from '@/pages/DeleteAccountPage';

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

// Workshop Studio — single themed page (guided DIY / woodworking build plans)
import WorkshopHome from '@/pages/workshop/WorkshopHome';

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
import { CompanionLayer } from '@/components/companion/CompanionLayer';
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

// Old deep link: /studio/selfimprovement/gtky/:profileId → /people/gtky/:profileId
const GtkyProfileRedirect = () => {
  const { profileId } = useParams();
  return <Navigate to={`/people/gtky/${profileId}`} replace />;
};

const RedirectIfAuthed = ({ children }) => {
  const { user } = useAuth();
  if (user) return <Navigate to="/" replace />;
  return children;
};

// Per-route <title> + meta description for the pages that matter most for
// sharing/SEO: home, auth, paywall, and each of the 12 studio roots. Any
// other path keeps the last-set title rather than forcing a generic one.
const ROUTE_META = {
  '/': { title: 'BrightMind — All-in-one AI, Uniquely You', desc: 'Chat, write, analyze, and plan across twelve themed AI studios in one calm workspace.' },
  '/auth': { title: 'Sign in — BrightMind', desc: 'Sign in or create a free account. Free for 3 days, then $10/month for every studio.' },
  '/paywall': { title: 'Start your trial — BrightMind', desc: 'Start your 3-day free trial to unlock every BrightMind studio.' },
  '/studio/tarot': { title: 'Tarot Studio — BrightMind', desc: 'Tarot readings, star charts, and spirit quizzes.' },
  '/studio/songwriting': { title: 'Songwriting Studio — BrightMind', desc: 'Write lyrics, sketch music ideas, and build video treatments.' },
  '/studio/writing': { title: 'Writing Studio — BrightMind', desc: 'Journals, fiction, memoirs, articles, poetry, and full books.' },
  '/studio/analysis': { title: 'Analysis Studio — BrightMind', desc: 'Decode conversations, images, and documents.' },
  '/studio/animalkingdom': { title: 'Animal Kingdom Studio — BrightMind', desc: 'Pet care guidance and wildlife facts.' },
  '/studio/shopping': { title: 'Shopping Studio — BrightMind', desc: 'Compare products and decode labels before you buy.' },
  '/studio/selfimprovement': { title: 'Self-Improvement Studio — BrightMind', desc: 'Track growth patterns, red flags, and action plans.' },
  '/studio/schedule': { title: 'Schedule Studio — BrightMind', desc: 'Reminders, events, and alarms in one place.' },
  '/studio/workshop': { title: 'Workshop Studio — BrightMind', desc: 'Guided DIY build plans, cut lists, and safety checklists.' },
  '/studio/financial': { title: 'Financial Studio — BrightMind', desc: 'Break down bills and build a budget.' },
  '/studio/faceanalysis': { title: 'Face Analysis Studio — BrightMind', desc: 'A detailed report generated from your own photo.' },
  '/studio/skinstudio': { title: 'Skin Studio — BrightMind', desc: 'Track and personalize a skincare routine over time.' },
  '/studio/library': { title: 'Library — BrightMind', desc: 'Everything you\u2019ve saved across every studio, in one gallery.' },
  '/privacy': { title: 'Privacy Policy — BrightMind', desc: 'How BrightMind handles your data.' },
  '/terms': { title: 'Terms of Service — BrightMind', desc: 'The terms that cover using BrightMind.' },
};

function RouteMeta() {
  const location = useLocation();
  useEffect(() => {
    const meta = ROUTE_META[location.pathname];
    if (!meta) return;
    document.title = meta.title;
    let tag = document.querySelector('meta[name="description"]');
    if (!tag) {
      tag = document.createElement('meta');
      tag.setAttribute('name', 'description');
      document.head.appendChild(tag);
    }
    tag.setAttribute('content', meta.desc);
  }, [location.pathname]);
  return null;
}

function App() {
  return (
    <AppSettingsProvider>
      <PrefsProvider>
        <MoodProvider>
        <AuthProvider>
          <SubscriptionProvider>
          <BrowserRouter>
            <SparkleCaret />
            <RouteMeta />
            <Routes>
              <Route path="/share/:token" element={<SharedView />} />
              <Route path="/note/:token" element={<SharedSnapshotView />} />
              <Route path="/help" element={<HelpPage />} />
              <Route path="/privacy" element={<PrivacyPage />} />
              <Route path="/terms" element={<TermsPage />} />
              <Route path="/delete-account" element={<RequireAuth><DeleteAccountPage /></RequireAuth>} />
              <Route path="/admin" element={<AdminPage />} />
              <Route path="/auth" element={<RedirectIfAuthed><AuthPage /></RedirectIfAuthed>} />
              <Route path="/forgot-password" element={<ForgotPasswordPage />} />
              <Route path="/reset-password" element={<ResetPasswordPage />} />

              {/* Paywall + Stripe return pages — auth-required but sub-free. */}
              <Route path="/paywall" element={<RequireAuth><PaywallPage /></RequireAuth>} />
              <Route path="/billing" element={<RequireAuth><BillingPage /></RequireAuth>} />
              <Route path="/memory" element={<RequireAuth><MemoryManagerPage /></RequireAuth>} />
              <Route path="/checkins" element={<Navigate to="/memory?tab=checkins" replace />} />
              <Route path="/patterns" element={<Navigate to="/memory?tab=patterns" replace />} />
              <Route path="/goals" element={<Navigate to="/memory?tab=goals" replace />} />
              <Route path="/people" element={<RequirePro><SelfImprovementPeoplePage /></RequirePro>} />
              <Route path="/people/gtky" element={<RequirePro><GettingToKnowYouPage /></RequirePro>} />
              <Route path="/people/gtky/:profileId" element={<RequirePro><GettingToKnowYouPage /></RequirePro>} />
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
              <Route path="/studio/analysis/people"        element={<Navigate to="/people" replace />} />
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
              <Route path="/studio/selfimprovement/gtky"         element={<Navigate to="/people/gtky" replace />} />
              <Route path="/studio/selfimprovement/gtky/:profileId" element={<GtkyProfileRedirect />} />
              <Route path="/studio/selfimprovement/people"       element={<Navigate to="/people" replace />} />
              <Route path="/studio/selfimprovement/no-sugarcoat" element={<RequirePro><DontSugarcoatPage /></RequirePro>} />
              <Route path="/studio/selfimprovement/plans"        element={<RequirePro><RunningPlansPage /></RequirePro>} />

              {/* Reminders & Schedule Studio: single themed page */}
              <Route path="/studio/schedule" element={<RequirePro><SchedulePage /></RequirePro>} />

              {/* Workshop Studio: single themed page */}
              <Route path="/studio/workshop" element={<RequirePro><WorkshopHome /></RequirePro>} />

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
              <Route path="*" element={<NotFoundPage />} />
            </Routes>
            <ScheduleAlarmWatcher />
            <InstallPromptBanner />
            <CompanionLayer />
            <Toaster richColors closeButton position="top-right" />
          </BrowserRouter>
          </SubscriptionProvider>
        </AuthProvider>
        </MoodProvider>
      </PrefsProvider>
    </AppSettingsProvider>
  );
}

export default App;
