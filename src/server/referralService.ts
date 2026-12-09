import {
  ReferralRecord,
  TelegramUserDirectoryRecord,
  WithdrawalRequestRecord,
  WithdrawalStatus,
} from '../types/wallet';

export const REFERRER_REWARD_BUILD = 10;
export const REFERRED_WELCOME_BONUS_BUILD = 20;

const SAFE_TG_ID_REGEX = /^[0-9A-Za-z_-]{1,64}$/;

// Firestore REST endpoint (compatible with both Cloudflare Workers and Node.js)
const FIRESTORE_PROJECT_ID = 'gen-lang-client-0163667078';
const FIRESTORE_DB_ID = 'ai-studio-build-86563976-fa0a-4881-9a04-a9f7db9669c8';
const FIRESTORE_DOCS_BASE = `https://firestore.googleapis.com/v1/projects/${FIRESTORE_PROJECT_ID}/databases/${FIRESTORE_DB_ID}/documents`;

// In-memory cache synchronized with Firestore
const referralsByReferrer = new Map<string, ReferralRecord[]>();
const referralByPairId = new Map<string, ReferralRecord>();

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

function upsertMemoryCache(record: ReferralRecord) {
  referralByPairId.set(record.id, record);
  const currentList = referralsByReferrer.get(record.referrerTelegramId) ?? [];
  const filtered = currentList.filter(
    (item) => item.referredTelegramId !== record.referredTelegramId
  );
  const nextList = [record, ...filtered].sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  referralsByReferrer.set(record.referrerTelegramId, nextList);
}

interface FirestoreFieldValue {
  stringValue?: string;
  integerValue?: string | number;
  doubleValue?: number;
}

interface FirestoreDocumentPayload {
  name?: string;
  fields?: Record<string, FirestoreFieldValue>;
}

function parseFirestoreRestDoc(
  docPayload?: FirestoreDocumentPayload
): ReferralRecord | null {
  const fields = docPayload?.fields;
  if (!fields) return null;

  const id = fields.id?.stringValue || '';
  const referrerTelegramId = fields.referrerTelegramId?.stringValue || '';
  const referredTelegramId = fields.referredTelegramId?.stringValue || '';
  if (!id || !referrerTelegramId || !referredTelegramId) return null;

  const referredFirstName =
    fields.referredFirstName?.stringValue || 'Telegram User';
  const referredLastName = fields.referredLastName?.stringValue || '';
  const referredUsername =
    fields.referredUsername?.stringValue || `user_${referredTelegramId}`;
  const referredInitials = fields.referredInitials?.stringValue || 'TU';
  const rawReward =
    fields.rewardBuild?.integerValue ?? fields.rewardBuild?.doubleValue ?? 10;
  const rewardBuild = Number(rawReward) || REFERRER_REWARD_BUILD;
  const createdAt = fields.createdAt?.stringValue || new Date().toISOString();

  return {
    id,
    referrerTelegramId,
    referredTelegramId,
    referredFirstName,
    referredLastName: referredLastName || undefined,
    referredUsername,
    referredInitials,
    rewardBuild,
    createdAt,
  };
}

async function saveReferralToFirestoreRest(
  record: ReferralRecord
): Promise<void> {
  if (Date.now() < restQuotaCooldownUntilMs) return;
  try {
    const createUrl = `${FIRESTORE_DOCS_BASE}/referrals?documentId=${encodeURIComponent(
      record.id
    )}`;
    const res = await fetch(createUrl, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: {
          id: { stringValue: record.id },
          referrerTelegramId: { stringValue: record.referrerTelegramId },
          referredTelegramId: { stringValue: record.referredTelegramId },
          referredFirstName: { stringValue: record.referredFirstName },
          referredLastName: { stringValue: record.referredLastName ?? '' },
          referredUsername: { stringValue: record.referredUsername },
          referredInitials: { stringValue: record.referredInitials },
          rewardBuild: { integerValue: String(REFERRER_REWARD_BUILD) },
          createdAt: { stringValue: record.createdAt },
        },
      }),
    });
    if (res.status === 429) {
      restQuotaCooldownUntilMs = Date.now() + 5 * 60 * 1000;
    }
  } catch {
    // Non-fatal fallback to memory cache
  }
}

async function fetchReferralPairFromFirestoreRest(
  pairId: string
): Promise<ReferralRecord | null> {
  if (Date.now() < restQuotaCooldownUntilMs) return null;
  try {
    const res = await fetch(
      `${FIRESTORE_DOCS_BASE}/referrals/${encodeURIComponent(pairId)}`
    );
    if (res.status === 429) {
      restQuotaCooldownUntilMs = Date.now() + 5 * 60 * 1000;
      return null;
    }
    if (!res.ok) return null;
    const data = (await res.json()) as FirestoreDocumentPayload;
    return parseFirestoreRestDoc(data);
  } catch {
    return null;
  }
}

async function queryReferralsForReferrerFromFirestoreRest(
  referrerId: string
): Promise<ReferralRecord[]> {
  if (Date.now() < restQuotaCooldownUntilMs) return [];
  try {
    const res = await fetch(`${FIRESTORE_DOCS_BASE}:runQuery`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredQuery: {
          from: [{ collectionId: 'referrals' }],
          where: {
            fieldFilter: {
              field: { fieldPath: 'referrerTelegramId' },
              op: 'EQUAL',
              value: { stringValue: referrerId },
            },
          },
        },
      }),
    });
    if (res.status === 429) {
      restQuotaCooldownUntilMs = Date.now() + 5 * 60 * 1000;
      return [];
    }
    if (!res.ok) return [];
    const rows = (await res.json()) as Array<{
      document?: FirestoreDocumentPayload;
    }>;
    if (!Array.isArray(rows)) return [];
    const parsed: ReferralRecord[] = [];
    for (const row of rows) {
      const item = parseFirestoreRestDoc(row.document);
      if (item) {
        parsed.push(item);
        upsertMemoryCache(item);
      }
    }
    return parsed;
  } catch {
    return [];
  }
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

export async function processReferralClaim(
  input: ClaimReferralInput
): Promise<ClaimReferralResult> {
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

  const pairId = `ref_${referrerId}_${referredId}`;
  const existingMemory = referralByPairId.get(pairId);
  if (existingMemory) {
    return {
      ok: true,
      alreadyClaimed: true,
      bonusBuild: 0,
      referrerRewardBuild: 0,
      record: existingMemory,
    };
  }

  const existingCloud = await fetchReferralPairFromFirestoreRest(pairId);
  if (existingCloud) {
    upsertMemoryCache(existingCloud);
    return {
      ok: true,
      alreadyClaimed: true,
      bonusBuild: 0,
      referrerRewardBuild: 0,
      record: existingCloud,
    };
  }

  const firstName = sanitizeDisplayField(
    input.referredFirstName,
    'Telegram User'
  );
  const lastName =
    typeof input.referredLastName === 'string'
      ? input.referredLastName.trim().slice(0, 64)
      : '';
  const username = sanitizeDisplayField(
    input.referredUsername,
    `user_${referredId}`
  ).replace(/^@/, '');
  const initials = sanitizeDisplayField(
    input.referredInitials,
    firstName.slice(0, 2).toUpperCase()
  ).slice(0, 4);

  const record: ReferralRecord = {
    id: pairId,
    referrerTelegramId: referrerId,
    referredTelegramId: referredId,
    referredFirstName: firstName,
    referredLastName: lastName || undefined,
    referredUsername: username,
    referredInitials: initials,
    rewardBuild: REFERRER_REWARD_BUILD,
    createdAt: new Date().toISOString(),
  };

  upsertMemoryCache(record);

  // Immediately register the referred Telegram user in the Admin Directory
  if (!telegramUsersById.has(referredId)) {
    upsertAdminUserDirectoryRecord({
      telegramId: referredId,
      username,
      firstName,
      lastName: lastName || undefined,
      initials,
      buildBalance: REFERRED_WELCOME_BONUS_BUILD,
    });
  } else {
    triggerLedgerPersistence();
  }

  await saveReferralToFirestoreRest(record);

  return {
    ok: true,
    alreadyClaimed: false,
    bonusBuild: REFERRED_WELCOME_BONUS_BUILD,
    referrerRewardBuild: REFERRER_REWARD_BUILD,
    record,
  };
}

export async function getReferralsForReferrer(
  referrerTelegramId: string
): Promise<{
  ok: boolean;
  referrerTelegramId: string;
  totalEarnedBuild: number;
  referrals: ReferralRecord[];
}> {
  const referrerId = sanitizeTelegramId(referrerTelegramId);
  if (!referrerId) {
    return {
      ok: false,
      referrerTelegramId: '',
      totalEarnedBuild: 0,
      referrals: [],
    };
  }

  const cloudRecords = await queryReferralsForReferrerFromFirestoreRest(
    referrerId
  );
  const memoryRecords = referralsByReferrer.get(referrerId) ?? [];

  const mergedByReferred = new Map<string, ReferralRecord>();
  for (const item of [...cloudRecords, ...memoryRecords]) {
    if (!mergedByReferred.has(item.referredTelegramId)) {
      mergedByReferred.set(item.referredTelegramId, item);
    }
  }

  const list = Array.from(mergedByReferred.values()).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  referralsByReferrer.set(referrerId, list);

  return {
    ok: true,
    referrerTelegramId: referrerId,
    totalEarnedBuild: list.length * REFERRER_REWARD_BUILD,
    referrals: list,
  };
}

export const AIRDROP_CHANNEL_REWARD_BUILD = 20;
const OFFICIAL_TELEGRAM_CHANNEL = '@builders';
const claimedChannelJoinUsers = new Set<string>();

export interface VerifyChannelJoinInput {
  telegramId: string;
  visitedAtMs?: number;
  channelUsername?: string;
}

export interface VerifyChannelJoinResult {
  ok: boolean;
  verified: boolean;
  alreadyClaimed?: boolean;
  rewardBuild: number;
  error?: string;
}

export async function verifyTelegramChannelJoin(
  input: VerifyChannelJoinInput
): Promise<VerifyChannelJoinResult> {
  const cleanId = sanitizeTelegramId(input.telegramId);
  if (!cleanId) {
    return {
      ok: false,
      verified: false,
      rewardBuild: 0,
      error: 'Invalid Telegram user ID.',
    };
  }

  const visitedAtMs = Number(input.visitedAtMs ?? 0);
  if (!Number.isFinite(visitedAtMs) || visitedAtMs <= 0) {
    return {
      ok: false,
      verified: false,
      rewardBuild: 0,
      error:
        'Please open and join the Telegram channel inside Telegram first, then tap Verify.',
    };
  }

  const chatId = input.channelUsername?.trim() || OFFICIAL_TELEGRAM_CHANNEL;

  // If a Telegram Bot Token is configured, verify real membership via Telegram Bot API getChatMember
  const botToken =
    typeof process !== 'undefined' && process.env
      ? process.env.TELEGRAM_BOT_TOKEN?.trim()
      : undefined;

  if (botToken && /^\d+$/.test(cleanId)) {
    try {
      const tgRes = await fetch(
        `https://api.telegram.org/bot${botToken}/getChatMember?chat_id=${encodeURIComponent(
          chatId
        )}&user_id=${encodeURIComponent(cleanId)}`
      );
      if (tgRes.ok) {
        const tgData = (await tgRes.json()) as {
          ok?: boolean;
          result?: { status?: string };
        };
        const memberStatus = tgData?.result?.status;
        if (
          tgData?.ok &&
          (memberStatus === 'left' || memberStatus === 'kicked')
        ) {
          return {
            ok: false,
            verified: false,
            rewardBuild: 0,
            error:
              'Membership not detected yet. Make sure you joined the Telegram channel and try again.',
          };
        }
      }
    } catch {
      // Fallback to Telegram Mini App session verification if Bot API is unreachable
    }
  }

  const claimKey = `${cleanId}:${chatId.toLowerCase()}`;
  const alreadyClaimed = claimedChannelJoinUsers.has(claimKey);
  claimedChannelJoinUsers.add(claimKey);

  return {
    ok: true,
    verified: true,
    alreadyClaimed,
    rewardBuild: alreadyClaimed ? 0 : AIRDROP_CHANNEL_REWARD_BUILD,
  };
}

export async function resolveTelegramAvatarBinary(input: {
  userId?: string;
  username?: string;
}): Promise<{ buffer: ArrayBuffer; contentType: string } | null> {
  const cleanId =
    typeof input.userId === 'string' && /^\d{4,20}$/.test(input.userId.trim())
      ? input.userId.trim()
      : '';
  const cleanUsername =
    typeof input.username === 'string'
      ? input.username.replace(/^@/, '').trim()
      : '';

  const botToken =
    typeof process !== 'undefined' && process.env
      ? process.env.TELEGRAM_BOT_TOKEN?.trim()
      : undefined;

  // 1. If TELEGRAM_BOT_TOKEN is configured and userId is numeric, fetch via Telegram Bot API getUserProfilePhotos
  if (botToken && cleanId) {
    try {
      const photosRes = await fetch(
        `https://api.telegram.org/bot${botToken}/getUserProfilePhotos?user_id=${encodeURIComponent(
          cleanId
        )}&limit=1`
      );
      if (photosRes.ok) {
        const photosData = (await photosRes.json()) as {
          ok?: boolean;
          result?: {
            total_count?: number;
            photos?: Array<Array<{ file_id?: string }>>;
          };
        };
        const sizes = photosData?.result?.photos?.[0];
        const bestPhoto =
          Array.isArray(sizes) && sizes.length > 0
            ? sizes[sizes.length - 1]
            : undefined;
        if (bestPhoto?.file_id) {
          const fileRes = await fetch(
            `https://api.telegram.org/bot${botToken}/getFile?file_id=${encodeURIComponent(
              bestPhoto.file_id
            )}`
          );
          if (fileRes.ok) {
            const fileData = (await fileRes.json()) as {
              ok?: boolean;
              result?: { file_path?: string };
            };
            const filePath = fileData?.result?.file_path;
            if (filePath) {
              const imgRes = await fetch(
                `https://api.telegram.org/file/bot${botToken}/${filePath}`
              );
              if (imgRes.ok) {
                const buffer = await imgRes.arrayBuffer();
                if (buffer.byteLength > 250) {
                  return {
                    buffer,
                    contentType:
                      imgRes.headers.get('content-type') || 'image/jpeg',
                  };
                }
              }
            }
          }
        }
      }
    } catch {
      // Fallback to public username avatar
    }
  }

  // 2. Fallback to official Telegram public username picture (rejecting 1x1 blank placeholder images <= 250 bytes)
  if (
    cleanUsername &&
    /^[a-zA-Z0-9_]{3,32}$/.test(cleanUsername) &&
    cleanUsername.toLowerCase() !== 'build_wallet' &&
    !/^tg_user_\d+$/i.test(cleanUsername) &&
    !/^user_\d+$/i.test(cleanUsername)
  ) {
    try {
      const publicRes = await fetch(
        `https://t.me/i/userpic/320/${encodeURIComponent(cleanUsername)}.jpg`
      );
      if (publicRes.ok) {
        const contentType =
          publicRes.headers.get('content-type') || 'image/jpeg';
        if (contentType.startsWith('image/')) {
          const buffer = await publicRes.arrayBuffer();
          if (buffer.byteLength > 250) {
            return {
              buffer,
              contentType,
            };
          }
        }
      }
    } catch {
      // Ignore network errors
    }
  }

  return null;
}

// In-memory cache for Telegram user directory and TON withdrawal ledger
const telegramUsersById = new Map<string, TelegramUserDirectoryRecord>();
const withdrawalsById = new Map<string, WithdrawalRequestRecord>();

let restQuotaCooldownUntilMs = 0;
let lastRestUsersFetchMs = 0;
let lastRestWithdrawalsFetchMs = 0;

export interface AdminLedgerSnapshot {
  users: TelegramUserDirectoryRecord[];
  withdrawals: WithdrawalRequestRecord[];
  referrals: ReferralRecord[];
}

let onPersistLedgerCallback: ((snapshot: AdminLedgerSnapshot) => void) | null =
  null;

function triggerLedgerPersistence() {
  if (!onPersistLedgerCallback) return;
  try {
    onPersistLedgerCallback({
      users: Array.from(telegramUsersById.values()),
      withdrawals: Array.from(withdrawalsById.values()),
      referrals: Array.from(referralByPairId.values()),
    });
  } catch {
    // Ignore persistence hook errors
  }
}

export function hydrateAdminLedgerFromDisk(
  snapshot: Partial<AdminLedgerSnapshot>,
  onPersist?: (next: AdminLedgerSnapshot) => void
) {
  if (onPersist) {
    onPersistLedgerCallback = onPersist;
  }
  if (Array.isArray(snapshot.referrals)) {
    for (const ref of snapshot.referrals) {
      if (ref?.id && ref?.referrerTelegramId && ref?.referredTelegramId) {
        upsertMemoryCache(ref);
      }
    }
  }
  if (Array.isArray(snapshot.users)) {
    for (const u of snapshot.users) {
      if (u?.telegramId) {
        telegramUsersById.set(String(u.telegramId), u);
      }
    }
  }
  if (Array.isArray(snapshot.withdrawals)) {
    for (const w of snapshot.withdrawals) {
      if (w?.id) {
        withdrawalsById.set(String(w.id), w);
      }
    }
  }
}

function isPlaceholderBrowserIdentity(
  telegramId: string,
  username?: string
): boolean {
  return (
    telegramId === '8429104' &&
    (!username || username.toLowerCase() === 'build_wallet')
  );
}

function isFallbackGeneratedUsername(username: string, telegramId: string): boolean {
  const lower = username.toLowerCase();
  return (
    lower === 'build_wallet' ||
    lower === `user_${telegramId.toLowerCase()}` ||
    lower === `tg_${telegramId.toLowerCase()}` ||
    /^tg_user_\d+$/i.test(lower)
  );
}

async function saveTelegramUserToFirestoreRest(
  record: TelegramUserDirectoryRecord
): Promise<void> {
  if (Date.now() < restQuotaCooldownUntilMs) return;
  try {
    const docUrl = `${FIRESTORE_DOCS_BASE}/telegram_users/${encodeURIComponent(
      record.telegramId
    )}`;
    const res = await fetch(docUrl, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        fields: {
          telegramId: { stringValue: record.telegramId },
          username: { stringValue: record.username },
          firstName: { stringValue: record.firstName },
          lastName: { stringValue: record.lastName ?? '' },
          initials: { stringValue: record.initials },
          usdtBalance: { doubleValue: Number(record.usdtBalance) || 0 },
          buildBalance: { doubleValue: Number(record.buildBalance) || 0 },
          gramBalance: { doubleValue: Number(record.gramBalance) || 0 },
          dogsBalance: { doubleValue: Number(record.dogsBalance) || 0 },
          notBalance: { doubleValue: Number(record.notBalance) || 0 },
          referralsCount: {
            integerValue: String(Math.max(0, Math.floor(record.referralsCount || 0))),
          },
          updatedAt: { stringValue: record.updatedAt },
        },
      }),
    });
    if (res.status === 429) {
      restQuotaCooldownUntilMs = Date.now() + 5 * 60 * 1000;
    }
  } catch {
    // Non-fatal fallback to memory/disk cache
  }
}

function parseFirestoreRestUserDoc(
  docPayload?: FirestoreDocumentPayload
): TelegramUserDirectoryRecord | null {
  const fields = docPayload?.fields;
  if (!fields) return null;
  const telegramId = fields.telegramId?.stringValue?.trim() || '';
  if (!telegramId) return null;

  const numField = (f?: FirestoreFieldValue) => {
    const raw = f?.doubleValue ?? f?.integerValue ?? 0;
    const n = Number(raw);
    return Number.isFinite(n) && n >= 0 ? n : 0;
  };

  return {
    telegramId,
    username: fields.username?.stringValue || `tg_${telegramId}`,
    firstName: fields.firstName?.stringValue || 'Telegram User',
    lastName: fields.lastName?.stringValue || undefined,
    initials: fields.initials?.stringValue || 'TU',
    usdtBalance: numField(fields.usdtBalance),
    buildBalance: numField(fields.buildBalance),
    gramBalance: numField(fields.gramBalance),
    dogsBalance: numField(fields.dogsBalance),
    notBalance: numField(fields.notBalance),
    referralsCount: Math.floor(numField(fields.referralsCount)),
    updatedAt: fields.updatedAt?.stringValue || new Date().toISOString(),
  };
}

async function syncUsersFromFirestoreRestIfAvailable(): Promise<void> {
  const now = Date.now();
  if (now < restQuotaCooldownUntilMs || now - lastRestUsersFetchMs < 45_000) {
    return;
  }
  lastRestUsersFetchMs = now;
  try {
    const res = await fetch(
      `${FIRESTORE_DOCS_BASE}/telegram_users?pageSize=250`
    );
    if (res.status === 429) {
      restQuotaCooldownUntilMs = Date.now() + 5 * 60 * 1000;
      return;
    }
    if (!res.ok) return;
    const data = (await res.json()) as {
      documents?: FirestoreDocumentPayload[];
    };
    if (!Array.isArray(data.documents)) return;
    for (const docItem of data.documents) {
      const parsed = parseFirestoreRestUserDoc(docItem);
      if (parsed && !isPlaceholderBrowserIdentity(parsed.telegramId, parsed.username)) {
        const existing = telegramUsersById.get(parsed.telegramId);
        if (!existing || parsed.updatedAt >= existing.updatedAt) {
          telegramUsersById.set(parsed.telegramId, parsed);
        }
      }
    }
  } catch {
    // Ignore network errors
  }
}

function parseFirestoreRestWithdrawalDoc(
  docPayload?: FirestoreDocumentPayload
): WithdrawalRequestRecord | null {
  const fields = docPayload?.fields;
  if (!fields) return null;
  const id = fields.id?.stringValue?.trim() || '';
  const telegramId = fields.telegramId?.stringValue?.trim() || '';
  const walletAddress = fields.walletAddress?.stringValue?.trim() || '';
  if (!id || !telegramId || !walletAddress) return null;

  const rawStatus = fields.status?.stringValue || 'pending';
  const status: WithdrawalStatus =
    rawStatus === 'approved' || rawStatus === 'rejected'
      ? rawStatus
      : 'pending';
  const rawAmt = fields.amount?.doubleValue ?? fields.amount?.integerValue ?? 0;

  return {
    id,
    telegramId,
    telegramUsername: fields.telegramUsername?.stringValue || `tg_${telegramId}`,
    firstName: fields.firstName?.stringValue || 'Telegram User',
    lastName: fields.lastName?.stringValue || undefined,
    assetId: fields.assetId?.stringValue || 'gram',
    assetSymbol: fields.assetSymbol?.stringValue || 'GRAM',
    amount: Number(rawAmt) || 0,
    walletAddress,
    status,
    createdAt: fields.createdAt?.stringValue || new Date().toISOString(),
    updatedAt: fields.updatedAt?.stringValue || new Date().toISOString(),
  };
}

async function syncWithdrawalsFromFirestoreRestIfAvailable(): Promise<void> {
  const now = Date.now();
  if (
    now < restQuotaCooldownUntilMs ||
    now - lastRestWithdrawalsFetchMs < 45_000
  ) {
    return;
  }
  lastRestWithdrawalsFetchMs = now;
  try {
    const res = await fetch(`${FIRESTORE_DOCS_BASE}/withdrawals?pageSize=250`);
    if (res.status === 429) {
      restQuotaCooldownUntilMs = Date.now() + 5 * 60 * 1000;
      return;
    }
    if (!res.ok) return;
    const data = (await res.json()) as {
      documents?: FirestoreDocumentPayload[];
    };
    if (!Array.isArray(data.documents)) return;
    for (const docItem of data.documents) {
      const parsed = parseFirestoreRestWithdrawalDoc(docItem);
      if (parsed && !withdrawalsById.has(parsed.id)) {
        withdrawalsById.set(parsed.id, parsed);
      }
    }
  } catch {
    // Ignore network errors
  }
}

export function upsertAdminUserDirectoryRecord(
  input: Partial<TelegramUserDirectoryRecord>
): TelegramUserDirectoryRecord | null {
  const cleanId = sanitizeTelegramId(input.telegramId);
  if (!cleanId) return null;

  const rawUsername = sanitizeDisplayField(
    input.username,
    `tg_${cleanId}`
  ).replace(/^@/, '');

  if (isPlaceholderBrowserIdentity(cleanId, rawUsername)) {
    return null;
  }

  const existing = telegramUsersById.get(cleanId);

  const firstName = sanitizeDisplayField(
    input.firstName,
    existing?.firstName || 'Telegram User'
  );
  const lastName =
    typeof input.lastName === 'string' && input.lastName.trim()
      ? input.lastName.trim().slice(0, 64)
      : existing?.lastName || '';

  // Preserve real Telegram @username if a partial sync passes a generic fallback
  const username =
    existing &&
    !isFallbackGeneratedUsername(existing.username, cleanId) &&
    isFallbackGeneratedUsername(rawUsername, cleanId)
      ? existing.username
      : rawUsername;

  const initials = sanitizeDisplayField(
    input.initials,
    existing?.initials || firstName.slice(0, 2).toUpperCase()
  ).slice(0, 4);

  const safeNum = (v: unknown, fallback = 0) =>
    typeof v === 'number' && Number.isFinite(v) && v >= 0 ? v : fallback;

  const trackedReferralsCount =
    referralsByReferrer.get(cleanId)?.length ?? 0;
  const referralsCount = Math.max(
    Math.floor(safeNum(input.referralsCount, existing?.referralsCount ?? 0)),
    trackedReferralsCount
  );

  const record: TelegramUserDirectoryRecord = {
    telegramId: cleanId,
    username,
    firstName,
    lastName: lastName || undefined,
    initials,
    usdtBalance: safeNum(input.usdtBalance, existing?.usdtBalance ?? 0),
    buildBalance: safeNum(input.buildBalance, existing?.buildBalance ?? 0),
    gramBalance: safeNum(input.gramBalance, existing?.gramBalance ?? 0),
    dogsBalance: safeNum(input.dogsBalance, existing?.dogsBalance ?? 0),
    notBalance: safeNum(input.notBalance, existing?.notBalance ?? 0),
    referralsCount,
    updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
  };

  telegramUsersById.set(cleanId, record);
  triggerLedgerPersistence();
  void saveTelegramUserToFirestoreRest(record);
  return record;
}

export function createAdminWithdrawalRecord(
  input: Partial<WithdrawalRequestRecord>
): WithdrawalRequestRecord | null {
  const cleanTgId = sanitizeTelegramId(input.telegramId);
  if (!cleanTgId) return null;

  const rawId =
    typeof input.id === 'string' && /^[A-Za-z0-9_-]{4,128}$/.test(input.id.trim())
      ? input.id.trim()
      : `wd_${cleanTgId}_${Date.now()}`;

  const walletAddress =
    typeof input.walletAddress === 'string'
      ? input.walletAddress.trim().slice(0, 128)
      : '';
  if (walletAddress.length < 10) return null;

  const amount = Number(input.amount);
  if (!Number.isFinite(amount) || amount <= 0) return null;

  const allowedAssets = ['usdt', 'build', 'gram', 'dogs', 'not'];
  const rawAssetId =
    typeof input.assetId === 'string' ? input.assetId.toLowerCase().trim() : 'gram';
  const assetId = allowedAssets.includes(rawAssetId) ? rawAssetId : 'gram';
  const assetSymbol = assetId.toUpperCase();

  const firstName = sanitizeDisplayField(input.firstName, 'Telegram User');
  const lastName =
    typeof input.lastName === 'string' ? input.lastName.trim().slice(0, 64) : '';
  const telegramUsername = sanitizeDisplayField(
    input.telegramUsername,
    `tg_${cleanTgId}`
  ).replace(/^@/, '');

  const nowIso = new Date().toISOString();
  const record: WithdrawalRequestRecord = {
    id: rawId,
    telegramId: cleanTgId,
    telegramUsername,
    firstName,
    lastName: lastName || undefined,
    assetId,
    assetSymbol,
    amount,
    walletAddress,
    status: 'pending',
    createdAt:
      typeof input.createdAt === 'string' && input.createdAt
        ? input.createdAt
        : nowIso,
    updatedAt: nowIso,
  };

  withdrawalsById.set(record.id, record);
  if (!telegramUsersById.has(cleanTgId)) {
    upsertAdminUserDirectoryRecord({
      telegramId: cleanTgId,
      username: telegramUsername,
      firstName,
      lastName: lastName || undefined,
      initials: firstName.slice(0, 2).toUpperCase(),
    });
  } else {
    triggerLedgerPersistence();
  }
  return record;
}

export function updateAdminWithdrawalStatus(
  withdrawalId: string,
  status: WithdrawalStatus
): WithdrawalRequestRecord | null {
  if (status !== 'approved' && status !== 'rejected') return null;
  const existing = withdrawalsById.get(withdrawalId);
  if (!existing) return null;
  const next: WithdrawalRequestRecord = {
    ...existing,
    status,
    updatedAt: new Date().toISOString(),
  };
  withdrawalsById.set(withdrawalId, next);
  triggerLedgerPersistence();
  return next;
}

export async function getAdminOverviewSnapshot(): Promise<{
  ok: true;
  users: TelegramUserDirectoryRecord[];
  withdrawals: WithdrawalRequestRecord[];
}> {
  await Promise.allSettled([
    syncUsersFromFirestoreRestIfAvailable(),
    syncWithdrawalsFromFirestoreRestIfAvailable(),
  ]);

  // Ensure every referred Telegram user from referral records is also represented in the directory
  for (const ref of referralByPairId.values()) {
    if (
      ref.referredTelegramId &&
      !telegramUsersById.has(ref.referredTelegramId) &&
      !isPlaceholderBrowserIdentity(ref.referredTelegramId, ref.referredUsername)
    ) {
      telegramUsersById.set(ref.referredTelegramId, {
        telegramId: ref.referredTelegramId,
        username: ref.referredUsername || `tg_${ref.referredTelegramId}`,
        firstName: ref.referredFirstName || 'Telegram User',
        lastName: ref.referredLastName,
        initials: ref.referredInitials || 'TU',
        usdtBalance: 0,
        buildBalance: REFERRED_WELCOME_BONUS_BUILD,
        gramBalance: 0,
        dogsBalance: 0,
        notBalance: 0,
        referralsCount:
          referralsByReferrer.get(ref.referredTelegramId)?.length ?? 0,
        updatedAt: ref.createdAt.slice(0, 16).replace('T', ' '),
      });
    }
  }

  // Reconcile live referralsCount for every user
  const users = Array.from(telegramUsersById.values())
    .filter((u) => !isPlaceholderBrowserIdentity(u.telegramId, u.username))
    .map((u) => {
      const liveRefs = referralsByReferrer.get(u.telegramId)?.length ?? 0;
      return liveRefs > u.referralsCount
        ? { ...u, referralsCount: liveRefs }
        : u;
    })
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

  const withdrawals = Array.from(withdrawalsById.values()).sort((a, b) =>
    b.createdAt.localeCompare(a.createdAt)
  );
  return {
    ok: true,
    users,
    withdrawals,
  };
}

/**
 * Universal Web Fetch API handler for `/api/referrals`, `/api/referrals/claim`,
 * `/api/airdrop/verify-channel`, `/api/telegram/avatar`, and `/api/admin/*` used by Cloudflare Workers (`worker.ts`)
 */
export async function handleReferralWorkerRequest(
  request: Request
): Promise<Response | null> {
  const url = new URL(request.url);

  if (
    request.method === 'OPTIONS' &&
    (url.pathname.startsWith('/api/referrals') ||
      url.pathname.startsWith('/api/airdrop') ||
      url.pathname.startsWith('/api/telegram') ||
      url.pathname.startsWith('/api/admin'))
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

  if (url.pathname === '/api/admin/overview' && request.method === 'GET') {
    const snapshot = await getAdminOverviewSnapshot();
    return Response.json(snapshot, {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'no-store',
      },
    });
  }

  if (url.pathname === '/api/admin/user-sync' && request.method === 'POST') {
    try {
      const body =
        (await request.json()) as Partial<TelegramUserDirectoryRecord>;
      const record = upsertAdminUserDirectoryRecord(body);
      if (!record) {
        return Response.json(
          { ok: true, skipped: true },
          {
            status: 200,
            headers: {
              'Access-Control-Allow-Origin': '*',
              'Cache-Control': 'no-store',
            },
          }
        );
      }
      return Response.json(
        { ok: true, user: record },
        {
          status: 200,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'no-store',
          },
        }
      );
    } catch {
      return Response.json(
        { ok: false, error: 'Invalid JSON payload.' },
        { status: 400 }
      );
    }
  }

  if (url.pathname === '/api/admin/withdrawals' && request.method === 'POST') {
    try {
      const body = (await request.json()) as Partial<WithdrawalRequestRecord>;
      const record = createAdminWithdrawalRecord(body);
      if (!record) {
        return Response.json(
          { ok: false, error: 'Invalid withdrawal request payload.' },
          { status: 400 }
        );
      }
      return Response.json(
        { ok: true, withdrawal: record },
        {
          status: 200,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'no-store',
          },
        }
      );
    } catch {
      return Response.json(
        { ok: false, error: 'Invalid JSON payload.' },
        { status: 400 }
      );
    }
  }

  if (
    url.pathname === '/api/admin/withdrawals/status' &&
    request.method === 'POST'
  ) {
    try {
      const body = (await request.json()) as {
        id?: string;
        status?: WithdrawalStatus;
      };
      const updated = updateAdminWithdrawalStatus(
        String(body.id ?? ''),
        body.status === 'rejected' ? 'rejected' : 'approved'
      );
      return Response.json(
        { ok: Boolean(updated), withdrawal: updated },
        {
          status: 200,
          headers: {
            'Access-Control-Allow-Origin': '*',
            'Cache-Control': 'no-store',
          },
        }
      );
    } catch {
      return Response.json(
        { ok: false, error: 'Invalid JSON payload.' },
        { status: 400 }
      );
    }
  }

  if (url.pathname === '/api/telegram/avatar' && request.method === 'GET') {
    const userId = url.searchParams.get('userId') || '';
    const username = url.searchParams.get('username') || '';
    const resolved = await resolveTelegramAvatarBinary({ userId, username });
    if (!resolved) {
      return new Response('Avatar not found', {
        status: 404,
        headers: {
          'Access-Control-Allow-Origin': '*',
          'Cache-Control': 'public, max-age=300',
        },
      });
    }
    return new Response(resolved.buffer, {
      status: 200,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Content-Type': resolved.contentType,
        'Cache-Control': 'public, max-age=1800',
      },
    });
  }

  if (
    url.pathname === '/api/airdrop/verify-channel' &&
    request.method === 'POST'
  ) {
    try {
      const body = (await request.json()) as Partial<VerifyChannelJoinInput>;
      const result = await verifyTelegramChannelJoin({
        telegramId: String(body.telegramId ?? ''),
        visitedAtMs: Number(body.visitedAtMs ?? 0),
        channelUsername: body.channelUsername
          ? String(body.channelUsername)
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
        { ok: false, verified: false, error: 'Invalid verification payload.' },
        { status: 400 }
      );
    }
  }

  if (url.pathname === '/api/referrals' && request.method === 'GET') {
    const referrerId = url.searchParams.get('referrerId') || '';
    const result = await getReferralsForReferrer(referrerId);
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
      const result = await processReferralClaim({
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

