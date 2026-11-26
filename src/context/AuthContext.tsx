import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import { doc, getDoc, onSnapshot, serverTimestamp, setDoc } from 'firebase/firestore';
import {
  ADMIN_BOOTSTRAP_EMAIL,
  auth,
  db,
  handleFirestoreError,
  OperationType,
} from '../lib/firebase';
import { seedDemoCatalogToFirestore } from '../data/demoCatalog';
import { clampString } from '../lib/validation';
import {
  BLUEPRINT_LIMITS,
  type CommunityRole,
  type Language,
  type UserPrivateInfo,
  type UserProfile,
} from '../types';

interface ProfileInput {
  displayName: string;
  communityRole: CommunityRole;
  preferredLanguage: Language;
  campLocation: string;
  headline: string;
  bio: string;
  phone: string;
  idLast4: string;
  birthYear: string;
}

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  profile: UserProfile | null;
  privateInfo: UserPrivateInfo | null;
  isAdmin: boolean;
  language: Language;
  setLanguage: (lang: Language) => void;
  signInWithGoogle: () => Promise<void>;
  signInEmail: (email: string, password: string) => Promise<void>;
  registerEmail: (email: string, password: string, fullName: string) => Promise<void>;
  logout: () => Promise<void>;
  saveProfile: (input: ProfileInput) => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [privateInfo, setPrivateInfo] = useState<UserPrivateInfo | null>(null);
  const [isAdmin, setIsAdmin] = useState(false);
  const [language, setLanguage] = useState<Language>(() => {
    const saved = localStorage.getItem('sbk_lang');
    return saved === 'sw' ? 'sw' : 'en';
  });

  useEffect(() => {
    localStorage.setItem('sbk_lang', language);
    document.documentElement.lang = language;
  }, [language]);

  useEffect(() => {
    let unsubProfile: (() => void) | null = null;
    let unsubPrivate: (() => void) | null = null;

    const unsubAuth = onAuthStateChanged(auth, async (currentUser) => {
      if (unsubProfile) {
        unsubProfile();
        unsubProfile = null;
      }
      if (unsubPrivate) {
        unsubPrivate();
        unsubPrivate = null;
      }

      setUser(currentUser);

      if (!currentUser) {
        setProfile(null);
        setPrivateInfo(null);
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      let adminStatus =
        currentUser.emailVerified === true &&
        currentUser.email === ADMIN_BOOTSTRAP_EMAIL;

      if (!adminStatus && currentUser.emailVerified) {
        try {
          const adminDoc = await getDoc(doc(db, 'admins', currentUser.uid));
          if (adminDoc.exists()) {
            adminStatus = true;
          }
        } catch {
          adminStatus = false;
        }
      }
      setIsAdmin(adminStatus);

      if (adminStatus) {
        void seedDemoCatalogToFirestore().catch(() => {
          // Non-fatal if rules/catalog already present
        });
      }

      const profilePath = `users/${currentUser.uid}`;
      unsubProfile = onSnapshot(
        doc(db, 'users', currentUser.uid),
        (snap) => {
          if (snap.exists()) {
            const data = snap.data() as Omit<UserProfile, 'id'>;
            setProfile({ id: snap.id, ...data });
            if (data.preferredLanguage === 'en' || data.preferredLanguage === 'sw') {
              setLanguage(data.preferredLanguage);
            }
          } else {
            setProfile(null);
          }
          setAuthReady(true);
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, profilePath);
        }
      );

      const privatePath = `users/${currentUser.uid}/private/info`;
      unsubPrivate = onSnapshot(
        doc(db, 'users', currentUser.uid, 'private', 'info'),
        (snap) => {
          if (snap.exists()) {
            setPrivateInfo(snap.data() as UserPrivateInfo);
          } else {
            setPrivateInfo(null);
          }
        },
        (error) => {
          handleFirestoreError(error, OperationType.GET, privatePath);
        }
      );
    });

    return () => {
      unsubAuth();
      if (unsubProfile) unsubProfile();
      if (unsubPrivate) unsubPrivate();
    };
  }, []);

  const signInWithGoogle = async () => {
    const provider = new GoogleAuthProvider();
    provider.setCustomParameters({ prompt: 'select_account' });
    await signInWithPopup(auth, provider);
  };

  const signInEmail = async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  };

  const registerEmail = async (email: string, password: string, fullName: string) => {
    const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
    if (fullName.trim()) {
      await updateProfile(cred.user, { displayName: clampString(fullName, 80) });
    }
  };

  const logout = async () => {
    await signOut(auth);
  };

  const saveProfile = async (input: ProfileInput) => {
    if (!auth.currentUser) {
      throw new Error('Not signed in');
    }
    const uid = auth.currentUser.uid;
    const profileRef = doc(db, 'users', uid);
    const privateRef = doc(db, 'users', uid, 'private', 'info');

    const safeProfile = {
      displayName: clampString(
        input.displayName || auth.currentUser.displayName || 'Learner',
        BLUEPRINT_LIMITS.DISPLAY_NAME_MAX
      ),
      communityRole: input.communityRole,
      preferredLanguage: input.preferredLanguage,
      campLocation: clampString(
        input.campLocation || 'Kakuma 1',
        BLUEPRINT_LIMITS.CAMP_LOCATION_MAX
      ),
      headline: clampString(input.headline || '', BLUEPRINT_LIMITS.HEADLINE_MAX),
      bio: clampString(input.bio || '', BLUEPRINT_LIMITS.BIO_MAX),
      updatedAt: serverTimestamp(),
    };

    try {
      const existingSnap = await getDoc(profileRef);
      if (existingSnap.exists()) {
        await setDoc(
          profileRef,
          {
            ...safeProfile,
            createdAt: existingSnap.data().createdAt,
          },
          { merge: false }
        );
      } else {
        await setDoc(profileRef, {
          ...safeProfile,
          createdAt: serverTimestamp(),
        });
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}`);
    }

    const safePrivate = {
      email: clampString(auth.currentUser.email || '', BLUEPRINT_LIMITS.EMAIL_MAX),
      phone: clampString(input.phone || '', BLUEPRINT_LIMITS.PHONE_MAX),
      idLast4: input.idLast4.replace(/[^a-zA-Z0-9]/g, '').slice(0, BLUEPRINT_LIMITS.ID_LAST4_MAX),
      birthYear: input.birthYear.replace(/[^0-9]/g, '').slice(0, BLUEPRINT_LIMITS.BIRTH_YEAR_MAX),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(privateRef, safePrivate);
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, `users/${uid}/private/info`);
    }

    setLanguage(input.preferredLanguage);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        authReady,
        profile,
        privateInfo,
        isAdmin,
        language,
        setLanguage,
        signInWithGoogle,
        signInEmail,
        registerEmail,
        logout,
        saveProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
