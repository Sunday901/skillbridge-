import { Globe, LogOut, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getCopy } from '../i18n/translations';
import type { PageId } from '../types';

interface ContextBarProps {
  currentPage: PageId;
  onNavigate: (page: PageId) => void;
}

export function ContextBar({ currentPage, onNavigate }: ContextBarProps) {
  const { user, isAdmin, language, setLanguage, logout } = useAuth();
  const t = getCopy(language);

  return (
    <div className="bg-slate-100/80 border-b border-slate-200 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center flex-wrap gap-4 text-slate-600">
          <button
            type="button"
            onClick={() => onNavigate('home')}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentPage === 'home' ? 'text-blue-700 font-semibold' : ''
            }`}
          >
            {t.nav.home}
          </button>
          <span aria-hidden="true" className="text-slate-300">
            /
          </span>
          <button
            type="button"
            onClick={() => onNavigate('assessment')}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentPage === 'assessment' ? 'text-blue-700 font-semibold' : ''
            }`}
          >
            {t.nav.assessment}
          </button>
          <span aria-hidden="true" className="text-slate-300">
            /
          </span>
          <button
            type="button"
            onClick={() => onNavigate('dashboard')}
            className={`hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
              currentPage === 'dashboard' ? 'text-blue-700 font-semibold' : ''
            }`}
          >
            {t.nav.dashboard}
          </button>
          {isAdmin && (
            <>
              <span aria-hidden="true" className="text-slate-300">
                /
              </span>
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className={`inline-flex items-center gap-1 hover:text-teal-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  currentPage === 'admin'
                    ? 'text-teal-700 font-semibold'
                    : 'text-teal-700'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                {t.nav.admin}
              </button>
            </>
          )}
        </div>

        <div className="flex items-center gap-3">
          <div className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded-md p-0.5">
            <Globe className="w-3.5 h-3.5 text-teal-700 ml-1.5 mr-0.5" />
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-2 py-0.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                language === 'en'
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              EN
            </button>
            <button
              type="button"
              onClick={() => setLanguage('sw')}
              className={`px-2 py-0.5 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                language === 'sw'
                  ? 'bg-blue-700 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              SW
            </button>
          </div>

          {user && (
            <button
              type="button"
              onClick={async () => {
                await logout();
                onNavigate('home');
              }}
              className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              {t.nav.signOut}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
