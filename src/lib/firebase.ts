import { initializeApp } from 'firebase/app';
import {
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  getAuth,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  type User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  getDocFromServer,
  initializeFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
  collection,
  deleteDoc,
  getDocs,
  limit,
  orderBy,
  query,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';
import { GradeBand, ProgressState } from '../types/study';

const app = initializeApp(firebaseConfig);
export const db = initializeFirestore(
  app,
  typeof window !== 'undefined'
    ? {
        experimentalForceLongPolling: true,
        experimentalLongPollingOptions: { timeoutSeconds: 15 },
        ignoreUndefinedProperties: true,
      }
    : { ignoreUndefinedProperties: true },
  firebaseConfig.firestoreDatabaseId,
);
export const auth = getAuth(app);

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

// Startup connection verification (permission-denied confirms backend is reachable)
export async function testConnection(): Promise<'connected' | 'offline'> {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
    return 'connected';
  } catch (error) {
    const code =
      typeof error === 'object' && error !== null && 'code' in error
        ? String((error as { code?: unknown }).code)
        : '';
    const message = error instanceof Error ? error.message : String(error);
    if (code === 'permission-denied' || message.includes('Missing or insufficient permissions')) {
      return 'connected';
    }
    if (
      code === 'unavailable' ||
      message.includes('the client is offline') ||
      message.includes('Could not reach Cloud Firestore')
    ) {
      console.warn('Firestore backend is currently unreachable; running in local offline mode.');
      return 'offline';
    }
    return 'connected';
  }
}

if (typeof window !== 'undefined') {
  void testConnection();
}

const googleProvider = new GoogleAuthProvider();

export async function signInWithGoogle(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function signInWithEmail(email: string, password: string): Promise<User> {
  const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
  return cred.user;
}

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName?: string,
): Promise<User> {
  const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
  const cleanName = displayName?.trim();
  if (cleanName) {
    await updateProfile(cred.user, { displayName: cleanName.slice(0, 80) });
  }
  try {
    await sendEmailVerification(cred.user);
  } catch {
    // Do not block account creation if verification email cannot send immediately
  }
  return cred.user;
}

export async function sendVerificationEmailToUser(user: User): Promise<void> {
  await sendEmailVerification(user);
}

export async function updateUserDisplayName(user: User, displayName: string): Promise<void> {
  const cleanName = displayName.trim().slice(0, 80);
  if (!cleanName) return;
  await updateProfile(user, { displayName: cleanName });
}

export async function resetPasswordWithEmail(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export function formatAuthError(error: unknown, providerLabel = 'Sign-in'): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  const host = typeof window !== 'undefined' ? window.location.hostname : '';
  if (code) {
    console.warn(`[Study Sathi Auth] ${providerLabel} failed with code:`, code);
  }
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return `${providerLabel} popup was closed before completing.`;
    case 'auth/popup-blocked':
      return 'Browser blocked the sign-in popup. Please allow popups for this site and try again.';
    case 'auth/unauthorized-domain':
      return `Add "${host}" under Firebase Console → Authentication → Settings → Authorized domains, then retry ${providerLabel}.`;
    case 'auth/operation-not-allowed':
      return `${providerLabel} is not enabled yet in Firebase Console → Authentication → Sign-in method.`;
    case 'auth/invalid-api-key':
      return 'Firebase API key is invalid or restricted. Check Firebase Console → Project Settings.';
    case 'auth/network-request-failed':
      return 'Network error contacting Google Sign-In. Check your internet connection and try again.';
    case 'auth/internal-error':
      return `${providerLabel} hit a browser/domain error. Confirm "${host}" is in Firebase Authorized domains and third-party cookies/popups are allowed.`;
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please double-check or create a free account.';
    case 'auth/email-already-in-use':
      return 'An account already exists for this email. Switch to Sign In instead.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/account-exists-with-different-credential':
      return 'This email is already linked to another sign-in method (try Google or Email).';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a minute and try again.';
    default:
      return `${providerLabel} failed${code ? ` (${code})` : ''}. You can also sign in with Email/Password or continue locally.`;
  }
}

export async function signOutUser(): Promise<void> {
  await signOut(auth);
}

export async function loadStudyProfileFromCloud(userId: string) {
  const path = `users/${userId}`;
  try {
    const snap = await getDoc(doc(db, 'users', userId));
    return snap.exists() ? snap.data() : null;
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveStudyProfileToCloud(
  user: User,
  gradeBand: GradeBand,
  progress: ProgressState,
) {
  const path = `users/${user.uid}`;
  const docRef = doc(db, 'users', user.uid);
  const safePin = /^\d{4}$/.test(progress.focusLock.pinCode)
    ? progress.focusLock.pinCode
    : '2082';
  const payload = {
    ownerId: user.uid,
    displayName: (user.displayName || 'Study Sathi Student').slice(0, 80),
    gradeBand,
    xp: Math.max(0, Math.min(1000000, Math.round(progress.xp))),
    streakDays: Math.max(0, Math.min(3650, Math.round(progress.streakDays))),
    coins: Math.max(0, Math.min(1000000, Math.round(progress.coins))),
    completedQuizzes: Math.max(0, Math.min(100000, Math.round(progress.completedQuizzes))),
    doubtsSolved: Math.max(0, Math.min(100000, Math.round(progress.doubtsSolved))),
    selectedPlanId: ['free', 'sathi', 'board-pro', 'topper-plus'].includes(progress.selectedPlanId)
      ? progress.selectedPlanId
      : 'free',
    offlineEnabled: Boolean(progress.offlineEnabled),
    leagueRegistered: Boolean(progress.leagueRegistered),
    focusLockEnabled: Boolean(progress.focusLock.enabled),
    focusStartTime: (progress.focusLock.startTime || '19:00').slice(0, 10),
    focusEndTime: (progress.focusLock.endTime || '21:00').slice(0, 10),
    parentPin: safePin,
    rewardTitle: (progress.rewardGoal.title || 'Friday momo treat').slice(0, 100),
    rewardTargetStreak: Math.max(1, Math.min(365, Math.round(progress.rewardGoal.targetStreakDays))),
  };

  try {
    const existing = await getDoc(docRef);
    if (existing.exists()) {
      const { ownerId: _omit, ...updatePayload } = payload;
      await updateDoc(docRef, {
        ...updatePayload,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(docRef, {
        ...payload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function submitLeagueScore(
  user: User,
  district: string,
  gradeBand: GradeBand,
  score: number,
  xp: number,
) {
  const path = `sundayLeague/${user.uid}`;
  const docRef = doc(db, 'sundayLeague', user.uid);
  const cleanPayload = {
    ownerId: user.uid,
    displayName: (user.displayName || 'Nepali Learner').slice(0, 60),
    district: (district || 'Kathmandu').slice(0, 40),
    gradeBand,
    score: Math.max(0, Math.min(100, Math.round(score))),
    xp: Math.max(0, Math.min(1000000, Math.round(xp))),
    updatedAt: serverTimestamp(),
  };
  try {
    const existing = await getDoc(docRef);
    if (existing.exists()) {
      const { ownerId: _omit, ...upd } = cleanPayload;
      await updateDoc(docRef, upd);
    } else {
      await setDoc(docRef, cleanPayload);
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function loadLeagueLeaderboard() {
  const path = 'sundayLeague';
  try {
    const q = query(
      collection(db, path),
      where('score', '>=', 0),
      orderBy('score', 'desc'),
      limit(20),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...d.data() })) as {
      id: string;
      ownerId: string;
      displayName: string;
      district: string;
      gradeBand: GradeBand;
      score: number;
      xp: number;
    }[];
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function loadMistakesFromCloud(userId: string) {
  const path = `users/${userId}/mistakes`;
  try {
    const q = query(
      collection(db, 'users', userId, 'mistakes'),
      where('ownerId', '==', userId),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      const createdAtMs =
        data.createdAt && typeof data.createdAt.toMillis === 'function'
          ? data.createdAt.toMillis()
          : Date.now();
      return {
        id: d.id,
        question: String(data.question || ''),
        correctAnswer: String(data.correctAnswer || ''),
        explanation: String(data.explanation || ''),
        subject: String(data.subject || 'General'),
        nextReviewLabel: String(data.nextReviewLabel || 'Due today'),
        mastered: Boolean(data.mastered),
        addedAt: createdAtMs,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createMistakeInCloud(
  user: User,
  mistake: {
    id: string;
    question: string;
    correctAnswer: string;
    explanation: string;
    subject: string;
    nextReviewLabel: string;
    mastered: boolean;
  },
) {
  const safeId = mistake.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120) || `mv-${Date.now()}`;
  const path = `users/${user.uid}/mistakes/${safeId}`;
  try {
    await setDoc(doc(db, 'users', user.uid, 'mistakes', safeId), {
      ownerId: user.uid,
      question: mistake.question.trim().slice(0, 400),
      correctAnswer: mistake.correctAnswer.trim().slice(0, 300),
      explanation: (mistake.explanation || '').trim().slice(0, 400),
      subject: (mistake.subject || 'General').trim().slice(0, 60),
      nextReviewLabel: (mistake.nextReviewLabel || 'Due today').trim().slice(0, 40),
      mastered: Boolean(mistake.mastered),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMistakeInCloud(
  user: User,
  mistakeId: string,
  mastered: boolean,
  nextReviewLabel = 'Mastered',
) {
  const safeId = mistakeId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  if (!safeId) return;
  const path = `users/${user.uid}/mistakes/${safeId}`;
  try {
    await updateDoc(doc(db, 'users', user.uid, 'mistakes', safeId), {
      mastered: Boolean(mastered),
      nextReviewLabel: nextReviewLabel.slice(0, 40),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMistakeInCloud(user: User, mistakeId: string) {
  const safeId = mistakeId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  if (!safeId) return;
  const path = `users/${user.uid}/mistakes/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', user.uid, 'mistakes', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

