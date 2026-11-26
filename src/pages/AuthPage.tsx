import React, { useEffect, useState } from 'react';
import { AlertCircle, CheckCircle2, Lock, ShieldCheck } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { getCopy } from '../i18n/translations';
import { isValidBirthYear, isValidIdLast4 } from '../lib/validation';
import {
  BLUEPRINT_LIMITS,
  type CommunityRole,
  type Language,
  type PageId,
} from '../types';

interface AuthPageProps {
  onNavigate: (page: PageId) => void;
}

export function AuthPage({ onNavigate }: AuthPageProps) {
  const {
    user,
    profile,
    privateInfo,
    language,
    signInWithGoogle,
    signInEmail,
    registerEmail,
    saveProfile,
  } = useAuth();
  const t = getCopy(language);

  const [mode, setMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [fullNameInput, setFullNameInput] = useState('');
  const [authError, setAuthError] = useState('');
  const [busy, setBusy] = useState(false);

  // Profile form state
  const [displayName, setDisplayName] = useState('');
  const [communityRole, setCommunityRole] = useState<CommunityRole>('refugee');
  const [campLocation, setCampLocation] = useState('Kakuma 1');
  const [preferredLanguage, setPreferredLanguage] =
    useState<Language>(language);
  const [headline, setHeadline] = useState('');
  const [bio, setBio] = useState('');
  const [phone, setPhone] = useState('');
  const [idLast4, setIdLast4] = useState('');
  const [birthYear, setBirthYear] = useState('');
  const [profileSaved, setProfileSaved] = useState(false);

  useEffect(() => {
    if (user) {
      setDisplayName(profile?.displayName || user.displayName || '');
      setCommunityRole(profile?.communityRole || 'refugee');
      setCampLocation(profile?.campLocation || 'Kakuma 1');
      setPreferredLanguage(profile?.preferredLanguage || language);
      setHeadline(profile?.headline || '');
      setBio(profile?.bio || '');
      setPhone(privateInfo?.phone || '');
      setIdLast4(privateInfo?.idLast4 || '');
      setBirthYear(privateInfo?.birthYear || '');
    }
  }, [user, profile, privateInfo, language]);

  const handleGoogleAuth = async () => {
    setAuthError('');
    setBusy(true);
    try {
      await signInWithGoogle();
    } catch (err) {
      setAuthError(
        err instanceof Error ? err.message : t.common.errorGeneric
      );
    } finally {
      setBusy(false);
    }
  };

  const handleEmailAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setBusy(true);
    try {
      if (mode === 'login') {
        await signInEmail(email, password);
      } else {
        await registerEmail(email, password, fullNameInput);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.includes('operation-not-allowed')) {
        setAuthError(
          language === 'en'
            ? 'Email/Password sign-in is not yet enabled in Firebase Console. Please use "Continue with Google Account" above, or enable Email/Password under Authentication → Sign-in method.'
            : 'Kuingia kwa Barua Pepe hakujawashwa kwenye Firebase Console. Tafadhali tumia kitufe cha Google hapo juu.'
        );
      } else {
        setAuthError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  const handleProfileSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError('');
    setProfileSaved(false);

    if (displayName.trim().length < 2) {
      setAuthError(
        language === 'en'
          ? 'Please enter your full name (at least 2 characters).'
          : 'Tafadhali weka jina lako kamili.'
      );
      return;
    }
    if (!isValidIdLast4(idLast4)) {
      setAuthError('ID suffix may only contain letters and digits.');
      return;
    }
    if (!isValidBirthYear(birthYear)) {
      setAuthError('Birth year must be up to 4 digits.');
      return;
    }

    setBusy(true);
    try {
      await saveProfile({
        displayName,
        communityRole,
        preferredLanguage,
        campLocation,
        headline,
        bio,
        phone,
        idLast4,
        birthYear,
      });
      setProfileSaved(true);
      onNavigate('dashboard');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : t.common.errorGeneric);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-slate-50 py-12">
      <div className="max-w-3xl mx-auto px-4 sm:px-6 space-y-8">
        <div className="space-y-2">
          <h1 className="font-display text-3xl font-bold text-slate-900">
            {t.auth.title}
          </h1>
          <p className="text-base text-slate-600">{t.auth.subtitle}</p>
        </div>

        {!user ? (
          <div className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-6">
            <button
              type="button"
              disabled={busy}
              onClick={handleGoogleAuth}
              className="w-full py-3 px-4 flex items-center justify-center gap-3 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
            >
              <ShieldCheck className="w-5 h-5" />
              {t.auth.googleBtn}
            </button>

            <div className="relative flex items-center py-2">
              <div className="grow border-t border-slate-200" />
              <span className="shrink mx-3 text-xs text-slate-500">
                {t.auth.orDivider}
              </span>
              <div className="grow border-t border-slate-200" />
            </div>

            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg w-fit">
              <button
                type="button"
                onClick={() => setMode('login')}
                className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'login'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                {t.auth.loginTab}
              </button>
              <button
                type="button"
                onClick={() => setMode('register')}
                className={`px-4 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer ${
                  mode === 'register'
                    ? 'bg-white text-slate-900 shadow-sm'
                    : 'text-slate-600'
                }`}
              >
                {t.auth.registerTab}
              </button>
            </div>

            <form onSubmit={handleEmailAuth} className="space-y-4">
              {mode === 'register' && (
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                    {t.auth.displayName}
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={80}
                    value={fullNameInput}
                    onChange={(e) => setFullNameInput(e.target.value)}
                    className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t.auth.emailLabel}
                </label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t.auth.passwordLabel}
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              {authError && (
                <div className="flex items-start gap-2 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg p-3">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={busy}
                className="w-full py-2.5 px-4 text-sm font-semibold text-slate-900 bg-teal-100 hover:bg-teal-200 border border-teal-300 rounded-lg transition-colors cursor-pointer"
              >
                {mode === 'login' ? t.auth.loginTab : t.auth.registerTab}
              </button>
            </form>

            <p className="text-xs text-slate-500 leading-relaxed">
              {t.auth.emailProviderNote}
            </p>
          </div>
        ) : (
          <form
            onSubmit={handleProfileSave}
            className="bg-white border border-slate-200 rounded-xl p-6 sm:p-8 space-y-5"
          >
            <div className="flex items-start gap-3 pb-4 border-b border-slate-200">
              <Lock className="w-5 h-5 text-teal-700 shrink-0 mt-0.5" />
              <div>
                <h2 className="font-display text-xl font-bold text-slate-900">
                  {t.auth.profileSetupTitle}
                </h2>
                <p className="text-xs text-slate-600 mt-0.5">
                  {t.auth.profileSetupSubtitle}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t.auth.displayName} *
                </label>
                <input
                  type="text"
                  required
                  maxLength={BLUEPRINT_LIMITS.DISPLAY_NAME_MAX}
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t.auth.communityRole}
                </label>
                <select
                  value={communityRole}
                  onChange={(e) =>
                    setCommunityRole(e.target.value as CommunityRole)
                  }
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  {Object.entries(t.auth.roles).map(([key, label]) => (
                    <option key={key} value={key}>
                      {label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t.auth.campLocation}
                </label>
                <select
                  value={campLocation}
                  onChange={(e) => setCampLocation(e.target.value)}
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="Kakuma 1">Kakuma 1</option>
                  <option value="Kakuma 2">Kakuma 2</option>
                  <option value="Kakuma 3">Kakuma 3</option>
                  <option value="Kakuma 4">Kakuma 4</option>
                  <option value="Kalobeyei Settlement">Kalobeyei Settlement</option>
                  <option value="Kakuma Town (Host)">Kakuma Town (Host)</option>
                  <option value="Turkana West">Turkana West</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                  {t.auth.preferredLanguage}
                </label>
                <select
                  value={preferredLanguage}
                  onChange={(e) =>
                    setPreferredLanguage(e.target.value as Language)
                  }
                  className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg bg-white"
                >
                  <option value="en">English</option>
                  <option value="sw">Kiswahili</option>
                </select>
              </div>
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                {language === 'en' ? 'Learning / Career Headline' : 'Muhtasari wa Taaluma'}
              </label>
              <input
                type="text"
                maxLength={BLUEPRINT_LIMITS.HEADLINE_MAX}
                value={headline}
                onChange={(e) => setHeadline(e.target.value)}
                placeholder="e.g., Certified Electrician & Solar Technician"
                className="w-full px-3.5 py-2 text-sm border border-slate-300 rounded-lg"
              />
            </div>

            <div className="pt-2 border-t border-slate-200 space-y-4">
              <p className="text-xs font-semibold text-slate-700">
                {language === 'en'
                  ? 'Private Identity Details (Strictly isolated in private record)'
                  : 'Taarifa Binafsi za Siri (Zinalindwa kwa faragha)'}
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    {t.auth.phone}
                  </label>
                  <input
                    type="tel"
                    maxLength={BLUEPRINT_LIMITS.PHONE_MAX}
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder="+254 7..."
                    className="w-full px-3 py-2 text-sm border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    {t.auth.idLast4}
                  </label>
                  <input
                    type="text"
                    maxLength={BLUEPRINT_LIMITS.ID_LAST4_MAX}
                    value={idLast4}
                    onChange={(e) => setIdLast4(e.target.value)}
                    placeholder="e.g. 4821"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-600 mb-1">
                    {t.auth.birthYear}
                  </label>
                  <input
                    type="text"
                    maxLength={4}
                    value={birthYear}
                    onChange={(e) => setBirthYear(e.target.value)}
                    placeholder="1998"
                    className="w-full px-3 py-2 text-sm font-mono border border-slate-300 rounded-lg"
                  />
                </div>
              </div>
            </div>

            {authError && (
              <p className="text-xs text-red-700 bg-red-50 border border-red-200 rounded-lg p-3">
                {authError}
              </p>
            )}

            {profileSaved && (
              <div className="flex items-center gap-2 text-xs text-teal-900 bg-teal-50 border border-teal-200 rounded-lg p-3">
                <CheckCircle2 className="w-4 h-4" />
                <span>Profile saved securely.</span>
              </div>
            )}

            <button
              type="submit"
              disabled={busy}
              className="w-full py-2.5 px-4 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-lg transition-colors cursor-pointer"
            >
              {t.auth.saveProfileBtn}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
