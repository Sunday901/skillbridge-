import { useAuth } from '../context/AuthContext';
import { getCopy } from '../i18n/translations';
import type { PageId } from '../types';

interface FooterProps {
  onNavigate: (page: PageId) => void;
}

export function Footer({ onNavigate }: FooterProps) {
  const { isAdmin, user, language, setLanguage } = useAuth();
  const t = getCopy(language);

  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 no-print">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8 pb-10 border-b border-slate-800">
          <div className="md:col-span-2 space-y-3">
            <h2 className="font-display text-lg font-bold text-white">{t.brand}</h2>
            <p className="text-sm text-teal-300 font-medium">{t.tagline}</p>
            <p className="text-sm text-slate-400 max-w-md leading-relaxed">
              {t.home.heroBody}
            </p>
            <p className="text-xs text-slate-400 pt-1">{t.locationLine}</p>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-white">
              {language === 'en' ? 'Recognition & Learning' : 'Utambuzi na Elimu'}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('recognition')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.nav.recognition}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('assessment')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.nav.assessment}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('courses')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.nav.courses}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('scholarships')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.nav.scholarships}
                </button>
              </li>
            </ul>
          </div>

          <div className="space-y-2.5">
            <h3 className="text-sm font-semibold text-white">
              {language === 'en' ? 'Community & Portals' : 'Jamii na Akaunti'}
            </h3>
            <ul className="space-y-2 text-sm">
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('about')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.nav.about}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate('mentorship')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {t.nav.mentorship}
                </button>
              </li>
              <li>
                <button
                  type="button"
                  onClick={() => onNavigate(user ? 'dashboard' : 'auth')}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  {user ? t.nav.dashboard : t.nav.auth}
                </button>
              </li>
              {isAdmin && (
                <li>
                  <button
                    type="button"
                    onClick={() => onNavigate('admin')}
                    className="text-teal-300 hover:text-white transition-colors cursor-pointer"
                  >
                    {t.nav.admin}
                  </button>
                </li>
              )}
            </ul>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-slate-400">
          <p>
            © {new Date().getFullYear()} {t.brand} · Kakuma, Turkana County, Kenya ·{' '}
            {language === 'en'
              ? 'Official verification rests solely with authorized institutions.'
              : 'Uthibitisho rasmi hutolewa na taasisi zilizoidhinishwa pekee.'}
          </p>

          <div className="inline-flex items-center gap-1 p-1 bg-slate-800 rounded-lg">
            <button
              type="button"
              onClick={() => setLanguage('en')}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                language === 'en'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              English
            </button>
            <button
              type="button"
              onClick={() => setLanguage('sw')}
              className={`px-3 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer ${
                language === 'sw'
                  ? 'bg-teal-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Kiswahili
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
}
