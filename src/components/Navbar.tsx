import { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getCopy } from '../i18n/translations';
import type { PageId } from '../types';

interface NavbarProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
}

export function Navbar({ currentPage, onNavigate }: NavbarProps) {
  const { user, isAdmin, language, setLanguage, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const t = getCopy(language);

  const primaryLinks: { id: PageId; label: string }[] = [
    { id: 'about', label: t.nav.about },
    { id: 'recognition', label: t.nav.recognition },
    { id: 'courses', label: t.nav.courses },
    { id: 'scholarships', label: t.nav.scholarships },
    { id: 'mentorship', label: t.nav.mentorship },
  ];

  const allMobileLinks: { id: PageId; label: string }[] = [
    { id: 'home', label: t.nav.home },
    { id: 'about', label: t.nav.about },
    { id: 'recognition', label: t.nav.recognition },
    { id: 'assessment', label: t.nav.assessment },
    { id: 'courses', label: t.nav.courses },
    { id: 'scholarships', label: t.nav.scholarships },
    { id: 'mentorship', label: t.nav.mentorship },
    { id: 'dashboard', label: t.nav.dashboard },
    ...(isAdmin ? [{ id: 'admin' as PageId, label: t.nav.admin }] : []),
    ...(!user ? [{ id: 'auth' as PageId, label: t.nav.auth }] : []),
  ];

  const handleGo = (page: PageId) => {
    setMobileOpen(false);
    onNavigate(page);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur border-b border-slate-200 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single text element wordmark */}
        <button
          type="button"
          onClick={() => handleGo('home')}
          className="font-display text-lg font-bold tracking-tight text-slate-900 hover:text-blue-700 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {t.brand}
        </button>

        {/* Zone 2: 5 concise single-line text nav links */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600"
        >
          {primaryLinks.map((link) => {
            const active = currentPage === link.id;
            return (
              <button
                key={link.id}
                type="button"
                onClick={() => handleGo(link.id)}
                className={`py-1 whitespace-nowrap shrink-0 transition-colors cursor-pointer border-b-2 ${
                  active
                    ? 'text-blue-700 border-teal-600 font-semibold'
                    : 'border-transparent hover:text-slate-900 hover:border-slate-300'
                }`}
              >
                {link.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 primary action + mobile menu button */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleGo(user ? 'dashboard' : 'auth')}
            className="hidden md:inline-flex items-center justify-center px-4 py-2 text-sm font-medium text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            {user ? t.nav.dashboard : t.nav.auth}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((prev) => !prev)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            aria-expanded={mobileOpen}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg text-slate-700 hover:bg-slate-100 transition-colors"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {/* Mobile Navigation Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-4 py-4 space-y-3">
          <div className="flex items-center justify-between pb-3 border-b border-slate-100">
            <span className="text-xs font-medium text-slate-500">Language / Lugha</span>
            <div className="inline-flex items-center p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setLanguage('en')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                  language === 'en' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                English
              </button>
              <button
                type="button"
                onClick={() => setLanguage('sw')}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors ${
                  language === 'sw' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-600'
                }`}
              >
                Kiswahili
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-1">
            {allMobileLinks.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => handleGo(item.id)}
                className={`w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                  currentPage === item.id
                    ? 'bg-teal-50 text-teal-800 font-semibold'
                    : 'text-slate-700 hover:bg-slate-50'
                }`}
              >
                {item.label}
              </button>
            ))}
            {user && (
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  handleGo('home');
                }}
                className="w-full text-left px-3 py-2.5 rounded-lg text-sm font-medium text-slate-600 hover:bg-slate-50"
              >
                {t.nav.signOut}
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
