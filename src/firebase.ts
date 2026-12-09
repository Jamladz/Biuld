import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider, signInWithPopup } from 'firebase/auth';
import {
  collection,
  doc,
  getDoc,
  getDocs,
  getFirestore,
  initializeFirestore,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  setDoc,
  setLogLevel,
  updateDoc,
  where,
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  ReferralRecord,
  TelegramUserDirectoryRecord,
  WithdrawalRequestRecord,
  WithdrawalStatus,
} from './types/wallet';

// Silence internal @firebase/firestore WebChannel 10s offline probe warnings
// while auto-detecting long-polling for restricted iframe / Telegram WebView networks
setLogLevel('silent');

const app = initializeApp(firebaseConfig);

function createFirestoreInstance() {
  try {
    return initializeFirestore(
      app,
      {
        experimentalAutoDetectLongPolling: true,
      },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
}

export const db = createFirestoreInstance();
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

let firestoreQuotaCooldownUntilMs = 0;

function isFirestoreQuotaCooldownActive(): boolean {
  return Date.now() < firestoreQuotaCooldownUntilMs;
}

function checkAndMarkFirestoreQuotaError(error: unknown): boolean {
  const msg =
    error instanceof Error
      ? `${error.name} ${error.message}`
      : String(error ?? '');
  const lower = msg.toLowerCase();
  if (
    lower.includes('resource-exhausted') ||
    lower.includes('resource_exhausted') ||
    lower.includes('quota') ||
    lower.includes('429')
  ) {
    firestoreQuotaCooldownUntilMs = Date.now() + 5 * 60 * 1000;
    return true;
  }
  return false;
}

// Warm connection to Firestore on startup without throwing on offline/long-polling fallback
async function testConnection() {
  if (isFirestoreQuotaCooldownActive()) return;
  try {
    await getDoc(doc(db, 'test', 'connection'));
  } catch (err) {
    checkAndMarkFirestoreQuotaError(err);
  }
}

void testConnection();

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
  if (isFirestoreQuotaCooldownActive()) return;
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
    if (checkAndMarkFirestoreQuotaError(error)) return;
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateWalletBalancesInFirestore(
  uid: string,
  balances: WalletBalancesPayload
) {
  if (isFirestoreQuotaCooldownActive()) return;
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
    if (checkAndMarkFirestoreQuotaError(error)) return;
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
  if (isFirestoreQuotaCooldownActive()) {
    return { ok: false, created: false };
  }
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
    checkAndMarkFirestoreQuotaError(error);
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
  if (isFirestoreQuotaCooldownActive()) return [];
  const safeReferrerId = sanitizeIdField(
    String(referrerTelegramId),
    '',
    TELEGRAM_FIELD_MAX_LEN
  );
  if (!safeReferrerId) return [];

  try {
    const q = query(
      collection(db, 'referrals'),
      where('referrerTelegramId', '==', safeReferrerId),
      limit(250)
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
    checkAndMarkFirestoreQuotaError(error);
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
  if (isFirestoreQuotaCooldownActive()) {
    return () => {};
  }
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
    where('referrerTelegramId', '==', safeReferrerId),
    limit(250)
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
      checkAndMarkFirestoreQuotaError(error);
    }
  );
}

/**
 * Synchronizes a Telegram Mini App user's profile, token balances, and referral count to Firestore (`/telegram_users/{telegramId}`).
 * Uses a single `setDoc` operation (compliant with both `create` and `update` rules) to avoid an extra read unit.
 */
export async function syncTelegramUserDirectoryInFirestore(
  record: TelegramUserDirectoryRecord
): Promise<boolean> {
  if (isFirestoreQuotaCooldownActive()) return false;
  const safeTgId = sanitizeIdField(
    String(record.telegramId),
    '',
    TELEGRAM_FIELD_MAX_LEN
  );
  if (!safeTgId) return false;

  const username = sanitizeUsernameField(
    (record.username || `user_${safeTgId}`).replace(/^@/, ''),
    `user_${safeTgId}`
  );
  const firstName = sanitizeUsernameField(
    record.firstName || 'Telegram User',
    'Telegram User'
  );
  const lastName = (record.lastName || '').trim().slice(0, TELEGRAM_FIELD_MAX_LEN);
  const initials =
    (record.initials || firstName.slice(0, 2).toUpperCase()).trim().slice(0, 4) ||
    'TU';
  const updatedAt = (record.updatedAt || new Date().toISOString())
    .trim()
    .slice(0, TELEGRAM_FIELD_MAX_LEN);

  const payload = {
    telegramId: safeTgId,
    username,
    firstName,
    lastName,
    initials,
    usdtBalance: clampBalance(record.usdtBalance),
    buildBalance: clampBalance(record.buildBalance),
    gramBalance: clampBalance(record.gramBalance),
    dogsBalance: clampBalance(record.dogsBalance),
    notBalance: clampBalance(record.notBalance),
    referralsCount: Math.max(
      0,
      Math.min(1000000000, Math.floor(record.referralsCount || 0))
    ),
    updatedAt,
  };

  try {
    await setDoc(doc(db, 'telegram_users', safeTgId), payload);
    return true;
  } catch (error) {
    checkAndMarkFirestoreQuotaError(error);
    return false;
  }
}

function parseTelegramUserDirectoryDoc(
  data: Record<string, unknown>
): TelegramUserDirectoryRecord | null {
  const telegramId =
    typeof data.telegramId === 'string' ? data.telegramId.trim() : '';
  if (!telegramId) return null;

  return {
    telegramId,
    username:
      typeof data.username === 'string' && data.username
        ? data.username
        : `user_${telegramId}`,
    firstName:
      typeof data.firstName === 'string' && data.firstName
        ? data.firstName
        : 'Telegram User',
    lastName:
      typeof data.lastName === 'string' && data.lastName
        ? data.lastName
        : undefined,
    initials:
      typeof data.initials === 'string' && data.initials ? data.initials : 'TU',
    usdtBalance:
      typeof data.usdtBalance === 'number' && Number.isFinite(data.usdtBalance)
        ? data.usdtBalance
        : 0,
    buildBalance:
      typeof data.buildBalance === 'number' && Number.isFinite(data.buildBalance)
        ? data.buildBalance
        : 0,
    gramBalance:
      typeof data.gramBalance === 'number' && Number.isFinite(data.gramBalance)
        ? data.gramBalance
        : 0,
    dogsBalance:
      typeof data.dogsBalance === 'number' && Number.isFinite(data.dogsBalance)
        ? data.dogsBalance
        : 0,
    notBalance:
      typeof data.notBalance === 'number' && Number.isFinite(data.notBalance)
        ? data.notBalance
        : 0,
    referralsCount:
      typeof data.referralsCount === 'number' &&
      Number.isFinite(data.referralsCount)
        ? data.referralsCount
        : 0,
    updatedAt:
      typeof data.updatedAt === 'string' && data.updatedAt
        ? data.updatedAt
        : new Date().toISOString(),
  };
}

export async function fetchAdminUsersFromFirestore(): Promise<
  TelegramUserDirectoryRecord[]
> {
  if (isFirestoreQuotaCooldownActive()) return [];
  try {
    const q = query(collection(db, 'telegram_users'), limit(250));
    const snap = await getDocs(q);
    const list: TelegramUserDirectoryRecord[] = [];
    snap.forEach((docSnap) => {
      const parsed = parseTelegramUserDirectoryDoc(
        docSnap.data() as Record<string, unknown>
      );
      if (parsed) list.push(parsed);
    });
    list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    return list;
  } catch (error) {
    checkAndMarkFirestoreQuotaError(error);
    return [];
  }
}

export function subscribeToAdminUsersInFirestore(
  onUpdate: (users: TelegramUserDirectoryRecord[]) => void
): () => void {
  if (isFirestoreQuotaCooldownActive()) {
    return () => {};
  }
  const q = query(collection(db, 'telegram_users'), limit(250));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: TelegramUserDirectoryRecord[] = [];
      snapshot.forEach((docSnap) => {
        const parsed = parseTelegramUserDirectoryDoc(
          docSnap.data() as Record<string, unknown>
        );
        if (parsed) list.push(parsed);
      });
      list.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
      onUpdate(list);
    },
    (error) => {
      checkAndMarkFirestoreQuotaError(error);
    }
  );
}

/**
 * Records a new TON withdrawal request in Firestore (`/withdrawals/{withdrawalId}`).
 */
export async function recordWithdrawalRequestInFirestore(
  request: WithdrawalRequestRecord
): Promise<boolean> {
  if (isFirestoreQuotaCooldownActive()) return false;
  const safeId = sanitizeIdField(request.id, '', WALLET_ID_MAX_LEN);
  const safeTgId = sanitizeIdField(
    String(request.telegramId),
    '',
    TELEGRAM_FIELD_MAX_LEN
  );
  if (!safeId || !safeTgId) return false;

  const validAssetIds = ['usdt', 'build', 'gram', 'dogs', 'not'];
  const assetId = validAssetIds.includes(request.assetId)
    ? request.assetId
    : 'gram';
  const assetSymbol = assetId.toUpperCase();
  const amount = Math.max(0.000001, clampBalance(request.amount));
  const walletAddress = request.walletAddress.trim().slice(0, 128);
  if (walletAddress.length < 10) return false;

  const createdAt = (request.createdAt || new Date().toISOString())
    .trim()
    .slice(0, TELEGRAM_FIELD_MAX_LEN);
  const updatedAt = (request.updatedAt || createdAt)
    .trim()
    .slice(0, TELEGRAM_FIELD_MAX_LEN);

  try {
    await setDoc(doc(db, 'withdrawals', safeId), {
      id: safeId,
      telegramId: safeTgId,
      telegramUsername: sanitizeUsernameField(
        (request.telegramUsername || `user_${safeTgId}`).replace(/^@/, ''),
        `user_${safeTgId}`
      ),
      firstName: sanitizeUsernameField(
        request.firstName || 'Telegram User',
        'Telegram User'
      ),
      lastName: (request.lastName || '').trim().slice(0, TELEGRAM_FIELD_MAX_LEN),
      assetId,
      assetSymbol,
      amount,
      walletAddress,
      status: 'pending',
      createdAt,
      updatedAt,
    });
    return true;
  } catch (error) {
    checkAndMarkFirestoreQuotaError(error);
    return false;
  }
}

export async function updateWithdrawalStatusInFirestore(
  withdrawalId: string,
  status: 'approved' | 'rejected'
): Promise<boolean> {
  if (isFirestoreQuotaCooldownActive()) return false;
  const safeId = sanitizeIdField(withdrawalId, '', WALLET_ID_MAX_LEN);
  if (!safeId) return false;

  try {
    await updateDoc(doc(db, 'withdrawals', safeId), {
      status,
      updatedAt: new Date().toISOString().slice(0, TELEGRAM_FIELD_MAX_LEN),
    });
    return true;
  } catch (error) {
    checkAndMarkFirestoreQuotaError(error);
    return false;
  }
}

function parseWithdrawalDoc(
  data: Record<string, unknown>
): WithdrawalRequestRecord | null {
  const id = typeof data.id === 'string' ? data.id.trim() : '';
  const telegramId =
    typeof data.telegramId === 'string' ? data.telegramId.trim() : '';
  const walletAddress =
    typeof data.walletAddress === 'string' ? data.walletAddress.trim() : '';
  if (!id || !telegramId || !walletAddress) return null;

  const rawStatus = typeof data.status === 'string' ? data.status : 'pending';
  const status: WithdrawalStatus =
    rawStatus === 'approved' || rawStatus === 'rejected'
      ? rawStatus
      : 'pending';

  return {
    id,
    telegramId,
    telegramUsername:
      typeof data.telegramUsername === 'string' && data.telegramUsername
        ? data.telegramUsername
        : `user_${telegramId}`,
    firstName:
      typeof data.firstName === 'string' && data.firstName
        ? data.firstName
        : 'Telegram User',
    lastName:
      typeof data.lastName === 'string' && data.lastName
        ? data.lastName
        : undefined,
    assetId:
      typeof data.assetId === 'string' && data.assetId ? data.assetId : 'gram',
    assetSymbol:
      typeof data.assetSymbol === 'string' && data.assetSymbol
        ? data.assetSymbol
        : 'GRAM',
    amount:
      typeof data.amount === 'number' && Number.isFinite(data.amount)
        ? data.amount
        : 0,
    walletAddress,
    status,
    createdAt:
      typeof data.createdAt === 'string' && data.createdAt
        ? data.createdAt
        : new Date().toISOString(),
    updatedAt:
      typeof data.updatedAt === 'string' && data.updatedAt
        ? data.updatedAt
        : new Date().toISOString(),
  };
}

export async function fetchAdminWithdrawalsFromFirestore(): Promise<
  WithdrawalRequestRecord[]
> {
  if (isFirestoreQuotaCooldownActive()) return [];
  try {
    const q = query(collection(db, 'withdrawals'), limit(250));
    const snap = await getDocs(q);
    const list: WithdrawalRequestRecord[] = [];
    snap.forEach((docSnap) => {
      const parsed = parseWithdrawalDoc(
        docSnap.data() as Record<string, unknown>
      );
      if (parsed) list.push(parsed);
    });
    list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return list;
  } catch (error) {
    checkAndMarkFirestoreQuotaError(error);
    return [];
  }
}

export function subscribeToAdminWithdrawalsInFirestore(
  onUpdate: (withdrawals: WithdrawalRequestRecord[]) => void
): () => void {
  if (isFirestoreQuotaCooldownActive()) {
    return () => {};
  }
  const q = query(collection(db, 'withdrawals'), limit(250));
  return onSnapshot(
    q,
    (snapshot) => {
      const list: WithdrawalRequestRecord[] = [];
      snapshot.forEach((docSnap) => {
        const parsed = parseWithdrawalDoc(
          docSnap.data() as Record<string, unknown>
        );
        if (parsed) list.push(parsed);
      });
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onUpdate(list);
    },
    (error) => {
      checkAndMarkFirestoreQuotaError(error);
    }
  );
}

export async function fetchUserWithdrawalsFromFirestore(
  telegramId: string
): Promise<WithdrawalRequestRecord[]> {
  if (isFirestoreQuotaCooldownActive()) return [];
  const safeTgId = sanitizeIdField(
    String(telegramId),
    '',
    TELEGRAM_FIELD_MAX_LEN
  );
  if (!safeTgId) return [];

  try {
    const q = query(
      collection(db, 'withdrawals'),
      where('telegramId', '==', safeTgId),
      limit(100)
    );
    const snap = await getDocs(q);
    const list: WithdrawalRequestRecord[] = [];
    snap.forEach((docSnap) => {
      const parsed = parseWithdrawalDoc(
        docSnap.data() as Record<string, unknown>
      );
      if (parsed) list.push(parsed);
    });
    list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    return list;
  } catch (error) {
    checkAndMarkFirestoreQuotaError(error);
    return [];
  }
}

export function subscribeToUserWithdrawalsInFirestore(
  telegramId: string,
  onUpdate: (withdrawals: WithdrawalRequestRecord[]) => void
): () => void {
  if (isFirestoreQuotaCooldownActive()) {
    return () => {};
  }
  const safeTgId = sanitizeIdField(
    String(telegramId),
    '',
    TELEGRAM_FIELD_MAX_LEN
  );
  if (!safeTgId) {
    return () => {};
  }

  const q = query(
    collection(db, 'withdrawals'),
    where('telegramId', '==', safeTgId),
    limit(100)
  );
  return onSnapshot(
    q,
    (snapshot) => {
      const list: WithdrawalRequestRecord[] = [];
      snapshot.forEach((docSnap) => {
        const parsed = parseWithdrawalDoc(
          docSnap.data() as Record<string, unknown>
        );
        if (parsed) list.push(parsed);
      });
      list.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      onUpdate(list);
    },
    (error) => {
      checkAndMarkFirestoreQuotaError(error);
    }
  );
}

