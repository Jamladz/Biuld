// High-priority local image & icon preloader that pins decoded bitmaps in memory
// so Telegram's mobile WebView renders all /images/* icons and banners instantaneously.

export const CRITICAL_HOME_IMAGES: readonly string[] = [
  // Header & navigation icons
  '/images/app-logo.webp',
  '/images/header-referral-icon.webp',
  '/images/header-analytics-icon.webp',

  // Core 5 Token Icons (USDT, BUILD, GRAM, DOGS, NOT)
  '/images/token-usdt.webp',
  '/images/token-build.webp',
  '/images/token-gram.webp',
  '/images/token-dogs.webp',
  '/images/token-not.webp',

  // Home Promo Slider Banners
  '/images/slider-winter-season.webp',
  '/images/slider-referrals.webp',
  '/images/slider-google-play.webp',
  '/images/slider-usd-apy.webp',
  '/images/slider-community.webp',
];

export const SECONDARY_VIEW_IMAGES: readonly string[] = [
  // Airdrop, Winter Season, Referral, Market, Trade, and Staking Pool logos & task icons
  '/images/hero-airdrop.webp',
  '/images/hero-winter-season.webp',
  '/images/hero-referrals.webp',
  '/images/hero-market.png',
  '/images/pool-usd-logo.webp',
  '/images/pool-build-logo.webp',
  '/images/pool-gram-logo.webp',
  '/images/feature-apy-token.webp',
  '/images/feature-daily-credit.webp',
  '/images/feature-zero-fees.webp',
  '/images/feature-unlocked-airdrop.webp',
  '/images/task-invite-friends.webp',
  '/images/task-deposit-gram.webp',
  '/images/task-telegram-channel.webp',
  '/images/modal-coming-soon.webp',
  '/images/modal-play-store.webp',
];

const pinnedImageElements = new Map<string, HTMLImageElement>();

function preloadSingleImage(url: string, priority: 'high' | 'low'): void {
  if (typeof window === 'undefined' || !url || pinnedImageElements.has(url)) {
    return;
  }

  const img = new Image();
  img.decoding = 'async';
  if ('fetchPriority' in img) {
    (img as HTMLImageElement & { fetchPriority?: string }).fetchPriority =
      priority;
  }
  img.src = url;
  pinnedImageElements.set(url, img);

  if (typeof img.decode === 'function') {
    img.decode().catch(() => {
      // Ignore decode rejection if file not uploaded yet
    });
  }
}

let isInitialized = false;

export function preloadAllWalletImages(extraUrls: string[] = []): void {
  if (typeof window === 'undefined') return;

  for (const url of extraUrls) {
    if (url) preloadSingleImage(url, 'high');
  }

  if (isInitialized) return;
  isInitialized = true;

  for (const url of CRITICAL_HOME_IMAGES) {
    preloadSingleImage(url, 'high');
  }

  const warmSecondary = () => {
    for (const url of SECONDARY_VIEW_IMAGES) {
      preloadSingleImage(url, 'low');
    }
  };

  if (typeof window.requestAnimationFrame === 'function') {
    window.requestAnimationFrame(() => {
      window.setTimeout(warmSecondary, 40);
    });
  } else {
    setTimeout(warmSecondary, 40);
  }
}
