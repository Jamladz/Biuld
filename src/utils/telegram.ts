import { TelegramUserInfo } from '../types/wallet';

interface TelegramWebAppUser {
  id?: number;
  first_name?: string;
  last_name?: string;
  username?: string;
}

interface TelegramWebAppInstance {
  ready?: () => void;
  expand?: () => void;
  setHeaderColor?: (color: string) => void;
  setBackgroundColor?: (color: string) => void;
  openTelegramLink?: (url: string) => void;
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

export function initTelegramMiniApp(): TelegramUserInfo {
  const tg = window.Telegram?.WebApp;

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

  const rawUser = tg?.initDataUnsafe?.user;
  const isTelegramEnv = Boolean(
    rawUser && (rawUser.first_name || rawUser.username)
  );

  // Allow optional URL query parameters for testing distinct Telegram users in browser preview
  const searchParams =
    typeof window !== 'undefined'
      ? new URLSearchParams(window.location.search)
      : null;
  const queryId = searchParams?.get('tg_id');
  const queryFirst = searchParams?.get('tg_name');
  const queryUser = searchParams?.get('tg_user');

  const id =
    rawUser?.id ??
    (queryId && /^\d+$/.test(queryId) ? Number(queryId) : 8429104);
  const firstName = rawUser?.first_name ?? queryFirst ?? 'Build';
  const lastName = rawUser?.last_name ?? (queryFirst ? '' : 'User');
  const username = rawUser?.username ?? queryUser ?? 'build_wallet';

  const initials = computeTelegramInitials(firstName, lastName, username);
  const gradientClass = getAvatarGradientForId(id);

  return {
    id,
    firstName,
    lastName,
    username,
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

/**
 * Extracts the referrer Telegram ID from Telegram WebApp `start_param`
 * or URL query parameters (`?startapp=tg_1368899842` / `?tgWebAppStartParam=tg_1368899842`).
 */
export function extractReferralStartParam(): string | null {
  if (typeof window === 'undefined') return null;

  const tgStartParam = window.Telegram?.WebApp?.initDataUnsafe?.start_param;
  const searchParams = new URLSearchParams(window.location.search);
  const rawParam =
    tgStartParam ||
    searchParams.get('startapp') ||
    searchParams.get('tgWebAppStartParam') ||
    '';

  const trimmed = rawParam.trim();
  if (!trimmed) return null;

  const match = trimmed.match(/^tg_([0-9A-Za-z_-]{1,64})$/i);
  if (match && match[1]) {
    return match[1];
  }
  return null;
}
