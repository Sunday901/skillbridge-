import { useEffect, useState } from 'react';
import {
  collection,
  doc,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  Award,
  BookOpen,
  FileBadge,
  FileText,
  MessageSquare,
  ShieldCheck,
  UserCheck,
} from 'lucide-react';
import { PassportModal } from '../components/PassportModal';
import { useAuth } from '../context/AuthContext';
import { getCopy } from '../i18n/translations';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { formatDateDisplay } from '../lib/validation';
import type {
  Enrollment,
  MentorshipRequest,
  PageId,
  QualificationApplication,
  ScholarshipApplication,
  SkillsAssessment,
} from '../types';

interface UserDashboardPageProps {
  onNavigate: (page: PageId) => void;
}

type DashTab =
  | 'overview'
  | 'assessments'
  | 'courses'
  | 'scholarships'
  | 'mentorship'
  | 'profile';

export function UserDashboardPage({ onNavigate }: UserDashboardPageProps) {
  const { user, profile, privateInfo, isAdmin, language } = useAuth();
  const t = getCopy(language);

  const [tab, setTab] = useState<DashTab>('overview');
  const [applications, setApplications] = useState<QualificationApplication[]>(
    []
  );
  const [assessments, setAssessments] = useState<SkillsAssessment[]>([]);
  const [enrollments, setEnrollments] = useState<Enrollment[]>([]);
  const [scholApps, setScholApps] = useState<ScholarshipApplication[]>([]);
  const [mentorReqs, setMentorReqs] = useState<MentorshipRequest[]>([]);
  const [passportOpen, setPassportOpen] = useState(false);

  useEffect(() => {
    if (!user) return;

    const unsubApps = onSnapshot(
      query(
        collection(db, 'applications'),
        where('userId', '==', user.uid),
        orderBy('createdAt', 'desc')
      ),
      (snap) => {
        setApplications(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<QualificationApplication, 'id'>),
          }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'applications')
    );

    const unsubAssess = onSnapshot(
      query(
        collection(db, 'skills_assessments'),
        where('userId', '==', user.uid),
        orderBy('createdAt', 'desc')
      ),
      (snap) => {
        setAssessments(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<SkillsAssessment, 'id'>),
          }))
        );
      },
      (err) =>
        handleFirestoreError(err, OperationType.LIST, 'skills_assessments')
    );

    const unsubEnr = onSnapshot(
      query(collection(db, 'enrollments'), where('userId', '==', user.uid)),
      (snap) => {
        setEnrollments(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Enrollment, 'id'>),
          }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'enrollments')
    );

    const unsubSchol = onSnapshot(
      query(
        collection(db, 'scholarship_applications'),
        where('userId', '==', user.uid)
      ),
      (snap) => {
        setScholApps(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<ScholarshipApplication, 'id'>),
          }))
        );
      },
      (err) =>
        handleFirestoreError(
          err,
          OperationType.LIST,
          'scholarship_applications'
        )
    );

    const unsubMentor = onSnapshot(
      query(
        collection(db, 'mentorship_requests'),
        where('userId', '==', user.uid)
      ),
      (snap) => {
        setMentorReqs(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<MentorshipRequest, 'id'>),
          }))
        );
      },
      (err) =>
        handleFirestoreError(err, OperationType.LIST, 'mentorship_requests')
    );

    return () => {
      unsubApps();
      unsubAssess();
      unsubEnr();
      unsubSchol();
      unsubMentor();
    };
  }, [user]);

  if (!user) {
    return (
      <div className="bg-slate-50 py-16">
        <div className="max-w-xl mx-auto px-4 bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {t.dashboard.title}
          </h1>
          <p className="text-sm text-slate-600">{t.common.signInRequired}</p>
          <button
            type="button"
            onClick={() => onNavigate('auth')}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
          >
            {t.common.goToSignIn}
          </button>
        </div>
      </div>
    );
  }

  const verifiedApps = applications.filter(
    (a) => a.isOfficiallyVerified && a.verificationStage === 'officially_verified'
  );
  const unverifiedApps = applications.filter(
    (a) => !(a.isOfficiallyVerified && a.verificationStage === 'officially_verified')
  );

  const handleWithdrawEnrollment = async (enrollmentId: string) => {
    try {
      await updateDoc(doc(db, 'enrollments', enrollmentId), {
        status: 'withdrawn',
        updatedAt: serverTimestamp(),
      });
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `enrollments/${enrollmentId}`
      );
    }
  };

  return (
    <div className="bg-slate-50 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        {/* Top Dashboard Header */}
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-medium text-teal-700">
              {profile?.campLocation || 'Kakuma, Turkana County'} ·{' '}
              {profile?.communityRole
                ? t.auth.roles[profile.communityRole]
                : t.auth.roles.refugee}
            </p>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              {profile?.displayName || user.displayName || t.dashboard.title}
            </h1>
            <p className="text-sm text-slate-600">{t.dashboard.subtitle}</p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {isAdmin && (
              <button
                type="button"
                onClick={() => onNavigate('admin')}
                className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-teal-900 bg-teal-50 border border-teal-200 hover:bg-teal-100 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                {t.nav.admin}
              </button>
            )}
            <button
              type="button"
              onClick={() => setPassportOpen(true)}
              className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <FileBadge className="w-4 h-4" />
              {t.dashboard.generatePassport}
            </button>
          </div>
        </div>

        {/* Summary Metrics Strip */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="font-mono tabular-nums text-2xl font-bold text-teal-700">
              {verifiedApps.length}
            </div>
            <div className="text-xs font-semibold text-slate-700 mt-1">
              {t.common.officiallyVerified}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="font-mono tabular-nums text-2xl font-bold text-amber-700">
              {unverifiedApps.length}
            </div>
            <div className="text-xs font-semibold text-slate-700 mt-1">
              {t.common.pendingReview}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="font-mono tabular-nums text-2xl font-bold text-blue-700">
              {enrollments.filter((e) => e.status !== 'withdrawn').length}
            </div>
            <div className="text-xs font-semibold text-slate-700 mt-1">
              {t.dashboard.tabs.courses}
            </div>
          </div>
          <div className="bg-white border border-slate-200 rounded-xl p-4">
            <div className="font-mono tabular-nums text-2xl font-bold text-slate-900">
              {scholApps.length + mentorReqs.length}
            </div>
            <div className="text-xs font-semibold text-slate-700 mt-1">
              {language === 'en'
                ? 'Active Opportunities'
                : 'Fursa Zinazofuatiliwa'}
            </div>
          </div>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
          {(
            [
              'overview',
              'assessments',
              'courses',
              'scholarships',
              'mentorship',
              'profile',
            ] as const
          ).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`px-3.5 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                tab === key
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {t.dashboard.tabs[key]}
            </button>
          ))}
        </div>

        {/* Tab Views */}
        {tab === 'overview' && (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* Officially Verified */}
            <div className="bg-white border border-teal-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-teal-800">
                  <ShieldCheck className="w-5 h-5" />
                  <h2 className="font-display text-lg font-bold">
                    {t.dashboard.verifiedSectionTitle}
                  </h2>
                </div>
                <span className="font-mono tabular-nums text-xs text-teal-800">
                  {verifiedApps.length}
                </span>
              </div>
              <p className="text-xs text-slate-600">
                {t.dashboard.verifiedSectionDesc}
              </p>

              {verifiedApps.length === 0 ? (
                <p className="text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-4">
                  {t.dashboard.emptyVerified}
                </p>
              ) : (
                <div className="space-y-3">
                  {verifiedApps.map((app) => (
                    <div
                      key={app.id}
                      className="border border-teal-200 bg-teal-50/50 rounded-lg p-4 space-y-1"
                    >
                      <h3 className="font-semibold text-slate-900">
                        {app.qualificationTitle}
                      </h3>
                      <p className="text-xs text-teal-900">
                        {t.recognition.verifiedBy}:{' '}
                        <strong>{app.authorizedInstitution}</strong>
                      </p>
                      <p className="text-xs text-slate-600 font-mono">
                        {app.issuingInstitution} · {app.yearCompleted}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Self-Submitted / Pending */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-slate-800">
                  <FileText className="w-5 h-5" />
                  <h2 className="font-display text-lg font-bold">
                    {t.dashboard.unverifiedSectionTitle}
                  </h2>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('recognition')}
                  className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
                >
                  + {t.nav.recognition}
                </button>
              </div>
              <p className="text-xs text-slate-600">
                {t.dashboard.unverifiedSectionDesc}
              </p>

              {unverifiedApps.length === 0 ? (
                <p className="text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-4">
                  {t.recognition.emptyApps}
                </p>
              ) : (
                <div className="space-y-3">
                  {unverifiedApps.map((app) => (
                    <div
                      key={app.id}
                      className="border border-slate-200 bg-slate-50 rounded-lg p-4 space-y-1"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h3 className="font-semibold text-slate-900">
                          {app.qualificationTitle}
                        </h3>
                        <span className="text-xs font-medium text-amber-800">
                          {t.recognition.stages[app.verificationStage]}
                        </span>
                      </div>
                      <p className="text-xs text-slate-600">
                        {app.issuingInstitution} · {app.countryOfOrigin}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {tab === 'assessments' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="font-display text-lg font-bold text-slate-900">
                {t.dashboard.tabs.assessments}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('assessment')}
                className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                + {t.nav.assessment}
              </button>
            </div>
            {assessments.length === 0 ? (
              <p className="text-sm text-slate-600">
                {language === 'en'
                  ? 'No skills assessments submitted yet.'
                  : 'Bado hujawasilisha tathmini ya ujuzi.'}
              </p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {assessments.map((a) => (
                  <div
                    key={a.id}
                    className="border border-slate-200 rounded-lg p-4 space-y-2"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-slate-900">
                        {a.primaryTrade}
                      </h3>
                      <span className="text-xs font-mono tabular-nums text-teal-700 font-semibold">
                        {a.assessmentScore}/100
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">
                      {a.coreSkills.join(' · ')}
                    </p>
                    <p className="text-xs font-medium text-amber-800">
                      {a.isOfficiallyVerified
                        ? `${t.common.officiallyVerified} · ${a.authorizedInstitution}`
                        : t.common.selfSubmitted}
                    </p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'courses' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <BookOpen className="w-5 h-5 text-blue-700" />
                <h2 className="font-display text-lg font-bold text-slate-900">
                  {t.dashboard.tabs.courses}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('courses')}
                className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                {t.nav.courses} →
              </button>
            </div>
            {enrollments.length === 0 ? (
              <p className="text-sm text-slate-600">
                {language === 'en'
                  ? 'You have not enrolled in any courses yet.'
                  : 'Bado hujaomba kujiunga na kozi yoyote.'}
              </p>
            ) : (
              <div className="space-y-3">
                {enrollments.map((enr) => (
                  <div
                    key={enr.id}
                    className="border border-slate-200 rounded-lg p-4 flex flex-wrap items-center justify-between gap-3"
                  >
                    <div>
                      <h3 className="font-semibold text-slate-900">
                        {enr.courseTitle}
                      </h3>
                      <p className="text-xs text-slate-500 font-mono tabular-nums">
                        Status: {enr.status} · {formatDateDisplay(enr.createdAt)}
                      </p>
                    </div>
                    {enr.status === 'enrolled' && (
                      <button
                        type="button"
                        onClick={() => handleWithdrawEnrollment(enr.id)}
                        className="px-3 py-1.5 text-xs font-medium text-slate-700 border border-slate-300 hover:bg-slate-50 rounded-lg cursor-pointer"
                      >
                        {t.dashboard.withdraw}
                      </button>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'scholarships' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Award className="w-5 h-5 text-teal-700" />
                <h2 className="font-display text-lg font-bold text-slate-900">
                  {t.dashboard.tabs.scholarships}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('scholarships')}
                className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                {t.nav.scholarships} →
              </button>
            </div>
            {scholApps.length === 0 ? (
              <p className="text-sm text-slate-600">
                {language === 'en'
                  ? 'No scholarship applications submitted yet.'
                  : 'Bado hujawasilisha maombi ya ufadhili.'}
              </p>
            ) : (
              <div className="space-y-3">
                {scholApps.map((item) => (
                  <div
                    key={item.id}
                    className="border border-slate-200 rounded-lg p-4 space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-slate-900">
                        {item.scholarshipTitle}
                      </h3>
                      <span className="text-xs font-semibold text-blue-700">
                        {item.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{item.statement}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'mentorship' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <MessageSquare className="w-5 h-5 text-blue-700" />
                <h2 className="font-display text-lg font-bold text-slate-900">
                  {t.dashboard.tabs.mentorship}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('mentorship')}
                className="text-xs font-semibold text-blue-700 hover:underline cursor-pointer"
              >
                {t.nav.mentorship} →
              </button>
            </div>
            {mentorReqs.length === 0 ? (
              <p className="text-sm text-slate-600">
                {language === 'en'
                  ? 'No mentorship requests yet.'
                  : 'Bado hujatuma maombi ya ushauri.'}
              </p>
            ) : (
              <div className="space-y-3">
                {mentorReqs.map((req) => (
                  <div
                    key={req.id}
                    className="border border-slate-200 rounded-lg p-4 space-y-1.5"
                  >
                    <div className="flex items-center justify-between">
                      <h3 className="font-semibold text-slate-900">
                        {req.mentorName}
                      </h3>
                      <span className="text-xs font-semibold text-teal-700">
                        {req.status}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600">{req.goal}</p>
                    {req.mentorReply && (
                      <p className="text-xs text-teal-900 bg-teal-50 border border-teal-100 rounded p-2.5">
                        {req.mentorReply}
                      </p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'profile' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <UserCheck className="w-5 h-5 text-teal-700" />
                <h2 className="font-display text-lg font-bold text-slate-900">
                  {t.dashboard.tabs.profile}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => onNavigate('auth')}
                className="px-3.5 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
              >
                {language === 'en' ? 'Edit Profile & Privacy' : 'Hariri Wasifu'}
              </button>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
              <div>
                <span className="text-xs text-slate-500 block">
                  {t.auth.displayName}
                </span>
                <span className="font-semibold text-slate-900">
                  {profile?.displayName || user.displayName || '—'}
                </span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">
                  {t.auth.campLocation}
                </span>
                <span className="font-medium text-slate-800">
                  {profile?.campLocation || '—'}
                </span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">
                  {t.auth.emailLabel} (Private)
                </span>
                <span className="font-mono text-slate-800">
                  {privateInfo?.email || user.email || '—'}
                </span>
              </div>
              <div>
                <span className="text-xs text-slate-500 block">
                  {t.auth.phone}
                </span>
                <span className="font-mono text-slate-800">
                  {privateInfo?.phone || '—'}
                </span>
              </div>
            </div>
          </div>
        )}
      </div>

      <PassportModal
        open={passportOpen}
        onClose={() => setPassportOpen(false)}
        profile={profile}
        applications={applications}
        assessments={assessments}
        enrollments={enrollments}
      />
    </div>
  );
}
