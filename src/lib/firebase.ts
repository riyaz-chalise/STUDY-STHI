import { initializeApp } from 'firebase/app';
import {
  FacebookAuthProvider,
  GoogleAuthProvider,
  applyActionCode,
  confirmPasswordReset,
  createUserWithEmailAndPassword,
  deleteUser,
  getAuth,
  reload,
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
  deleteDoc,
  getDoc,
  getDocFromServer,
  initializeFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
  collection,
  getDocs,
  limit,
  orderBy,
  query,
  where,
  or,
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
const facebookProvider = new FacebookAuthProvider();

export async function signInWithGoogle(): Promise<User> {
  const cred = await signInWithPopup(auth, googleProvider);
  return cred.user;
}

export async function signInWithFacebook(): Promise<User> {
  const cred = await signInWithPopup(auth, facebookProvider);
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
    // Non-blocking: user can still study locally and resend later
  }
  return cred.user;
}

export async function resendVerificationEmail(): Promise<void> {
  if (auth.currentUser && !auth.currentUser.emailVerified) {
    await sendEmailVerification(auth.currentUser);
  }
}

export async function reloadCurrentUser(): Promise<User | null> {
  if (!auth.currentUser) return null;
  await reload(auth.currentUser);
  return auth.currentUser;
}

export async function updateAccountDisplayName(displayName: string): Promise<User> {
  if (!auth.currentUser) {
    throw new Error('Sign in required to update profile.');
  }
  const cleanName = displayName.trim().slice(0, 80);
  if (!cleanName) {
    throw new Error('Please enter a valid name.');
  }
  await updateProfile(auth.currentUser, { displayName: cleanName });
  if (auth.currentUser.emailVerified) {
    const docRef = doc(db, 'users', auth.currentUser.uid);
    const snap = await getDoc(docRef);
    if (snap.exists()) {
      await updateDoc(docRef, { displayName: cleanName, updatedAt: serverTimestamp() });
    }
  }
  return auth.currentUser;
}

export async function deleteAccountAndData(): Promise<void> {
  const user = auth.currentUser;
  if (!user) throw new Error('Sign in required to delete account.');
  try {
    if (user.emailVerified) {
      await deleteDoc(doc(db, 'users', user.uid));
      await deleteDoc(doc(db, 'sundayLeague', user.uid));
    }
  } catch {
    // Proceed to remove auth record even if optional cloud docs do not exist
  }
  await deleteUser(user);
}

export async function resetPasswordWithEmail(email: string): Promise<void> {
  await sendPasswordResetEmail(auth, email.trim());
}

export function formatAuthError(error: unknown, providerLabel = 'Sign-in'): string {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code)
      : '';
  switch (code) {
    case 'auth/popup-closed-by-user':
    case 'auth/cancelled-popup-request':
      return `${providerLabel} popup was closed before completing.`;
    case 'auth/popup-blocked':
      return 'Browser blocked the sign-in popup. Please allow popups and try again.';
    case 'auth/operation-not-allowed':
      return `${providerLabel} is not enabled yet in Firebase Console → Authentication → Sign-in method.`;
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
      return `${providerLabel} could not complete right now. You can continue using the 30-day free trial locally.`;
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
  role?: 'student' | 'parent' | 'teacher',
) {
  const path = `users/${user.uid}`;
  const docRef = doc(db, 'users', user.uid);
  const safePin = /^\d{4}$/.test(progress.focusLock.pinCode)
    ? progress.focusLock.pinCode
    : '2082';
  const payload = {
    ownerId: user.uid,
    displayName: (user.displayName || 'Study Sathi Student').slice(0, 80),
    ...(role && ['student', 'parent', 'teacher'].includes(role) ? { role } : {}),
    gradeBand,
    xp: Math.max(0, Math.min(1000000, Math.round(progress.xp))),
    streakDays: Math.max(0, Math.min(3650, Math.round(progress.streakDays))),
    coins: Math.max(0, Math.min(1000000, Math.round(progress.coins))),
    completedQuizzes: Math.max(0, Math.min(100000, Math.round(progress.completedQuizzes))),
    doubtsSolved: Math.max(0, Math.min(100000, Math.round(progress.doubtsSolved))),
    selectedPlanId: ['free', 'plus', 'premium', 'sathi', 'board-pro', 'topper-plus'].includes(progress.selectedPlanId)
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
    return snap.docs.map((d) => ({ id: d.id, ...d.data() }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function confirmPasswordResetWithCode(oobCode: string, newPassword: string): Promise<void> {
  await confirmPasswordReset(auth, oobCode.trim(), newPassword);
}

export async function verifyEmailWithCode(oobCode: string): Promise<void> {
  await applyActionCode(auth, oobCode.trim());
  if (auth.currentUser) {
    await reload(auth.currentUser);
  }
}

function generateShortCode(length = 6): string {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let out = '';
  const bytes = new Uint8Array(length);
  if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
    for (let i = 0; i < length; i++) out += alphabet[bytes[i] % alphabet.length];
  } else {
    for (let i = 0; i < length; i++) out += alphabet[Math.floor(Math.random() * alphabet.length)];
  }
  return out;
}

// Completed Study / Focus Session Logs
export async function saveStudySessionToCloud(
  userId: string,
  subject: string,
  durationMinutes: number,
) {
  const id = `sess_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `users/${userId}/studySessions/${id}`;
  try {
    await setDoc(doc(db, 'users', userId, 'studySessions', id), {
      ownerId: userId,
      subject: subject.trim().slice(0, 80) || 'General Study',
      durationMinutes: Math.max(1, Math.min(480, Math.round(durationMinutes))),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadStudySessionsFromCloud(userId: string) {
  const path = `users/${userId}/studySessions`;
  try {
    const q = query(
      collection(db, 'users', userId, 'studySessions'),
      where('ownerId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }));
  } catch {
    return [];
  }
}

// Completed Mock Exam Attempts
export async function saveExamAttemptToCloud(
  userId: string,
  topic: string,
  gradeBand: GradeBand,
  scorePercent: number,
  durationSeconds = 0,
) {
  const id = `exam_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const path = `users/${userId}/examAttempts/${id}`;
  try {
    await setDoc(doc(db, 'users', userId, 'examAttempts', id), {
      ownerId: userId,
      topic: topic.trim().slice(0, 100) || 'Practice Quiz',
      gradeBand,
      scorePercent: Math.max(0, Math.min(100, Math.round(scorePercent))),
      durationSeconds: Math.max(0, Math.min(14400, Math.round(durationSeconds))),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function loadExamAttemptsFromCloud(userId: string) {
  try {
    const q = query(
      collection(db, 'users', userId, 'examAttempts'),
      where('ownerId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }));
  } catch {
    return [];
  }
}

// Personal Study Calendar Tasks
export async function saveTaskToCloud(
  userId: string,
  title: string,
  subject: string,
  dueDate: string,
) {
  const id = `task_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  await setDoc(doc(db, 'users', userId, 'tasks', id), {
    ownerId: userId,
    title: title.trim().slice(0, 140),
    subject: subject.trim().slice(0, 60) || 'General',
    dueDate: dueDate.trim().slice(0, 20),
    completed: false,
    createdAt: serverTimestamp(),
  });
  return id;
}

export async function toggleTaskInCloud(userId: string, taskId: string, completed: boolean) {
  await updateDoc(doc(db, 'users', userId, 'tasks', taskId), { completed });
}

export async function deleteTaskFromCloud(userId: string, taskId: string) {
  await deleteDoc(doc(db, 'users', userId, 'tasks', taskId));
}

export async function loadTasksFromCloud(userId: string) {
  try {
    const q = query(
      collection(db, 'users', userId, 'tasks'),
      where('ownerId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(50),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Record<string, unknown>) }));
  } catch {
    return [];
  }
}

// Verified Parent-Student Linking
export async function ensureStudentLinkCode(user: User, gradeBand: GradeBand): Promise<string> {
  const profileRef = doc(db, 'users', user.uid);
  const snap = await getDoc(profileRef);
  const existingCode = snap.exists() ? String(snap.data().studentCode || '') : '';
  const code = /^[A-Z0-9]{6,8}$/.test(existingCode) ? existingCode : generateShortCode(6);

  if (snap.exists() && existingCode !== code) {
    await updateDoc(profileRef, { studentCode: code, updatedAt: serverTimestamp() });
  }
  await setDoc(doc(db, 'linkCodes', code), {
    studentId: user.uid,
    displayName: (user.displayName || 'Study Sathi Student').slice(0, 80),
    gradeBand,
    updatedAt: serverTimestamp(),
  });
  return code;
}

export async function requestParentStudentLink(parentUser: User, rawCode: string) {
  const code = rawCode.trim().toUpperCase().replace(/[^A-Z0-9]/g, '');
  if (!/^[A-Z0-9]{6,8}$/.test(code)) {
    throw new Error('Enter a valid 6–8 character student code.');
  }
  const codeSnap = await getDoc(doc(db, 'linkCodes', code));
  if (!codeSnap.exists()) {
    throw new Error('Student code not found. Ask the student to generate their code in Settings.');
  }
  const target = codeSnap.data() as {
    studentId: string;
    displayName: string;
    gradeBand: GradeBand;
  };
  if (target.studentId === parentUser.uid) {
    throw new Error('You cannot link your own account as a child.');
  }
  const linkId = `${parentUser.uid}_${target.studentId}`;
  await setDoc(doc(db, 'parentStudentLinks', linkId), {
    parentId: parentUser.uid,
    studentId: target.studentId,
    parentName: (parentUser.displayName || 'Parent').slice(0, 80),
    studentName: (target.displayName || 'Student').slice(0, 80),
    gradeBand: target.gradeBand || '9-10',
    status: 'pending',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  return { linkId, studentName: target.displayName, status: 'pending' as const };
}

export interface LinkRecord {
  id: string;
  parentId: string;
  studentId: string;
  parentName?: string;
  studentName?: string;
  gradeBand?: GradeBand;
  status: 'pending' | 'approved' | 'rejected';
}

export async function loadMyLinks(uid: string): Promise<LinkRecord[]> {
  try {
    const q = query(
      collection(db, 'parentStudentLinks'),
      or(where('parentId', '==', uid), where('studentId', '==', uid)),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<LinkRecord, 'id'>) }));
  } catch {
    return [];
  }
}

export async function respondToParentLink(
  linkId: string,
  status: 'approved' | 'rejected',
) {
  await updateDoc(doc(db, 'parentStudentLinks', linkId), {
    status,
    updatedAt: serverTimestamp(),
  });
}

export async function deleteParentLink(linkId: string) {
  await deleteDoc(doc(db, 'parentStudentLinks', linkId));
}

export async function loadLinkedStudentOverview(studentId: string) {
  const [profileSnap, attempts, sessions] = await Promise.all([
    getDoc(doc(db, 'users', studentId)),
    loadExamAttemptsFromCloud(studentId),
    loadStudySessionsFromCloud(studentId),
  ]);
  return {
    profile: profileSnap.exists() ? (profileSnap.data() as Record<string, unknown>) : null,
    attempts,
    sessions,
  };
}

// Teacher Class & Assignment Management
export interface TeacherClassRecord {
  id: string;
  teacherId: string;
  title: string;
  subject: string;
  gradeBand: GradeBand;
  joinCode: string;
}

export interface ClassAssignmentRecord {
  id: string;
  classId: string;
  teacherId: string;
  title: string;
  subject: string;
  instructions?: string;
  dueDate: string;
  minutes?: number;
}

export async function createTeacherClass(
  teacherId: string,
  title: string,
  subject: string,
  gradeBand: GradeBand,
): Promise<TeacherClassRecord> {
  const id = `cls_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const joinCode = generateShortCode(6);
  const record = {
    teacherId,
    title: title.trim().slice(0, 100),
    subject: subject.trim().slice(0, 60),
    gradeBand,
    joinCode,
    createdAt: serverTimestamp(),
  };
  await setDoc(doc(db, 'classes', id), record);
  return { id, teacherId, title: record.title, subject: record.subject, gradeBand, joinCode };
}

export async function loadTeacherClasses(teacherId: string): Promise<TeacherClassRecord[]> {
  try {
    const q = query(
      collection(db, 'classes'),
      where('teacherId', '==', teacherId),
      limit(30),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TeacherClassRecord, 'id'>) }));
  } catch {
    return [];
  }
}

export async function deleteTeacherClass(classId: string) {
  await deleteDoc(doc(db, 'classes', classId));
}

export async function createClassAssignment(
  teacherId: string,
  classId: string,
  input: { title: string; subject: string; instructions?: string; dueDate: string; minutes?: number },
): Promise<ClassAssignmentRecord> {
  const id = `asg_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  const payload = {
    classId,
    teacherId,
    title: input.title.trim().slice(0, 140),
    subject: input.subject.trim().slice(0, 60),
    instructions: (input.instructions || '').trim().slice(0, 800),
    dueDate: input.dueDate.trim().slice(0, 20),
    minutes: Math.max(1, Math.min(240, Math.round(Number(input.minutes) || 15))),
    createdAt: serverTimestamp(),
  };
  await setDoc(doc(db, 'classes', classId, 'assignments', id), payload);
  return { id, ...payload };
}

export async function loadClassAssignments(classId: string): Promise<ClassAssignmentRecord[]> {
  try {
    const q = query(
      collection(db, 'classes', classId, 'assignments'),
      orderBy('createdAt', 'desc'),
      limit(40),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ClassAssignmentRecord, 'id'>) }));
  } catch {
    return [];
  }
}

export async function deleteClassAssignment(classId: string, assignmentId: string) {
  await deleteDoc(doc(db, 'classes', classId, 'assignments', assignmentId));
}

// Backward-compatible aliases used by App.tsx
export const sendVerificationEmailToUser = resendVerificationEmail;
export const updateUserDisplayName = updateAccountDisplayName;

// Mistake Vault Cloud CRUD (strictly owner-scoped under users/{userId}/mistakes/{mistakeId})
export interface CloudMistakeInput {
  id: string;
  question: string;
  correctAnswer: string;
  explanation?: string;
  subject: string;
  nextReviewLabel?: string;
  mastered: boolean;
}

export async function loadMistakesFromCloud(userId: string): Promise<CloudMistakeInput[]> {
  try {
    const q = query(
      collection(db, 'users', userId, 'mistakes'),
      where('ownerId', '==', userId),
      orderBy('createdAt', 'desc'),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data() as Record<string, unknown>;
      return {
        id: d.id,
        question: String(data.question || ''),
        correctAnswer: String(data.correctAnswer || ''),
        explanation: typeof data.explanation === 'string' ? data.explanation : undefined,
        subject: String(data.subject || 'General'),
        nextReviewLabel: typeof data.nextReviewLabel === 'string' ? data.nextReviewLabel : undefined,
        mastered: Boolean(data.mastered),
      };
    });
  } catch {
    return [];
  }
}

export async function createMistakeInCloud(
  userId: string,
  item: CloudMistakeInput,
): Promise<void> {
  const safeId = item.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120) || `m_${Date.now()}`;
  const path = `users/${userId}/mistakes/${safeId}`;
  try {
    await setDoc(doc(db, 'users', userId, 'mistakes', safeId), {
      ownerId: userId,
      question: item.question.slice(0, 400),
      correctAnswer: item.correctAnswer.slice(0, 300),
      explanation: (item.explanation || '').slice(0, 400),
      subject: item.subject.slice(0, 60),
      nextReviewLabel: (item.nextReviewLabel || 'Tomorrow').slice(0, 40),
      mastered: Boolean(item.mastered),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateMistakeInCloud(
  userId: string,
  mistakeId: string,
  patch: { mastered: boolean; nextReviewLabel?: string },
): Promise<void> {
  const safeId = mistakeId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  if (!safeId) return;
  const path = `users/${userId}/mistakes/${safeId}`;
  try {
    await updateDoc(doc(db, 'users', userId, 'mistakes', safeId), {
      mastered: Boolean(patch.mastered),
      ...(patch.nextReviewLabel ? { nextReviewLabel: patch.nextReviewLabel.slice(0, 40) } : {}),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteMistakeInCloud(
  userId: string,
  mistakeId: string,
): Promise<void> {
  const safeId = mistakeId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  if (!safeId) return;
  const path = `users/${userId}/mistakes/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'mistakes', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// Learning Studio Saved Items (matches firestore.rules users/{userId}/savedContent/{itemId})
export interface CloudStudioItemInput {
  id: string;
  contentType: string;
  title: string;
  subject: string;
  topic: string;
  classLevel?: string;
  language?: string;
  level?: string;
  summary?: string;
  payloadJson: string;
}

export async function saveStudioItemToCloud(
  userId: string,
  item: CloudStudioItemInput,
): Promise<void> {
  const safeId = item.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120) || `item_${Date.now()}`;
  const path = `users/${userId}/savedContent/${safeId}`;
  const ref = doc(db, 'users', userId, 'savedContent', safeId);
  const safePayloadJson = item.payloadJson.slice(0, 120000);
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, {
        title: (item.title || 'Untitled').slice(0, 200),
        summary: (item.summary || '').slice(0, 1000),
        payloadJson: safePayloadJson,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ownerId: userId,
        contentType: (item.contentType || 'detailed_notes').slice(0, 40),
        title: (item.title || 'Untitled').slice(0, 200),
        subject: (item.subject || 'General').slice(0, 80),
        topic: (item.topic || 'General Topic').slice(0, 180),
        classLevel: (item.classLevel || '').slice(0, 20),
        language: (item.language || 'both').slice(0, 10),
        level: (item.level || '').slice(0, 40),
        summary: (item.summary || '').slice(0, 1000),
        payloadJson: safePayloadJson,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteStudioItemFromCloud(
  userId: string,
  itemId: string,
): Promise<void> {
  const safeId = itemId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  if (!safeId) return;
  const path = `users/${userId}/savedContent/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'savedContent', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// AI Tutor Conversation Threads (matches firestore.rules users/{userId}/tutorThreads/{threadId})
export interface CloudTutorThreadInput {
  id: string;
  title: string;
  subject?: string;
  classLevel?: string;
  chapter?: string;
  language?: string;
  hintFirst?: boolean;
  messagesJson: string;
}

export async function saveTutorThreadToCloud(
  userId: string,
  thread: CloudTutorThreadInput,
): Promise<void> {
  const safeId = thread.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120) || `thr_${Date.now()}`;
  const path = `users/${userId}/tutorThreads/${safeId}`;
  const ref = doc(db, 'users', userId, 'tutorThreads', safeId);
  const safeMessagesJson = thread.messagesJson.slice(0, 150000);
  const mutableFields = {
    title: (thread.title || 'Tutor Chat').slice(0, 160),
    subject: (thread.subject || 'General').slice(0, 80),
    classLevel: (thread.classLevel || '').slice(0, 20),
    chapter: (thread.chapter || '').slice(0, 160),
    language: (thread.language || 'both').slice(0, 10),
    hintFirst: Boolean(thread.hintFirst),
    messagesJson: safeMessagesJson,
    updatedAt: serverTimestamp(),
  };
  try {
    const existing = await getDoc(ref);
    if (existing.exists()) {
      await updateDoc(ref, mutableFields);
    } else {
      await setDoc(ref, {
        ownerId: userId,
        ...mutableFields,
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function deleteTutorThreadFromCloud(
  userId: string,
  threadId: string,
): Promise<void> {
  const safeId = threadId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  if (!safeId) return;
  const path = `users/${userId}/tutorThreads/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'tutorThreads', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// AI Mock Test Attempts (matches firestore.rules users/{userId}/mockAttempts/{attemptId})
export interface CloudMockAttemptInput {
  id: string;
  title: string;
  subject: string;
  topic: string;
  classLevel?: string;
  difficulty?: string;
  percentage: number;
  totalAwarded: number;
  totalMax: number;
  weakTopicsJson?: string;
  payloadJson: string;
}

export async function saveMockAttemptToCloud(
  userId: string,
  attempt: CloudMockAttemptInput,
): Promise<void> {
  const safeId = attempt.id.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120) || `mock_${Date.now()}`;
  const path = `users/${userId}/mockAttempts/${safeId}`;
  try {
    await setDoc(doc(db, 'users', userId, 'mockAttempts', safeId), {
      ownerId: userId,
      title: (attempt.title || 'Mock Test').slice(0, 180),
      subject: (attempt.subject || 'General').slice(0, 80),
      topic: (attempt.topic || 'General Topic').slice(0, 180),
      classLevel: (attempt.classLevel || '').slice(0, 20),
      difficulty: (attempt.difficulty || 'medium').slice(0, 30),
      percentage: Math.max(0, Math.min(100, Number(attempt.percentage) || 0)),
      totalAwarded: Math.max(0, Number(attempt.totalAwarded) || 0),
      totalMax: Math.max(0, Number(attempt.totalMax) || 0),
      weakTopicsJson: (attempt.weakTopicsJson || '[]').slice(0, 20000),
      payloadJson: attempt.payloadJson.slice(0, 120000),
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteMockAttemptFromCloud(
  userId: string,
  attemptId: string,
): Promise<void> {
  const safeId = attemptId.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 120);
  if (!safeId) return;
  const path = `users/${userId}/mockAttempts/${safeId}`;
  try {
    await deleteDoc(doc(db, 'users', userId, 'mockAttempts', safeId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
