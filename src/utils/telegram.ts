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
  initDataUnsafe?: {
    user?: TelegramWebAppUser;
  };
}

declare global {
  interface Window {
    Telegram?: {
      WebApp?: TelegramWebAppInstance;
    };
  }
}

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

export function initTelegramMiniApp(): TelegramUserInfo {
  const tg = window.Telegram?.WebApp;

  if (tg) {
    try {
      tg.ready?.();
      tg.expand?.();
      tg.setHeaderColor?.('#06080D');
      tg.setBackgroundColor?.('#06080D');
    } catch {
      // Safe fallback when previewed outside Telegram client
    }
  }

  const rawUser = tg?.initDataUnsafe?.user;
  const isTelegramEnv = Boolean(rawUser && (rawUser.first_name || rawUser.username));

  const id = rawUser?.id ?? 8429104;
  const firstName = rawUser?.first_name ?? 'Build';
  const lastName = rawUser?.last_name ?? 'User';
  const username = rawUser?.username ?? 'build_wallet';

  const initials = computeTelegramInitials(firstName, lastName, username);
  const gradientClass =
    TELEGRAM_AVATAR_GRADIENTS[Math.abs(id) % TELEGRAM_AVATAR_GRADIENTS.length];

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
