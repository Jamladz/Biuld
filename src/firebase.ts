import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getFirestore,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import { ReferralRecord } from './types/wallet';

const app = initializeApp(firebaseConfig);
export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();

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
  path: string | null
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

// Validation constants synchronized verbatim with firebase-blueprint.json
export const WALLET_ID_MAX_LEN = 128;
export const TELEGRAM_FIELD_MAX_LEN = 64;
export const SAFE_ID_REGEX = /^[a-zA-Z0-9_-]+$/;
export const MAX_TOKEN_BALANCE = 1000000000000;

export function sanitizeIdField(raw: string, fallback: string, maxLen: number): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, maxLen);
  return cleaned.length >= 1 && SAFE_ID_REGEX.test(cleaned) ? cleaned : fallback;
}

export function sanitizeUsernameField(raw: string, fallback: string): string {
  const cleaned = raw.trim().slice(0, TELEGRAM_FIELD_MAX_LEN);
  return cleaned.length >= 1 ? cleaned : fallback;
}

export function clampBalance(val: number): number {
  if (!Number.isFinite(val) || val < 0) return 0;
  return Math.min(MAX_TOKEN_BALANCE, val);
}

// Validate connection to Firestore on startup
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();

export async function signInWithGooglePopup() {
  return signInWithPopup(auth, googleProvider);
}

export interface WalletBalancesPayload {
  usdtBalance: number;
  buildBalance: number;
  gramBalance: number;
  dogsBalance: number;
  notBalance: number;
}

export async function initializeZeroWalletDocument(
  uid: string,
  telegramId: string,
  telegramUsername: string
) {
  const safeUid = sanitizeIdField(uid, 'user_default', WALLET_ID_MAX_LEN);
  const safeTgId = sanitizeIdField(telegramId, '8429104', TELEGRAM_FIELD_MAX_LEN);
  const safeTgUsername = sanitizeUsernameField(telegramUsername, 'build_wallet');
  const path = `wallets/${safeUid}`;

  try {
    await setDoc(doc(db, 'wallets', safeUid), {
      ownerId: safeUid,
      telegramId: safeTgId,
      telegramUsername: safeTgUsername,
      usdtBalance: 0,
      buildBalance: 0,
      gramBalance: 0,
      dogsBalance: 0,
      notBalance: 0,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateWalletBalancesInFirestore(
  uid: string,
  balances: WalletBalancesPayload
) {
  const safeUid = sanitizeIdField(uid, 'user_default', WALLET_ID_MAX_LEN);
  const path = `wallets/${safeUid}`;

  try {
    await updateDoc(doc(db, 'wallets', safeUid), {
      usdtBalance: clampBalance(balances.usdtBalance),
      buildBalance: clampBalance(balances.buildBalance),
      gramBalance: clampBalance(balances.gramBalance),
      dogsBalance: clampBalance(balances.dogsBalance),
      notBalance: clampBalance(balances.notBalance),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

/**
 * Records an immutable referral entry in Firestore (`/referrals/ref_<referrerId>_<referredId>`).
 * Returns `{ created: true }` if newly created, `{ created: false }` if it already existed.
 */
export async function recordReferralInFirestore(
  record: ReferralRecord
): Promise<{ ok: boolean; created: boolean }> {
  const referrerId = sanitizeIdField(
    String(record.referrerTelegramId),
    '',
    TELEGRAM_FIELD_MAX_LEN
  );
  const referredId = sanitizeIdField(
    String(record.referredTelegramId),
    '',
    TELEGRAM_FIELD_MAX_LEN
  );

  if (!referrerId || !referredId || referrerId === referredId) {
    return { ok: false, created: false };
  }

  const docId = `ref_${referrerId}_${referredId}`;
  if (docId.length > WALLET_ID_MAX_LEN) {
    return { ok: false, created: false };
  }

  const docRef = doc(db, 'referrals', docId);

  try {
    const existingSnap = await getDoc(docRef);
    if (existingSnap.exists()) {
      return { ok: true, created: false };
    }

    const firstName = sanitizeUsernameField(
      record.referredFirstName || 'Telegram User',
      'Telegram User'
    );
    const lastName = (record.referredLastName || '')
      .trim()
      .slice(0, TELEGRAM_FIELD_MAX_LEN);
    const username = sanitizeUsernameField(
      (record.referredUsername || `user_${referredId}`).replace(/^@/, ''),
      `user_${referredId}`
    );
    const initials =
      (record.referredInitials || firstName.slice(0, 2).toUpperCase())
        .trim()
        .slice(0, 4) || 'TU';
    const createdAt = (record.createdAt || new Date().toISOString())
      .trim()
      .slice(0, TELEGRAM_FIELD_MAX_LEN);

    await setDoc(docRef, {
      id: docId,
      referrerTelegramId: referrerId,
      referredTelegramId: referredId,
      referredFirstName: firstName,
      referredLastName: lastName,
      referredUsername: username,
      referredInitials: initials,
      rewardBuild: 10,
      createdAt,
    });

    return { ok: true, created: true };
  } catch (error) {
    console.warn('Firestore referral write error:', error);
    return { ok: false, created: false };
  }
}

function parseFirestoreReferralDoc(data: Record<string, unknown>): ReferralRecord | null {
  const id = typeof data.id === 'string' ? data.id : '';
  const referrerTelegramId =
    typeof data.referrerTelegramId === 'string' ? data.referrerTelegramId : '';
  const referredTelegramId =
    typeof data.referredTelegramId === 'string' ? data.referredTelegramId : '';

  if (!id || !referrerTelegramId || !referredTelegramId) return null;

  return {
    id,
    referrerTelegramId,
    referredTelegramId,
    referredFirstName:
      typeof data.referredFirstName === 'string' && data.referredFirstName
        ? data.referredFirstName
        : 'Telegram User',
    referredLastName:
      typeof data.referredLastName === 'string' && data.referredLastName
        ? data.referredLastName
        : undefined,
    referredUsername:
      typeof data.referredUsername === 'string' && data.referredUsername
        ? data.referredUsername
        : `user_${referredTelegramId}`,
    referredInitials:
      typeof data.referredInitials === 'string' && data.referredInitials
        ? data.referredInitials
        : 'TU',
    rewardBuild:
      typeof data.rewardBuild === 'number' && Number.isFinite(data.rewardBuild)
        ? data.rewardBuild
        : 10,
    createdAt:
      typeof data.createdAt === 'string' && data.createdAt
        ? data.createdAt
        : new Date().toISOString(),
  };
}

/**
 * Fetches all referred users for a referrer Telegram ID directly from Firestore.
 */
export async function fetchReferralsFromFirestore(
  referrerTelegramId: string
): Promise<ReferralRecord[]> {
  const safeReferrerId = sanitizeIdField(
    String(referrerTelegramId),
    '',
    TELEGRAM_FIELD_MAX_LEN
  );
  if (!safeReferrerId) return [];

  try {
    const q = query(
      collection(db, 'referrals'),
      where('referrerTelegramId', '==', safeReferrerId)
    );
    const snap = await getDocs(q);
    const list: ReferralRecord[] = [];
    snap.forEach((docSnap) => {
      const parsed = parseFirestoreReferralDoc(
        docSnap.data() as Record<string, unknown>
      );
      if (parsed) list.push(parsed);
    });
    list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return list;
  } catch (error) {
    console.warn('Firestore referral query error:', error);
    return [];
  }
}

/**
 * Subscribes in real-time to all referrals for a given referrer Telegram ID in Firestore.
 */
export function subscribeToReferralsInFirestore(
  referrerTelegramId: string,
  onUpdate: (records: ReferralRecord[]) => void
): () => void {
  const safeReferrerId = sanitizeIdField(
    String(referrerTelegramId),
    '',
    TELEGRAM_FIELD_MAX_LEN
  );
  if (!safeReferrerId) {
    return () => {};
  }

  const q = query(
    collection(db, 'referrals'),
    where('referrerTelegramId', '==', safeReferrerId)
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const list: ReferralRecord[] = [];
      snapshot.forEach((docSnap) => {
        const parsed = parseFirestoreReferralDoc(
          docSnap.data() as Record<string, unknown>
        );
        if (parsed) list.push(parsed);
      });
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onUpdate(list);
    },
    (error) => {
      console.warn('Firestore referral onSnapshot warning:', error);
    }
  );
}
