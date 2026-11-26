import { useState } from 'react';
import { ArrowRight, Lock, ShieldCheck, Users } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getCopy } from '../i18n/translations';
import type { PageId } from '../types';

interface AboutPageProps {
  onNavigate: (page: PageId) => void;
}

export function AboutPage({ onNavigate }: AboutPageProps) {
  const { language } = useAuth();
  const t = getCopy(language);
  const [imgFailed, setImgFailed] = useState(false);

  return (
    <div className="bg-slate-50 py-12">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-12">
        <div className="max-w-3xl space-y-3">
          <p className="text-xs font-medium text-teal-700">
            Kakuma, Turkana County, Kenya · SDG 4 Quality Education
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-bold text-slate-900 [text-wrap:balance]">
            {t.about.title}
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">{t.about.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="lg:col-span-6 p-6 sm:p-8 flex flex-col justify-center space-y-4">
            <h2 className="font-display text-2xl font-bold text-slate-900">
              {t.about.missionTitle}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {t.about.missionBody}
            </p>
            <div className="pt-2 flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => onNavigate('recognition')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
              >
                {t.home.primaryCta}
                <ArrowRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => onNavigate('mentorship')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                {t.nav.mentorship}
              </button>
            </div>
          </div>

          <div className="lg:col-span-6 min-h-[260px] bg-slate-100">
            {!imgFailed ? (
              <img
                src="/src/assets/images/about_community_workshop_1795690021211.jpg"
                alt="Academic advising and qualification verification workshop in Kakuma"
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full lg:h-full object-cover"
              />
            ) : (
              <div className="w-full h-full flex items-center justify-center p-8 text-slate-500">
                <Users className="w-10 h-10" />
              </div>
            )}
          </div>
        </div>

        <div className="space-y-6">
          <h2 className="font-display text-2xl font-bold text-slate-900">
            {t.about.principlesTitle}
          </h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {t.about.principles.map((item, idx) => (
              <div
                key={item.title}
                className="bg-white border border-slate-200 rounded-xl p-6 space-y-3"
              >
                <div className="text-teal-700">
                  {idx === 0 && <ShieldCheck className="w-6 h-6" />}
                  {idx === 1 && <Lock className="w-6 h-6" />}
                  {idx === 2 && <Users className="w-6 h-6" />}
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {item.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
