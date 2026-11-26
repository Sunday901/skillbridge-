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
import { Award, Calendar, CheckCircle2, Search } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DEMO_SCHOLARSHIPS } from '../data/demoCatalog';
import { getCopy } from '../i18n/translations';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { clampString } from '../lib/validation';
import {
  BLUEPRINT_LIMITS,
  type PageId,
  type Scholarship,
  type ScholarshipApplication,
  type StudyLevel,
} from '../types';

interface ScholarshipsPageProps {
  onNavigate: (page: PageId) => void;
}

export function ScholarshipsPage({ onNavigate }: ScholarshipsPageProps) {
  const { user, profile, language } = useAuth();
  const t = getCopy(language);

  const [dbScholarships, setDbScholarships] = useState<Scholarship[]>([]);
  const [myApps, setMyApps] = useState<ScholarshipApplication[]>([]);
  const [search, setSearch] = useState('');
  const [level, setLevel] = useState<'all' | StudyLevel>('all');
  const [selected, setSelected] = useState<Scholarship | null>(null);
  const [statement, setStatement] = useState('');
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'scholarships'),
      (snap) => {
        const rows = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<Scholarship, 'id'>),
        }));
        setDbScholarships(rows.filter((s) => s.active));
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'scholarships');
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user) {
      setMyApps([]);
      return;
    }
    const q = query(
      collection(db, 'scholarship_applications'),
      where('userId', '==', user.uid)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setMyApps(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ScholarshipApplication, 'id'>),
          }))
        );
      },
      (error) => {
        handleFirestoreError(
          error,
          OperationType.LIST,
          'scholarship_applications'
        );
      }
    );
    return () => unsub();
  }, [user]);

  const usingPreviewDemo = dbScholarships.length === 0;
  const catalog: Scholarship[] = usingPreviewDemo
    ? DEMO_SCHOLARSHIPS
    : dbScholarships;

  const filtered = catalog.filter((s) => {
    const matchesLevel = level === 'all' || s.studyLevel === level;
    const text = `${s.title} ${s.titleSw} ${s.sponsor} ${s.coverage}`.toLowerCase();
    const matchesSearch = !search.trim() || text.includes(search.toLowerCase());
    return matchesLevel && matchesSearch;
  });

  const appliedIds = new Set(myApps.map((a) => a.scholarshipId));

  const handleApply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selected) return;
    setErrorMsg('');
    setStatusMsg('');

    if (!user) {
      onNavigate('auth');
      return;
    }
    if (usingPreviewDemo) {
      setErrorMsg(
        language === 'en'
          ? 'Demonstration scholarships have not yet been published to Firestore by an administrator.'
          : 'Orodha ya ufadhili wa mfano bado haijachapishwa na msimamizi.'
      );
      return;
    }
    const statementClean = clampString(
      statement,
      BLUEPRINT_LIMITS.STATEMENT_MAX
    );
    if (statementClean.length < BLUEPRINT_LIMITS.STATEMENT_MIN) {
      setErrorMsg(
        language === 'en'
          ? 'Please write at least 10 characters explaining your study goals.'
          : 'Tafadhali andika angalau herufi 10 kuhusu malengo yako.'
      );
      return;
    }

    setSubmitting(true);
    const appId = `sa_${user.uid}_${selected.id}`.slice(0, 120);
    try {
      await setDoc(doc(db, 'scholarship_applications', appId), {
        userId: user.uid,
        scholarshipId: selected.id,
        scholarshipTitle: clampString(selected.title, BLUEPRINT_LIMITS.TITLE_MAX),
        applicantName: clampString(
          profile?.displayName || user.displayName || 'Learner',
          BLUEPRINT_LIMITS.DISPLAY_NAME_MAX
        ),
        statement: statementClean,
        status: 'submitted',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setStatusMsg(
        language === 'en'
          ? `Scholarship application tracked for ${selected.title}.`
          : `Ombi la ufadhili limehifadhiwa kwa ${selected.titleSw}.`
      );
      setSelected(null);
      setStatement('');
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.CREATE,
        `scholarship_applications/${appId}`
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-slate-50 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="max-w-3xl space-y-2">
          <h1 className="font-display text-3xl font-bold text-slate-900">
            {t.scholarships.title}
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            {t.scholarships.subtitle}
          </p>
        </div>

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
              ['all', 'tvet', 'undergraduate', 'postgraduate', 'fellowship'] as const
            ).map((lvl) => (
              <button
                key={lvl}
                type="button"
                onClick={() => setLevel(lvl)}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  level === lvl
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t.scholarships.levels[lvl]}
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

        {catalog.some((s) => s.isDemoData) && (
          <p className="text-xs text-slate-600">{t.common.demoBanner}</p>
        )}

        {filtered.length === 0 ? (
          <p className="text-sm text-slate-600 bg-white border border-slate-200 rounded-xl p-8 text-center">
            {t.common.noResults}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((item) => {
              const applied = appliedIds.has(item.id);
              return (
                <div
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4"
                >
                  <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span>{t.scholarships.levels[item.studyLevel]}</span>
                      {item.isDemoData && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="text-amber-700 font-medium">
                            {t.common.demoLabel}
                          </span>
                        </>
                      )}
                    </div>

                    <h2 className="font-display text-lg font-bold text-slate-900">
                      {language === 'sw' ? item.titleSw : item.title}
                    </h2>

                    <p className="text-xs font-medium text-teal-700">
                      {item.sponsor}
                    </p>

                    <p className="text-sm text-slate-600 leading-relaxed">
                      {language === 'sw'
                        ? item.eligibilitySummarySw
                        : item.eligibilitySummary}
                    </p>
                  </div>

                  <div className="pt-4 border-t border-slate-100 space-y-3">
                    <div className="space-y-1 text-xs text-slate-600">
                      <div className="flex items-center gap-1.5">
                        <Award className="w-3.5 h-3.5 text-teal-700" />
                        <span>
                          {t.scholarships.coverageLabel}: {item.coverage}
                        </span>
                      </div>
                      <div className="flex items-center gap-1.5 font-mono tabular-nums">
                        <Calendar className="w-3.5 h-3.5 text-slate-400" />
                        <span>
                          {t.scholarships.deadlineLabel}: {item.deadlineDate}
                        </span>
                      </div>
                    </div>

                    {applied ? (
                      <div className="w-full py-2 px-4 text-center text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded-lg">
                        {t.scholarships.appliedBadge}
                      </div>
                    ) : (
                      <button
                        type="button"
                        onClick={() => {
                          setErrorMsg('');
                          if (!user) {
                            onNavigate('auth');
                          } else {
                            setSelected(item);
                          }
                        }}
                        className="w-full py-2 px-4 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
                      >
                        {t.scholarships.applyBtn}
                      </button>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {selected && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleApply}
            className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4"
          >
            <h2 className="font-display text-xl font-bold text-slate-900">
              {t.scholarships.modalTitle}
            </h2>
            <p className="text-sm font-medium text-teal-700">
              {language === 'sw' ? selected.titleSw : selected.title}
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {t.scholarships.statementLabel} *
              </label>
              <textarea
                rows={4}
                required
                maxLength={BLUEPRINT_LIMITS.STATEMENT_MAX}
                value={statement}
                onChange={(e) => setStatement(e.target.value)}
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
                onClick={() => setSelected(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
              >
                {t.scholarships.confirmApply}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
