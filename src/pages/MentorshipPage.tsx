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
import { CheckCircle2, MessageSquare, Search, UserCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { DEMO_MENTORS } from '../data/demoCatalog';
import { getCopy } from '../i18n/translations';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { clampString } from '../lib/validation';
import {
  BLUEPRINT_LIMITS,
  type Language,
  type Mentor,
  type MentorshipRequest,
  type PageId,
} from '../types';

interface MentorshipPageProps {
  onNavigate: (page: PageId) => void;
}

export function MentorshipPage({ onNavigate }: MentorshipPageProps) {
  const { user, profile, language } = useAuth();
  const t = getCopy(language);

  const [dbMentors, setDbMentors] = useState<Mentor[]>([]);
  const [myRequests, setMyRequests] = useState<MentorshipRequest[]>([]);
  const [search, setSearch] = useState('');
  const [selectedMentor, setSelectedMentor] = useState<Mentor | null>(null);
  const [goal, setGoal] = useState('');
  const [prefLang, setPrefLang] = useState<Language>(language);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [portraitFailed, setPortraitFailed] = useState(false);

  useEffect(() => {
    const unsub = onSnapshot(
      collection(db, 'mentors'),
      (snap) => {
        setDbMentors(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Mentor, 'id'>),
          }))
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'mentors');
      }
    );
    return () => unsub();
  }, []);

  useEffect(() => {
    if (!user) {
      setMyRequests([]);
      return;
    }
    const q = query(
      collection(db, 'mentorship_requests'),
      where('userId', '==', user.uid)
    );
    const unsub = onSnapshot(
      q,
      (snap) => {
        setMyRequests(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<MentorshipRequest, 'id'>),
          }))
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.LIST, 'mentorship_requests');
      }
    );
    return () => unsub();
  }, [user]);

  const usingPreviewDemo = dbMentors.length === 0;
  const catalog: Mentor[] = usingPreviewDemo ? DEMO_MENTORS : dbMentors;

  const filtered = catalog.filter((m) => {
    const text = `${m.fullName} ${m.roleTitle} ${m.organization} ${m.expertiseAreas.join(' ')} ${m.languages.join(' ')}`.toLowerCase();
    return !search.trim() || text.includes(search.toLowerCase());
  });

  const requestedMentorIds = new Set(myRequests.map((r) => r.mentorId));

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedMentor) return;
    setErrorMsg('');
    setStatusMsg('');

    if (!user) {
      onNavigate('auth');
      return;
    }
    if (usingPreviewDemo) {
      setErrorMsg(
        language === 'en'
          ? 'Demonstration mentors have not yet been published to Firestore by an administrator.'
          : 'Orodha ya washauri wa mfano bado haijachapishwa na msimamizi.'
      );
      return;
    }
    const goalClean = clampString(goal, BLUEPRINT_LIMITS.GOAL_MAX);
    if (goalClean.length < BLUEPRINT_LIMITS.GOAL_MIN) {
      setErrorMsg(
        language === 'en'
          ? 'Please share at least 10 characters about your mentorship goal.'
          : 'Tafadhali andika angalau herufi 10 kuhusu lengo lako la ushauri.'
      );
      return;
    }

    setSubmitting(true);
    const reqId = `mr_${user.uid}_${selectedMentor.id}`.slice(0, 120);
    try {
      await setDoc(doc(db, 'mentorship_requests', reqId), {
        userId: user.uid,
        mentorId: selectedMentor.id,
        mentorName: clampString(
          selectedMentor.fullName,
          BLUEPRINT_LIMITS.DISPLAY_NAME_MAX
        ),
        learnerName: clampString(
          profile?.displayName || user.displayName || 'Learner',
          BLUEPRINT_LIMITS.DISPLAY_NAME_MAX
        ),
        goal: goalClean,
        preferredLanguage: prefLang,
        status: 'requested',
        mentorReply: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setStatusMsg(
        language === 'en'
          ? `Mentorship request sent to ${selectedMentor.fullName}.`
          : `Ombi la ushauri limetumwa kwa ${selectedMentor.fullName}.`
      );
      setSelectedMentor(null);
      setGoal('');
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.CREATE,
        `mentorship_requests/${reqId}`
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
            {t.mentorship.title}
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            {t.mentorship.subtitle}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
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
          <span className="text-xs text-slate-500 font-mono tabular-nums">
            {filtered.length}{' '}
            {language === 'en' ? 'mentors listed' : 'washauri'}
          </span>
        </div>

        {statusMsg && (
          <div className="flex items-center gap-2 text-sm text-teal-900 bg-teal-50 border border-teal-200 rounded-lg p-4">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{statusMsg}</span>
          </div>
        )}

        {catalog.some((m) => m.isDemoData) && (
          <p className="text-xs text-slate-600">{t.common.demoBanner}</p>
        )}

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((mentor, idx) => {
            const requested = requestedMentorIds.has(mentor.id);
            const showGeneratedPortrait =
              idx === 0 || mentor.id === 'demo_mentor_amina';
            return (
              <div
                key={mentor.id}
                className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center gap-3.5">
                    {showGeneratedPortrait && !portraitFailed ? (
                      <img
                        src="/src/assets/images/mentor_portrait_amina_1795690022818.jpg"
                        alt={mentor.fullName}
                        referrerPolicy="no-referrer"
                        onError={() => setPortraitFailed(true)}
                        className="w-14 h-14 rounded-full object-cover border border-slate-200 shrink-0"
                      />
                    ) : (
                      <div className="w-14 h-14 rounded-full bg-blue-50 border border-blue-200 flex items-center justify-center font-display font-bold text-blue-800 shrink-0">
                        {mentor.fullName
                          .split(' ')
                          .map((p) => p[0])
                          .slice(0, 2)
                          .join('')}
                      </div>
                    )}
                    <div>
                      <h2 className="font-display text-lg font-bold text-slate-900">
                        {mentor.fullName}
                      </h2>
                      <p className="text-xs font-medium text-teal-700">
                        {language === 'sw' ? mentor.roleTitleSw : mentor.roleTitle}
                      </p>
                    </div>
                  </div>

                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                    <span>{mentor.organization}</span>
                    {mentor.isDemoData && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-amber-700 font-medium">
                          {t.common.demoLabel}
                        </span>
                      </>
                    )}
                  </div>

                  <p className="text-sm text-slate-600 leading-relaxed">
                    {language === 'sw' ? mentor.bioSw : mentor.bio}
                  </p>

                  <div className="text-xs text-slate-600 space-y-1 pt-1">
                    <div>
                      <span className="font-semibold text-slate-700">
                        {language === 'en' ? 'Focus:' : 'Maeneo:'}
                      </span>{' '}
                      {mentor.expertiseAreas.join(' · ')}
                    </div>
                    <div>
                      <span className="font-semibold text-slate-700">
                        {language === 'en' ? 'Languages:' : 'Lugha:'}
                      </span>{' '}
                      {mentor.languages.join(' · ')}
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="inline-flex items-center gap-1 text-slate-600">
                      <UserCheck className="w-3.5 h-3.5 text-teal-700" />
                      {t.mentorship.availability[mentor.availability]}
                    </span>
                  </div>

                  {requested ? (
                    <div className="w-full py-2 px-4 text-center text-xs font-semibold text-teal-800 bg-teal-50 border border-teal-200 rounded-lg">
                      {t.mentorship.requestedBadge}
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setErrorMsg('');
                        setPrefLang(language);
                        if (!user) {
                          onNavigate('auth');
                        } else {
                          setSelectedMentor(mentor);
                        }
                      }}
                      className="w-full py-2 px-4 inline-flex items-center justify-center gap-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
                    >
                      <MessageSquare className="w-4 h-4" />
                      {t.mentorship.connectBtn}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {selectedMentor && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <form
            onSubmit={handleRequest}
            className="bg-white border border-slate-200 rounded-xl max-w-lg w-full p-6 space-y-4"
          >
            <h2 className="font-display text-xl font-bold text-slate-900">
              {t.mentorship.modalTitle}
            </h2>
            <p className="text-sm font-medium text-teal-700">
              {selectedMentor.fullName} · {selectedMentor.organization}
            </p>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {t.mentorship.goalLabel} *
              </label>
              <textarea
                rows={4}
                required
                maxLength={BLUEPRINT_LIMITS.GOAL_MAX}
                value={goal}
                onChange={(e) => setGoal(e.target.value)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {t.mentorship.prefLangLabel}
              </label>
              <select
                value={prefLang}
                onChange={(e) => setPrefLang(e.target.value as Language)}
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
              >
                <option value="en">English</option>
                <option value="sw">Kiswahili</option>
              </select>
            </div>

            {errorMsg && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                {errorMsg}
              </p>
            )}

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setSelectedMentor(null)}
                className="px-4 py-2 text-sm font-medium text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                {t.common.cancel}
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
              >
                {t.mentorship.confirmRequest}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
