/**
 * Phase 0: Security Rules Specification Test Suite
 * Verifies that all Dirty Dozen attack payloads against /wallets/{walletId} and /referrals/{referralId} are denied.
 */

export interface DirtyDozenTestCase {
  id: number;
  name: string;
  auth: { uid: string; email_verified: boolean } | null;
  path: string;
  operation: 'get' | 'list' | 'create' | 'update' | 'delete';
  payload?: Record<string, unknown>;
  expected: 'PERMISSION_DENIED';
}

export const DIRTY_DOZEN_TESTS: DirtyDozenTestCase[] = [
  {
    id: 1,
    name: 'Unauthenticated wallet creation',
    auth: null,
    path: '/wallets/user_1',
    operation: 'create',
    payload: { ownerId: 'user_1', usdtBalance: 0 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 2,
    name: 'Unverified email wallet write',
    auth: { uid: 'user_1', email_verified: false },
    path: '/wallets/user_1',
    operation: 'create',
    payload: { ownerId: 'user_1', usdtBalance: 0 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 3,
    name: 'Cross-user identity spoofing',
    auth: { uid: 'attacker_1', email_verified: true },
    path: '/wallets/victim_1',
    operation: 'get',
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 4,
    name: 'Path ID poisoning attack',
    auth: { uid: 'bad$id!', email_verified: true },
    path: '/wallets/bad$id!',
    operation: 'create',
    payload: { ownerId: 'bad$id!' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 5,
    name: 'Shadow field injection (isAdmin)',
    auth: { uid: 'user_1', email_verified: true },
    path: '/wallets/user_1',
    operation: 'update',
    payload: { usdtBalance: 10, isAdmin: true },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 6,
    name: 'Negative balance exploit',
    auth: { uid: 'user_1', email_verified: true },
    path: '/wallets/user_1',
    operation: 'update',
    payload: { usdtBalance: -100 },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 7,
    name: 'Value type poisoning on balance',
    auth: { uid: 'user_1', email_verified: true },
    path: '/wallets/user_1',
    operation: 'update',
    payload: { buildBalance: '999999' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 8,
    name: 'Oversized telegramUsername string (> 64 chars)',
    auth: { uid: 'user_1', email_verified: true },
    path: '/wallets/user_1',
    operation: 'update',
    payload: { telegramUsername: 'a'.repeat(120) },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 9,
    name: 'Immutable ownerId modification on update',
    auth: { uid: 'user_1', email_verified: true },
    path: '/wallets/user_1',
    operation: 'update',
    payload: { ownerId: 'user_2' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 10,
    name: 'Immutable createdAt modification on update',
    auth: { uid: 'user_1', email_verified: true },
    path: '/wallets/user_1',
    operation: 'update',
    payload: { createdAt: '2020-01-01T00:00:00Z' },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 11,
    name: 'Self-referral exploit on /referrals',
    auth: null,
    path: '/referrals/ref_100_100',
    operation: 'create',
    payload: {
      id: 'ref_100_100',
      referrerTelegramId: '100',
      referredTelegramId: '100',
      rewardBuild: 10,
    },
    expected: 'PERMISSION_DENIED',
  },
  {
    id: 12,
    name: 'Referral tampering or forged rewardBuild on /referrals',
    auth: null,
    path: '/referrals/ref_100_200',
    operation: 'update',
    payload: { rewardBuild: 99999 },
    expected: 'PERMISSION_DENIED',
  },
];
