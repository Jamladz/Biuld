import { ReferralRecord } from '../types/wallet';

export const REFERRER_REWARD_BUILD = 10;
export const REFERRED_WELCOME_BONUS_BUILD = 20;

const SAFE_TG_ID_REGEX = /^[0-9A-Za-z_-]{1,64}$/;

// In-memory referral ledger for Cloudflare Worker & Express runtime instances
const referralsByReferrer = new Map<string, ReferralRecord[]>();
const referralByReferredUser = new Map<string, ReferralRecord>();

function sanitizeTelegramId(raw: unknown): string | null {
  if (typeof raw !== 'string' && typeof raw !== 'number') return null;
  const str = String(raw).trim();
  return SAFE_TG_ID_REGEX.test(str) ? str : null;
}

function sanitizeDisplayField(raw: unknown, fallback: string): string {
  if (typeof raw !== 'string') return fallback;
  const cleaned = raw.trim().slice(0, 64);
  return cleaned.length > 0 ? cleaned : fallback;
}

export interface ClaimReferralInput {
  referrerTelegramId: string;
  referredTelegramId: string;
  referredFirstName: string;
  referredLastName?: string;
  referredUsername?: string;
  referredInitials?: string;
}

export interface ClaimReferralResult {
  ok: boolean;
  alreadyClaimed: boolean;
  bonusBuild: number;
  referrerRewardBuild: number;
  record?: ReferralRecord;
  error?: string;
}

export function processReferralClaim(
  input: ClaimReferralInput
): ClaimReferralResult {
  const referrerId = sanitizeTelegramId(input.referrerTelegramId);
  const referredId = sanitizeTelegramId(input.referredTelegramId);

  if (!referrerId || !referredId) {
    return {
      ok: false,
      alreadyClaimed: false,
      bonusBuild: 0,
      referrerRewardBuild: 0,
      error: 'Invalid Telegram user ID.',
    };
  }

  if (referrerId === referredId) {
    return {
      ok: false,
      alreadyClaimed: false,
      bonusBuild: 0,
      referrerRewardBuild: 0,
      error: 'Self-referral is not permitted.',
    };
  }

  const existing = referralByReferredUser.get(referredId);
  if (existing) {
    return {
      ok: true,
      alreadyClaimed: true,
      bonusBuild: 0,
      referrerRewardBuild: 0,
      record: existing,
    };
  }

  const firstName = sanitizeDisplayField(
    input.referredFirstName,
    'Telegram User'
  );
  const lastName = sanitizeDisplayField(input.referredLastName, '');
  const username = sanitizeDisplayField(
    input.referredUsername,
    `user_${referredId}`
  ).replace(/^@/, '');
  const initials = sanitizeDisplayField(
    input.referredInitials,
    firstName.slice(0, 2).toUpperCase()
  ).slice(0, 3);

  const record: ReferralRecord = {
    id: `ref_${referrerId}_${referredId}`,
    referrerTelegramId: referrerId,
    referredTelegramId: referredId,
    referredFirstName: firstName,
    referredLastName: lastName || undefined,
    referredUsername: username,
    referredInitials: initials,
    rewardBuild: REFERRER_REWARD_BUILD,
    createdAt: new Date().toISOString(),
  };

  referralByReferredUser.set(referredId, record);
  const currentList = referralsByReferrer.get(referrerId) ?? [];
  referralsByReferrer.set(referrerId, [record, ...currentList]);

  return {
    ok: true,
    alreadyClaimed: false,
    bonusBuild: REFERRED_WELCOME_BONUS_BUILD,
    referrerRewardBuild: REFERRER_REWARD_BUILD,
    record,
  };
}

export function getReferralsForReferrer(referrerTelegramId: string): {
  ok: boolean;
  referrerTelegramId: string;
  totalEarnedBuild: number;
  referrals: ReferralRecord[];
} {
  const referrerId = sanitizeTelegramId(referrerTelegramId);
  if (!referrerId) {
    return {
      ok: false,
      referrerTelegramId: '',
      totalEarnedBuild: 0,
      referrals: [],
    };
  }

  const list = referralsByReferrer.get(referrerId) ?? [];
  return {
    ok: true,
    referrerTelegramId: referrerId,
    totalEarnedBuild: list.length * REFERRER_REWARD_BUILD,
    referrals: list,
  };
}

/**
 * Universal Web Fetch API handler for `/api/referrals` and `/api/referrals/claim`
 * used by Cloudflare Workers (`worker.ts`)
 */
export async function handleReferralWorkerRequest(
  request: Request
): Promise<Response | null> {
  const url = new URL(request.url);

  if (
    request.method === 'OPTIONS' &&
    url.pathname.startsWith('/api/referrals')
  ) {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });
  }

  if (url.pathname === '/api/referrals' && request.method === 'GET') {
    const referrerId = url.searchParams.get('referrerId') || '';
    const result = getReferralsForReferrer(referrerId);
    return Response.json(result, {
      status: result.ok ? 200 : 400,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'no-store',
      },
    });
  }

  if (url.pathname === '/api/referrals/claim' && request.method === 'POST') {
    try {
      const body = (await request.json()) as Partial<ClaimReferralInput>;
      const result = processReferralClaim({
        referrerTelegramId: String(body.referrerTelegramId ?? ''),
        referredTelegramId: String(body.referredTelegramId ?? ''),
        referredFirstName: String(body.referredFirstName ?? 'Telegram User'),
        referredLastName: body.referredLastName
          ? String(body.referredLastName)
          : undefined,
        referredUsername: body.referredUsername
          ? String(body.referredUsername)
          : undefined,
        referredInitials: body.referredInitials
          ? String(body.referredInitials)
          : undefined,
      });

      return Response.json(result, {
        status: result.ok ? 200 : 400,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'no-store',
        },
      });
    } catch {
      return Response.json(
        { ok: false, error: 'Invalid JSON request payload.' },
        { status: 400 }
      );
    }
  }

  return null;
}
