import React, { useEffect, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { BookOpen, CheckCircle2, MapPin, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DEMO_COURSES } from '../data/demoCatalog';
import { getCopy } from '../i18n/translations';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { clampString } from '../lib/validation';
import {
  BLUEPRINT_LIMITS,
  type Course,
  type CourseCategory,
  type Enrollment,
  type PageId,
} from '../types';

interface CoursesPageProps {
  onNavigate: (page: PageId) => void;
}

export function CoursesPage({ onNavigate }: CoursesPageProps) {
  const { user, profile, language } = useAuth();
  const t = getCopy(language);

  const [dbCourses, setDbCourses] = useState<Course[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [search, setSearch] = useState('');
  const [category, setCategory] = useState<'all' | CourseCategory>('all');
  const [selectedCourse, setSelectedCourse] = useState<Course | null>(null);
  const [motivation, setMotivation] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [img1Failed, setImg1Failed] = useState(false);
  const [img2Failed, setImg2Failed] = useState(false);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'courses'),
      (snap) => {
        const rows = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Course, 'id'>),
        }));
        setDbCourses(rows.filter((c) => c.active));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'courses');
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user) {
      setEnrollments([]);
      return;
    }
    const q = query(
      collection(db, 'enrollments'),
      where('userId', '==', user.uid)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setEnrollments(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Enrollment, 'id'>),
          }))
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'enrollments');
      }
    );
    return () => unsub();
  }, [user]);

  const usingPreviewDemo = dbCourses.length === 0;
  const catalog: Course[] = usingPreviewDemo ? DEMO_COURSES : dbCourses;

  const filtered = catalog.filter((c) => {
    const matchesCat = category === 'all' || c.category === category;
    const text = `${c.title} ${c.titleSw} ${c.provider} ${c.location}`.toLowerCase();
    const matchesSearch = !search.trim() || text.includes(search.toLowerCase());
    return matchesCat && matchesSearch;
  });

  const enrolledIds = new Set(
    enrollments.filter((e) => e.status !== 'withdrawn').map((e) => e.courseId)
  );

  const handleEnroll = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedCourse) return;
    setErrorMsg('');
    setStatusMsg('');

    if (!user) {
      onNavigate('auth');
      return;
    }

    if (usingPreviewDemo) {
      setErrorMsg(
        language === 'en'
          ? 'Demonstration catalog has not yet been published to Firestore by an administrator. Ask an administrator to publish courses in Admin Console.'
          : 'Orodha ya mfano bado haijachapishwa na msimamizi kwenye mfumo.'
      );
      return;
    }

    setSubmitting(true);
    const enrollId = `enr_${user.uid}_${selectedCourse.id}`.slice(0, 120);
    try {
      await setDoc(doc(db, 'enrollments', enrollId), {
        userId: user.uid,
        courseId: selectedCourse.id,
        courseTitle: clampString(selectedCourse.title, BLUEPRINT_LIMITS.TITLE_MAX),
        applicantName: clampString(
          profile?.displayName || user.displayName || 'Learner',
          BLUEPRINT_LIMITS.DISPLAY_NAME_MAX
        ),
        motivation: clampString(motivation, BLUEPRINT_LIMITS.MOTIVATION_MAX),
        status: 'enrolled',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setStatusMsg(
        language === 'en'
          ? `Successfully enrolled in ${selectedCourse.title}.`
          : `Umejisajili kikamilifu katika ${selectedCourse.titleSw}.`
      );
      setSelectedCourse(null);
      setMotivation('');
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `enrollments/${enrollId}`);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-slate-50 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="max-w-3xl space-y-2">
          <h1 className="font-display text-3xl font-bold text-slate-900">
            {t.courses.title}
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            {t.courses.subtitle}
          </p>
        </div>

        {/* Visual Track Spotlights */}
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 sm:grid-cols-12 items-stretch">
            <div className="sm:col-span-5 bg-slate-100 min-h-[160px]">
              {!img1Failed ? (
                <img
                  src="/src/assets/images/course_digital_skills_1795690022578.jpg"
                  alt="Digital skills and coding lab in Kakuma"
                  referrerPolicy="no-referrer"
                  onError={() => setImg1Failed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <BookOpen className="w-8 h-8 text-teal-700" />
                </div>
              )}
            </div>
            <div className="sm:col-span-7 p-5 flex flex-col justify-center space-y-1.5">
              <span className="text-xs font-medium text-teal-700">
                {t.courses.categories.digital_tech}
              </span>
              <h2 className="font-display text-lg font-bold text-slate-900">
                {language === 'en'
                  ? 'Digital & Remote Work Labs'
                  : 'Maabara ya Teknolojia na Kazi za Kidijitali'}
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                {language === 'en'
                  ? 'Offline-compatible software engineering and workplace readiness kits.'
                  : 'Mafunzo ya programu na ujuzi wa ofisi yanayofanya kazi hata bila intaneti ya kudumu.'}
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden grid grid-cols-1 sm:grid-cols-12 items-stretch">
            <div className="sm:col-span-5 bg-slate-100 min-h-[160px]">
              {!img2Failed ? (
                <img
                  src="/src/assets/images/course_solar_engineering_1795690022816.jpg"
                  alt="Solar PV installation training in Turkana County"
                  referrerPolicy="no-referrer"
                  onError={() => setImg2Failed(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <div className="w-full h-full flex items-center justify-center">
                  <BookOpen className="w-8 h-8 text-blue-700" />
                </div>
              )}
            </div>
            <div className="sm:col-span-7 p-5 flex flex-col justify-center space-y-1.5">
              <span className="text-xs font-medium text-blue-700">
                {t.courses.categories.solar_energy}
              </span>
              <h2 className="font-display text-lg font-bold text-slate-900">
                {language === 'en'
                  ? 'Clean Energy & TVET Trades'
                  : 'Nishati ya Jua na Mafunzo ya Ufundi'}
              </h2>
              <p className="text-xs text-slate-600 leading-relaxed">
                {language === 'en'
                  ? 'Hands-on solar PV installation, microgrid upkeep, and electrical safety.'
                  : 'Ufundi wa vitendo wa nishati ya jua na matengenezo ya mifumo ya umeme.'}
              </p>
            </div>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={t.common.searchPlaceholder}
              className="w-full pl-9 pr-3.5 py-2 text-sm border border-slate-300 rounded-lg"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg">
            {(
              [
                'all',
                'digital_tech',
                'solar_energy',
                'healthcare',
                'teacher_training',
                'business_trades',
              ] as const
            ).map((cat) => (
              <button
                key={cat}
                type="button"
                onClick={() => setCategory(cat)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  category === cat
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.courses.categories[cat]}
              </button>
            ))}
          </div>
        </div>

        {statusMsg && (
          <div className="flex items-center gap-2 text-sm text-teal-900 bg-teal-50 border border-teal-200 rounded-lg p-4">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        {catalog.some((c) => c.isDemoData) && (
          <p className="text-xs text-slate-600">{t.common.demoBanner}</p>
        )}

        {filtered.length === 0 ? (
          <p className="text-sm text-slate-600 bg-white border border-slate-200 rounded-xl p-8 text-center">
            {t.common.noResults}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((course) => {
              const isEnrolled = enrolledIds.has(course.id);
              return (
                <div
                  key={course.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span>{t.courses.categories[course.category]}</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono tabular-nums">
                        {course.durationWeeks} {t.courses.weeksLabel}
                      </span>
                      {course.isDemoData && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-700 font-medium">
                            {t.common.demoLabel}
                          </span>
                        </>
                      )}
                    </div>

                    <h3 className="font-display text-lg font-bold text-slate-900">
                      {language === 'sw' ? course.titleSw : course.title}
                    </h3>

                    <p className="text-xs font-medium text-teal-700">
                      {course.provider}
                    </p>

                    <p className="text-sm text-slate-600 leading-relaxed">
                      {language === 'sw'
                        ? course.descriptionSw
                        : course.description}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 space-y-3">
                    <div className="flex items-center justify-between text-xs text-slate-600">
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" />
                        {course.location}
                      </span>
                      <span className="font-mono tabular-nums">
                        {course.seatsAvailable} {t.courses.seatsLabel}
                      </span>
                    </div>

                    {isEnrolled ? (
                      <div className="w-full py-2 px-4 text-center text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded-lg">
                        {t.courses.enrolledBadge}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setErrorMsg('');
                          if (!user) {
                            onNavigate('auth');
                          } else {
                            setSelectedCourse(course);
                          }
                        }}
                        className="w-full py-2 px-4 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
                      >
                        {t.courses.enrollBtn}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Enroll Modal */}
      {selectedCourse && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleEnroll}
            className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4"
          >
            <h2 className="font-display text-xl font-bold text-slate-900">
              {t.courses.modalTitle}
            </h2>
            <p className="text-sm font-medium text-teal-700">
              {language === 'sw' ? selectedCourse.titleSw : selectedCourse.title}
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {t.courses.motivationLabel}
              </label>
              <textarea
                rows={3}
                maxLength={BLUEPRINT_LIMITS.MOTIVATION_MAX}
                value={motivation}
                onChange={(e) => setMotivation(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            {errorMsg && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                {errorMsg}
              </p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSelectedCourse(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
              >
                {t.courses.confirmEnroll}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
