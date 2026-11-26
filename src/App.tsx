import { useEffect, useState } from 'react';
import { ContextBar } from './components/ContextBar';
import { ErrorBoundary } from './components/ErrorBoundary';
import { Footer } from './components/Footer';
import { Navbar } from './components/Navbar';
import { AuthProvider } from './context/AuthContext';
import { AboutPage } from './pages/AboutPage';
import { AdminDashboardPage } from './pages/AdminDashboardPage';
import { AuthPage } from './pages/AuthPage';
import { CoursesPage } from './pages/CoursesPage';
import { HomePage } from './pages/HomePage';
import { MentorshipPage } from './pages/MentorshipPage';
import { RecognitionPage } from './pages/RecognitionPage';
import { ScholarshipsPage } from './pages/ScholarshipsPage';
import { SkillsAssessmentPage } from './pages/SkillsAssessmentPage';
import { UserDashboardPage } from './pages/UserDashboardPage';
import type { PageId } from './types';

const VALID_PAGES = new Set<PageId>([
  'home',
  'about',
  'recognition',
  'assessment',
  'courses',
  'scholarships',
  'mentorship',
  'auth',
  'dashboard',
  'admin',
]);

function getInitialPage(): PageId {
  const hash = window.location.hash.replace('#', '') as PageId;
  return VALID_PAGES.has(hash) ? hash : 'home';
}

function AppShell() {
  const [currentPage, setCurrentPage] = useState<PageId>(getInitialPage);

  useEffect(() => {
    const onHashChange = () => {
      const next = window.location.hash.replace('#', '') as PageId;
      if (VALID_PAGES.has(next)) {
        setCurrentPage(next);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  const navigate = (page: PageId) => {
    setCurrentPage(page);
    window.location.hash = page === 'home' ? '' : `#${page}`;
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
      <Navbar currentPage={currentPage} onNavigate={navigate} />
      <ContextBar currentPage={currentPage} onNavigate={navigate} />
      <main className="flex-1">
        {currentPage === 'home' && <HomePage onNavigate={navigate} />}
        {currentPage === 'about' && <AboutPage onNavigate={navigate} />}
        {currentPage === 'recognition' && (
          <RecognitionPage onNavigate={navigate} />
        )}
        {currentPage === 'assessment' && (
          <SkillsAssessmentPage onNavigate={navigate} />
        )}
        {currentPage === 'courses' && <CoursesPage onNavigate={navigate} />}
        {currentPage === 'scholarships' && (
          <ScholarshipsPage onNavigate={navigate} />
        )}
        {currentPage === 'mentorship' && (
          <MentorshipPage onNavigate={navigate} />
        )}
        {currentPage === 'auth' && <AuthPage onNavigate={navigate} />}
        {currentPage === 'dashboard' && (
          <UserDashboardPage onNavigate={navigate} />
        )}
        {currentPage === 'admin' && (
          <AdminDashboardPage onNavigate={navigate} />
        )}
      </main>
      <Footer onNavigate={navigate} />
    </div>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <AppShell />
      </AuthProvider>
    </ErrorBoundary>
  );
}
