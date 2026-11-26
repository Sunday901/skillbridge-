import { useState } from 'react';
import { ArrowRight, BookOpen, Compass, FileCheck, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getCopy } from '../i18n/translations';
import { DEMO_COURSES, DEMO_SCHOLARSHIPS } from '../data/demoCatalog';
import type { PageId } from '../types';

interface HomePageProps {
  onNavigate: (page: PageId) => void;
}

export function HomePage({ onNavigate }: HomePageProps) {
  const { language, user } = useAuth();
  const t = getCopy(language);
  const [heroImgFailed, setHeroImgFailed] = useState(false);

  return (
    <div className="bg-slate-50">
      {/* Hero Section */}
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-12 items-stretch">
            <div className="lg:col-span-6 flex flex-col justify-center space-y-6">
              <p className="text-xs sm:text-sm font-medium text-teal-700">
                {t.home.eyebrow}
              </p>

              <h1 className="font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12] [text-wrap:balance]">
                {t.home.heroTitle}
              </h1>

              <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-xl">
                {t.home.heroBody}
              </p>

              <div className="flex flex-wrap items-center gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => onNavigate('recognition')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.home.primaryCta}
                  <ArrowRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => onNavigate('courses')}
                  className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-teal-800 bg-teal-50 border border-teal-200 hover:bg-teal-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {t.home.secondaryCta}
                </button>
              </div>

              <p className="text-xs text-slate-500 pt-1">
                {t.common.authorizedAuthorityNote}
              </p>
            </div>

            <div className="lg:col-span-6">
              <div className="relative h-full min-h-[280px] sm:min-h-[360px] rounded-xl overflow-hidden border border-slate-200 bg-gradient-to-br from-blue-900 via-teal-800 to-slate-900">
                {!heroImgFailed ? (
                  <img
                    src="/src/assets/images/hero_kakuma_learning_1795690021743.jpg"
                    alt="Learners collaborating at Kakuma community learning and vocational hub"
                    referrerPolicy="no-referrer"
                    onError={() => setHeroImgFailed(true)}
                    className="w-full h-full lg:h-full object-cover"
                  />
                ) : (
                  <div className="w-full h-full flex flex-col items-center justify-center p-8 text-center text-white">
                    <BookOpen className="w-10 h-10 text-teal-300 mb-3" />
                    <p className="font-display text-lg font-semibold">
                      SkillsBridge Kakuma Learning Hub
                    </p>
                  </div>
                )}
                <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-slate-950/85 via-slate-900/40 to-transparent p-5">
                  <p className="text-xs text-teal-200 font-medium">
                    Kakuma &amp; Kalobeyei · Turkana County
                  </p>
                  <p className="text-sm text-white font-medium mt-0.5">
                    {language === 'en'
                      ? 'Connecting displaced talent and host communities with verified educational pathways.'
                      : 'Kuunganisha vipaji vya wakimbizi na jamii mwenyeji na njia rasmi za elimu.'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 4-column KPI Strip in full-width row below Hero split */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mt-10 pt-8 border-t border-slate-200">
            {t.home.metrics.map((metric) => (
              <div
                key={metric.label}
                className="bg-slate-50 border border-slate-200 rounded-xl p-4"
              >
                <div className="font-display text-xl font-bold text-blue-800 tabular-nums">
                  {metric.value}
                </div>
                <div className="text-sm font-semibold text-slate-900 mt-1">
                  {metric.label}
                </div>
                <div className="text-xs text-slate-600 mt-0.5">{metric.detail}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Four Pathways Asymmetric Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="max-w-2xl mb-10">
          <h2 className="font-display text-2xl sm:text-3xl font-bold text-slate-900 [text-wrap:balance]">
            {t.home.pillarsTitle}
          </h2>
          <p className="text-sm sm:text-base text-slate-600 mt-2 leading-relaxed">
            {t.home.pillarsSubtitle}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {t.home.pillars.map((pillar, idx) => (
            <div
              key={pillar.num}
              className={`bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between ${
                idx === 0 ? 'md:row-span-1' : ''
              }`}
            >
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs font-medium text-teal-700">
                  <span className="font-mono tabular-nums">{pillar.num}</span>
                  <span aria-hidden="true">·</span>
                  <span>SDG 4 Pathway</span>
                </div>
                <h3 className="font-display text-xl font-bold text-slate-900">
                  {pillar.title}
                </h3>
                <p className="text-sm text-slate-600 leading-relaxed">{pillar.body}</p>
              </div>

              <div className="pt-5">
                <button
                  type="button"
                  onClick={() => onNavigate(pillar.page as PageId)}
                  className="inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-900 transition-colors cursor-pointer"
                >
                  {pillar.cta}
                  <ArrowRight className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Institutional Verification Separation Callout */}
      <section className="bg-blue-900 text-white border-y border-blue-800">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
          <div className="lg:col-span-8 space-y-3">
            <div className="inline-flex items-center gap-2 text-teal-300 text-sm font-medium">
              <ShieldCheck className="w-4 h-4" />
              <span>
                {language === 'en'
                  ? 'Institutional Verification Standard'
                  : 'Kiwango cha Uthibitisho wa Kitaasisi'}
              </span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold [text-wrap:balance]">
              {t.home.trustTitle}
            </h2>
            <p className="text-sm sm:text-base text-blue-100 leading-relaxed max-w-2xl">
              {t.home.trustBody}
            </p>
          </div>
          <div className="lg:col-span-4 flex lg:justify-end">
            <button
              type="button"
              onClick={() => onNavigate(user ? 'dashboard' : 'auth')}
              className="inline-flex items-center gap-2 px-5 py-3 text-sm font-semibold text-slate-900 bg-teal-300 hover:bg-teal-200 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileCheck className="w-4 h-4" />
              {t.home.trustCta}
            </button>
          </div>
        </div>
      </section>

      {/* Demonstration Opportunities Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <p className="text-xs font-medium text-slate-500">
              {t.common.demoLabel} · Kakuma &amp; Kalobeyei
            </p>
            <h2 className="font-display text-2xl font-bold text-slate-900 mt-1">
              {language === 'en'
                ? 'Featured Training & Scholarship Tracks'
                : 'Mafunzo na Fursa za Ufadhili'}
            </h2>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('scholarships')}
            className="inline-flex items-center gap-1.5 text-sm font-semibold text-teal-700 hover:text-teal-900 cursor-pointer"
          >
            <Compass className="w-4 h-4" />
            {language === 'en' ? 'View all opportunities' : 'Tazama fursa zote'}
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {DEMO_COURSES.slice(0, 2).map((course) => (
            <div
              key={course.id}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
            >
              <div className="space-y-2.5">
                <div className="text-xs text-slate-500 flex items-center gap-2">
                  <span>{t.common.demoLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {course.durationWeeks} {t.courses.weeksLabel}
                  </span>
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {language === 'sw' ? course.titleSw : course.title}
                </h3>
                <p className="text-xs text-teal-700 font-medium">{course.provider}</p>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {language === 'sw' ? course.descriptionSw : course.description}
                </p>
              </div>
              <div className="pt-4">
                <button
                  type="button"
                  onClick={() => onNavigate('courses')}
                  className="text-sm font-semibold text-blue-700 hover:text-blue-900 cursor-pointer"
                >
                  {t.courses.enrollBtn} →
                </button>
              </div>
            </div>
          ))}

          {DEMO_SCHOLARSHIPS.slice(0, 1).map((schol) => (
            <div
              key={schol.id}
              className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between"
            >
              <div className="space-y-2.5">
                <div className="text-xs text-slate-500 flex items-center gap-2">
                  <span>{t.common.demoLabel}</span>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono tabular-nums">
                    {t.scholarships.deadlineLabel}: {schol.deadlineDate}
                  </span>
                </div>
                <h3 className="font-display text-lg font-bold text-slate-900">
                  {language === 'sw' ? schol.titleSw : schol.title}
                </h3>
                <p className="text-xs text-teal-700 font-medium">{schol.sponsor}</p>
                <p className="text-sm text-slate-600 leading-relaxed">
                  {language === 'sw'
                    ? schol.eligibilitySummarySw
                    : schol.eligibilitySummary}
                </p>
              </div>
              <div className="pt-4">
                <button
                  type="button"
                  onClick={() => onNavigate('scholarships')}
                  className="text-sm font-semibold text-blue-700 hover:text-blue-900 cursor-pointer"
                >
                  {t.scholarships.applyBtn} →
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
