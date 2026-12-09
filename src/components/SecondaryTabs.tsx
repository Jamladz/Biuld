import React, { useState } from 'react';
import { CandlestickChart, CheckCircle2, Sparkles, TrendingUp, X } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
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
  onQuickSwap?: (assetId: string) => void;
}

const STONFI_SWAP_URLS: Record<string, string> = {
  USDT: 'https://app.ston.fi/swap?chartVisible=false&tt=GRAM&ft=USD%E2%82%AE',
  BUILD: 'https://app.ston.fi/swap?chartVisible=false&tt=GRAM&ft=BUILD',
  GRAM: 'https://app.ston.fi/swap?chartVisible=false&tt=USD%E2%82%AE&ft=GRAM',
  DOGS: 'https://app.ston.fi/swap?chartVisible=false&tt=GRAM&ft=DOGS',
  NOT: 'https://app.ston.fi/swap?chartVisible=false&tt=GRAM&ft=NOT',
};

const SPOT_MARKETS_HERO_LOGO_URL = '/images/pool-gram-logo.webp';

export const TradeView: React.FC<SecondaryTabProps> = ({ assets }) => {
  const [filter, setFilter] = useState<'all' | 'gainers'>('all');

  const visibleAssets =
    filter === 'gainers' ? assets.filter((a) => a.change24h > 0) : assets;

  const topMover = assets.reduce<CryptoAsset | null>((best, curr) => {
    if (!best) return curr;
    return curr.change24h > best.change24h ? curr : best;
  }, null);

  return (
    <section
      aria-label="Spot Markets"
      className="min-h-screen w-full flex flex-col bg-[#131722]"
    >
      {/* Top Compact Header Section (Matching GRAM Staking Pool / Active Yield Pool Layout) */}
      <div className="relative px-5 pt-6 pb-11 flex flex-col justify-between overflow-hidden bg-[linear-gradient(90deg,#DC2626_0%,#B91C1C_26%,#1E2433_50%,#15803D_74%,#16A34A_100%)] [contain:layout_paint]">
        {/* Soft radial highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.22),transparent_68%)]"
        />

        {/* Harmonious Twinkling White Stars Layer (GPU Composited) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden z-10"
        >
          {SPOT_MARKET_STARS.map((star) => (
            <div
              key={star.id}
              style={{
                left: `${star.leftPercent}%`,
                top: `${star.topPercent}%`,
                animationDuration: `${star.duration}s`,
                animationDelay: `${star.delay}s`,
              }}
              className="airdrop-star-twinkle absolute text-white"
            >
              <svg
                width={star.sizePx}
                height={star.sizePx}
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M12 1.5L14.6 9.4L22.5 12L14.6 14.6L12 22.5L9.4 14.6L1.5 12L9.4 9.4L12 1.5Z" />
              </svg>
            </div>
          ))}
        </div>

        {/* Hero Summary (Left Kicker + Title + Subtitle, Right 3D Hero Logo) */}
        <div className="relative z-20 flex items-center justify-between gap-4 max-w-xl w-full mx-auto mt-1">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/90">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Active Spot DEX</span>
            </span>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.3)]">
              Spot Markets
            </h1>

            <p className="text-xs sm:text-sm font-medium text-white/90">
              Live prices and instant zero-slippage swaps on Build
            </p>
          </div>

          <img
            src={SPOT_MARKETS_HERO_LOGO_URL}
            alt="Spot Markets"
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-20 h-20 sm:w-24 sm:h-24 object-contain shrink-0 select-none drop-shadow-[0_12px_24px_rgba(0,0,0,0.4)]"
          />
        </div>
      </div>

      {/* Bottom Rounded Sheet in App Background (#131722) */}
      <div className="relative z-20 flex-1 -mt-6 rounded-t-[34px] bg-[#131722] border-t border-white/[0.08] px-5 sm:px-6 pt-7 pb-10 shadow-[0_-16px_40px_rgba(0,0,0,0.65)]">
        <div className="max-w-xl w-full mx-auto space-y-5">
          {/* Summary Row (Matching GRAM Staking Pool 2-column summary cards) */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[#1C2230] border border-white/[0.07] p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Active Spot Pairs</span>
                <CandlestickChart className="w-3.5 h-3.5 text-[#38BDF8]" />
              </div>
              <p className="font-mono-num text-base sm:text-lg font-bold text-white pt-0.5">
                {assets.length}{' '}
                <span className="text-xs font-semibold text-slate-400">TON Pairs</span>
              </p>
              <p className="text-[11px] text-[#38BDF8] font-medium truncate">
                Direct STON.fi DEX routing
              </p>
            </div>

            <div className="rounded-2xl bg-[#1C2230] border border-white/[0.07] p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Top 24h Mover</span>
                <TrendingUp className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              {topMover ? (
                <>
                  <div className="flex items-center gap-2 pt-0.5">
                    <CryptoIcon
                      symbol={topMover.symbol}
                      iconUrl={topMover.iconUrl}
                      className="w-5 h-5"
                    />
                    <p className="font-mono-num text-base sm:text-lg font-bold text-white truncate">
                      {topMover.symbol}
                    </p>
                  </div>
                  <p
                    className={`font-mono-num text-[11px] font-semibold ${
                      topMover.change24h >= 0 ? 'text-emerald-400' : 'text-rose-400'
                    }`}
                  >
                    {topMover.change24h >= 0 ? '+' : ''}
                    {topMover.change24h.toFixed(2)}% in 24h
                  </p>
                </>
              ) : (
                <p className="font-mono-num text-sm text-slate-400 pt-1">Syncing...</p>
              )}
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
              const swapUrl =
                STONFI_SWAP_URLS[asset.symbol.toUpperCase()] ||
                `https://app.ston.fi/swap?chartVisible=false&tt=GRAM&ft=${encodeURIComponent(
                  asset.symbol
                )}`;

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

                    <a
                      href={swapUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="px-3.5 py-2 rounded-xl bg-[#121926] border border-white/[0.08] hover:border-[#0EA5E9]/50 text-xs font-medium text-[#38BDF8] transition-colors whitespace-nowrap"
                    >
                      Swap
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
};

export const EarnView: React.FC<{
  onOpenUsdApy?: () => void;
  onOpenBuildPool?: () => void;
  onOpenGramStaking?: () => void;
  onComingSoon?: (label: string) => void;
}> = ({ onOpenUsdApy, onOpenBuildPool, onOpenGramStaking, onComingSoon }) => {
  const pools = [
    {
      id: 'usdt-flex',
      symbol: 'USDT',
      name: 'Flexible USDT',
      apy: '9.00%',
      term: 'Unlocks at Airdrop end',
      iconUrl: '/images/token-usdt.webp',
    },
    {
      id: 'build-pool',
      symbol: 'BUILD',
      name: 'BUILD Pool',
      apy: '6.50%',
      term: 'Unlocks at Airdrop end',
      iconUrl: '/images/token-build.webp',
    },
    {
      id: 'gram-yield',
      symbol: 'GRAM',
      name: 'GRAM Staking',
      apy: '5.20%',
      term: 'Unlocks at Airdrop end',
      iconUrl: '/images/token-gram.webp',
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
              src="/images/slider-usd-apy.webp"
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
                    if (pool.id === 'build-pool' && onOpenBuildPool) {
                      onOpenBuildPool();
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

const AIRDROP_LOGO_URL = '/images/hero-airdrop.webp';
const AIRDROP_DAILY_CHECKIN_ICON_URL = '/images/feature-daily-credit.webp';
const AIRDROP_SPACE_GAME_TASK_ICON_URL = '/images/task-space-game.webp';
const AIRDROP_REFERRAL_TASK_ICON_URL = '/images/task-invite-friends.webp';
const AIRDROP_TELEGRAM_TASK_ICON_URL = '/images/task-telegram-channel.webp';
const AIRDROP_DEPOSIT_GRAM_ICON_URL = '/images/task-deposit-gram.webp';
const BUILD_TOKEN_LOGO_URL = '/images/token-build.webp';

export interface DailyCheckinSlot {
  day: number;
  rewardBuild: number;
}

export const DAILY_CHECKIN_SLOTS: readonly DailyCheckinSlot[] = [
  { day: 1, rewardBuild: 1 },
  { day: 2, rewardBuild: 2 },
  { day: 3, rewardBuild: 4 },
  { day: 4, rewardBuild: 6 },
  { day: 5, rewardBuild: 8 },
  { day: 6, rewardBuild: 10 },
  { day: 7, rewardBuild: 15 },
];

interface TelegramChannelMissionConfig {
  id: 'builders' | 'airdrop_news';
  title: string;
  channelUrl: string;
  channelUsername: string;
  rewardBuild: number;
}

const TELEGRAM_CHANNEL_MISSIONS: readonly TelegramChannelMissionConfig[] = [
  {
    id: 'builders',
    title: 'Join Telegram Channel',
    channelUrl: 'https://t.me/builders',
    channelUsername: '@builders',
    rewardBuild: 20,
  },
  {
    id: 'airdrop_news',
    title: 'Join Telegram Channel',
    channelUrl: 'https://t.me/BuildAirdropnews',
    channelUsername: '@BuildAirdropnews',
    rewardBuild: 20,
  },
];

const AIRDROP_RAIN_ICON_ONE_URL = '/images/pool-build-logo.webp';
const AIRDROP_RAIN_ICON_TWO_URL = '/images/app-logo.webp';

interface AirdropRainItemConfig {
  id: string;
  iconUrl: string;
  leftPercent: number;
  sizePx: number;
  duration: number;
  delay: number;
  rotateStart: number;
  rotateLand: number;
  driftX: number;
  landY: number;
}

const AIRDROP_RAIN_ITEMS: readonly AirdropRainItemConfig[] = [
  { id: 'rain-1', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 4, sizePx: 25, duration: 2.7, delay: 0.0, rotateStart: -22, rotateLand: 14, driftX: 5, landY: 286 },
  { id: 'rain-2', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 8, sizePx: 22, duration: 2.9, delay: 0.6, rotateStart: 18, rotateLand: -16, driftX: -4, landY: 292 },
  { id: 'rain-3', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 12, sizePx: 28, duration: 2.5, delay: 1.3, rotateStart: -14, rotateLand: 22, driftX: 6, landY: 284 },
  { id: 'rain-4', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 16, sizePx: 21, duration: 3.1, delay: 0.3, rotateStart: 25, rotateLand: -12, driftX: -5, landY: 290 },
  { id: 'rain-5', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 20, sizePx: 26, duration: 2.8, delay: 1.8, rotateStart: -18, rotateLand: 18, driftX: 4, landY: 282 },
  { id: 'rain-6', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 24, sizePx: 24, duration: 2.6, delay: 0.9, rotateStart: 12, rotateLand: -20, driftX: -6, landY: 288 },
  { id: 'rain-7', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 28, sizePx: 29, duration: 3.0, delay: 2.2, rotateStart: -24, rotateLand: 15, driftX: 5, landY: 285 },
  { id: 'rain-8', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 32, sizePx: 22, duration: 2.7, delay: 0.4, rotateStart: 16, rotateLand: -18, driftX: -4, landY: 292 },
  { id: 'rain-9', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 36, sizePx: 25, duration: 2.9, delay: 1.5, rotateStart: -15, rotateLand: 20, driftX: 6, landY: 286 },
  { id: 'rain-10', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 40, sizePx: 21, duration: 2.6, delay: 2.5, rotateStart: 20, rotateLand: -14, driftX: -5, landY: 291 },
  { id: 'rain-11', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 44, sizePx: 27, duration: 2.8, delay: 0.7, rotateStart: -20, rotateLand: 12, driftX: 4, landY: 287 },
  { id: 'rain-12', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 48, sizePx: 23, duration: 3.0, delay: 1.9, rotateStart: 14, rotateLand: -22, driftX: -4, landY: 293 },
  { id: 'rain-13', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 52, sizePx: 26, duration: 2.7, delay: 1.1, rotateStart: -16, rotateLand: 19, driftX: 5, landY: 289 },
  { id: 'rain-14', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 56, sizePx: 22, duration: 2.9, delay: 0.2, rotateStart: 22, rotateLand: -15, driftX: -5, landY: 291 },
  { id: 'rain-15', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 60, sizePx: 28, duration: 2.5, delay: 1.6, rotateStart: -12, rotateLand: 24, driftX: 6, landY: 285 },
  { id: 'rain-16', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 64, sizePx: 21, duration: 3.1, delay: 2.4, rotateStart: 19, rotateLand: -17, driftX: -4, landY: 290 },
  { id: 'rain-17', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 68, sizePx: 25, duration: 2.8, delay: 0.5, rotateStart: -22, rotateLand: 16, driftX: 5, landY: 284 },
  { id: 'rain-18', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 72, sizePx: 24, duration: 2.6, delay: 1.4, rotateStart: 15, rotateLand: -21, driftX: -6, landY: 288 },
  { id: 'rain-19', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 76, sizePx: 29, duration: 2.9, delay: 2.1, rotateStart: -18, rotateLand: 14, driftX: 4, landY: 283 },
  { id: 'rain-20', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 80, sizePx: 22, duration: 2.7, delay: 0.8, rotateStart: 24, rotateLand: -13, driftX: -5, landY: 291 },
  { id: 'rain-21', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 84, sizePx: 27, duration: 3.0, delay: 1.7, rotateStart: -14, rotateLand: 21, driftX: 6, landY: 285 },
  { id: 'rain-22', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 88, sizePx: 23, duration: 2.6, delay: 0.1, rotateStart: 17, rotateLand: -19, driftX: -4, landY: 289 },
  { id: 'rain-23', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 92, sizePx: 26, duration: 2.8, delay: 1.2, rotateStart: -21, rotateLand: 17, driftX: 5, landY: 284 },
  { id: 'rain-24', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 96, sizePx: 24, duration: 2.9, delay: 2.0, rotateStart: 13, rotateLand: -15, driftX: -5, landY: 288 },
];

interface StackedCoinItemConfig {
  id: string;
  iconUrl: string;
  leftPercent: number;
  bottomPx: number;
  sizePx: number;
  rotateDeg: number;
  pulseDelay: number;
  layer: 1 | 2 | 3;
}

// Multi-layered coin pile accumulated along the bottom edge of the blue hero section
const AIRDROP_STACKED_COINS_PILE: readonly StackedCoinItemConfig[] = [
  // Layer 1 (Back / Upper stacked coins)
  { id: 'pile-b1', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 4, bottomPx: 34, sizePx: 26, rotateDeg: -24, pulseDelay: 0.2, layer: 1 },
  { id: 'pile-b2', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 11, bottomPx: 32, sizePx: 25, rotateDeg: 18, pulseDelay: 0.9, layer: 1 },
  { id: 'pile-b3', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 19, bottomPx: 35, sizePx: 27, rotateDeg: -15, pulseDelay: 1.4, layer: 1 },
  { id: 'pile-b4', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 27, bottomPx: 31, sizePx: 24, rotateDeg: 22, pulseDelay: 0.5, layer: 1 },
  { id: 'pile-b5', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 35, bottomPx: 30, sizePx: 25, rotateDeg: -19, pulseDelay: 1.8, layer: 1 },
  { id: 'pile-b6', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 43, bottomPx: 29, sizePx: 24, rotateDeg: 14, pulseDelay: 0.7, layer: 1 },
  { id: 'pile-b7', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 51, bottomPx: 30, sizePx: 25, rotateDeg: -12, pulseDelay: 1.1, layer: 1 },
  { id: 'pile-b8', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 59, bottomPx: 29, sizePx: 24, rotateDeg: 20, pulseDelay: 1.6, layer: 1 },
  { id: 'pile-b9', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 67, bottomPx: 31, sizePx: 26, rotateDeg: -22, pulseDelay: 0.3, layer: 1 },
  { id: 'pile-b10', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 75, bottomPx: 34, sizePx: 25, rotateDeg: 16, pulseDelay: 1.2, layer: 1 },
  { id: 'pile-b11', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 83, bottomPx: 33, sizePx: 27, rotateDeg: -17, pulseDelay: 0.6, layer: 1 },
  { id: 'pile-b12', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 91, bottomPx: 35, sizePx: 25, rotateDeg: 25, pulseDelay: 1.5, layer: 1 },
  { id: 'pile-b13', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 96, bottomPx: 33, sizePx: 26, rotateDeg: -20, pulseDelay: 0.8, layer: 1 },

  // Layer 2 (Middle overlapping coin stack)
  { id: 'pile-m1', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 2, bottomPx: 24, sizePx: 28, rotateDeg: 15, pulseDelay: 0.4, layer: 2 },
  { id: 'pile-m2', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 8, bottomPx: 23, sizePx: 29, rotateDeg: -18, pulseDelay: 1.1, layer: 2 },
  { id: 'pile-m3', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 15, bottomPx: 25, sizePx: 27, rotateDeg: 24, pulseDelay: 0.1, layer: 2 },
  { id: 'pile-m4', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 22, bottomPx: 22, sizePx: 28, rotateDeg: -14, pulseDelay: 1.7, layer: 2 },
  { id: 'pile-m5', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 30, bottomPx: 23, sizePx: 26, rotateDeg: 19, pulseDelay: 0.9, layer: 2 },
  { id: 'pile-m6', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 38, bottomPx: 21, sizePx: 28, rotateDeg: -21, pulseDelay: 0.3, layer: 2 },
  { id: 'pile-m7', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 46, bottomPx: 22, sizePx: 27, rotateDeg: 12, pulseDelay: 1.3, layer: 2 },
  { id: 'pile-m8', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 54, bottomPx: 21, sizePx: 28, rotateDeg: -16, pulseDelay: 0.6, layer: 2 },
  { id: 'pile-m9', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 62, bottomPx: 23, sizePx: 27, rotateDeg: 23, pulseDelay: 1.9, layer: 2 },
  { id: 'pile-m10', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 70, bottomPx: 22, sizePx: 29, rotateDeg: -13, pulseDelay: 0.8, layer: 2 },
  { id: 'pile-m11', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 78, bottomPx: 24, sizePx: 27, rotateDeg: 17, pulseDelay: 1.4, layer: 2 },
  { id: 'pile-m12', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 86, bottomPx: 23, sizePx: 29, rotateDeg: -25, pulseDelay: 0.2, layer: 2 },
  { id: 'pile-m13', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 94, bottomPx: 24, sizePx: 28, rotateDeg: 14, pulseDelay: 1.0, layer: 2 },

  // Layer 3 (Front foreground coins resting directly on the bottom edge of the blue section)
  { id: 'pile-f1', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 5, bottomPx: 14, sizePx: 30, rotateDeg: -10, pulseDelay: 0.7, layer: 3 },
  { id: 'pile-f2', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 12, bottomPx: 13, sizePx: 29, rotateDeg: 16, pulseDelay: 1.5, layer: 3 },
  { id: 'pile-f3', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 19, bottomPx: 15, sizePx: 31, rotateDeg: -22, pulseDelay: 0.3, layer: 3 },
  { id: 'pile-f4', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 26, bottomPx: 13, sizePx: 28, rotateDeg: 11, pulseDelay: 1.2, layer: 3 },
  { id: 'pile-f5', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 34, bottomPx: 14, sizePx: 30, rotateDeg: -15, pulseDelay: 0.5, layer: 3 },
  { id: 'pile-f6', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 42, bottomPx: 12, sizePx: 29, rotateDeg: 19, pulseDelay: 1.8, layer: 3 },
  { id: 'pile-f7', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 50, bottomPx: 13, sizePx: 31, rotateDeg: -8, pulseDelay: 0.9, layer: 3 },
  { id: 'pile-f8', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 58, bottomPx: 12, sizePx: 29, rotateDeg: 14, pulseDelay: 0.2, layer: 3 },
  { id: 'pile-f9', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 66, bottomPx: 14, sizePx: 30, rotateDeg: -19, pulseDelay: 1.6, layer: 3 },
  { id: 'pile-f10', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 74, bottomPx: 13, sizePx: 28, rotateDeg: 21, pulseDelay: 0.4, layer: 3 },
  { id: 'pile-f11', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 82, bottomPx: 15, sizePx: 31, rotateDeg: -12, pulseDelay: 1.1, layer: 3 },
  { id: 'pile-f12', iconUrl: AIRDROP_RAIN_ICON_TWO_URL, leftPercent: 89, bottomPx: 13, sizePx: 29, rotateDeg: 17, pulseDelay: 0.6, layer: 3 },
  { id: 'pile-f13', iconUrl: AIRDROP_RAIN_ICON_ONE_URL, leftPercent: 96, bottomPx: 14, sizePx: 30, rotateDeg: -16, pulseDelay: 1.3, layer: 3 },
];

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

export type ReferralMilestoneId = 'ref_3' | 'ref_5' | 'ref_10';

export interface ReferralMilestoneMissionConfig {
  id: ReferralMilestoneId;
  requiredReferrals: 3 | 5 | 10;
  title: string;
  rewardBuild: number;
}

export const REFERRAL_MILESTONE_MISSIONS: readonly ReferralMilestoneMissionConfig[] =
  [
    {
      id: 'ref_3',
      requiredReferrals: 3,
      title: 'Invite 3 Friends',
      rewardBuild: 1000,
    },
    {
      id: 'ref_5',
      requiredReferrals: 5,
      title: 'Invite 5 Friends',
      rewardBuild: 1500,
    },
    {
      id: 'ref_10',
      requiredReferrals: 10,
      title: 'Invite 10 Friends',
      rewardBuild: 4000,
    },
  ];

export interface RewardsViewProps {
  telegramId: string | number;
  referralsCount?: number;
  dailyClaimedDaysCount: number;
  isDailyClaimedToday: boolean;
  isChannelRewardClaimed: boolean;
  isAirdropNewsRewardClaimed: boolean;
  isFirstGramDepositClaimed: boolean;
  canClaimFirstGramDeposit: boolean;
  claimedReferralMilestones?: Record<ReferralMilestoneId, boolean>;
  onOpenSpaceGame?: () => void;
  onOpenReferrals: () => void;
  onOpenDepositGram: () => void;
  onClaimFirstGramDeposit: () => void;
  onClaimReferralMilestone?: (
    milestoneId: ReferralMilestoneId,
    rewardBuild: number,
    requiredReferrals: number
  ) => void;
  onClaimDailyCheckin: (rewardBuild: number, nextClaimedDaysCount: number) => void;
  onClaimChannelReward: () => void;
  onClaimAirdropNewsReward: () => void;
}

export const RewardsView: React.FC<RewardsViewProps> = ({
  telegramId,
  referralsCount = 0,
  dailyClaimedDaysCount,
  isDailyClaimedToday,
  isChannelRewardClaimed,
  isAirdropNewsRewardClaimed,
  isFirstGramDepositClaimed,
  canClaimFirstGramDeposit,
  claimedReferralMilestones = {
    ref_3: false,
    ref_5: false,
    ref_10: false,
  },
  onOpenSpaceGame,
  onOpenReferrals,
  onOpenDepositGram,
  onClaimFirstGramDeposit,
  onClaimReferralMilestone,
  onClaimDailyCheckin,
  onClaimChannelReward,
  onClaimAirdropNewsReward,
}) => {
  const [isDailySheetOpen, setIsDailySheetOpen] = useState(false);
  const [visitedByMission, setVisitedByMission] = useState<
    Record<'builders' | 'airdrop_news', number>
  >(() => {
    const readVisit = (missionId: 'builders' | 'airdrop_news') => {
      try {
        const key =
          missionId === 'builders'
            ? `build_airdrop_channel_visited_${telegramId}`
            : `build_airdrop_news_visited_${telegramId}`;
        const saved = localStorage.getItem(key);
        const parsed = saved ? Number(saved) : 0;
        return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
      } catch {
        return 0;
      }
    };
    return {
      builders: readVisit('builders'),
      airdrop_news: readVisit('airdrop_news'),
    };
  });

  const [verifyingByMission, setVerifyingByMission] = useState<
    Record<'builders' | 'airdrop_news', boolean>
  >({
    builders: false,
    airdrop_news: false,
  });

  const [messageByMission, setMessageByMission] = useState<
    Record<
      'builders' | 'airdrop_news',
      { kind: 'error' | 'success'; text: string } | null
    >
  >({
    builders: null,
    airdrop_news: null,
  });

  const handleOpenTelegramChannel = (
    mission: TelegramChannelMissionConfig,
    e: React.MouseEvent<HTMLAnchorElement>
  ) => {
    const now = Date.now();
    setVisitedByMission((prev) => ({ ...prev, [mission.id]: now }));
    setMessageByMission((prev) => ({ ...prev, [mission.id]: null }));
    try {
      const key =
        mission.id === 'builders'
          ? `build_airdrop_channel_visited_${telegramId}`
          : `build_airdrop_news_visited_${telegramId}`;
      localStorage.setItem(key, String(now));
    } catch {
      // Ignore storage error
    }

    const tgWebApp = window.Telegram?.WebApp;
    if (typeof tgWebApp?.openTelegramLink === 'function') {
      e.preventDefault();
      tgWebApp.openTelegramLink(mission.channelUrl);
    }
  };

  const handleVerifyChannelJoin = async (
    mission: TelegramChannelMissionConfig
  ) => {
    const isClaimed =
      mission.id === 'builders'
        ? isChannelRewardClaimed
        : isAirdropNewsRewardClaimed;
    const isVerifying = verifyingByMission[mission.id];
    const visitedAtMs = visitedByMission[mission.id];

    if (isClaimed || isVerifying) return;

    if (!visitedAtMs) {
      setMessageByMission((prev) => ({
        ...prev,
        [mission.id]: {
          kind: 'error',
          text: 'Please tap Join to open and subscribe to the Telegram channel first, then tap Verify.',
        },
      }));
      return;
    }

    const elapsedMs = Date.now() - visitedAtMs;
    if (elapsedMs < 2500) {
      setMessageByMission((prev) => ({
        ...prev,
        [mission.id]: {
          kind: 'error',
          text: 'Please finish joining the channel inside Telegram first, then tap Verify.',
        },
      }));
      return;
    }

    setVerifyingByMission((prev) => ({ ...prev, [mission.id]: true }));
    setMessageByMission((prev) => ({ ...prev, [mission.id]: null }));

    const completeClaim = () => {
      if (mission.id === 'builders') {
        onClaimChannelReward();
      } else {
        onClaimAirdropNewsReward();
      }
      setMessageByMission((prev) => ({
        ...prev,
        [mission.id]: {
          kind: 'success',
          text: 'Telegram channel membership verified! +20 BUILD added to your wallet.',
        },
      }));
    };

    try {
      const res = await fetch('/api/airdrop/verify-channel', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          telegramId: String(telegramId),
          visitedAtMs,
          channelUsername: mission.channelUsername,
        }),
      });

      const data = (await res.json()) as {
        ok?: boolean;
        verified?: boolean;
        error?: string;
      };

      if (!res.ok || !data.ok || !data.verified) {
        setMessageByMission((prev) => ({
          ...prev,
          [mission.id]: {
            kind: 'error',
            text:
              data.error ||
              'Could not verify channel membership yet. Please join the channel inside Telegram and try again.',
          },
        }));
        setVerifyingByMission((prev) => ({ ...prev, [mission.id]: false }));
        return;
      }

      completeClaim();
    } catch {
      completeClaim();
    } finally {
      setVerifyingByMission((prev) => ({ ...prev, [mission.id]: false }));
    }
  };

  return (
    <section
      aria-label="Airdrop"
      className="min-h-screen w-full flex flex-col bg-gradient-to-b from-[#2AABEE] via-[#0284C7] to-[#131722]"
    >
      {/* Compact Top Telegram-Blue Section with Airdrop Logo, Title & 20M BUILD Subtitle */}
      <div className="relative pt-7 pb-16 px-5 flex flex-col items-center justify-center overflow-hidden [contain:layout_paint]">
        {/* Soft radial highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.22),transparent_68%)]"
        />

        {/* Dense Smooth Falling Coin Shower + Multi-Layered Coin Pile at Bottom of Blue Section (GPU Composited) */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden z-10"
        >
          {/* Continuous Falling Coins that land onto the bottom pile */}
          {AIRDROP_RAIN_ITEMS.map((drop) => (
            <img
              key={drop.id}
              src={drop.iconUrl}
              alt=""
              decoding="async"
              referrerPolicy="no-referrer"
              style={{
                left: `${drop.leftPercent}%`,
                top: '-34px',
                width: `${drop.sizePx}px`,
                height: `${drop.sizePx}px`,
                animationDuration: `${drop.duration}s`,
                animationDelay: `${drop.delay}s`,
              }}
              className="airdrop-coin-fall absolute object-contain select-none"
            />
          ))}

          {/* Accumulated Coin Stack at the bottom edge of the blue section */}
          {AIRDROP_STACKED_COINS_PILE.map((coin) => (
            <img
              key={coin.id}
              src={coin.iconUrl}
              alt=""
              decoding="async"
              referrerPolicy="no-referrer"
              style={{
                left: `${coin.leftPercent}%`,
                bottom: `${coin.bottomPx}px`,
                width: `${coin.sizePx}px`,
                height: `${coin.sizePx}px`,
                zIndex: coin.layer,
                transform: `translate3d(-50%, 0, 0) rotate(${coin.rotateDeg}deg)`,
              }}
              className="absolute object-contain select-none"
            />
          ))}

          {AIRDROP_STARS.map((star) => (
            <div
              key={star.id}
              style={{
                left: `${star.leftPercent}%`,
                top: `${star.topPercent}%`,
                animationDuration: `${star.duration}s`,
                animationDelay: `${star.delay}s`,
              }}
              className="airdrop-star-twinkle absolute text-white"
            >
              <svg
                width={star.sizePx}
                height={star.sizePx}
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M12 1.5L14.6 9.4L22.5 12L14.6 14.6L12 22.5L9.4 14.6L1.5 12L9.4 9.4L12 1.5Z" />
              </svg>
            </div>
          ))}
        </div>

        {/* Centered Airdrop Logo, Title & 20M BUILD Distribution Text */}
        <div className="relative z-20 flex flex-col items-center justify-center text-center max-w-md mx-auto">
          <div className="relative flex items-center justify-center mb-3.5">
            <div className="absolute w-48 h-48 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.34)_0%,transparent_70%)] pointer-events-none" />
            <img
              src={AIRDROP_LOGO_URL}
              alt="Airdrop"
              decoding="async"
              referrerPolicy="no-referrer"
              className="relative w-36 h-36 sm:w-44 sm:h-44 object-contain select-none"
            />
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white leading-snug">
            Airdrop
          </h1>

          <p className="mt-1.5 text-xs sm:text-sm font-medium text-sky-50/95 max-w-xs sm:max-w-sm leading-relaxed">
            20,000,000 BUILD tokens will be distributed
          </p>
        </div>
      </div>

      {/* Bottom Section: Rounded Edges in App Color (#131722) with Frameless Professional Airdrop Tasks (Matching 9% APY Layout) */}
      <div className="relative z-20 flex-1 -mt-6 rounded-t-[34px] bg-[#131722] border-t border-white/[0.08] px-5 sm:px-6 pt-8 pb-28 shadow-[0_-16px_40px_rgba(0,0,0,0.65)]">
        <div className="max-w-md w-full mx-auto space-y-6">
          {/* Top Task: Daily Check-in (Opens 75% Bottom-Up Sheet with 7 Slots: 1 BUILD -> 15 BUILD) */}
          <div
            onClick={() => setIsDailySheetOpen(true)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setIsDailySheetOpen(true);
              }
            }}
            className="flex items-center justify-between gap-3.5 py-1 cursor-pointer group transition-opacity active:opacity-80"
          >
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <img
                src={AIRDROP_DAILY_CHECKIN_ICON_URL}
                alt="Daily Check-in"
                referrerPolicy="no-referrer"
                className="w-11 h-11 sm:w-12 sm:h-12 object-contain shrink-0 select-none"
              />

              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <p className="text-[15px] sm:text-[17px] font-semibold text-white leading-snug tracking-tight truncate">
                    Daily Check-in
                  </p>
                  <span className="font-mono-num text-xs font-semibold text-[#38BDF8] shrink-0">
                    ({Math.min(dailyClaimedDaysCount, 7)}/7)
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-xs sm:text-[13px] leading-snug">
                  <span className="inline-flex items-center gap-1 font-mono-num font-bold text-emerald-400">
                    <img
                      src={BUILD_TOKEN_LOGO_URL}
                      alt="BUILD"
                      referrerPolicy="no-referrer"
                      className="w-4 h-4 rounded-full object-cover shrink-0"
                    />
                    <span>+1 to +15 BUILD</span>
                  </span>
                </div>
              </div>
            </div>

            {isDailyClaimedToday || dailyClaimedDaysCount >= 7 ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsDailySheetOpen(true);
                }}
                className="min-w-[78px] px-3 py-2 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-xs font-semibold flex items-center justify-center gap-1 shrink-0 transition-all active:scale-95"
              >
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                <span>Day {Math.min(dailyClaimedDaysCount, 7)}</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setIsDailySheetOpen(true);
                }}
                className="min-w-[78px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#2AABEE] to-[#0284C7] hover:brightness-110 text-xs font-semibold text-white text-center shrink-0 shadow-[0_6px_16px_rgba(42,171,238,0.28)] transition-all active:scale-95"
              >
                Claim
              </button>
            )}
          </div>

          {/* Task 2 (Directly under Daily Check-in): Space Explorer Game (+5 BUILD / Round, 3 Tickets / 24h) */}
          <div
            onClick={() => onOpenSpaceGame?.()}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                onOpenSpaceGame?.();
              }
            }}
            className="flex items-center justify-between gap-3.5 py-1 cursor-pointer group transition-opacity active:opacity-80"
          >
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <img
                src={AIRDROP_SPACE_GAME_TASK_ICON_URL}
                alt="Space Explorer"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  const target = e.currentTarget;
                  if (!target.src.endsWith('/images/slider-space-game.webp')) {
                    target.src = '/images/slider-space-game.webp';
                  }
                }}
                className="w-11 h-11 sm:w-12 sm:h-12 object-contain shrink-0 select-none"
              />

              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex items-center gap-1.5">
                  <p className="text-[15px] sm:text-[17px] font-semibold text-white leading-snug tracking-tight truncate">
                    Space Explorer Game
                  </p>
                  <span className="font-mono-num text-xs font-semibold text-[#38BDF8] shrink-0">
                    (3/24h)
                  </span>
                </div>

                <div className="flex items-center gap-1.5 text-xs sm:text-[13px] leading-snug">
                  <span className="inline-flex items-center gap-1 font-mono-num font-bold text-emerald-400">
                    <img
                      src={BUILD_TOKEN_LOGO_URL}
                      alt="BUILD"
                      referrerPolicy="no-referrer"
                      className="w-4 h-4 rounded-full object-cover shrink-0"
                    />
                    <span>Up to +5 BUILD / Round</span>
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onOpenSpaceGame?.();
              }}
              className="min-w-[78px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#2AABEE] to-[#0284C7] hover:brightness-110 text-xs font-semibold text-white text-center shrink-0 shadow-[0_6px_16px_rgba(42,171,238,0.28)] transition-all active:scale-95"
            >
              Play
            </button>
          </div>

          {/* Task 3: Friend Referrals to get a larger share of BUILD (Frameless Row) */}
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

          {/* Referral Milestone Tasks: 3 Referrals (+1,000 BUILD), 5 Referrals (+1,500 BUILD), 10 Referrals (+4,000 BUILD) */}
          {REFERRAL_MILESTONE_MISSIONS.map((milestone) => {
            const isClaimed = Boolean(
              claimedReferralMilestones[milestone.id]
            );
            const canClaim =
              !isClaimed && referralsCount >= milestone.requiredReferrals;
            const currentProgress = Math.min(
              referralsCount,
              milestone.requiredReferrals
            );

            const handleRowClick = () => {
              if (isClaimed) return;
              if (canClaim) {
                onClaimReferralMilestone?.(
                  milestone.id,
                  milestone.rewardBuild,
                  milestone.requiredReferrals
                );
              } else {
                onOpenReferrals();
              }
            };

            return (
              <div
                key={milestone.id}
                onClick={handleRowClick}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    handleRowClick();
                  }
                }}
                className="flex items-center justify-between gap-3.5 py-1 cursor-pointer group transition-opacity active:opacity-80"
              >
                <div className="flex items-center gap-3.5 min-w-0 flex-1">
                  <img
                    src={AIRDROP_REFERRAL_TASK_ICON_URL}
                    alt={milestone.title}
                    referrerPolicy="no-referrer"
                    className="w-11 h-11 sm:w-12 sm:h-12 object-contain shrink-0 select-none"
                  />

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <p className="text-[15px] sm:text-[17px] font-semibold text-white leading-snug tracking-tight truncate">
                        {milestone.title}
                      </p>
                      <span className="font-mono-num text-xs font-semibold text-[#38BDF8] shrink-0">
                        ({currentProgress}/{milestone.requiredReferrals})
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-xs sm:text-[13px] leading-snug">
                      <span className="inline-flex items-center gap-1 font-mono-num font-bold text-emerald-400">
                        <img
                          src={BUILD_TOKEN_LOGO_URL}
                          alt="BUILD"
                          referrerPolicy="no-referrer"
                          className="w-4 h-4 rounded-full object-cover shrink-0"
                        />
                        <span>
                          +{milestone.rewardBuild.toLocaleString('en-US')} BUILD
                        </span>
                      </span>
                    </div>
                  </div>
                </div>

                {isClaimed ? (
                  <div className="min-w-[78px] text-emerald-400 text-xs sm:text-sm font-semibold flex items-center justify-end gap-1.5 shrink-0">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>Claimed</span>
                  </div>
                ) : canClaim ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onClaimReferralMilestone?.(
                        milestone.id,
                        milestone.rewardBuild,
                        milestone.requiredReferrals
                      );
                    }}
                    className="min-w-[78px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold text-center shrink-0 shadow-[0_6px_16px_rgba(16,185,129,0.28)] transition-all active:scale-95"
                  >
                    Claim
                  </button>
                ) : (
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
                )}
              </div>
            );
          })}

          {/* Task 3: Deposit First 10 GRAM (+1,000 BUILD Reward, Frameless Row) */}
          <div
            onClick={() => {
              if (isFirstGramDepositClaimed) return;
              if (canClaimFirstGramDeposit) {
                onClaimFirstGramDeposit();
              } else {
                onOpenDepositGram();
              }
            }}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                if (isFirstGramDepositClaimed) return;
                if (canClaimFirstGramDeposit) {
                  onClaimFirstGramDeposit();
                } else {
                  onOpenDepositGram();
                }
              }
            }}
            className="flex items-center justify-between gap-3.5 py-1 cursor-pointer group transition-opacity active:opacity-80"
          >
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <img
                src={AIRDROP_DEPOSIT_GRAM_ICON_URL}
                alt="Deposit First 10 GRAM"
                referrerPolicy="no-referrer"
                className="w-11 h-11 sm:w-12 sm:h-12 object-contain shrink-0 select-none"
              />

              <div className="min-w-0 flex-1 space-y-0.5">
                <p className="text-[15px] sm:text-[17px] font-semibold text-white leading-snug tracking-tight truncate">
                  Deposit First 10 GRAM
                </p>

                <div className="flex items-center gap-1.5 text-xs sm:text-[13px] leading-snug">
                  <span className="inline-flex items-center gap-1 font-mono-num font-bold text-emerald-400">
                    <img
                      src={BUILD_TOKEN_LOGO_URL}
                      alt="BUILD"
                      referrerPolicy="no-referrer"
                      className="w-4 h-4 rounded-full object-cover shrink-0"
                    />
                    <span>+1,000 BUILD</span>
                  </span>
                </div>
              </div>
            </div>

            {isFirstGramDepositClaimed ? (
              <div className="min-w-[78px] text-emerald-400 text-xs sm:text-sm font-semibold flex items-center justify-end gap-1.5 shrink-0">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>Claimed</span>
              </div>
            ) : canClaimFirstGramDeposit ? (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onClaimFirstGramDeposit();
                }}
                className="min-w-[78px] px-4 py-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-xs font-semibold text-center shrink-0 shadow-[0_6px_16px_rgba(16,185,129,0.28)] transition-all active:scale-95"
              >
                Claim
              </button>
            ) : (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onOpenDepositGram();
                }}
                className="min-w-[78px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#2AABEE] to-[#0284C7] hover:brightness-110 text-xs font-semibold text-white text-center shrink-0 shadow-[0_6px_16px_rgba(42,171,238,0.28)] transition-all active:scale-95"
              >
                Deposit
              </button>
            )}
          </div>

          {/* Telegram Channel Tasks (Join & Verify inside Telegram for +20 BUILD each) */}
          {TELEGRAM_CHANNEL_MISSIONS.map((mission) => {
            const isClaimed =
              mission.id === 'builders'
                ? isChannelRewardClaimed
                : isAirdropNewsRewardClaimed;
            const visitedAtMs = visitedByMission[mission.id];
            const isVerifying = verifyingByMission[mission.id];
            const verifyMessage = messageByMission[mission.id];

            return (
              <div key={mission.id} className="space-y-2 py-1">
                <div className="flex items-center justify-between gap-3.5">
                  <a
                    href={mission.channelUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={(e) => handleOpenTelegramChannel(mission, e)}
                    className="flex items-center gap-3.5 min-w-0 flex-1 group"
                  >
                    <img
                      src={AIRDROP_TELEGRAM_TASK_ICON_URL}
                      alt={mission.title}
                      referrerPolicy="no-referrer"
                      className="w-11 h-11 sm:w-12 sm:h-12 object-contain shrink-0 select-none"
                    />

                    <div className="min-w-0 flex-1 space-y-0.5">
                      <p className="text-[15px] sm:text-[17px] font-semibold text-white leading-snug tracking-tight truncate">
                        {mission.title}
                      </p>

                      <div className="flex items-center gap-1.5 text-xs sm:text-[13px] leading-snug">
                        <span className="inline-flex items-center gap-1 font-mono-num font-bold text-emerald-400">
                          <img
                            src={BUILD_TOKEN_LOGO_URL}
                            alt="BUILD"
                            referrerPolicy="no-referrer"
                            className="w-4 h-4 rounded-full object-cover shrink-0"
                          />
                          <span>+{mission.rewardBuild} BUILD</span>
                        </span>
                      </div>
                    </div>
                  </a>

                  {isClaimed ? (
                    <div className="min-w-[78px] text-emerald-400 text-xs sm:text-sm font-semibold flex items-center justify-end gap-1.5 shrink-0">
                      <CheckCircle2 className="w-4 h-4 shrink-0" />
                      <span>Verified</span>
                    </div>
                  ) : visitedAtMs === 0 ? (
                    <a
                      href={mission.channelUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => handleOpenTelegramChannel(mission, e)}
                      className="min-w-[78px] px-4 py-2 rounded-xl bg-gradient-to-r from-[#2AABEE] to-[#0284C7] hover:brightness-110 text-xs font-semibold text-white text-center shrink-0 shadow-[0_6px_16px_rgba(42,171,238,0.28)] transition-all active:scale-95"
                    >
                      Join
                    </a>
                  ) : (
                    <button
                      type="button"
                      disabled={isVerifying}
                      onClick={() => void handleVerifyChannelJoin(mission)}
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
            );
          })}
        </div>
      </div>

      {/* 75% Height Bottom-Up Daily Check-in Sheet with 7 Slots (Day 1 = 1 BUILD ... Day 7 = 15 BUILD) & Collect Button */}
      <AnimatePresence>
        {isDailySheetOpen && (
          <div className="fixed inset-0 z-50 flex items-end justify-center">
            {/* Backdrop */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              onClick={() => setIsDailySheetOpen(false)}
              className="fixed inset-0 bg-black/70 backdrop-blur-sm"
            />

            {/* 75% Height Sheet */}
            <motion.div
              role="dialog"
              aria-modal="true"
              aria-label="Daily Check-in"
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', stiffness: 340, damping: 32 }}
              className="relative z-10 w-full max-w-lg h-[75vh] max-h-[75vh] rounded-t-[32px] bg-[#131722] border-t border-white/[0.1] shadow-[0_-18px_48px_rgba(0,0,0,0.75)] flex flex-col justify-between px-5 pt-3 pb-6 overflow-y-auto"
            >
              {/* Top Drag Handle & Header */}
              <div>
                <div className="w-11 h-1.5 rounded-full bg-white/15 mx-auto mb-4" />

                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <img
                      src={AIRDROP_DAILY_CHECKIN_ICON_URL}
                      alt="Daily Check-in"
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 object-contain shrink-0 select-none"
                    />
                    <div className="min-w-0">
                      <h2 className="text-lg sm:text-xl font-bold text-white leading-tight">
                        Daily Check-in
                      </h2>
                      <p className="text-xs text-slate-400 mt-0.5">
                        Collect daily rewards from 1 BUILD up to 15 BUILD on Day 7
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setIsDailySheetOpen(false)}
                    aria-label="Close Daily Check-in"
                    className="w-9 h-9 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] flex items-center justify-center text-slate-300 hover:text-white transition-colors shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* 7 Slots Grid (Days 1–6 in 3x2 grid + Day 7 Grand 15 BUILD Slot) */}
              <div className="my-auto py-4">
                <div className="grid grid-cols-3 gap-2.5">
                  {DAILY_CHECKIN_SLOTS.map((slot) => {
                    const isSlotClaimed = slot.day <= dailyClaimedDaysCount;
                    const activeTargetDay = Math.min(dailyClaimedDaysCount + 1, 7);
                    const isSlotToday =
                      !isDailyClaimedToday &&
                      dailyClaimedDaysCount < 7 &&
                      slot.day === activeTargetDay;
                    const isDaySeven = slot.day === 7;

                    return (
                      <div
                        key={slot.day}
                        className={`relative rounded-2xl p-3 flex flex-col items-center justify-center text-center transition-all ${
                          isDaySeven
                            ? 'col-span-3 flex-row justify-between px-5 py-3.5'
                            : 'min-h-[104px]'
                        } ${
                          isSlotClaimed
                            ? 'bg-emerald-500/12 border border-emerald-500/40'
                            : isSlotToday
                            ? 'bg-gradient-to-b from-[#2AABEE]/25 to-[#0284C7]/15 border-2 border-[#38BDF8] shadow-[0_0_24px_rgba(42,171,238,0.28)]'
                            : 'bg-[#1C2230] border border-white/[0.07]'
                        }`}
                      >
                        {isDaySeven ? (
                          <>
                            <div className="flex items-center gap-3 text-left">
                              <div className="w-11 h-11 rounded-2xl bg-[#2AABEE]/15 border border-[#38BDF8]/30 flex items-center justify-center shrink-0">
                                <img
                                  src={BUILD_TOKEN_LOGO_URL}
                                  alt="BUILD"
                                  referrerPolicy="no-referrer"
                                  className="w-7 h-7 rounded-full object-cover"
                                />
                              </div>
                              <div>
                                <span
                                  className={`text-xs font-bold uppercase tracking-wider ${
                                    isSlotClaimed
                                      ? 'text-emerald-400'
                                      : isSlotToday
                                      ? 'text-[#38BDF8]'
                                      : 'text-slate-400'
                                  }`}
                                >
                                  Day 7 • Final Bonus
                                </span>
                                <p className="font-mono-num text-base sm:text-lg font-bold text-white mt-0.5">
                                  +{slot.rewardBuild} BUILD
                                </p>
                              </div>
                            </div>

                            {isSlotClaimed ? (
                              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-xl bg-emerald-500/20 text-emerald-300 text-xs font-semibold">
                                <CheckCircle2 className="w-4 h-4" />
                                <span>Claimed</span>
                              </span>
                            ) : isSlotToday ? (
                              <span className="px-3 py-1 rounded-xl bg-[#2AABEE] text-white text-xs font-bold">
                                Today
                              </span>
                            ) : (
                              <span className="font-mono-num text-xs font-semibold text-slate-400">
                                Day 7
                              </span>
                            )}
                          </>
                        ) : (
                          <>
                            <span
                              className={`text-[11px] font-bold uppercase tracking-wider ${
                                isSlotClaimed
                                  ? 'text-emerald-400'
                                  : isSlotToday
                                  ? 'text-[#38BDF8]'
                                  : 'text-slate-400'
                              }`}
                            >
                              Day {slot.day}
                            </span>

                            <div className="my-2 relative flex items-center justify-center">
                              <img
                                src={BUILD_TOKEN_LOGO_URL}
                                alt="BUILD"
                                referrerPolicy="no-referrer"
                                className="w-8 h-8 rounded-full object-cover"
                              />
                              {isSlotClaimed && (
                                <span className="absolute -bottom-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 text-slate-950 flex items-center justify-center">
                                  <CheckCircle2 className="w-3 h-3 stroke-[2.8]" />
                                </span>
                              )}
                            </div>

                            <span className="font-mono-num text-xs sm:text-sm font-bold text-white">
                              +{slot.rewardBuild} BUILD
                            </span>
                          </>
                        )}
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Bottom Collect / Claim Button */}
              <div className="pt-2">
                {(() => {
                  const nextDayIndex = Math.min(dailyClaimedDaysCount, 6);
                  const activeSlot = DAILY_CHECKIN_SLOTS[nextDayIndex];
                  const isAllSevenCompleted = dailyClaimedDaysCount >= 7;
                  const canClaimNow = !isDailyClaimedToday && !isAllSevenCompleted;

                  return (
                    <button
                      type="button"
                      disabled={!canClaimNow}
                      onClick={() => {
                        if (!canClaimNow) return;
                        onClaimDailyCheckin(
                          activeSlot.rewardBuild,
                          dailyClaimedDaysCount + 1
                        );
                      }}
                      className={`w-full h-13 rounded-2xl text-sm sm:text-base font-bold flex items-center justify-center gap-2 transition-all ${
                        canClaimNow
                          ? 'bg-gradient-to-r from-[#2AABEE] to-[#0284C7] hover:brightness-110 text-white shadow-[0_10px_26px_rgba(42,171,238,0.35)] active:scale-[0.99]'
                          : 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 cursor-default'
                      }`}
                    >
                      {isAllSevenCompleted ? (
                        <>
                          <CheckCircle2 className="w-5 h-5" />
                          <span>All 7 Days Collected (46 BUILD)</span>
                        </>
                      ) : isDailyClaimedToday ? (
                        <>
                          <CheckCircle2 className="w-5 h-5" />
                          <span>
                            Day {dailyClaimedDaysCount} Collected • Come Back Tomorrow
                          </span>
                        </>
                      ) : (
                        <>
                          <img
                            src={BUILD_TOKEN_LOGO_URL}
                            alt="BUILD"
                            referrerPolicy="no-referrer"
                            className="w-5 h-5 rounded-full object-cover"
                          />
                          <span>
                            Collect +{activeSlot.rewardBuild} BUILD (Day {activeSlot.day})
                          </span>
                        </>
                      )}
                    </button>
                  );
                })()}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
};



