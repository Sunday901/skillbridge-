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
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  FileText,
  ShieldCheck,
  Trash2,
  Upload,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getCopy } from '../i18n/translations';
import { db, handleFirestoreError, OperationType } from '../lib/firebase';
import {
  clampString,
  formatBytes,
  formatDateDisplay,
  isValidYear4,
  prepareCertificateFile,
  type PreparedDocumentPayload,
} from '../lib/validation';
import {
  BLUEPRINT_LIMITS,
  type EducationLevel,
  type PageId,
  type QualificationApplication,
} from '../types';

interface RecognitionPageProps {
  onNavigate: (page: PageId) => void;
}

export function RecognitionPage({ onNavigate }: RecognitionPageProps) {
  const { user, profile, language } = useAuth();
  const t = getCopy(language);

  const [applications, setApplications] = useState<QualificationApplication[]>([]);
  const [loading, setLoading] = useState(false);

  const [qualificationTitle, setQualificationTitle] = useState('');
  const [issuingInstitution, setIssuingInstitution] = useState('');
  const [countryOfOrigin, setCountryOfOrigin] = useState('');
  const [yearCompleted, setYearCompleted] = useState('');
  const [educationLevel, setEducationLevel] =
    useState<EducationLevel>('secondary');
  const [notes, setNotes] = useState('');
  const [preparedDoc, setPreparedDoc] =
    useState<PreparedDocumentPayload | null>(null);
  const [fileError, setFileError] = useState('');
  const [submitError, setSubmitError] = useState('');
  const [submitSuccess, setSubmitSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [previewApp, setPreviewApp] =
    useState<QualificationApplication | null>(null);

  useEffect(() => {
    if (!user) {
      setApplications([]);
      return;
    }

    setLoading(true);
    const q = query(
      collection(db, 'applications'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc')
    );

    const unsub = onSnapshot(
      q,
      (snap) => {
        const items: QualificationApplication[] = snap.docs.map((d) => ({
          id: d.id,
          ...(d.data() as Omit<QualificationApplication, 'id'>),
        }));
        setApplications(items);
        setLoading(false);
      },
      (error) => {
        setLoading(false);
        handleFirestoreError(error, OperationType.LIST, 'applications');
      }
    );

    return () => unsub();
  }, [user]);

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setFileError('');
    setPreparedDoc(null);
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      const prepared = await prepareCertificateFile(file);
      setPreparedDoc(prepared);
    } catch (err) {
      if (err instanceof Error && err.message === 'UNSUPPORTED_FILE_TYPE') {
        setFileError(
          language === 'en'
            ? 'Unsupported file type. Please upload PDF, JPG, PNG, or WebP.'
            : 'Aina ya faili haikubaliki. Tafadhali pakia PDF, JPG, PNG, au WebP.'
        );
      } else {
        setFileError(
          language === 'en'
            ? 'File must be between 1 byte and 10 MB.'
            : 'Ukubwa wa faili uwe chini ya MB 10.'
        );
      }
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitError('');
    setSubmitSuccess('');

    if (!user) {
      setSubmitError(t.common.signInRequired);
      return;
    }
    if (!user.emailVerified) {
      setSubmitError(
        language === 'en'
          ? 'Please sign in with a verified Google or email account before submitting.'
          : 'Tafadhali tumia akaunti iliyothibitishwa kabla ya kuwasilisha.'
      );
      return;
    }

    const titleClean = clampString(
      qualificationTitle,
      BLUEPRINT_LIMITS.TITLE_MAX
    );
    const instClean = clampString(
      issuingInstitution,
      BLUEPRINT_LIMITS.INSTITUTION_MAX
    );
    const countryClean = clampString(
      countryOfOrigin,
      BLUEPRINT_LIMITS.COUNTRY_MAX
    );
    const yearClean = yearCompleted.trim();

    if (titleClean.length < BLUEPRINT_LIMITS.TITLE_MIN) {
      setSubmitError(
        language === 'en'
          ? 'Please enter a valid qualification title (at least 3 characters).'
          : 'Tafadhali weka jina sahihi la cheti.'
      );
      return;
    }
    if (instClean.length < BLUEPRINT_LIMITS.INSTITUTION_MIN) {
      setSubmitError(
        language === 'en'
          ? 'Please enter the original issuing institution.'
          : 'Tafadhali weka jina la taasisi iliyotoa cheti.'
      );
      return;
    }
    if (countryClean.length < BLUEPRINT_LIMITS.COUNTRY_MIN) {
      setSubmitError(
        language === 'en'
          ? 'Please enter the country of issuance.'
          : 'Tafadhali weka nchi ambako cheti kilitolewa.'
      );
      return;
    }
    if (!isValidYear4(yearClean)) {
      setSubmitError(
        language === 'en'
          ? 'Year completed must be a 4-digit year (e.g., 2021).'
          : 'Mwaka wa kuhitimu lazima uwe tarakimu 4 (mf. 2021).'
      );
      return;
    }
    if (!preparedDoc) {
      setSubmitError(
        language === 'en'
          ? 'Please attach a certificate or transcript file (PDF, JPG, or PNG).'
          : 'Tafadhali ambatisha faili ya cheti au nakala (PDF, JPG, au PNG).'
      );
      return;
    }

    setSubmitting(true);
    const appId = `app_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const applicantName = clampString(
      profile?.displayName || user.displayName || 'Learner',
      BLUEPRINT_LIMITS.DISPLAY_NAME_MAX
    );

    const payload = {
      userId: user.uid,
      applicantName,
      qualificationTitle: titleClean,
      issuingInstitution: instClean,
      countryOfOrigin: countryClean,
      yearCompleted: yearClean,
      educationLevel,
      documentName: preparedDoc.documentName,
      documentType: preparedDoc.documentType,
      documentSizeBytes: preparedDoc.documentSizeBytes,
      documentSha256: preparedDoc.documentSha256,
      documentDataUrl: preparedDoc.documentDataUrl,
      notes: clampString(notes, BLUEPRINT_LIMITS.NOTES_MAX),
      verificationStage: 'submitted',
      isOfficiallyVerified: false,
      authorizedInstitution: '',
      verifierNotes: '',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(doc(db, 'applications', appId), payload);
      setQualificationTitle('');
      setIssuingInstitution('');
      setCountryOfOrigin('');
      setYearCompleted('');
      setNotes('');
      setPreparedDoc(null);
      setSubmitSuccess(
        language === 'en'
          ? 'Qualification submitted. Status: Self-Submitted — Pending Institutional Verification.'
          : 'Ombi limewasilishwa. Hadhi: Iliyowasilishwa Binafsi — Inasubiri Uthibitisho wa Taasisi.'
      );
    } catch (error) {
      handleFirestoreError(error, OperationType.CREATE, `applications/${appId}`);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteDraft = async (app: QualificationApplication) => {
    if (app.verificationStage !== 'submitted') return;
    try {
      await deleteDoc(doc(db, 'applications', app.id));
    } catch (error) {
      handleFirestoreError(error, OperationType.DELETE, `applications/${app.id}`);
    }
  };

  const verifiedApps = applications.filter(
    (a) => a.isOfficiallyVerified && a.verificationStage === 'officially_verified'
  );
  const pendingOrSubmittedApps = applications.filter(
    (a) => !(a.isOfficiallyVerified && a.verificationStage === 'officially_verified')
  );

  return (
    <div className="bg-slate-50 py-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 space-y-10">
        <div className="max-w-3xl space-y-2">
          <h1 className="font-display text-3xl font-bold text-slate-900">
            {t.recognition.title}
          </h1>
          <p className="text-base text-slate-600 leading-relaxed">
            {t.recognition.subtitle}
          </p>
        </div>

        {/* Mandatory Verification Distinction Banner */}
        <div className="bg-white border border-teal-200 rounded-xl p-5 flex items-start gap-4">
          <ShieldCheck className="w-6 h-6 text-teal-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h2 className="font-display text-sm font-bold text-slate-900">
              {t.recognition.distinctionTitle}
            </h2>
            <p className="text-sm text-slate-600 leading-relaxed">
              {t.recognition.distinctionBody}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Submission Form */}
          <div className="lg:col-span-5 bg-white border border-slate-200 rounded-xl p-6 space-y-5">
            <h2 className="font-display text-xl font-bold text-slate-900">
              {t.recognition.formTitle}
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
              <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {t.recognition.fields.qualificationTitle} *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={BLUEPRINT_LIMITS.TITLE_MAX}
                    value={qualificationTitle}
                    onChange={(e) => setQualificationTitle(e.target.value)}
                    placeholder="e.g., Diploma in Civil Engineering / Secondary Certificate"
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-teal-600"
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {t.recognition.fields.issuingInstitution} *
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={BLUEPRINT_LIMITS.INSTITUTION_MAX}
                    value={issuingInstitution}
                    onChange={(e) => setIssuingInstitution(e.target.value)}
                    placeholder="e.g., University of Juba / National Examination Board"
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-teal-600"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {t.recognition.fields.countryOfOrigin} *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={BLUEPRINT_LIMITS.COUNTRY_MAX}
                      value={countryOfOrigin}
                      onChange={(e) => setCountryOfOrigin(e.target.value)}
                      placeholder="e.g., South Sudan, Somalia, DRC"
                      className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-teal-600"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                      {t.recognition.fields.yearCompleted} *
                    </label>
                    <input
                      type="text"
                      required
                      maxLength={4}
                      pattern="[0-9]{4}"
                      value={yearCompleted}
                      onChange={(e) => setYearCompleted(e.target.value)}
                      placeholder="2021"
                      className="w-full px-3.5 py-2 text-sm font-mono tabular-nums bg-white border border-slate-300 rounded-lg focus:border-teal-600"
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {t.recognition.fields.educationLevel} *
                  </label>
                  <select
                    value={educationLevel}
                    onChange={(e) =>
                      setEducationLevel(e.target.value as EducationLevel)
                    }
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-teal-600"
                  >
                    {Object.entries(t.recognition.levels).map(([key, label]) => (
                      <option key={key} value={key}>
                        {label}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {t.recognition.fields.documentFile} *
                  </label>
                  <label className="flex flex-col items-center justify-center w-full border border-dashed border-slate-300 hover:border-teal-600 rounded-lg p-4 bg-slate-50 cursor-pointer transition-colors">
                    <Upload className="w-5 h-5 text-teal-700 mb-1.5" />
                    <span className="text-xs font-medium text-slate-700 text-center">
                      {preparedDoc
                        ? `${preparedDoc.documentName} (${formatBytes(preparedDoc.documentSizeBytes)})`
                        : language === 'en'
                          ? 'Choose PDF, JPG, or PNG certificate'
                          : 'Chagua faili ya PDF, JPG, au PNG'}
                    </span>
                    <input
                      type="file"
                      accept=".pdf,image/jpeg,image/png,image/webp"
                      onChange={handleFileChange}
                      className="sr-only"
                    />
                  </label>
                  {preparedDoc && (
                    <div className="mt-2 text-xs text-slate-600 space-y-1">
                      <p className="font-mono break-all">
                        SHA-256: {preparedDoc.documentSha256.slice(0, 24)}...
                      </p>
                      {preparedDoc.previewNote && (
                        <p className="text-amber-700">{preparedDoc.previewNote}</p>
                      )}
                    </div>
                  )}
                  {fileError && (
                    <p className="mt-1.5 text-xs text-red-700">{fileError}</p>
                  )}
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {t.recognition.fields.notes}
                  </label>
                  <textarea
                    rows={3}
                    maxLength={BLUEPRINT_LIMITS.NOTES_MAX}
                    value={notes}
                    onChange={(e) => setNotes(e.target.value)}
                    placeholder={
                      language === 'en'
                        ? 'Mention examination index numbers, partial transcripts, or institutional contacts...'
                        : 'Taja namba ya mtihani au maelezo ya ziada ya cheti...'
                    }
                    className="w-full px-3.5 py-2 text-sm bg-white border border-slate-300 rounded-lg focus:border-teal-600"
                  />
                </div>

                {submitError && (
                  <div className="flex items-start gap-2 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg p-3">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{submitError}</span>
                  </div>
                )}

                {submitSuccess && (
                  <div className="flex items-start gap-2 text-xs text-teal-900 bg-teal-50 border border-teal-200 rounded-lg p-3">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{submitSuccess}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full px-4 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-60 rounded-lg transition-colors cursor-pointer"
                >
                  {submitting
                    ? t.recognition.submitting
                    : t.recognition.submitBtn}
                </button>
              </form>
            )}
          </div>

          {/* Applications Tracker (Strictly Separated) */}
          <div className="lg:col-span-7 space-y-6">
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-5">
              <div className="flex items-center justify-between gap-4">
                <h2 className="font-display text-xl font-bold text-slate-900">
                  {t.recognition.myApplications}
                </h2>
                <span className="text-xs font-mono tabular-nums text-slate-500">
                  {applications.length}
                </span>
              </div>

              {loading && (
                <p className="text-sm text-slate-500">{t.common.loading}</p>
              )}

              {!loading && user && applications.length === 0 && (
                <p className="text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-5">
                  {t.recognition.emptyApps}
                </p>
              )}

              {/* Officially Verified */}
              {verifiedApps.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-teal-800 flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4" />
                    {t.dashboard.verifiedSectionTitle}
                  </h3>
                  {verifiedApps.map((app) => (
                    <div
                      key={app.id}
                      className="border border-teal-200 bg-teal-50/50 rounded-lg p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h4 className="font-semibold text-slate-900">
                            {app.qualificationTitle}
                          </h4>
                          <p className="text-xs text-slate-600">
                            {app.issuingInstitution} · {app.countryOfOrigin} ·{' '}
                            <span className="font-mono tabular-nums">
                              {app.yearCompleted}
                            </span>
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-teal-800">
                          {t.common.officiallyVerified}
                        </span>
                      </div>
                      <p className="text-xs text-teal-900">
                        {t.recognition.verifiedBy}:{' '}
                        <strong>{app.authorizedInstitution}</strong>
                      </p>
                      {app.verifierNotes && (
                        <p className="text-xs text-slate-700 bg-white border border-teal-100 rounded p-2.5">
                          {app.verifierNotes}
                        </p>
                      )}
                      <div className="flex items-center justify-between pt-1 text-xs text-slate-500">
                        <span className="font-mono">
                          SHA-256: {app.documentSha256.slice(0, 14)}...
                        </span>
                        {app.documentDataUrl && (
                          <button
                            type="button"
                            onClick={() => setPreviewApp(app)}
                            className="inline-flex items-center gap-1 text-blue-700 hover:underline font-medium cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Preview Document
                          </button>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Self-Submitted / Pending */}
              {pendingOrSubmittedApps.length > 0 && (
                <div className="space-y-3">
                  <h3 className="text-sm font-semibold text-slate-800 flex items-center gap-2">
                    <FileText className="w-4 h-4 text-slate-600" />
                    {t.dashboard.unverifiedSectionTitle}
                  </h3>
                  {pendingOrSubmittedApps.map((app) => (
                    <div
                      key={app.id}
                      className="border border-slate-200 bg-slate-50 rounded-lg p-4 space-y-2"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <h4 className="font-semibold text-slate-900">
                            {app.qualificationTitle}
                          </h4>
                          <p className="text-xs text-slate-600">
                            {app.issuingInstitution} · {app.countryOfOrigin} ·{' '}
                            <span className="font-mono tabular-nums">
                              {app.yearCompleted}
                            </span>
                          </p>
                        </div>
                        <span className="text-xs font-medium text-amber-800">
                          {t.recognition.stages[app.verificationStage]}
                        </span>
                      </div>

                      <div className="text-xs text-slate-600 flex flex-wrap items-center gap-2">
                        <span>{app.documentName}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatBytes(app.documentSizeBytes)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          {formatDateDisplay(app.createdAt)}
                        </span>
                      </div>

                      {app.verifierNotes && (
                        <p className="text-xs text-slate-700 bg-white border border-slate-200 rounded p-2.5">
                          {app.verifierNotes}
                        </p>
                      )}

                      <div className="flex items-center justify-between pt-1 text-xs">
                        <span className="font-mono text-slate-500">
                          SHA-256: {app.documentSha256.slice(0, 14)}...
                        </span>
                        <div className="flex items-center gap-3">
                          {app.documentDataUrl && (
                            <button
                              type="button"
                              onClick={() => setPreviewApp(app)}
                              className="inline-flex items-center gap-1 text-blue-700 hover:underline font-medium cursor-pointer"
                            >
                              <Eye className="w-3.5 h-3.5" />
                              Preview
                            </button>
                          )}
                          {app.verificationStage === 'submitted' && (
                            <button
                              type="button"
                              onClick={() => handleDeleteDraft(app)}
                              className="inline-flex items-center gap-1 text-red-700 hover:underline cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              Remove
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Document Preview Modal */}
      {previewApp && (
        <div
          className="fixed inset-0 z-50 bg-slate-900/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white border border-slate-200 rounded-xl max-w-2xl w-full max-h-[85vh] overflow-y-auto p-6 space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-display font-bold text-slate-900">
                  {previewApp.qualificationTitle}
                </h3>
                <p className="text-xs text-slate-500 font-mono">
                  {previewApp.documentName} · SHA-256:{' '}
                  {previewApp.documentSha256.slice(0, 16)}...
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPreviewApp(null)}
                className="px-3 py-1.5 text-xs font-medium bg-slate-100 hover:bg-slate-200 rounded-lg cursor-pointer"
              >
                {t.common.close}
              </button>
            </div>
            {previewApp.documentDataUrl.startsWith('data:image/') ? (
              <img
                src={previewApp.documentDataUrl}
                alt={previewApp.documentName}
                className="w-full rounded-lg border border-slate-200"
              />
            ) : previewApp.documentDataUrl.startsWith('data:application/pdf') ? (
              <iframe
                title={previewApp.documentName}
                src={previewApp.documentDataUrl}
                className="w-full h-[60vh] rounded-lg border border-slate-200"
              />
            ) : (
              <p className="text-sm text-slate-600">
                Inline preview unavailable; SHA-256 fingerprint verified.
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
