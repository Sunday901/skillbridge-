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
  updateDoc,
} from 'firebase/firestore';
import {
  CheckCircle2,
  Database,
  Eye,
  Plus,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { seedDemoCatalogToFirestore } from '../data/demoCatalog';
import { getCopy } from '../i18n/translations';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import { clampString, formatDateDisplay, isValidIsoDate } from '../lib/validation';
import {
  BLUEPRINT_LIMITS,
  type AssessmentStage,
  type Course,
  type CourseCategory,
  type DeliveryMode,
  type Mentor,
  type MentorshipRequest,
  type MentorshipStatus,
  type PageId,
  type QualificationApplication,
  type Scholarship,
  type SkillsAssessment,
  type StudyLevel,
  type UserProfile,
  type VerificationStage,
} from '../types';

interface AdminDashboardPageProps {
  onNavigate: (page: PageId) => void;
}

type AdminTab =
  | 'applications'
  | 'assessments'
  | 'courses'
  | 'scholarships'
  | 'mentors'
  | 'users';

export function AdminDashboardPage({ onNavigate }: AdminDashboardPageProps) {
  const { user, isAdmin, language } = useAuth();
  const t = getCopy(language);

  const [tab, setTab] = useState<AdminTab>('applications');
  const [applications, setApplications] = useState<QualificationApplication[]>(
    []
  );
  const [assessments, setAssessments] = useState<SkillsAssessment[]>([]);
  const [courses, setCourses] = useState<Course[]>([]);
  const [scholarships, setScholarships] = useState<Scholarship[]>([]);
  const [mentors, setMentors] = useState<Mentor[]>([]);
  const [mentorRequests, setMentorRequests] = useState<MentorshipRequest[]>([]);
  const [usersList, setUsersList] = useState<UserProfile[]>([]);

  const [seeding, setSeeding] = useState(false);
  const [feedbackMsg, setFeedbackMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [previewDoc, setPreviewDoc] =
    useState<QualificationApplication | null>(null);

  // Per-row verification edit buffers
  const [appDrafts, setAppDrafts] = useState<
    Record<
      string,
      {
        stage: VerificationStage;
        institution: string;
        notes: string;
      }
    >
  >({});

  const [assessDrafts, setAssessDrafts] = useState<
    Record<
      string,
      {
        stage: AssessmentStage;
        institution: string;
        notes: string;
      }
    >
  >({});

  const [mentorReplyDrafts, setMentorReplyDrafts] = useState<
    Record<string, { status: MentorshipStatus; reply: string }>
  >({});

  // New Course form
  const [courseTitle, setCourseTitle] = useState('');
  const [courseTitleSw, setCourseTitleSw] = useState('');
  const [courseProvider, setCourseProvider] = useState('');
  const [courseCategory, setCourseCategory] =
    useState<CourseCategory>('digital_tech');
  const [courseWeeks, setCourseWeeks] = useState('8');
  const [courseMode, setCourseMode] =
    useState<DeliveryMode>('in_person_kakuma');
  const [courseLocation, setCourseLocation] = useState('Kakuma 1 Hub');
  const [courseDesc, setCourseDesc] = useState('');

  // New Scholarship form
  const [scholTitle, setScholTitle] = useState('');
  const [scholTitleSw, setScholTitleSw] = useState('');
  const [scholSponsor, setScholSponsor] = useState('');
  const [scholLevel, setScholLevel] = useState<StudyLevel>('tvet');
  const [scholCoverage, setScholCoverage] = useState('Full tuition');
  const [scholDeadline, setScholDeadline] = useState('2027-06-30');
  const [scholElig, setScholElig] = useState('');

  // New Mentor form
  const [mentorName, setMentorName] = useState('');
  const [mentorRole, setMentorRole] = useState('');
  const [mentorOrg, setMentorOrg] = useState('');
  const [mentorExpertise, setMentorExpertise] = useState('');
  const [mentorLangs, setMentorLangs] = useState('English, Kiswahili');
  const [mentorBio, setMentorBio] = useState('');

  useEffect(() => {
    if (!user || !isAdmin) return;

    const unsubApps = onSnapshot(
      query(collection(db, 'applications'), orderBy('createdAt', 'desc')),
      (snap) => {
        const list = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<QualificationApplication, 'id'>),
        }));
        setApplications(list);
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'applications')
    );

    const unsubAssess = onSnapshot(
      query(collection(db, 'skills_assessments'), orderBy('createdAt', 'desc')),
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

    const unsubCourses = onSnapshot(
      collection(db, 'courses'),
      (snap) => {
        setCourses(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Course, 'id'>),
          }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'courses')
    );

    const unsubSchol = onSnapshot(
      collection(db, 'scholarships'),
      (snap) => {
        setScholarships(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Scholarship, 'id'>),
          }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'scholarships')
    );

    const unsubMentors = onSnapshot(
      collection(db, 'mentors'),
      (snap) => {
        setMentors(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<Mentor, 'id'>),
          }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'mentors')
    );

    const unsubMentorReqs = onSnapshot(
      collection(db, 'mentorship_requests'),
      (snap) => {
        setMentorRequests(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<MentorshipRequest, 'id'>),
          }))
        );
      },
      (err) =>
        handleFirestoreError(err, OperationType.LIST, 'mentorship_requests')
    );

    const unsubUsers = onSnapshot(
      collection(db, 'users'),
      (snap) => {
        setUsersList(
          snap.docs.map((d) => ({
            id: d.id,
            ...(d.data() as Omit<UserProfile, 'id'>),
          }))
        );
      },
      (err) => handleFirestoreError(err, OperationType.LIST, 'users')
    );

    return () => {
      unsubApps();
      unsubAssess();
      unsubCourses();
      unsubSchol();
      unsubMentors();
      unsubMentorReqs();
      unsubUsers();
    };
  }, [user, isAdmin]);

  if (!user || !isAdmin) {
    return (
      <div className="bg-slate-50 py-16">
        <div className="max-w-xl mx-auto px-4 bg-white border border-slate-200 rounded-xl p-8 text-center space-y-4">
          <ShieldAlert className="w-10 h-10 text-amber-700 mx-auto" />
          <h1 className="font-display text-2xl font-bold text-slate-900">
            {t.admin.accessDeniedTitle}
          </h1>
          <p className="text-sm text-slate-600">{t.admin.accessDeniedBody}</p>
          <button
            type="button"
            onClick={() => onNavigate(user ? 'dashboard' : 'auth')}
            className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
          >
            {user ? t.nav.dashboard : t.common.goToSignIn}
          </button>
        </div>
      </div>
    );
  }

  const handleSeedDemo = async () => {
    setSeeding(true);
    setFeedbackMsg('');
    setErrorMsg('');
    try {
      const res = await seedDemoCatalogToFirestore();
      setFeedbackMsg(
        `Published ${res.seededCount} new demonstration catalog items to Firestore.`
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : t.common.errorGeneric);
    } finally {
      setSeeding(false);
    }
  };

  const handleUpdateApplication = async (app: QualificationApplication) => {
    setErrorMsg('');
    setFeedbackMsg('');
    const draft = appDrafts[app.id] || {
      stage: app.verificationStage,
      institution: app.authorizedInstitution,
      notes: app.verifierNotes,
    };

    const instClean = clampString(
      draft.institution,
      BLUEPRINT_LIMITS.INSTITUTION_MAX
    );
    const isVerified = draft.stage === 'officially_verified';

    if (isVerified && instClean.length < 3) {
      setErrorMsg(
        'An Authorized Institution name (at least 3 characters) is required to mark an application as Officially Verified.'
      );
      return;
    }

    try {
      await updateDoc(doc(db, 'applications', app.id), {
        verificationStage: draft.stage,
        isOfficiallyVerified: isVerified,
        authorizedInstitution: isVerified ? instClean : '',
        verifierNotes: clampString(draft.notes, BLUEPRINT_LIMITS.NOTES_MAX),
        updatedAt: serverTimestamp(),
      });
      setFeedbackMsg(`Updated verification status for "${app.qualificationTitle}".`);
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `applications/${app.id}`
      );
    }
  };

  const handleUpdateAssessment = async (item: SkillsAssessment) => {
    setErrorMsg('');
    setFeedbackMsg('');
    const draft = assessDrafts[item.id] || {
      stage: item.verificationStage,
      institution: item.authorizedInstitution,
      notes: item.reviewerNotes,
    };
    const instClean = clampString(
      draft.institution,
      BLUEPRINT_LIMITS.INSTITUTION_MAX
    );
    const isVerified = draft.stage === 'officially_verified';

    if (isVerified && instClean.length < 3) {
      setErrorMsg(
        'Authorized Institution name is required to verify a skills assessment.'
      );
      return;
    }

    try {
      await updateDoc(doc(db, 'skills_assessments', item.id), {
        verificationStage: draft.stage,
        isOfficiallyVerified: isVerified,
        authorizedInstitution: isVerified ? instClean : '',
        reviewerNotes: clampString(draft.notes, BLUEPRINT_LIMITS.NOTES_MAX),
        updatedAt: serverTimestamp(),
      });
      setFeedbackMsg(`Updated skills assessment for ${item.applicantName}.`);
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `skills_assessments/${item.id}`
      );
    }
  };

  const handleCreateCourse = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setFeedbackMsg('');
    const titleClean = clampString(courseTitle, BLUEPRINT_LIMITS.TITLE_MAX);
    const descClean = clampString(courseDesc, BLUEPRINT_LIMITS.DESC_MAX);
    if (titleClean.length < 3 || descClean.length < 10) {
      setErrorMsg('Please provide valid course title and description (min 10 chars).');
      return;
    }
    const courseId = `course_${Date.now()}`;
    try {
      await setDoc(doc(db, 'courses', courseId), {
        title: titleClean,
        titleSw: clampString(courseTitleSw || titleClean, BLUEPRINT_LIMITS.TITLE_MAX),
        provider: clampString(courseProvider || 'Kakuma Partner', 120),
        category: courseCategory,
        level: 'certificate',
        durationWeeks: Math.max(1, Math.min(260, Math.round(Number(courseWeeks) || 8))),
        deliveryMode: courseMode,
        location: clampString(courseLocation || 'Kakuma', 120),
        description: descClean,
        descriptionSw: descClean,
        seatsAvailable: 30,
        isDemoData: false,
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setCourseTitle('');
      setCourseTitleSw('');
      setCourseProvider('');
      setCourseDesc('');
      setFeedbackMsg(`Created live course "${titleClean}".`);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `courses/${courseId}`);
    }
  };

  const handleCreateScholarship = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setFeedbackMsg('');
    const titleClean = clampString(scholTitle, BLUEPRINT_LIMITS.TITLE_MAX);
    const eligClean = clampString(scholElig, BLUEPRINT_LIMITS.DESC_MAX);
    if (titleClean.length < 3 || eligClean.length < 10 || !isValidIsoDate(scholDeadline)) {
      setErrorMsg('Please enter valid title, eligibility (min 10 chars), and YYYY-MM-DD deadline.');
      return;
    }
    const scholId = `schol_${Date.now()}`;
    try {
      await setDoc(doc(db, 'scholarships', scholId), {
        title: titleClean,
        titleSw: clampString(scholTitleSw || titleClean, BLUEPRINT_LIMITS.TITLE_MAX),
        sponsor: clampString(scholSponsor || 'Education Partner', 120),
        studyLevel: scholLevel,
        coverage: clampString(scholCoverage || 'Tuition coverage', 120),
        deadlineDate: scholDeadline.trim(),
        eligibilitySummary: eligClean,
        eligibilitySummarySw: eligClean,
        applicationUrl: '',
        isDemoData: false,
        active: true,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setScholTitle('');
      setScholTitleSw('');
      setScholSponsor('');
      setScholElig('');
      setFeedbackMsg(`Created live scholarship "${titleClean}".`);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `scholarships/${scholId}`);
    }
  };

  const handleCreateMentor = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg('');
    setFeedbackMsg('');
    const nameClean = clampString(mentorName, BLUEPRINT_LIMITS.DISPLAY_NAME_MAX);
    const bioClean = clampString(mentorBio, BLUEPRINT_LIMITS.MENTOR_BIO_MAX);
    const expertise = mentorExpertise
      .split(',')
      .map((s) => clampString(s, 80))
      .filter(Boolean)
      .slice(0, 8);
    const langs = mentorLangs
      .split(',')
      .map((s) => clampString(s, 80))
      .filter(Boolean)
      .slice(0, 6);
    if (nameClean.length < 2 || bioClean.length < 10 || expertise.length === 0 || langs.length === 0) {
      setErrorMsg('Please provide mentor name, expertise, languages, and bio (min 10 chars).');
      return;
    }
    const mentorId = `mentor_${Date.now()}`;
    try {
      await setDoc(doc(db, 'mentors', mentorId), {
        fullName: nameClean,
        roleTitle: clampString(mentorRole || 'Advisor', 120),
        roleTitleSw: clampString(mentorRole || 'Mshauri', 120),
        organization: clampString(mentorOrg || 'Kakuma Partner', 120),
        expertiseAreas: expertise,
        languages: langs,
        availability: 'open',
        bio: bioClean,
        bioSw: bioClean,
        isDemoData: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      setMentorName('');
      setMentorRole('');
      setMentorOrg('');
      setMentorExpertise('');
      setMentorBio('');
      setFeedbackMsg(`Added mentor "${nameClean}".`);
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `mentors/${mentorId}`);
    }
  };

  const handleUpdateMentorRequest = async (req: MentorshipRequest) => {
    const draft = mentorReplyDrafts[req.id] || {
      status: req.status,
      reply: req.mentorReply,
    };
    try {
      await updateDoc(doc(db, 'mentorship_requests', req.id), {
        status: draft.status,
        mentorReply: clampString(draft.reply, BLUEPRINT_LIMITS.GOAL_MAX),
        updatedAt: serverTimestamp(),
      });
      setFeedbackMsg(`Updated mentorship request for ${req.learnerName}.`);
    } catch (error) {
      handleFirestoreError(
        error,
        OperationType.UPDATE,
        `mentorship_requests/${req.id}`
      );
    }
  };

  return (
    <div className="bg-slate-50 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-2 text-xs font-semibold text-teal-700">
              <ShieldCheck className="w-4 h-4" />
              <span>Authorized Institutional Administrator</span>
            </div>
            <h1 className="font-display text-2xl sm:text-3xl font-bold text-slate-900">
              {t.admin.title}
            </h1>
            <p className="text-sm text-slate-600">{t.admin.subtitle}</p>
          </div>

          <button
            type="button"
            disabled={seeding}
            onClick={handleSeedDemo}
            className="inline-flex items-center gap-2 px-4 py-2.5 text-sm font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Database className="w-4 h-4" />
            {seeding ? t.admin.seeding : t.admin.seedBtn}
          </button>
        </div>

        {feedbackMsg && (
          <div className="flex items-center gap-2 text-sm text-teal-900 bg-teal-50 border border-teal-200 rounded-lg p-4">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{feedbackMsg}</span>
          </div>
        )}

        {errorMsg && (
          <div className="flex items-center gap-2 text-sm text-red-800 bg-red-50 border border-red-200 rounded-lg p-4">
            <ShieldAlert className="w-4 h-4 shrink-0" />
            <span>{errorMsg}</span>
          </div>
        )}

        {/* Admin Tabs */}
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit">
          {(
            [
              'applications',
              'assessments',
              'courses',
              'scholarships',
              'mentors',
              'users',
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
              {t.admin.tabs[key]}
            </button>
          ))}
        </div>

        {/* 1. Qualification Review */}
        {tab === 'applications' && (
          <div className="space-y-4">
            {applications.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-600">
                No qualification recognition applications submitted yet.
              </div>
            ) : (
              applications.map((app) => {
                const draft = appDrafts[app.id] || {
                  stage: app.verificationStage,
                  institution: app.authorizedInstitution,
                  notes: app.verifierNotes,
                };
                return (
                  <div
                    key={app.id}
                    className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-start justify-between gap-4">
                      <div>
                        <h2 className="font-display text-lg font-bold text-slate-900">
                          {app.qualificationTitle}
                        </h2>
                        <p className="text-xs text-slate-600">
                          Applicant: <strong>{app.applicantName}</strong> ·{' '}
                          {app.issuingInstitution} ({app.countryOfOrigin},{' '}
                          {app.yearCompleted})
                        </p>
                        <p className="text-xs text-slate-500 font-mono mt-1">
                          SHA-256: {app.documentSha256}
                        </p>
                      </div>
                      <div className="flex items-center gap-3">
                        {app.documentDataUrl && (
                          <button
                            type="button"
                            onClick={() => setPreviewDoc(app)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-blue-700 bg-blue-50 border border-blue-200 rounded-lg cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Inspect Certificate
                          </button>
                        )}
                        <span
                          className={`text-xs font-semibold ${
                            app.isOfficiallyVerified
                              ? 'text-teal-800'
                              : 'text-amber-800'
                          }`}
                        >
                          {app.isOfficiallyVerified
                            ? t.common.officiallyVerified
                            : t.recognition.stages[app.verificationStage]}
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-slate-100">
                      <select
                        value={draft.stage}
                        onChange={(e) =>
                          setAppDrafts((prev) => ({
                            ...prev,
                            [app.id]: {
                              ...draft,
                              stage: e.target.value as VerificationStage,
                            },
                          }))
                        }
                        className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                      >
                        {Object.entries(t.recognition.stages).map(
                          ([key, label]) => (
                            <option key={key} value={key}>
                              {label}
                            </option>
                          )
                        )}
                      </select>

                      <input
                        type="text"
                        value={draft.institution}
                        onChange={(e) =>
                          setAppDrafts((prev) => ({
                            ...prev,
                            [app.id]: { ...draft, institution: e.target.value },
                          }))
                        }
                        placeholder={t.admin.institutionPlaceholder}
                        className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />

                      <input
                        type="text"
                        value={draft.notes}
                        onChange={(e) =>
                          setAppDrafts((prev) => ({
                            ...prev,
                            [app.id]: { ...draft, notes: e.target.value },
                          }))
                        }
                        placeholder={t.admin.verifierNotesPlaceholder}
                        className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleUpdateApplication(app)}
                        className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                      >
                        {t.admin.verifyAction}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* 2. Skills Assessments Review */}
        {tab === 'assessments' && (
          <div className="space-y-4">
            {assessments.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-xl p-8 text-sm text-slate-600">
                No skills assessments submitted yet.
              </div>
            ) : (
              assessments.map((item) => {
                const draft = assessDrafts[item.id] || {
                  stage: item.verificationStage,
                  institution: item.authorizedInstitution,
                  notes: item.reviewerNotes,
                };
                return (
                  <div
                    key={item.id}
                    className="bg-white border border-slate-200 rounded-xl p-6 space-y-4"
                  >
                    <div className="flex flex-wrap justify-between gap-3">
                      <div>
                        <h2 className="font-display text-lg font-bold text-slate-900">
                          {item.primaryTrade} · {item.applicantName}
                        </h2>
                        <p className="text-xs text-slate-600">
                          {item.yearsExperience} yrs · Score:{' '}
                          <span className="font-mono tabular-nums">
                            {item.assessmentScore}/100
                          </span>{' '}
                          · Skills: {item.coreSkills.join(', ')}
                        </p>
                        <p className="text-xs text-slate-600 mt-1">
                          {item.workHistorySummary}
                        </p>
                      </div>
                      <span className="text-xs font-semibold text-teal-800">
                        {item.verificationStage}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-3 border-t border-slate-100">
                      <select
                        value={draft.stage}
                        onChange={(e) =>
                          setAssessDrafts((prev) => ({
                            ...prev,
                            [item.id]: {
                              ...draft,
                              stage: e.target.value as AssessmentStage,
                            },
                          }))
                        }
                        className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                      >
                        <option value="self_assessed">Self-Assessed</option>
                        <option value="mentor_reviewed">Mentor Reviewed</option>
                        <option value="officially_verified">
                          Officially Verified (RPL)
                        </option>
                      </select>

                      <input
                        type="text"
                        value={draft.institution}
                        onChange={(e) =>
                          setAssessDrafts((prev) => ({
                            ...prev,
                            [item.id]: { ...draft, institution: e.target.value },
                          }))
                        }
                        placeholder={t.admin.institutionPlaceholder}
                        className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />

                      <input
                        type="text"
                        value={draft.notes}
                        onChange={(e) =>
                          setAssessDrafts((prev) => ({
                            ...prev,
                            [item.id]: { ...draft, notes: e.target.value },
                          }))
                        }
                        placeholder={t.admin.verifierNotesPlaceholder}
                        className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                      />
                    </div>

                    <div className="flex justify-end">
                      <button
                        type="button"
                        onClick={() => handleUpdateAssessment(item)}
                        className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                      >
                        {t.admin.verifyAction}
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        )}

        {/* 3. Manage Courses */}
        {tab === 'courses' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleCreateCourse}
              className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-teal-700" />
                Add Training Course
              </h2>
              <input
                type="text"
                required
                value={courseTitle}
                onChange={(e) => setCourseTitle(e.target.value)}
                placeholder="Course Title (English)"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={courseTitleSw}
                onChange={(e) => setCourseTitleSw(e.target.value)}
                placeholder="Jina la Kozi (Kiswahili)"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                required
                value={courseProvider}
                onChange={(e) => setCourseProvider(e.target.value)}
                placeholder="Provider Organization"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={courseCategory}
                  onChange={(e) =>
                    setCourseCategory(e.target.value as CourseCategory)
                  }
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="digital_tech">Digital &amp; Tech</option>
                  <option value="solar_energy">Solar Energy</option>
                  <option value="healthcare">Healthcare</option>
                  <option value="business_trades">Business &amp; Trades</option>
                  <option value="teacher_training">Teacher Training</option>
                  <option value="languages">Languages</option>
                </select>
                <input
                  type="number"
                  min={1}
                  max={260}
                  value={courseWeeks}
                  onChange={(e) => setCourseWeeks(e.target.value)}
                  placeholder="Weeks"
                  className="px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={courseMode}
                  onChange={(e) =>
                    setCourseMode(e.target.value as DeliveryMode)
                  }
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="in_person_kakuma">In-Person Kakuma</option>
                  <option value="hybrid">Hybrid</option>
                  <option value="online_offline_kit">Offline Kit</option>
                </select>
                <input
                  type="text"
                  value={courseLocation}
                  onChange={(e) => setCourseLocation(e.target.value)}
                  placeholder="Location"
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>
              <textarea
                rows={3}
                required
                value={courseDesc}
                onChange={(e) => setCourseDesc(e.target.value)}
                placeholder="Course description (min 10 chars)"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                className="w-full py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
              >
                Publish Course
              </button>
            </form>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Courses in Firestore ({courses.length})
              </h2>
              {courses.map((c) => (
                <div
                  key={c.id}
                  className="border border-slate-200 rounded-lg p-3.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-semibold text-sm text-slate-900">
                      {c.title}
                    </div>
                    <div className="text-xs text-slate-500">
                      {c.provider} · {c.durationWeeks} weeks ·{' '}
                      {c.isDemoData ? 'Demo Data' : 'Live'}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteDoc(doc(db, 'courses', c.id))}
                    className="p-2 text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                    aria-label="Delete course"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 4. Manage Scholarships */}
        {tab === 'scholarships' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <form
              onSubmit={handleCreateScholarship}
              className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
            >
              <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                <Plus className="w-4 h-4 text-teal-700" />
                Add Scholarship
              </h2>
              <input
                type="text"
                required
                value={scholTitle}
                onChange={(e) => setScholTitle(e.target.value)}
                placeholder="Scholarship Title (English)"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                value={scholTitleSw}
                onChange={(e) => setScholTitleSw(e.target.value)}
                placeholder="Jina la Ufadhili (Kiswahili)"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <input
                type="text"
                required
                value={scholSponsor}
                onChange={(e) => setScholSponsor(e.target.value)}
                placeholder="Sponsor Organization"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <div className="grid grid-cols-2 gap-3">
                <select
                  value={scholLevel}
                  onChange={(e) => setScholLevel(e.target.value as StudyLevel)}
                  className="px-3 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="tvet">TVET</option>
                  <option value="undergraduate">Undergraduate</option>
                  <option value="postgraduate">Postgraduate</option>
                  <option value="fellowship">Fellowship</option>
                </select>
                <input
                  type="text"
                  value={scholDeadline}
                  onChange={(e) => setScholDeadline(e.target.value)}
                  placeholder="YYYY-MM-DD"
                  className="px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                />
              </div>
              <input
                type="text"
                required
                value={scholCoverage}
                onChange={(e) => setScholCoverage(e.target.value)}
                placeholder="Coverage (e.g., Full tuition + stipend)"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <textarea
                rows={3}
                required
                value={scholElig}
                onChange={(e) => setScholElig(e.target.value)}
                placeholder="Eligibility summary (min 10 chars)"
                className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
              />
              <button
                type="submit"
                className="w-full py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
              >
                Publish Scholarship
              </button>
            </form>

            <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              <h2 className="font-display text-lg font-bold text-slate-900">
                Scholarships in Firestore ({scholarships.length})
              </h2>
              {scholarships.map((s) => (
                <div
                  key={s.id}
                  className="border border-slate-200 rounded-lg p-3.5 flex items-center justify-between gap-3"
                >
                  <div>
                    <div className="font-semibold text-sm text-slate-900">
                      {s.title}
                    </div>
                    <div className="text-xs text-slate-500 font-mono">
                      {s.sponsor} · Deadline: {s.deadlineDate}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={() => deleteDoc(doc(db, 'scholarships', s.id))}
                    className="p-2 text-red-700 hover:bg-red-50 rounded-lg cursor-pointer"
                    aria-label="Delete scholarship"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}

        {/* 5. Mentors & Requests */}
        {tab === 'mentors' && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
              <form
                onSubmit={handleCreateMentor}
                className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-4"
              >
                <h2 className="font-display text-lg font-bold text-slate-900 flex items-center gap-2">
                  <Plus className="w-4 h-4 text-teal-700" />
                  Add Mentor
                </h2>
                <input
                  type="text"
                  required
                  value={mentorName}
                  onChange={(e) => setMentorName(e.target.value)}
                  placeholder="Mentor Full Name"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  required
                  value={mentorRole}
                  onChange={(e) => setMentorRole(e.target.value)}
                  placeholder="Role Title"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  required
                  value={mentorOrg}
                  onChange={(e) => setMentorOrg(e.target.value)}
                  placeholder="Organization"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  required
                  value={mentorExpertise}
                  onChange={(e) => setMentorExpertise(e.target.value)}
                  placeholder="Expertise areas (comma-separated)"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <input
                  type="text"
                  required
                  value={mentorLangs}
                  onChange={(e) => setMentorLangs(e.target.value)}
                  placeholder="Languages (comma-separated)"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <textarea
                  rows={3}
                  required
                  value={mentorBio}
                  onChange={(e) => setMentorBio(e.target.value)}
                  placeholder="Mentor biography (min 10 chars)"
                  className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                />
                <button
                  type="submit"
                  className="w-full py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg cursor-pointer"
                >
                  Add Mentor
                </button>
              </form>

              <div className="lg:col-span-7 bg-white border border-slate-200 rounded-xl p-6 space-y-4">
                <h2 className="font-display text-lg font-bold text-slate-900">
                  Mentorship Requests ({mentorRequests.length})
                </h2>
                {mentorRequests.length === 0 ? (
                  <p className="text-sm text-slate-600">
                    No mentorship requests yet.
                  </p>
                ) : (
                  mentorRequests.map((req) => {
                    const draft = mentorReplyDrafts[req.id] || {
                      status: req.status,
                      reply: req.mentorReply,
                    };
                    return (
                      <div
                        key={req.id}
                        className="border border-slate-200 rounded-lg p-4 space-y-3"
                      >
                        <div className="flex justify-between text-sm">
                          <span className="font-semibold">
                            {req.learnerName} → {req.mentorName}
                          </span>
                          <span className="text-xs font-mono text-teal-700">
                            {req.status}
                          </span>
                        </div>
                        <p className="text-xs text-slate-600">{req.goal}</p>
                        <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
                          <select
                            value={draft.status}
                            onChange={(e) =>
                              setMentorReplyDrafts((prev) => ({
                                ...prev,
                                [req.id]: {
                                  ...draft,
                                  status: e.target.value as MentorshipStatus,
                                },
                              }))
                            }
                            className="px-3 py-1.5 text-xs border border-slate-300 rounded-lg bg-white"
                          >
                            <option value="requested">Requested</option>
                            <option value="matched">Matched</option>
                            <option value="completed">Completed</option>
                            <option value="declined">Declined</option>
                          </select>
                          <input
                            type="text"
                            value={draft.reply}
                            onChange={(e) =>
                              setMentorReplyDrafts((prev) => ({
                                ...prev,
                                [req.id]: { ...draft, reply: e.target.value },
                              }))
                            }
                            placeholder="Advisor response or meeting details..."
                            className="sm:col-span-2 px-3 py-1.5 text-xs border border-slate-300 rounded-lg"
                          />
                        </div>
                        <div className="flex justify-end">
                          <button
                            type="button"
                            onClick={() => handleUpdateMentorRequest(req)}
                            className="px-3 py-1.5 text-xs font-semibold text-white bg-teal-700 hover:bg-teal-800 rounded-lg cursor-pointer"
                          >
                            Save Response
                          </button>
                        </div>
                      </div>
                    );
                  })
                )}
              </div>
            </div>
          </div>
        )}

        {/* 6. Registered Learners (Non-PII directory) */}
        {tab === 'users' && (
          <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
            <h2 className="font-display text-lg font-bold text-slate-900">
              Registered Learners ({usersList.length})
            </h2>
            {usersList.length === 0 ? (
              <p className="text-sm text-slate-600">No learner profiles saved yet.</p>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-sm border-collapse">
                  <thead>
                    <tr className="border-b border-slate-200 text-xs text-slate-500">
                      <th className="py-2 pr-4">Name</th>
                      <th className="py-2 pr-4">Affiliation</th>
                      <th className="py-2 pr-4">Location</th>
                      <th className="py-2 pr-4">Language</th>
                      <th className="py-2">Joined</th>
                    </tr>
                  </thead>
                  <tbody>
                    {usersList.map((u) => (
                      <tr key={u.id} className="border-b border-slate-100">
                        <td className="py-2.5 pr-4 font-medium text-slate-900">
                          {u.displayName}
                        </td>
                        <td className="py-2.5 pr-4 text-slate-600">
                          {u.communityRole}
                        </td>
                        <td className="py-2.5 pr-4 text-slate-600">
                          {u.campLocation}
                        </td>
                        <td className="py-2.5 pr-4 uppercase font-mono text-xs">
                          {u.preferredLanguage}
                        </td>
                        <td className="py-2.5 font-mono tabular-nums text-xs text-slate-500">
                          {formatDateDisplay(u.createdAt)}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Document Inspection Modal */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-slate-900">
                  {previewDoc.qualificationTitle}
                </h3>
                <p className="text-xs text-slate-500 font-mono">
                  {previewDoc.documentName} · {previewDoc.applicantName}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewDoc(null)}
                className="px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                {t.common.close}
              </button>
            </div>
            {previewDoc.documentDataUrl.startsWith('data:image/') ? (
              <img
                src={previewDoc.documentDataUrl}
                alt={previewDoc.documentName}
                className="w-full rounded-lg border border-slate-200"
              />
            ) : previewDoc.documentDataUrl.startsWith('data:application/pdf') ? (
              <iframe
                title={previewDoc.documentName}
                src={previewDoc.documentDataUrl}
                className="w-full h-[60vh] rounded-lg border border-slate-200"
              />
            ) : (
              <p className="text-sm text-slate-600">
                SHA-256 fingerprint verified; inline preview unavailable for this file size.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
