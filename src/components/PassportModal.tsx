import { Download, Printer, ShieldCheck, FileText, X } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getCopy } from '../i18n/translations';
import { formatDateDisplay } from '../lib/validation';
import type {
  Enrollment,
  QualificationApplication,
  SkillsAssessment,
  UserProfile,
} from '../types';

interface PassportModalProps {
  open: boolean;
  onClose: () => void;
  profile: UserProfile | null;
  applications: QualificationApplication[];
  assessments: SkillsAssessment[];
  enrollments: Enrollment[];
}

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function PassportModal({
  open,
  onClose,
  profile,
  applications,
  assessments,
  enrollments,
}: PassportModalProps) {
  const { user, language } = useAuth();
  const t = getCopy(language);

  if (!open) return null;

  const verifiedApps = applications.filter(
    (a) => a.isOfficiallyVerified && a.verificationStage === 'officially_verified'
  );
  const unverifiedApps = applications.filter(
    (a) => !(a.isOfficiallyVerified && a.verificationStage === 'officially_verified')
  );
  const verifiedAssessments = assessments.filter(
    (s) => s.isOfficiallyVerified && s.verificationStage === 'officially_verified'
  );
  const unverifiedAssessments = assessments.filter(
    (s) => !(s.isOfficiallyVerified && s.verificationStage === 'officially_verified')
  );

  const holderName = profile?.displayName || user?.displayName || 'Learner';
  const holderLocation = profile?.campLocation || 'Kakuma, Turkana County, Kenya';
  const generatedDate = new Date().toISOString().slice(0, 10);
  const passportCode = `SBK-${(user?.uid || 'USER').slice(0, 8).toUpperCase()}`;

  const handleDownloadHtml = () => {
    const verifiedRows =
      verifiedApps.length === 0 && verifiedAssessments.length === 0
        ? `<p style="color:#475569;font-size:14px;">${escapeHtml(t.dashboard.emptyVerified)}</p>`
        : [
            ...verifiedApps.map(
              (a) => `
              <div style="border:1px solid #0d9488;border-radius:8px;padding:14px;margin-bottom:10px;background:#f0fdfa;">
                <div style="font-weight:700;color:#0f172a;font-size:15px;">${escapeHtml(a.qualificationTitle)}</div>
                <div style="color:#0f766e;font-size:13px;margin-top:4px;">Verified by: ${escapeHtml(a.authorizedInstitution)}</div>
                <div style="color:#475569;font-size:12px;margin-top:4px;">Issued: ${escapeHtml(a.issuingInstitution)} (${escapeHtml(a.yearCompleted)}) · SHA-256: <span style="font-family:monospace;">${escapeHtml(a.documentSha256.slice(0, 16))}...</span></div>
              </div>`
            ),
            ...verifiedAssessments.map(
              (s) => `
              <div style="border:1px solid #0d9488;border-radius:8px;padding:14px;margin-bottom:10px;background:#f0fdfa;">
                <div style="font-weight:700;color:#0f172a;font-size:15px;">RPL: ${escapeHtml(s.primaryTrade)} (${s.yearsExperience} yrs)</div>
                <div style="color:#0f766e;font-size:13px;margin-top:4px;">Verified by: ${escapeHtml(s.authorizedInstitution)}</div>
                <div style="color:#475569;font-size:12px;margin-top:4px;">Skills: ${escapeHtml(s.coreSkills.join(', '))}</div>
              </div>`
            ),
          ].join('');

    const unverifiedRows =
      unverifiedApps.length === 0 && unverifiedAssessments.length === 0
        ? `<p style="color:#475569;font-size:14px;">None recorded.</p>`
        : [
            ...unverifiedApps.map(
              (a) => `
              <div style="border:1px solid #cbd5e1;border-radius:8px;padding:12px;margin-bottom:8px;background:#f8fafc;">
                <div style="font-weight:600;color:#0f172a;font-size:14px;">${escapeHtml(a.qualificationTitle)} — [Self-Submitted / Unverified]</div>
                <div style="color:#475569;font-size:12px;margin-top:4px;">Declared Institution: ${escapeHtml(a.issuingInstitution)} · Status: ${escapeHtml(a.verificationStage)}</div>
              </div>`
            ),
            ...unverifiedAssessments.map(
              (s) => `
              <div style="border:1px solid #cbd5e1;border-radius:8px;padding:12px;margin-bottom:8px;background:#f8fafc;">
                <div style="font-weight:600;color:#0f172a;font-size:14px;">${escapeHtml(s.primaryTrade)} (${s.yearsExperience} yrs) — [Self-Assessed / Unverified]</div>
                <div style="color:#475569;font-size:12px;margin-top:4px;">Skills: ${escapeHtml(s.coreSkills.join(', '))} · Readiness Index: ${s.assessmentScore}/100</div>
              </div>`
            ),
          ].join('');

    const html = `<!doctype html>
<html lang="${language}">
<head>
<meta charset="utf-8" />
<title>SkillsBridge Kakuma — ${escapeHtml(t.passport.title)} (${escapeHtml(holderName)})</title>
</head>
<body style="font-family:system-ui,-apple-system,sans-serif;background:#f8fafc;color:#0f172a;margin:0;padding:32px;">
  <div style="max-width:780px;margin:0 auto;background:#ffffff;border:1px solid #cbd5e1;border-radius:12px;overflow:hidden;">
    <div style="background:#1d4ed8;color:#ffffff;padding:24px 28px;">
      <div style="font-size:12px;letter-spacing:0.04em;color:#ccfbf1;">SKILLSBRIDGE KAKUMA · SDG 4 QUALITY EDUCATION</div>
      <h1 style="margin:6px 0 4px;font-size:24px;">${escapeHtml(t.passport.title)}</h1>
      <div style="font-size:13px;color:#dbeafe;">${escapeHtml(t.passport.subtitle)} · ID: ${escapeHtml(passportCode)}</div>
    </div>
    <div style="padding:24px 28px;">
      <table style="width:100%;border-collapse:collapse;margin-bottom:20px;font-size:14px;">
        <tr>
          <td style="padding:6px 0;color:#64748b;">${escapeHtml(t.passport.holderLabel)}:</td>
          <td style="padding:6px 0;font-weight:600;">${escapeHtml(holderName)}</td>
          <td style="padding:6px 0;color:#64748b;">${escapeHtml(t.passport.issuedDateLabel)}:</td>
          <td style="padding:6px 0;font-family:monospace;">${generatedDate}</td>
        </tr>
        <tr>
          <td style="padding:6px 0;color:#64748b;">${escapeHtml(t.passport.locationLabel)}:</td>
          <td style="padding:6px 0;">${escapeHtml(holderLocation)}</td>
          <td style="padding:6px 0;color:#64748b;">Courses Tracked:</td>
          <td style="padding:6px 0;font-family:monospace;">${enrollments.length}</td>
        </tr>
      </table>

      <h2 style="font-size:16px;color:#0f766e;border-bottom:1px solid #e2e8f0;padding-bottom:6px;margin-top:24px;">${escapeHtml(t.passport.sectionA)}</h2>
      ${verifiedRows}

      <h2 style="font-size:16px;color:#334155;border-bottom:1px solid #e2e8f0;padding-bottom:6px;margin-top:24px;">${escapeHtml(t.passport.sectionB)}</h2>
      ${unverifiedRows}

      <p style="margin-top:24px;padding:12px;background:#f1f5f9;border-radius:8px;font-size:12px;color:#475569;line-height:1.5;">
        ${escapeHtml(t.passport.disclaimer)}
      </p>
    </div>
  </div>
</body>
</html>`;

    const blob = new Blob([html], { type: 'text/html;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SkillsBridge_Kakuma_Passport_${passportCode}.html`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadJson = () => {
    const payload = {
      passportId: passportCode,
      generatedAt: new Date().toISOString(),
      platform: 'SkillsBridge Kakuma (SDG 4)',
      holder: {
        name: holderName,
        location: holderLocation,
        communityRole: profile?.communityRole || 'refugee',
      },
      officiallyVerifiedQualifications: verifiedApps.map((a) => ({
        title: a.qualificationTitle,
        issuingInstitution: a.issuingInstitution,
        yearCompleted: a.yearCompleted,
        authorizedVerifyingInstitution: a.authorizedInstitution,
        documentSha256: a.documentSha256,
        verifiedAt: formatDateDisplay(a.updatedAt),
      })),
      officiallyVerifiedSkills: verifiedAssessments.map((s) => ({
        primaryTrade: s.primaryTrade,
        yearsExperience: s.yearsExperience,
        coreSkills: s.coreSkills,
        authorizedVerifyingInstitution: s.authorizedInstitution,
      })),
      selfSubmittedUnverified: {
        qualifications: unverifiedApps.map((a) => ({
          title: a.qualificationTitle,
          issuingInstitution: a.issuingInstitution,
          status: a.verificationStage,
          isOfficiallyVerified: false,
          documentSha256: a.documentSha256,
        })),
        skillsAssessments: unverifiedAssessments.map((s) => ({
          primaryTrade: s.primaryTrade,
          yearsExperience: s.yearsExperience,
          coreSkills: s.coreSkills,
          readinessScore: s.assessmentScore,
          isOfficiallyVerified: false,
        })),
      },
      enrollments: enrollments.map((e) => ({
        courseTitle: e.courseTitle,
        status: e.status,
      })),
    };

    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: 'application/json;charset=utf-8',
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `SkillsBridge_Kakuma_Passport_${passportCode}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto"
      role="dialog"
      aria-modal="true"
      aria-labelledby="passport-modal-title"
    >
      <div className="bg-white border border-slate-200 rounded-xl max-w-3xl w-full max-h-[90vh] overflow-y-auto shadow-lg">
        <div className="bg-blue-700 text-white px-6 py-5 flex items-start justify-between gap-4">
          <div>
            <p className="text-xs font-medium text-teal-200">
              SkillsBridge Kakuma · SDG 4 Quality Education
            </p>
            <h2 id="passport-modal-title" className="font-display text-2xl font-bold mt-1">
              {t.passport.title}
            </h2>
            <p className="text-xs text-blue-100 mt-1 font-mono tabular-nums">
              {passportCode} · {generatedDate}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.common.close}
            className="p-2 rounded-lg text-white/80 hover:text-white hover:bg-blue-800 transition-colors no-print"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 pb-5 border-b border-slate-200 text-sm">
            <div>
              <span className="text-xs text-slate-500 block">{t.passport.holderLabel}</span>
              <span className="font-semibold text-slate-900">{holderName}</span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">{t.passport.locationLabel}</span>
              <span className="font-medium text-slate-800">{holderLocation}</span>
            </div>
            <div>
              <span className="text-xs text-slate-500 block">{t.passport.issuedDateLabel}</span>
              <span className="font-mono tabular-nums text-slate-800">{generatedDate}</span>
            </div>
          </div>

          {/* Section A: Officially Verified */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-teal-800">
              <ShieldCheck className="w-5 h-5 shrink-0" />
              <h3 className="font-display text-base font-bold">{t.passport.sectionA}</h3>
            </div>
            {verifiedApps.length === 0 && verifiedAssessments.length === 0 ? (
              <p className="text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-lg p-4">
                {t.dashboard.emptyVerified}
              </p>
            ) : (
              <div className="space-y-2.5">
                {verifiedApps.map((app) => (
                  <div
                    key={app.id}
                    className="border border-teal-200 bg-teal-50/60 rounded-lg p-4 space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-semibold text-slate-900">{app.qualificationTitle}</h4>
                      <span className="text-xs font-semibold text-teal-800">
                        {t.common.officiallyVerified}
                      </span>
                    </div>
                    <p className="text-sm text-teal-900">
                      {t.recognition.verifiedBy}: <strong>{app.authorizedInstitution}</strong>
                    </p>
                    <p className="text-xs text-slate-600 font-mono">
                      {app.issuingInstitution} · {app.yearCompleted} · SHA-256:{' '}
                      {app.documentSha256.slice(0, 16)}...
                    </p>
                  </div>
                ))}
                {verifiedAssessments.map((item) => (
                  <div
                    key={item.id}
                    className="border border-teal-200 bg-teal-50/60 rounded-lg p-4 space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h4 className="font-semibold text-slate-900">
                        {item.primaryTrade} ({item.yearsExperience} yrs)
                      </h4>
                      <span className="text-xs font-semibold text-teal-800">
                        {t.common.officiallyVerified}
                      </span>
                    </div>
                    <p className="text-sm text-teal-900">
                      {t.recognition.verifiedBy}: <strong>{item.authorizedInstitution}</strong>
                    </p>
                    <p className="text-xs text-slate-600">{item.coreSkills.join(' · ')}</p>
                  </div>
                ))}
              </div>
            )}
          </section>

          {/* Section B: Self-Submitted & Unverified */}
          <section className="space-y-3">
            <div className="flex items-center gap-2 text-slate-700">
              <FileText className="w-5 h-5 shrink-0" />
              <h3 className="font-display text-base font-bold">{t.passport.sectionB}</h3>
            </div>
            {unverifiedApps.length === 0 && unverifiedAssessments.length === 0 ? (
              <p className="text-sm text-slate-500">
                {language === 'en'
                  ? 'No pending self-submitted qualifications or assessments.'
                  : 'Hakuna vyeti au tathmini binafsi zinazosubiri.'}
              </p>
            ) : (
              <div className="space-y-2.5">
                {unverifiedApps.map((app) => (
                  <div
                    key={app.id}
                    className="border border-slate-200 bg-slate-50 rounded-lg p-3.5 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-slate-900">{app.qualificationTitle}</span>
                      <span className="text-xs text-amber-800 font-medium">
                        {t.common.selfSubmitted}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">
                      {app.issuingInstitution} · {app.countryOfOrigin} ({app.yearCompleted})
                    </p>
                  </div>
                ))}
                {unverifiedAssessments.map((item) => (
                  <div
                    key={item.id}
                    className="border border-slate-200 bg-slate-50 rounded-lg p-3.5 text-sm"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="font-medium text-slate-900">
                        {item.primaryTrade} · {item.yearsExperience} yrs
                      </span>
                      <span className="text-xs text-amber-800 font-medium">
                        {t.common.selfSubmitted}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1">
                      {item.coreSkills.join(' · ')} · {t.assessment.scoreLabel}:{' '}
                      <span className="font-mono tabular-nums">{item.assessmentScore}/100</span>
                    </p>
                  </div>
                ))}
              </div>
            )}
          </section>

          <p className="text-xs text-slate-600 bg-slate-100 rounded-lg p-3.5 leading-relaxed">
            {t.passport.disclaimer}
          </p>

          <div className="flex flex-wrap items-center justify-end gap-3 pt-2 border-t border-slate-200 no-print">
            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              {t.common.print}
            </button>
            <button
              type="button"
              onClick={handleDownloadJson}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-slate-700 bg-white border border-slate-300 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {t.passport.downloadJson}
            </button>
            <button
              type="button"
              onClick={handleDownloadHtml}
              className="inline-flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-teal-700 hover:bg-teal-800 rounded-lg transition-colors cursor-pointer"
            >
              <Download className="w-4 h-4" />
              {t.passport.downloadHtml}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
