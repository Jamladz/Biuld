import { TelegramUserInfo } from '../types/wallet';

interface TelegramWebAppUser {
  id?: number;
  first_name?: string;
  last_name?: string;
  username?: string;
  photo_url?: string;
}

interface TelegramWebAppInstance {
  ready?: () => void;
  expand?: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  openTelegramLink?: (url: string) => void;
  initData?: string;
  initDataUnsafe?: {
    user?: TelegramWebAppUser;
    start_param?: string;
  };
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebAppInstance;
    };
  }
}

export const TELEGRAM_MINI_APP_BASE_URL = 'https://t.me/BUILDWALLET_APP';

// Official Telegram peer avatar gradient pairs (azure / cobalt / deep cyan spectrum)
const TELEGRAM_AVATAR_GRADIENTS = [
  'from-[#2AABEE] to-[#0077B5]',
  'from-[#38BDF8] to-[#0284C7]',
  'from-[#0EA5E9] to-[#1D4ED8]',
  'from-[#229ED9] to-[#0369A1]',
];

export function computeTelegramInitials(
  firstName: string,
  lastName?: string,
  username?: string
): string {
  const cleanFirst = firstName.trim();
  const cleanLast = (lastName || '').trim();
  const cleanUser = (username || '').replace(/^@/, '').trim();

  if (cleanFirst && cleanLast) {
    return `${Array.from(cleanFirst)[0]}${Array.from(cleanLast)[0]}`.toUpperCase();
  }

  if (cleanFirst) {
    const chars = Array.from(cleanFirst.replace(/\s+/g, ''));
    if (chars.length >= 2) {
      return `${chars[0]}${chars[1]}`.toUpperCase();
    }
    return chars[0].toUpperCase();
  }

  if (cleanUser) {
    const chars = Array.from(cleanUser);
    if (chars.length >= 2) {
      return `${chars[0]}${chars[1]}`.toUpperCase();
    }
    return chars[0].toUpperCase();
  }

  return 'BL';
}

export function getAvatarGradientForId(id: string | number): string {
  const numeric =
    typeof id === 'number'
      ? Math.abs(id)
      : Array.from(String(id)).reduce((acc, ch) => acc + ch.charCodeAt(0), 0);
  return TELEGRAM_AVATAR_GRADIENTS[numeric % TELEGRAM_AVATAR_GRADIENTS.length];
}

function isRealTelegramUsername(username?: string): boolean {
  if (!username) return false;
  const clean = username.replace(/^@/, '').trim();
  if (!clean || clean.length < 3) return false;
  if (
    clean.toLowerCase() === 'build_wallet' ||
    /^tg_user_\d+$/i.test(clean) ||
    /^user_\d+$/i.test(clean)
  ) {
    return false;
  }
  return /^[a-zA-Z0-9_]{3,32}$/.test(clean);
}

/**
 * Returns an ordered list of Telegram profile photo URLs to try for a user:
 * 1. Direct `photo_url` from Telegram WebApp `initDataUnsafe.user.photo_url`
 * 2. Official Telegram public username photo (`https://t.me/i/userpic/320/<username>.jpg`)
 * 3. Server-side Telegram avatar resolver (`/api/telegram/avatar`)
 */
export function getTelegramAvatarCandidates(options: {
  photoUrl?: string;
  username?: string;
  telegramId?: string | number;
}): string[] {
  const candidates: string[] = [];
  const seen = new Set<string>();

  const pushCandidate = (url?: string) => {
    if (!url) return;
    const trimmed = url.trim().replace(/\\\//g, '/');
    if (!trimmed || seen.has(trimmed)) return;
    seen.add(trimmed);
    candidates.push(trimmed);
  };

  if (
    options.photoUrl &&
    /^https?:\/\//i.test(options.photoUrl.trim().replace(/\\\//g, '/'))
  ) {
    pushCandidate(options.photoUrl);
  }

  const cleanUsername = (options.username || '').replace(/^@/, '').trim();
  if (isRealTelegramUsername(cleanUsername)) {
    pushCandidate(
      `https://t.me/i/userpic/320/${encodeURIComponent(cleanUsername)}.jpg`
    );
  }

  const cleanId =
    options.telegramId !== undefined && options.telegramId !== null
      ? String(options.telegramId).trim()
      : '';
  if (
    (cleanId && cleanId !== '8429104' && /^\d+$/.test(cleanId)) ||
    isRealTelegramUsername(cleanUsername)
  ) {
    const params = new URLSearchParams();
    if (cleanId && /^\d+$/.test(cleanId)) params.set('userId', cleanId);
    if (isRealTelegramUsername(cleanUsername)) {
      params.set('username', cleanUsername);
    }
    pushCandidate(`/api/telegram/avatar?${params.toString()}`);
  }

  return candidates;
}

const VERIFIED_TG_USER_STORAGE_KEY = 'build_verified_tg_webapp_user_v1';

/**
 * Helper to extract a raw URL-encoded `initData` string from Telegram WebApp,
 * `window.location.hash`, `window.location.search`, or Telegram's `__telegram__initParams`.
 */
function collectRawInitDataStrings(): string[] {
  if (typeof window === 'undefined') return [];
  const list: string[] = [];

  const pushIfValid = (val?: string | null) => {
    if (typeof val === 'string' && val.trim()) {
      list.push(val.trim());
      try {
        const decoded = decodeURIComponent(val.trim());
        if (decoded && decoded !== val.trim()) {
          list.push(decoded);
        }
      } catch {
        // Ignore decode error
      }
    }
  };

  pushIfValid(window.Telegram?.WebApp?.initData);

  const rawHash = window.location.hash.replace(/^#/, '');
  if (rawHash) {
    pushIfValid(rawHash);
    try {
      const hashParams = new URLSearchParams(rawHash);
      pushIfValid(hashParams.get('tgWebAppData'));
    } catch {
      // Ignore malformed hash
    }
  }

  const rawSearch = window.location.search;
  if (rawSearch) {
    try {
      const searchParams = new URLSearchParams(rawSearch);
      pushIfValid(searchParams.get('tgWebAppData'));
    } catch {
      // Ignore malformed search
    }
  }

  try {
    const cachedSessionParams = sessionStorage.getItem('__telegram__initParams');
    if (cachedSessionParams) {
      const parsed = JSON.parse(cachedSessionParams) as {
        tgWebAppData?: string;
      };
      pushIfValid(parsed?.tgWebAppData);
    }
  } catch {
    // Ignore sessionStorage errors
  }

  try {
    const cachedLocalParams = localStorage.getItem('__telegram__initParams');
    if (cachedLocalParams) {
      const parsed = JSON.parse(cachedLocalParams) as {
        tgWebAppData?: string;
      };
      pushIfValid(parsed?.tgWebAppData);
    }
  } catch {
    // Ignore localStorage errors
  }

  return list;
}

/**
 * Resolves the active Telegram user from `initDataUnsafe.user`, `initData`,
 * URL hash `tgWebAppData`, or verified session/local cache.
 */
function resolveTelegramWebAppUser(): TelegramWebAppUser | null {
  if (typeof window === 'undefined') return null;

  const directUser = window.Telegram?.WebApp?.initDataUnsafe?.user;
  let parsedInitUser: TelegramWebAppUser | null = null;

  const initDataStrings = collectRawInitDataStrings();
  for (const rawInitData of initDataStrings) {
    try {
      const params = new URLSearchParams(rawInitData);
      const userJson = params.get('user');
      if (userJson) {
        const parsedUser = JSON.parse(userJson) as TelegramWebAppUser;
        if (parsedUser && typeof parsedUser.id === 'number') {
          parsedInitUser = parsedUser;
          break;
        }
      }
    } catch {
      // Continue checking next source
    }
  }

  let resolvedUser: TelegramWebAppUser | null = null;
  if (directUser && typeof directUser.id === 'number') {
    resolvedUser = {
      ...parsedInitUser,
      ...directUser,
      photo_url: directUser.photo_url || parsedInitUser?.photo_url,
    };
  } else if (parsedInitUser && typeof parsedInitUser.id === 'number') {
    resolvedUser = parsedInitUser;
  }

  if (resolvedUser && typeof resolvedUser.id === 'number') {
    try {
      const serialized = JSON.stringify(resolvedUser);
      sessionStorage.setItem(VERIFIED_TG_USER_STORAGE_KEY, serialized);
      localStorage.setItem(VERIFIED_TG_USER_STORAGE_KEY, serialized);
    } catch {
      // Ignore storage errors
    }
    return resolvedUser;
  }

  // Fallback to previously verified Telegram Mini App user if WebView reloaded without hash
  try {
    const cached =
      sessionStorage.getItem(VERIFIED_TG_USER_STORAGE_KEY) ||
      localStorage.getItem(VERIFIED_TG_USER_STORAGE_KEY);
    if (cached) {
      const parsed = JSON.parse(cached) as TelegramWebAppUser;
      if (parsed && typeof parsed.id === 'number') {
        return parsed;
      }
    }
  } catch {
    // Ignore parse error
  }

  return null;
}

/**
 * Generates or retrieves a unique numeric fallback ID when previewed in a normal browser
 * outside Telegram, preventing multiple browser test sessions from colliding on a single hardcoded ID.
 */
function getOrCreateBrowserFallbackId(referrerId: string | null): number {
  try {
    // If opened via a referral link in a browser preview, use a per-tab sessionStorage ID
    // so testing a referral link multiple times across browser sessions never collides
    if (referrerId) {
      const sessionKey = `build_browser_ref_guest_id_${referrerId}`;
      const existingSessionId = sessionStorage.getItem(sessionKey);
      if (
        existingSessionId &&
        /^\d+$/.test(existingSessionId) &&
        existingSessionId !== referrerId
      ) {
        return Number(existingSessionId);
      }
      let generated = Math.floor(100000000 + Math.random() * 899999999);
      if (String(generated) === referrerId) {
        generated += 1;
      }
      sessionStorage.setItem(sessionKey, String(generated));
      return generated;
    }

    const storageKey = 'build_browser_device_tg_id';
    const saved = localStorage.getItem(storageKey);
    if (saved && /^\d+$/.test(saved)) {
      return Number(saved);
    }
    const generated = 8429104;
    localStorage.setItem(storageKey, String(generated));
    return generated;
  } catch {
    return 8429104;
  }
}

export const ADMIN_TELEGRAM_USERNAME = 'sekanedr_is';

export function isAdminTelegramUser(
  user: Pick<TelegramUserInfo, 'username'> | null | undefined
): boolean {
  if (!user?.username) return false;
  return (
    user.username.replace(/^@/, '').trim().toLowerCase() ===
    ADMIN_TELEGRAM_USERNAME
  );
}

export function initTelegramMiniApp(): TelegramUserInfo {
  const tg = typeof window !== 'undefined' ? window.Telegram?.WebApp : undefined;

  if (tg) {
    try {
      tg.ready?.();
      tg.expand?.();
      tg.setHeaderColor?.('#131722');
      tg.setBackgroundColor?.('#131722');
    } catch {
      // Safe fallback when previewed outside Telegram client
    }
  }

  const rawUser = resolveTelegramWebAppUser();
  const isTelegramEnv = Boolean(
    rawUser && typeof rawUser.id === 'number'
  );

  // Allow optional URL query parameters for testing distinct Telegram users in browser preview
  const searchParams =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : null;
  const queryId = searchParams?.get('tg_id');
  const queryFirst = searchParams?.get('tg_name');
  const queryUser = searchParams?.get('tg_user');
  const queryPhoto = searchParams?.get('tg_photo');

  const referrerParam = isTelegramEnv ? null : extractReferralStartParam();

  const id =
    rawUser?.id ??
    (queryId && /^\d+$/.test(queryId)
      ? Number(queryId)
      : getOrCreateBrowserFallbackId(referrerParam));

  const fallbackSuffix = String(id).slice(-4);
  const firstName =
    (rawUser?.first_name && rawUser.first_name.trim()) ||
    (queryFirst && queryFirst.trim()) ||
    (isTelegramEnv ? `Telegram User` : referrerParam ? `Telegram` : 'Build');
  const lastName =
    (rawUser?.last_name && rawUser.last_name.trim()) ||
    (isTelegramEnv || queryFirst
      ? ''
      : referrerParam
      ? `User ${fallbackSuffix}`
      : 'User');

  const rawUsernameClean = (rawUser?.username || queryUser || '')
    .replace(/^@/, '')
    .trim();
  const username =
    rawUsernameClean ||
    (isTelegramEnv
      ? `tg_${id}`
      : referrerParam
      ? `tg_user_${fallbackSuffix}`
      : 'build_wallet');

  const rawPhotoUrl = (rawUser?.photo_url || queryPhoto || '')
    .trim()
    .replace(/\\\//g, '/');
  const resolvedCandidates = getTelegramAvatarCandidates({
    photoUrl: rawPhotoUrl || undefined,
    username,
    telegramId: isTelegramEnv ? id : undefined,
  });
  const photoUrl = resolvedCandidates[0];

  const initials = computeTelegramInitials(firstName, lastName, username);
  const gradientClass = getAvatarGradientForId(id);

  return {
    id,
    firstName,
    lastName,
    username,
    photoUrl,
    initials,
    gradientClass,
    isTelegramEnv,
  };
}

/**
 * Generates the user's unique Telegram Mini App referral link:
 * https://t.me/BUILDWALLET_APP?startapp=tg_<telegramId>
 */
export function buildTelegramReferralLink(telegramId: number | string): string {
  const cleanId = String(telegramId).replace(/[^0-9A-Za-z_-]/g, '');
  return `${TELEGRAM_MINI_APP_BASE_URL}?startapp=tg_${cleanId}`;
}

/**
 * Generates the native Telegram share URL (`https://t.me/share/url?...`)
 * with a non-collapsible blank line separating the referral link from the text
 * so Telegram cleanly parses the link and displays its image preview card.
 */
export function buildTelegramShareLink(referralLink: string): string {
  const shareBody =
    'Join BUILD Wallet on Gram (TON) Network and claim 20 BUILD instant welcome bonus!';
  const spacedText = ` \n\u200B\n${shareBody}`;
  return `https://t.me/share/url?url=${encodeURIComponent(
    referralLink.trim()
  )}&text=${encodeURIComponent(spacedText)}`;
}

function parseReferrerIdToken(rawToken: string | null | undefined): string | null {
  if (!rawToken) return null;
  const trimmed = rawToken.trim();
  if (!trimmed) return null;

  const prefixedMatch = trimmed.match(/^tg_([0-9A-Za-z_-]{1,64})$/i);
  if (prefixedMatch && prefixedMatch[1]) {
    return prefixedMatch[1];
  }

  // Also accept direct numeric Telegram IDs if passed without tg_ prefix
  const numericMatch = trimmed.match(/^([0-9]{4,32})$/);
  if (numericMatch && numericMatch[1]) {
    return numericMatch[1];
  }

  return null;
}

/**
 * Extracts the referrer Telegram ID from all possible Telegram Mini App sources:
 * 1. `window.Telegram.WebApp.initDataUnsafe.start_param`
 * 2. `window.Telegram.WebApp.initData` (`start_param`)
 * 3. `window.location.search` (`startapp`, `tgWebAppStartParam`, `start_param`, `start`)
 * 4. `window.location.hash` (`tgWebAppStartParam`, `startapp`, `start_param`, and inside `tgWebAppData`)
 * 5. `sessionStorage.getItem('__telegram__initParams')`
 */
export function extractReferralStartParam(): string | null {
  if (typeof window === 'undefined') return null;

  const candidates: Array<string | null | undefined> = [];

  // 1. Live Telegram WebApp initDataUnsafe
  candidates.push(window.Telegram?.WebApp?.initDataUnsafe?.start_param);

  // 2. URL query string
  try {
    const searchParams = new URLSearchParams(window.location.search);
    candidates.push(
      searchParams.get('startapp'),
      searchParams.get('tgWebAppStartParam'),
      searchParams.get('start_param'),
      searchParams.get('start')
    );
  } catch {
    // Ignore search parse error
  }

  // 3. URL hash parameters
  const rawHash = window.location.hash.replace(/^#/, '');
  if (rawHash) {
    try {
      const hashParams = new URLSearchParams(rawHash);
      candidates.push(
        hashParams.get('tgWebAppStartParam'),
        hashParams.get('startapp'),
        hashParams.get('start_param'),
        hashParams.get('start')
      );
    } catch {
      // Ignore hash parse error
    }
  }

  // 4. Encoded initData strings (window.Telegram.WebApp.initData, hash tgWebAppData, sessionStorage)
  const initDataStrings = collectRawInitDataStrings();
  for (const rawInitData of initDataStrings) {
    try {
      const params = new URLSearchParams(rawInitData);
      candidates.push(
        params.get('start_param'),
        params.get('tgWebAppStartParam'),
        params.get('startapp')
      );
    } catch {
      // Ignore malformed initData
    }
  }

  // 5. Telegram sessionStorage __telegram__initParams
  try {
    const cachedInitParams = sessionStorage.getItem('__telegram__initParams');
    if (cachedInitParams) {
      const parsed = JSON.parse(cachedInitParams) as {
        tgWebAppStartParam?: string;
      };
      candidates.push(parsed?.tgWebAppStartParam);
    }
  } catch {
    // Ignore sessionStorage error
  }

  for (const candidate of candidates) {
    const parsed = parseReferrerIdToken(candidate);
    if (parsed) {
      return parsed;
    }
  }

  return null;
}
