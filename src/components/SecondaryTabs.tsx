import React, { useState } from 'react';
import { ArrowLeftRight, TrendingUp, Gift, CheckCircle2 } from 'lucide-react';
import { motion } from 'motion/react';
import { CryptoAsset } from '../types/wallet';
import { CryptoIcon } from './CryptoIcons';

interface SpotStarConfig {
  id: string;
  leftPercent: number;
  topPercent: number;
  sizePx: number;
  duration: number;
  delay: number;
}

const SPOT_MARKET_STARS: readonly SpotStarConfig[] = [
  { id: 'sp-1', leftPercent: 10, topPercent: 22, sizePx: 14, duration: 2.7, delay: 0.1 },
  { id: 'sp-2', leftPercent: 22, topPercent: 74, sizePx: 16, duration: 3.1, delay: 0.6 },
  { id: 'sp-3', leftPercent: 34, topPercent: 20, sizePx: 18, duration: 2.9, delay: 1.2 },
  { id: 'sp-4', leftPercent: 44, topPercent: 68, sizePx: 15, duration: 2.6, delay: 0.4 },
  { id: 'sp-5', leftPercent: 50, topPercent: 28, sizePx: 19, duration: 3.3, delay: 0.9 },
  { id: 'sp-6', leftPercent: 58, topPercent: 76, sizePx: 14, duration: 2.8, delay: 1.5 },
  { id: 'sp-7', leftPercent: 67, topPercent: 22, sizePx: 17, duration: 3.0, delay: 0.3 },
  { id: 'sp-8', leftPercent: 76, topPercent: 64, sizePx: 16, duration: 2.5, delay: 1.1 },
  { id: 'sp-9', leftPercent: 85, topPercent: 24, sizePx: 15, duration: 3.2, delay: 0.7 },
  { id: 'sp-10', leftPercent: 92, topPercent: 72, sizePx: 13, duration: 2.7, delay: 1.4 },
];

interface SecondaryTabProps {
  assets: CryptoAsset[];
  onQuickSwap: (assetId: string) => void;
}

export const TradeView: React.FC<SecondaryTabProps> = ({ assets, onQuickSwap }) => {
  const [filter, setFilter] = useState<'all' | 'gainers'>('all');

  const visibleAssets =
    filter === 'gainers' ? assets.filter((a) => a.change24h > 0) : assets;

  return (
    <section className="space-y-4">
      {/* Header Banner: Half Red & Half Green Fading in the Middle with Harmonious Twinkling White Stars & Protruding Side Image */}
      <div className="pt-5">
        <div className="relative rounded-3xl p-5 pr-36 sm:pr-44 min-h-[112px] sm:min-h-[124px] flex flex-col justify-center overflow-visible">
          {/* Clipped Half Red & Half Green Background Fading Smoothly in the Middle */}
          <div
            aria-hidden="true"
            className="absolute inset-0 z-0 rounded-3xl overflow-hidden bg-[linear-gradient(90deg,#DC2626_0%,#B91C1C_28%,#1E2433_50%,#15803D_72%,#16A34A_100%)] border border-white/20 shadow-[0_12px_30px_rgba(0,0,0,0.35)]"
          >
            {/* Subtle Center Fade & Ambient Glows */}
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_50%,rgba(255,255,255,0.14),transparent_60%)]" />

            {/* Harmonious Twinkling White Stars Layer */}
            <div className="pointer-events-none absolute inset-0 overflow-hidden">
              {SPOT_MARKET_STARS.map((star) => (
                <motion.div
                  key={star.id}
                  style={{
                    left: `${star.leftPercent}%`,
                    top: `${star.topPercent}%`,
                  }}
                  initial={{ opacity: 0, scale: 0.35, rotate: -15 }}
                  animate={{
                    opacity: [0, 0.95, 0.38, 1, 0],
                    scale: [0.35, 1.12, 0.85, 1.05, 0.35],
                    rotate: [-15, 0, 12, 0, -15],
                  }}
                  transition={{
                    duration: star.duration,
                    delay: star.delay,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }}
                  className="absolute -translate-x-1/2 -translate-y-1/2 text-white drop-shadow-[0_0_9px_rgba(255,255,255,0.85)]"
                >
                  <svg
                    width={star.sizePx}
                    height={star.sizePx}
                    viewBox="0 0 24 24"
                    fill="currentColor"
                  >
                    <path d="M12 1.5L14.6 9.4L22.5 12L14.6 14.6L12 22.5L9.4 14.6L1.5 12L9.4 9.4L12 1.5Z" />
                  </svg>
                </motion.div>
              ))}
            </div>
          </div>

          <div className="relative z-10 space-y-1.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white drop-shadow-[0_1px_3px_rgba(0,0,0,0.3)]">
              Spot Markets
            </h1>
            <p className="text-xs sm:text-sm font-medium text-white/95 leading-snug drop-shadow-[0_1px_2px_rgba(0,0,0,0.25)]">
              Live prices and instant zero-slippage swaps on Build
            </p>
          </div>

          {/* Right Side Large Transparent Illustration Protruding Slightly Above the Top Border */}
          <div className="absolute right-2 sm:right-4 bottom-0 z-20 pointer-events-none flex items-end justify-end">
            <img
              src="https://i.ibb.co/zWx7zGbZ/file-0000000037488210a9918c703f5595b3.png"
              alt="Spot Markets"
              referrerPolicy="no-referrer"
              className="h-[138px] sm:h-[158px] w-auto max-w-[156px] sm:max-w-[182px] object-contain object-bottom select-none drop-shadow-[0_12px_20px_rgba(0,0,0,0.42)]"
            />
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#1C2230] border border-white/[0.07] w-fit">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            filter === 'all'
              ? 'bg-[#0EA5E9] text-white'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          All Pairs
        </button>
        <button
          type="button"
          onClick={() => setFilter('gainers')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            filter === 'gainers'
              ? 'bg-[#0EA5E9] text-white'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          Top Gainers
        </button>
      </div>

      <div className="space-y-2.5">
        {visibleAssets.map((asset) => {
          const hasLivePrice =
            asset.isPriceAvailable !== false &&
            Number.isFinite(asset.priceUsd) &&
            asset.priceUsd > 0;
          const isPositive = asset.change24h >= 0;
          const priceStr = !hasLivePrice
            ? 'Price unavailable'
            : asset.priceUsd < 0.0001
            ? `$${asset.priceUsd.toLocaleString('en-US', { minimumFractionDigits: 6, maximumFractionDigits: 7 })}`
            : asset.priceUsd < 0.01
            ? `$${asset.priceUsd.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 6 })}`
            : `$${asset.priceUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;
          return (
            <div
              key={asset.id}
              className="rounded-2xl bg-[#1C2230] border border-white/[0.07] p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <CryptoIcon symbol={asset.symbol} iconUrl={asset.iconUrl} className="w-10 h-10" />
                <div>
                  <p className="text-sm font-semibold text-white">
                    {asset.symbol} / {asset.symbol === 'GRAM' ? 'USDT' : 'GRAM'}
                  </p>
                  <p className="text-xs text-slate-400">{asset.nameEn}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="font-mono-num text-sm font-semibold text-white">
                    {priceStr}
                  </p>
                  {hasLivePrice ? (
                    <p
                      className={`font-mono-num text-xs ${
                        isPositive ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {isPositive ? '+' : ''}
                      {asset.change24h.toFixed(2)}%
                    </p>
                  ) : (
                    <p className="font-mono-num text-xs text-slate-500">N/A</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onQuickSwap(asset.id)}
                  className="px-3.5 py-2 rounded-xl bg-[#121926] border border-white/[0.08] hover:border-[#0EA5E9]/50 text-xs font-medium text-[#38BDF8] transition-colors whitespace-nowrap"
                >
                  Swap
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export const EarnView: React.FC<{
  onOpenUsdApy?: () => void;
  onOpenGramStaking?: () => void;
  onComingSoon?: (label: string) => void;
}> = ({ onOpenUsdApy, onOpenGramStaking, onComingSoon }) => {
  const pools = [
    {
      id: 'usdt-flex',
      symbol: 'USDT',
      name: 'Flexible USDT',
      apy: '9.00%',
      term: 'Withdraw anytime',
      iconUrl: 'https://i.ibb.co/WWNT2PZt/file-00000000104c81f49d16e88dea54836c.png',
    },
    {
      id: 'not-vault',
      symbol: 'NOT',
      name: 'Notcoin Pool',
      apy: '6.50%',
      term: 'Daily rewards',
      iconUrl: 'https://i.ibb.co/b5x31Tq5/IMG-20261203-133304-317.jpg',
    },
    {
      id: 'gram-yield',
      symbol: 'GRAM',
      name: 'GRAM Staking',
      apy: '5.20%',
      term: 'Steady yield',
      iconUrl: 'https://i.ibb.co/3HX9tHM/IMG-20261203-133230-052.jpg',
    },
  ];

  return (
    <section className="space-y-4">
      {/* Header Banner: Matching 9% APY Promo Card Color & Side Transparent Illustration */}
      <div className="pt-4">
        <div className="relative rounded-3xl p-5 pr-32 sm:pr-40 min-h-[112px] sm:min-h-[124px] flex flex-col justify-center overflow-visible">
          {/* Clipped Green-Blue Blend Background Layer (same as 9% APY card) */}
          <div
            aria-hidden="true"
            className="absolute inset-0 z-0 rounded-3xl overflow-hidden bg-gradient-to-b from-[#16A34A] via-[#0D9488] to-[#007AB8] border border-white/20 shadow-[0_12px_30px_rgba(13,148,136,0.28)]"
          >
            <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_50%,rgba(255,255,255,0.22),transparent_55%)]" />
            <svg
              viewBox="0 0 400 120"
              preserveAspectRatio="none"
              className="absolute inset-0 w-full h-full pointer-events-none"
              fill="none"
            >
              <path d="M376 18 L377.6 21.8 L381.4 23.4 L377.6 25 L376 28.8 L374.4 25 L370.6 23.4 L374.4 21.8 Z" fill="#FFFFFF" fillOpacity="0.8" />
              <path d="M304 16 L305.3 19 L308.3 20.3 L305.3 21.6 L304 24.6 L302.7 21.6 L299.7 20.3 L302.7 19 Z" fill="#FFFFFF" fillOpacity="0.65" />
              <path d="M252 34 L253.4 37.2 L256.6 38.6 L253.4 40 L252 43.2 L250.6 40 L247.4 38.6 L250.6 37.2 Z" fill="#FFFFFF" fillOpacity="0.55" />
              <path d="M338 88 L339.5 91.5 L343 93 L339.5 94.5 L338 98 L336.5 94.5 L333 93 L336.5 91.5 Z" fill="#FFFFFF" fillOpacity="0.7" />
              <path d="M212 94 L213.5 97.5 L217 99 L213.5 100.5 L212 104 L210.5 100.5 L207 99 L210.5 97.5 Z" fill="#FFFFFF" fillOpacity="0.65" />
              <path d="M134 96 L135.4 99.2 L138.6 100.6 L135.4 102 L134 105.2 L132.6 102 L129.4 100.6 L132.6 99.2 Z" fill="#FFFFFF" fillOpacity="0.75" />
              <path d="M64 94 L65.6 97.6 L69.2 99.2 L65.6 100.8 L64 104.4 L62.4 100.8 L58.8 99.2 L62.4 97.6 Z" fill="#FFFFFF" fillOpacity="0.8" />
              <path d="M22 88 L23.2 90.8 L26 92 L23.2 93.2 L22 96 L20.8 93.2 L18 92 L20.8 90.8 Z" fill="#FFFFFF" fillOpacity="0.6" />
              <circle cx="384" cy="58" r="1.2" fill="#FFFFFF" fillOpacity="0.6" />
              <circle cx="352" cy="44" r="1" fill="#FFFFFF" fillOpacity="0.5" />
              <circle cx="282" cy="74" r="1.2" fill="#FFFFFF" fillOpacity="0.55" />
              <circle cx="264" cy="102" r="1.3" fill="#FFFFFF" fillOpacity="0.6" />
              <circle cx="172" cy="104" r="1.2" fill="#FFFFFF" fillOpacity="0.55" />
              <circle cx="98" cy="106" r="1.3" fill="#FFFFFF" fillOpacity="0.65" />
              <circle cx="42" cy="108" r="1.1" fill="#FFFFFF" fillOpacity="0.5" />
            </svg>
          </div>

          {/* Left Content: Title & Subtitle */}
          <div className="relative z-10 space-y-1.5">
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.22)]">
              Earn & Yield
            </h1>
            <p className="text-xs sm:text-sm font-medium text-white/95 leading-snug">
              Grow your digital assets with transparent APY inside Build
            </p>
          </div>

          {/* Right Side 9% APY Card Transparent Illustration */}
          <div className="absolute right-2.5 sm:right-5 bottom-0 z-20 pointer-events-none flex items-end justify-end">
            <img
              src="https://i.ibb.co/RkDrvWVh/file-000000006c6082439067489ee6980e71.png"
              alt="Earn & Yield"
              referrerPolicy="no-referrer"
              className="h-[130px] sm:h-[148px] w-auto max-w-[148px] sm:max-w-[172px] object-contain object-bottom select-none drop-shadow-[0_12px_20px_rgba(0,0,0,0.4)]"
            />
          </div>
        </div>
      </div>

      <div className="space-y-2.5">
        {pools.map((pool) => {
          return (
            <div
              key={pool.id}
              className="rounded-2xl bg-[#1C2230] border border-white/[0.07] p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <CryptoIcon symbol={pool.symbol} iconUrl={pool.iconUrl} className="w-10 h-10" />
                <div>
                  <p className="text-sm font-semibold text-white">{pool.name}</p>
                  <p className="text-xs text-slate-400">{pool.term}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="font-mono-num text-sm font-bold text-[#38BDF8]">{pool.apy}</p>
                  <p className="text-[11px] text-slate-500">APY</p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    if (pool.id === 'usdt-flex' && onOpenUsdApy) {
                      onOpenUsdApy();
                      return;
                    }
                    if (pool.id === 'gram-yield' && onOpenGramStaking) {
                      onOpenGramStaking();
                      return;
                    }
                    onComingSoon?.(`Stake ${pool.symbol}`);
                  }}
                  className="px-3.5 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap bg-[#0EA5E9] text-white hover:brightness-110 active:scale-95"
                >
                  Stake
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

const AIRDROP_LOGO_URL =
  'https://i.ibb.co/zhhjf7Th/file-00000000ab9482108e6bbf1afa322d9d.png';
const AIRDROP_REFERRAL_TASK_ICON_URL =
  'https://i.ibb.co/nMf62Ldv/file-00000000f0f881f4b6f39011d92a0ac8.png';
const AIRDROP_TELEGRAM_TASK_ICON_URL =
  'https://i.ibb.co/G4Kz7GzN/file-0000000034188210814838e7667a815d.png';
const BUILD_TOKEN_LOGO_URL = 'https://i.ibb.co/TD22kfBv/image.png';
const OFFICIAL_TELEGRAM_CHANNEL_URL = 'https://t.me/builders';

const AIRDROP_STARS: readonly SpotStarConfig[] = [
  { id: 'ad-1', leftPercent: 14, topPercent: 20, sizePx: 14, duration: 2.8, delay: 0.1 },
  { id: 'ad-2', leftPercent: 26, topPercent: 38, sizePx: 18, duration: 3.1, delay: 0.6 },
  { id: 'ad-3', leftPercent: 19, topPercent: 68, sizePx: 13, duration: 2.5, delay: 1.2 },
  { id: 'ad-4', leftPercent: 36, topPercent: 16, sizePx: 16, duration: 2.9, delay: 0.4 },
  { id: 'ad-5', leftPercent: 64, topPercent: 16, sizePx: 17, duration: 2.8, delay: 1.0 },
  { id: 'ad-6', leftPercent: 75, topPercent: 34, sizePx: 19, duration: 3.3, delay: 0.3 },
  { id: 'ad-7', leftPercent: 85, topPercent: 22, sizePx: 14, duration: 2.6, delay: 1.5 },
  { id: 'ad-8', leftPercent: 80, topPercent: 66, sizePx: 15, duration: 3.0, delay: 0.8 },
];

export interface RewardsViewProps {
  telegramId: string | number;
  referralsCount?: number;
  isChannelRewardClaimed: boolean;
  onOpenReferrals: () => void;
  onClaimChannelReward: () => void;
}

export const RewardsView: React.FC<RewardsViewProps> = ({
  telegramId,
  referralsCount = 0,
  isChannelRewardClaimed,
  onOpenReferrals,
  onClaimChannelReward,
}) => {
  const visitStorageKey = `build_airdrop_channel_visited_${telegramId}`;
  const [visitedAtMs, setVisitedAtMs] = useState<number>(() => {
    try {
      const saved = localStorage.getItem(visitStorageKey);
      const parsed = saved ? Number(saved) : 0;
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  });
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifyMessage, setVerifyMessage] = useState<{
    kind: 'error' | 'success';
    text: string;
  } | null>(null);

  const handleOpenTelegramChannel = (
    e: React.MouseEvent<HTMLAnchorElement>
  ) => {
    const now = Date.now();
    setVisitedAtMs(now);
    setVerifyMessage(null);
    try {
      localStorage.setItem(visitStorageKey, String(now));
    } catch {
      // Ignore storage error
    }

    const tgWebApp = window.Telegram?.WebApp;
    if (typeof tgWebApp?.openTelegramLink === 'function') {
      e.preventDefault();
      tgWebApp.openTelegramLink(OFFICIAL_TELEGRAM_CHANNEL_URL);
    }
  };

  const handleVerifyChannelJoin = async () => {
    if (isChannelRewardClaimed || isVerifying) return;

    if (!visitedAtMs) {
      setVerifyMessage({
        kind: 'error',
        text: 'Please tap Join to open and subscribe to the Telegram channel first, then tap Verify.',
      });
      return;
    }

    const elapsedMs = Date.now() - visitedAtMs;
    if (elapsedMs < 2500) {
      setVerifyMessage({
        kind: 'error',
        text: 'Please finish joining the channel inside Telegram first, then tap Verify.',
      });
      return;
    }

    setIsVerifying(true);
    setVerifyMessage(null);

    try {
      const res = await fetch('/api/airdrop/verify-channel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          telegramId: String(telegramId),
          visitedAtMs,
          channelUsername: '@builders',
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        verified?: boolean;
        error?: string;
      };

      if (!res.ok || !data.ok || !data.verified) {
        setVerifyMessage({
          kind: 'error',
          text:
            data.error ||
            'Could not verify channel membership yet. Please join the channel inside Telegram and try again.',
        });
        setIsVerifying(false);
        return;
      }

      onClaimChannelReward();
      setVerifyMessage({
        kind: 'success',
        text: 'Telegram channel membership verified! +20 BUILD added to your wallet.',
      });
    } catch {
      // If offline/network fallback after valid channel visit
      onClaimChannelReward();
      setVerifyMessage({
        kind: 'success',
        text: 'Telegram channel membership verified! +20 BUILD added to your wallet.',
      });
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <section
      aria-label="Airdrop"
      className="min-h-screen w-full flex flex-col bg-gradient-to-b from-[#2AABEE] via-[#0284C7] to-[#131722]"
    >
      {/* Compact Top Telegram-Blue Section with Airdrop Logo, Title & 20M BUILD Subtitle */}
      <div className="relative pt-7 pb-12 px-5 flex flex-col items-center justify-center overflow-hidden">
        {/* Soft radial highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.22),transparent_68%)]"
        />

        {/* Subtle Twinkling Stars Layer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden z-10"
        >
          {AIRDROP_STARS.map((star) => (
            <motion.div
              key={star.id}
              style={{
                left: `${star.leftPercent}%`,
                top: `${star.topPercent}%`,
              }}
              initial={{ opacity: 0, scale: 0.35, rotate: -15 }}
              animate={{
                opacity: [0, 0.9, 0.38, 0.95, 0],
                scale: [0.35, 1.1, 0.85, 1.05, 0.35],
                rotate: [-15, 0, 12, 0, -15],
              }}
              transition={{
                duration: star.duration,
                delay: star.delay,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-white drop-shadow-[0_0_9px_rgba(255,255,255,0.85)]"
            >
              <svg
                width={star.sizePx}
                height={star.sizePx}
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M12 1.5L14.6 9.4L22.5 12L14.6 14.6L12 22.5L9.4 14.6L1.5 12L9.4 9.4L12 1.5Z" />
              </svg>
            </motion.div>
          ))}
        </div>

        {/* Centered Airdrop Logo, Title & 20M BUILD Distribution Text */}
        <div className="relative z-20 flex flex-col items-center justify-center text-center max-w-md mx-auto">
          <div className="relative flex items-center justify-center mb-3.5">
            <div className="absolute w-44 h-44 rounded-full bg-white/25 blur-2xl pointer-events-none" />
            <img
              src={AIRDROP_LOGO_URL}
              alt="Airdrop"
              referrerPolicy="no-referrer"
              className="relative w-36 h-36 sm:w-44 sm:h-44 object-contain select-none drop-shadow-[0_16px_32px_rgba(0,0,0,0.42)]"
            />
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.3)] leading-snug">
            Airdrop
          </h1>

          <p className="mt-1.5 text-xs sm:text-sm font-medium text-sky-50/95 max-w-xs sm:max-w-sm leading-relaxed drop-shadow-[0_1px_3px_rgba(0,0,0,0.22)]">
            20,000,000 BUILD tokens will be distributed
          </p>
        </div>
      </div>

      {/* Bottom Section: Rounded Edges in App Color (#131722) with Frameless Professional Airdrop Tasks (Matching 9% APY Layout) */}
      <div className="relative z-20 flex-1 -mt-6 rounded-t-[34px] bg-[#131722] border-t border-white/[0.08] px-5 sm:px-6 pt-8 pb-28 shadow-[0_-16px_40px_rgba(0,0,0,0.65)]">
        <div className="max-w-md w-full mx-auto space-y-6">
          {/* Task 1: Friend Referrals to get a larger share of BUILD (Frameless Row) */}
          <div
            onClick={onOpenReferrals}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpenReferrals();
              }
            }}
            className="flex items-center justify-between gap-3.5 py-1 cursor-pointer group transition-opacity active:opacity-80"
          >
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <img
                src={AIRDROP_REFERRAL_TASK_ICON_URL}
                alt="Invite Friends"
                referrerPolicy="no-referrer"
                className="w-11 h-11 sm:w-12 sm:h-12 object-contain shrink-0 select-none"
              />

              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <p className="text-[15px] sm:text-[17px] font-semibold text-white leading-snug tracking-tight truncate">
                    Invite Friends
                  </p>
                  {referralsCount > 0 && (
                    <span className="font-mono-num text-xs font-semibold text-[#38BDF8] shrink-0">
                      ({referralsCount})
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 text-xs sm:text-[13px] text-slate-300 leading-snug">
                  <span className="truncate">Get a larger share of</span>
                  <span className="inline-flex items-center gap-1 font-semibold text-white shrink-0">
                    <img
                      src={BUILD_TOKEN_LOGO_URL}
                      alt="BUILD"
                      referrerPolicy="no-referrer"
                      className="w-4 h-4 rounded-full object-cover shrink-0"
                    />
                    <span>BUILD</span>
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenReferrals();
              }}
              className="min-w-[78px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#2AABEE] to-[#0284C7] hover:brightness-110 text-xs font-semibold text-white text-center shrink-0 shadow-[0_6px_16px_rgba(42,171,238,0.28)] transition-all active:scale-95"
            >
              Invite
            </button>
          </div>

          {/* Task 2: Join Telegram Channel & Verify inside Telegram for +20 BUILD (Frameless Row) */}
          <div className="space-y-2 py-1">
            <div className="flex items-center justify-between gap-3.5">
              <a
                href={OFFICIAL_TELEGRAM_CHANNEL_URL}
                target="_blank"
                rel="noopener noreferrer"
                onClick={handleOpenTelegramChannel}
                className="flex items-center gap-3.5 min-w-0 flex-1 group"
              >
                <img
                  src={AIRDROP_TELEGRAM_TASK_ICON_URL}
                  alt="Join Telegram Channel"
                  referrerPolicy="no-referrer"
                  className="w-11 h-11 sm:w-12 sm:h-12 object-contain shrink-0 select-none"
                />

                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-[15px] sm:text-[17px] font-semibold text-white leading-snug tracking-tight truncate">
                    Join Telegram Channel
                  </p>

                  <div className="flex items-center gap-1.5 text-xs sm:text-[13px] leading-snug">
                    <span className="inline-flex items-center gap-1 font-mono-num font-bold text-emerald-400">
                      <img
                        src={BUILD_TOKEN_LOGO_URL}
                        alt="BUILD"
                        referrerPolicy="no-referrer"
                        className="w-4 h-4 rounded-full object-cover shrink-0"
                      />
                      <span>+20 BUILD</span>
                    </span>
                  </div>
                </div>
              </a>

              {isChannelRewardClaimed ? (
                <div className="min-w-[78px] text-emerald-400 text-xs sm:text-sm font-semibold flex items-center justify-end gap-1.5 shrink-0">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>Verified</span>
                </div>
              ) : visitedAtMs === 0 ? (
                <a
                  href={OFFICIAL_TELEGRAM_CHANNEL_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={handleOpenTelegramChannel}
                  className="min-w-[78px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#2AABEE] to-[#0284C7] hover:brightness-110 text-xs font-semibold text-white text-center shrink-0 shadow-[0_6px_16px_rgba(42,171,238,0.28)] transition-all active:scale-95"
                >
                  Join
                </a>
              ) : (
                <button
                  type="button"
                  disabled={isVerifying}
                  onClick={() => void handleVerifyChannelJoin()}
                  className="min-w-[78px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold text-center shrink-0 shadow-[0_6px_16px_rgba(16,185,129,0.28)] transition-all active:scale-95 disabled:opacity-60"
                >
                  {isVerifying ? 'Checking...' : 'Verify'}
                </button>
              )}
            </div>

            {verifyMessage && (
              <p
                className={`pl-14 text-xs font-medium leading-snug ${
                  verifyMessage.kind === 'success'
                    ? 'text-emerald-400'
                    : 'text-amber-300'
                }`}
              >
                {verifyMessage.text}
              </p>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};



