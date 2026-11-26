import React, { useEffect, useState } from 'react';
import {
  collection,
  deleteDoc,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
} from 'firebase/firestore';
import { AlertCircle, CheckCircle2, ClipboardCheck, ShieldCheck, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getCopy } from '../i18n/translations';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { clampString, formatDateDisplay } from '../lib/validation';
import {
  BLUEPRINT_LIMITS,
  type PageId,
  type SelfRatedLevel,
  type SkillsAssessment,
} from '../types';

interface SkillsAssessmentPageProps {
  onNavigate: (page: PageId) => void;
}

export function SkillsAssessmentPage({ onNavigate }: SkillsAssessmentPageProps) {
  const { user, profile, language } = useAuth();
  const t = getCopy(language);

  const [assessments, setAssessments] = useState<SkillsAssessment[]>([]);
  const [loading, setLoading] = useState(false);

  const [primaryTrade, setPrimaryTrade] = useState('');
  const [yearsExperience, setYearsExperience] = useState('2');
  const [selfRatedLevel, setSelfRatedLevel] =
    useState<SelfRatedLevel>('intermediate');
  const [languagesInput, setLanguagesInput] = useState('English, Kiswahili');
  const [coreSkillsInput, setCoreSkillsInput] = useState('');
  const [workHistorySummary, setWorkHistorySummary] = useState('');
  const [practicalEvidenceUrl, setPracticalEvidenceUrl] = useState('');
  const [rubricAnswers, setRubricAnswers] = useState<number[]>([3, 3, 3, 3, 3]);

  const [errorMsg, setErrorMsg] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!user) {
      setAssessments([]);
      return;
    }

    setLoading(true);
    const q = query(
      collection(db, 'skills_assessments'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        setAssessments(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<SkillsAssessment, 'id'>),
          }))
        );
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'skills_assessments');
      }
    );

    return () => unsub();
  }, [user]);

  const computedScore = Math.round(
    (rubricAnswers.reduce((sum, val) => sum + val, 0) /
      (rubricAnswers.length * 5)) *
      100
  );

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setSuccessMsg('');

    if (!user) {
      setErrorMsg(t.common.signInRequired);
      return;
    }

    const tradeClean = clampString(primaryTrade, BLUEPRINT_LIMITS.TRADE_MAX);
    const summaryClean = clampString(
      workHistorySummary,
      BLUEPRINT_LIMITS.WORK_SUMMARY_MAX
    );
    const parsedYears = Math.max(
      0,
      Math.min(60, Math.round(Number(yearsExperience) || 0))
    );
    const langs = languagesInput
      .split(',')
      .map((s) => clampString(s, 80))
      .filter(Boolean)
      .slice(0, 8);
    const skills = coreSkillsInput
      .split(',')
      .map((s) => clampString(s, 80))
      .filter(Boolean)
      .slice(0, 15);

    if (tradeClean.length < BLUEPRINT_LIMITS.TRADE_MIN) {
      setErrorMsg(
        language === 'en'
          ? 'Please enter your primary trade or profession.'
          : 'Tafadhali weka taaluma au ufundi wako mkuu.'
      );
      return;
    }
    if (langs.length === 0 || skills.length === 0) {
      setErrorMsg(
        language === 'en'
          ? 'Please enter at least one working language and one core skill.'
          : 'Tafadhali weka angalau lugha moja na ujuzi mmoja.'
      );
      return;
    }
    if (summaryClean.length < BLUEPRINT_LIMITS.WORK_SUMMARY_MIN) {
      setErrorMsg(
        language === 'en'
          ? 'Please describe your practical work experience (at least 10 characters).'
          : 'Tafadhali elezea uzoefu wako wa kazi (angalau herufi 10).'
      );
      return;
    }

    setSubmitting(true);
    const assessmentId = `sa_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;

    try {
      await setDoc(doc(db, 'skills_assessments', assessmentId), {
        userId: user.uid,
        applicantName: clampString(
          profile?.displayName || user.displayName || 'Learner',
          BLUEPRINT_LIMITS.DISPLAY_NAME_MAX
        ),
        primaryTrade: tradeClean,
        yearsExperience: parsedYears,
        languagesSpoken: langs,
        coreSkills: skills,
        workHistorySummary: summaryClean,
        practicalEvidenceUrl: clampString(
          practicalEvidenceUrl,
          BLUEPRINT_LIMITS.URL_MAX
        ),
        selfRatedLevel,
        assessmentScore: computedScore,
        rubricAnswers: rubricAnswers.map((v) => Math.round(v)),
        verificationStage: 'self_assessed',
        isOfficiallyVerified: false,
        authorizedInstitution: '',
        reviewerNotes: '',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });

      setPrimaryTrade('');
      setCoreSkillsInput('');
      setWorkHistorySummary('');
      setPracticalEvidenceUrl('');
      setSuccessMsg(
        language === 'en'
          ? 'Skills assessment saved as Self-Assessed (pending institutional verification).'
          : 'Tathmini ya ujuzi imehifadhiwa kama Kujitathmini (inasubiri uthibitisho wa taasisi).'
      );
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.CREATE,
        `skills_assessments/${assessmentId}`
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (item: SkillsAssessment) => {
    if (item.verificationStage !== 'self_assessed') return;
    try {
      await deleteDoc(doc(db, 'skills_assessments', item.id));
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.DELETE,
        `skills_assessments/${item.id}`
      );
    }
  };

  return (
    <div className="bg-slate-50 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="max-w-3xl space-y-2">
          <h1 className="font-display text-3xl font-bold text-slate-900">
            {t.assessment.title}
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            {t.assessment.subtitle}
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-start gap-3">
          <ClipboardCheck className="w-5 h-5 text-blue-700 shrink-0 mt-0.5" />
          <p className="text-sm text-slate-700 leading-relaxed">
            {t.assessment.notice}
          </p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <h2 className="font-display text-xl font-bold text-slate-900">
              {t.assessment.formTitle}
            </h2>

            {!user ? (
              <div className="bg-slate-50 border border-slate-200 rounded-lg p-5 space-y-3">
                <p className="text-sm text-slate-700">{t.common.signInRequired}</p>
                <button
                  type="button"
                  onClick={() => onNavigate('auth')}
                  className="px-4 py-2 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
                >
                  {t.common.goToSignIn}
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} className="space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {t.assessment.fields.primaryTrade} *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={BLUEPRINT_LIMITS.TRADE_MAX}
                      value={primaryTrade}
                      onChange={(e) => setPrimaryTrade(e.target.value)}
                      placeholder="e.g., Solar PV Technician, Primary Teacher"
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {t.assessment.fields.yearsExperience} *
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={60}
                      required
                      value={yearsExperience}
                      onChange={(e) => setYearsExperience(e.target.value)}
                      className="w-full px-3.5 py-2 text-sm font-mono tabular-nums border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {t.assessment.fields.selfRatedLevel}
                    </label>
                    <select
                      value={selfRatedLevel}
                      onChange={(e) =>
                        setSelfRatedLevel(e.target.value as SelfRatedLevel)
                      }
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                    >
                      {Object.entries(t.assessment.levels).map(([key, label]) => (
                        <option key={key} value={key}>
                          {label}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {t.assessment.fields.languagesSpoken} *
                    </label>
                    <input
                      type="text"
                      required
                      value={languagesInput}
                      onChange={(e) => setLanguagesInput(e.target.value)}
                      placeholder="English, Kiswahili, Arabic"
                      className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {t.assessment.fields.coreSkills} *
                  </label>
                  <input
                    type="text"
                    required
                    value={coreSkillsInput}
                    onChange={(e) => setCoreSkillsInput(e.target.value)}
                    placeholder="e.g., Inverter wiring, Battery sizing, Safety inspection"
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {t.assessment.fields.workHistorySummary} *
                  </label>
                  <textarea
                    rows={4}
                    required
                    maxLength={BLUEPRINT_LIMITS.WORK_SUMMARY_MAX}
                    value={workHistorySummary}
                    onChange={(e) => setWorkHistorySummary(e.target.value)}
                    placeholder={
                      language === 'en'
                        ? 'Summarize roles, community projects, workshops, or employers...'
                        : 'Eleza miradi, majukumu ya kazi, au warsha ulizoshiriki...'
                    }
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {t.assessment.fields.practicalEvidenceUrl}
                  </label>
                  <input
                    type="url"
                    maxLength={BLUEPRINT_LIMITS.URL_MAX}
                    value={practicalEvidenceUrl}
                    onChange={(e) => setPracticalEvidenceUrl(e.target.value)}
                    placeholder="https://..."
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>

                {/* Competency Rubric */}
                <div className="pt-3 border-t border-slate-200 space-y-4">
                  <div className="flex items-center justify-between">
                    <h3 className="font-display text-base font-bold text-slate-900">
                      {t.assessment.rubricTitle}
                    </h3>
                    <span className="text-sm font-mono tabular-nums font-semibold text-teal-700">
                      {t.assessment.scoreLabel}: {computedScore}/100
                    </span>
                  </div>

                  <div className="space-y-4">
                    {t.assessment.rubricQuestions.map((question, qIdx) => (
                      <div
                        key={qIdx}
                        className="bg-slate-50 border border-slate-200 rounded-lg p-3.5 space-y-2.5"
                      >
                        <p className="text-xs sm:text-sm font-medium text-slate-800">
                          {qIdx + 1}. {question}
                        </p>
                        <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                          {t.assessment.rubricScale.map((scaleLabel, sIdx) => {
                            const scoreVal = sIdx + 1;
                            const selected = rubricAnswers[qIdx] === scoreVal;
                            return (
                              <button
                                key={scaleLabel}
                                type="button"
                                onClick={() =>
                                  setRubricAnswers((prev) =>
                                    prev.map((v, i) => (i === qIdx ? scoreVal : v))
                                  )
                                }
                                className={`px-2 py-1.5 text-xs rounded-md border transition-colors cursor-pointer ${
                                  selected
                                    ? 'bg-blue-700 text-white border-blue-700 font-semibold'
                                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-100'
                                }`}
                              >
                                {scaleLabel}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {errorMsg && (
                  <div className="flex items-start gap-2 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg p-3">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{errorMsg}</span>
                  </div>
                )}

                {successMsg && (
                  <div className="flex items-start gap-2 text-xs text-teal-900 bg-teal-50 border border-teal-200 rounded-lg p-3">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{successMsg}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                >
                  {t.assessment.submitBtn}
                </button>
              </form>
            )}
          </div>

          {/* Saved Assessments */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-xl font-bold text-slate-900">
                {t.assessment.historyTitle}
              </h2>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {assessments.length}
              </span>
            </div>

            {loading && <p className="text-sm text-slate-500">{t.common.loading}</p>}

            {!loading && assessments.length === 0 && (
              <p className="text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-4">
                {language === 'en'
                  ? 'No saved skills assessments yet.'
                  : 'Bado hujakamilisha tathmini ya ujuzi.'}
              </p>
            )}

            <div className="space-y-3">
              {assessments.map((item) => (
                <div
                  key={item.id}
                  className={`border rounded-lg p-4 space-y-2 ${
                    item.isOfficiallyVerified
                      ? 'border-teal-200 bg-teal-50/50'
                      : 'border-slate-200 bg-slate-50'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="font-semibold text-slate-900">
                        {item.primaryTrade}
                      </h3>
                      <p className="text-xs text-slate-600 font-mono tabular-nums">
                        {item.yearsExperience} yrs · {t.assessment.scoreLabel}:{' '}
                        {item.assessmentScore}/100 · {formatDateDisplay(item.createdAt)}
                      </p>
                    </div>
                    {item.isOfficiallyVerified ? (
                      <span className="inline-flex items-center gap-1 text-xs font-semibold text-teal-800">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        {t.common.officiallyVerified}
                      </span>
                    ) : (
                      <span className="text-xs font-medium text-amber-800">
                        {t.common.selfSubmitted}
                      </span>
                    )}
                  </div>

                  <p className="text-xs text-slate-700">{item.coreSkills.join(' · ')}</p>

                  {item.authorizedInstitution && (
                    <p className="text-xs text-teal-900">
                      {t.recognition.verifiedBy}:{' '}
                      <strong>{item.authorizedInstitution}</strong>
                    </p>
                  )}

                  {item.verificationStage === 'self_assessed' && (
                    <div className="pt-1 flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleDelete(item)}
                        className="inline-flex items-center gap-1 text-xs text-red-700 hover:underline cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
