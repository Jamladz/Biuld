import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import {
  doc,
  getDocFromServer,
  getFirestore,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';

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
