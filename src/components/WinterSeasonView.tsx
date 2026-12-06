import React, { useEffect, useState } from 'react';
import {
  ArrowLeft,
  Award,
  CheckCircle2,
  Crown,
  Medal,
  Snowflake,
  Sparkles,
  Trophy,
  Users,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

const WINTER_SEASON_LOGO_URL =
  'https://i.ibb.co/zWPC2LVb/file-000000008990821098b47b983ca8050c.webp';

const USD_STAKE_ICON_URL =
  'https://i.ibb.co/0ycPd6JD/file-00000000a9dc81f4baf314176d8bbc99.webp';
const BUILD_STAKE_ICON_URL =
  'https://i.ibb.co/fYtG8L2j/file-0000000004d081f48e309ea693b4d671.webp';
const GRAM_STAKE_ICON_URL =
  'https://i.ibb.co/1Jr0Cknf/file-0000000037488210a9918c703f5595b3.webp';
const REFERRAL_TASK_ICON_URL =
  'https://i.ibb.co/G3f4ZRR4/file-00000000f0f881f4b6f39011d92a0ac8.webp';
const DAILY_CHECKIN_ICON_URL =
  'https://i.ibb.co/bMNGHwSg/file-00000000740081f4951729441e57bf4a.webp';

const XP_STAKE_USD_REWARD = 1000;
const XP_STAKE_BUILD_REWARD = 1000;
const XP_STAKE_GRAM_REWARD = 1000;
const XP_PER_REFERRAL = 500;
const XP_DAILY_CHECKIN = 30;

const TARGET_STAKE_USD = 20;
const TARGET_STAKE_BUILD = 10000;
const TARGET_STAKE_GRAM = 30;

interface PrizeDistributionTier {
  id: string;
  rankLabel: string;
  title: string;
  winnersCount: number;
  rewardPerUserUsd: number;
  totalPoolUsd: number;
  accent: 'gold' | 'silver' | 'bronze' | 'emerald' | 'azure';
}

// Exact mathematical distribution: 1,000 total winners = $50,000 total prize pool
const PRIZE_DISTRIBUTION_TIERS: readonly PrizeDistributionTier[] = [
  {
    id: 'rank-1',
    rankLabel: '#1',
    title: '1st Place Champion',
    winnersCount: 1,
    rewardPerUserUsd: 5000,
    totalPoolUsd: 5000,
    accent: 'gold',
  },
  {
    id: 'rank-2',
    rankLabel: '#2',
    title: '2nd Place Runner-Up',
    winnersCount: 1,
    rewardPerUserUsd: 3000,
    totalPoolUsd: 3000,
    accent: 'silver',
  },
  {
    id: 'rank-3',
    rankLabel: '#3',
    title: '3rd Place Finalist',
    winnersCount: 1,
    rewardPerUserUsd: 2000,
    totalPoolUsd: 2000,
    accent: 'bronze',
  },
  {
    id: 'rank-4-10',
    rankLabel: '#4 – #10',
    title: 'Top 10 Elite Leaders',
    winnersCount: 7,
    rewardPerUserUsd: 500,
    totalPoolUsd: 3500,
    accent: 'emerald',
  },
  {
    id: 'rank-11-50',
    rankLabel: '#11 – #50',
    title: 'Diamond Winter Tier',
    winnersCount: 40,
    rewardPerUserUsd: 150,
    totalPoolUsd: 6000,
    accent: 'azure',
  },
  {
    id: 'rank-51-200',
    rankLabel: '#51 – #200',
    title: 'Vanguard Winter Tier',
    winnersCount: 150,
    rewardPerUserUsd: 70,
    totalPoolUsd: 10500,
    accent: 'azure',
  },
  {
    id: 'rank-201-1000',
    rankLabel: '#201 – #1,000',
    title: 'Winter Season Qualifiers',
    winnersCount: 800,
    rewardPerUserUsd: 25,
    totalPoolUsd: 20000,
    accent: 'emerald',
  },
];

export interface WinterSeasonViewProps {
  telegramId: string | number;
  stakedUsdt: number;
  stakedBuild: number;
  stakedGram: number;
  referralsCount: number;
  airdropDailyClaimedDaysCount: number;
  isAirdropDailyClaimedToday: boolean;
  onClaimAirdropDaily: () => void;
  onOpenUsdStaking: () => void;
  onOpenBuildStaking: () => void;
  onOpenGramStaking: () => void;
  onOpenReferrals: () => void;
  onBack: () => void;
}

interface FallingSnowflakeConfig {
  id: string;
  leftPercent: number;
  startY: number;
  endY: number;
  driftX: number;
  sizePx: number;
  duration: number;
  delay: number;
  maxOpacity: number;
  inFrontOfLogo?: boolean;
}

const SNOWFLAKES: readonly FallingSnowflakeConfig[] = [
  { id: 'sf-1', leftPercent: 8, startY: -20, endY: 250, driftX: 14, sizePx: 14, duration: 6.2, delay: 0.1, maxOpacity: 0.7 },
  { id: 'sf-2', leftPercent: 18, startY: -25, endY: 260, driftX: -16, sizePx: 18, duration: 7.4, delay: 1.3, maxOpacity: 0.85 },
  { id: 'sf-3', leftPercent: 28, startY: -18, endY: 240, driftX: 12, sizePx: 12, duration: 5.8, delay: 2.4, maxOpacity: 0.65 },
  { id: 'sf-4', leftPercent: 72, startY: -22, endY: 255, driftX: -14, sizePx: 15, duration: 6.6, delay: 0.7, maxOpacity: 0.75 },
  { id: 'sf-5', leftPercent: 83, startY: -26, endY: 265, driftX: 18, sizePx: 19, duration: 7.8, delay: 1.9, maxOpacity: 0.85 },
  { id: 'sf-6', leftPercent: 92, startY: -15, endY: 235, driftX: -10, sizePx: 13, duration: 5.5, delay: 3.1, maxOpacity: 0.65 },
  { id: 'sf-fg-1', leftPercent: 39, startY: -16, endY: 180, driftX: 15, sizePx: 16, duration: 4.8, delay: 0.2, maxOpacity: 0.95, inFrontOfLogo: true },
  { id: 'sf-fg-2', leftPercent: 47, startY: -24, endY: 190, driftX: -12, sizePx: 20, duration: 5.4, delay: 1.6, maxOpacity: 0.9, inFrontOfLogo: true },
  { id: 'sf-fg-3', leftPercent: 54, startY: -18, endY: 185, driftX: 14, sizePx: 14, duration: 4.5, delay: 2.7, maxOpacity: 0.92, inFrontOfLogo: true },
  { id: 'sf-fg-4', leftPercent: 61, startY: -22, endY: 175, driftX: -16, sizePx: 17, duration: 5.1, delay: 0.9, maxOpacity: 0.88, inFrontOfLogo: true },
  { id: 'sf-fg-5', leftPercent: 43, startY: -14, endY: 170, driftX: 10, sizePx: 12, duration: 4.2, delay: 3.4, maxOpacity: 0.85, inFrontOfLogo: true },
  { id: 'sf-fg-6', leftPercent: 57, startY: -20, endY: 180, driftX: -11, sizePx: 15, duration: 4.9, delay: 2.1, maxOpacity: 0.9, inFrontOfLogo: true },
];

interface WinterXpPersistedState {
  usdStakeClaimed: boolean;
  buildStakeClaimed: boolean;
  gramStakeClaimed: boolean;
  dailyCheckinCount: number;
  lastCheckinDate: string;
}

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function readWinterXpState(telegramId: string | number): WinterXpPersistedState {
  try {
    const raw = localStorage.getItem(`build_winter_xp_state_${telegramId}`);
    if (!raw) {
      return {
        usdStakeClaimed: false,
        buildStakeClaimed: false,
        gramStakeClaimed: false,
        dailyCheckinCount: 0,
        lastCheckinDate: '',
      };
    }
    const parsed = JSON.parse(raw) as Partial<WinterXpPersistedState>;
    return {
      usdStakeClaimed: Boolean(parsed.usdStakeClaimed),
      buildStakeClaimed: Boolean(parsed.buildStakeClaimed),
      gramStakeClaimed: Boolean(parsed.gramStakeClaimed),
      dailyCheckinCount:
        typeof parsed.dailyCheckinCount === 'number' &&
        Number.isFinite(parsed.dailyCheckinCount)
          ? Math.max(0, parsed.dailyCheckinCount)
          : 0,
      lastCheckinDate:
        typeof parsed.lastCheckinDate === 'string' ? parsed.lastCheckinDate : '',
    };
  } catch {
    return {
      usdStakeClaimed: false,
      buildStakeClaimed: false,
      gramStakeClaimed: false,
      dailyCheckinCount: 0,
      lastCheckinDate: '',
    };
  }
}

function writeWinterXpState(
  telegramId: string | number,
  state: WinterXpPersistedState
) {
  try {
    localStorage.setItem(
      `build_winter_xp_state_${telegramId}`,
      JSON.stringify(state)
    );
  } catch {
    // Ignore storage quota errors
  }
}

export const WinterSeasonView: React.FC<WinterSeasonViewProps> = ({
  telegramId,
  stakedUsdt,
  stakedBuild,
  stakedGram,
  referralsCount,
  airdropDailyClaimedDaysCount,
  isAirdropDailyClaimedToday,
  onClaimAirdropDaily,
  onOpenUsdStaking,
  onOpenBuildStaking,
  onOpenGramStaking,
  onOpenReferrals,
  onBack,
}) => {
  const [xpState, setXpState] = useState<WinterXpPersistedState>(() =>
    readWinterXpState(telegramId)
  );
  const [rewardToast, setRewardToast] = useState<{
    title: string;
    xp: number;
  } | null>(null);

  useEffect(() => {
    setXpState(readWinterXpState(telegramId));
  }, [telegramId]);

  const todayKey = getTodayDateKey();
  const isCheckedInToday =
    xpState.lastCheckinDate === todayKey || isAirdropDailyClaimedToday;
  const effectiveDailyCheckinCount = Math.max(
    xpState.dailyCheckinCount,
    airdropDailyClaimedDaysCount
  );

  const isUsdGoalMet = stakedUsdt >= TARGET_STAKE_USD || xpState.usdStakeClaimed;
  const isBuildGoalMet =
    stakedBuild >= TARGET_STAKE_BUILD || xpState.buildStakeClaimed;
  const isGramGoalMet =
    stakedGram >= TARGET_STAKE_GRAM || xpState.gramStakeClaimed;

  useEffect(() => {
    let updated = false;
    const next: WinterXpPersistedState = { ...xpState };

    if (stakedUsdt >= TARGET_STAKE_USD && !next.usdStakeClaimed) {
      next.usdStakeClaimed = true;
      updated = true;
    }
    if (stakedBuild >= TARGET_STAKE_BUILD && !next.buildStakeClaimed) {
      next.buildStakeClaimed = true;
      updated = true;
    }
    if (stakedGram >= TARGET_STAKE_GRAM && !next.gramStakeClaimed) {
      next.gramStakeClaimed = true;
      updated = true;
    }
    if (
      airdropDailyClaimedDaysCount > next.dailyCheckinCount ||
      (isAirdropDailyClaimedToday && next.lastCheckinDate !== todayKey)
    ) {
      next.dailyCheckinCount = Math.max(
        next.dailyCheckinCount,
        airdropDailyClaimedDaysCount
      );
      if (isAirdropDailyClaimedToday) {
        next.lastCheckinDate = todayKey;
      }
      updated = true;
    }

    if (updated) {
      writeWinterXpState(telegramId, next);
      setXpState(next);
    }
  }, [
    airdropDailyClaimedDaysCount,
    isAirdropDailyClaimedToday,
    stakedBuild,
    stakedGram,
    stakedUsdt,
    telegramId,
    todayKey,
    xpState,
  ]);

  const showXpToast = (title: string, xp: number) => {
    setRewardToast({ title, xp });
    window.setTimeout(() => {
      setRewardToast((prev) => (prev?.title === title ? null : prev));
    }, 3200);
  };

  const handleDailyCheckinClick = () => {
    if (isCheckedInToday) return;
    const nextCount = effectiveDailyCheckinCount + 1;
    const nextState: WinterXpPersistedState = {
      ...xpState,
      dailyCheckinCount: nextCount,
      lastCheckinDate: todayKey,
    };
    writeWinterXpState(telegramId, nextState);
    setXpState(nextState);
    onClaimAirdropDaily();
    showXpToast('Daily Check-In Completed', XP_DAILY_CHECKIN);
  };

  const stakingXp =
    (isUsdGoalMet ? XP_STAKE_USD_REWARD : 0) +
    (isBuildGoalMet ? XP_STAKE_BUILD_REWARD : 0) +
    (isGramGoalMet ? XP_STAKE_GRAM_REWARD : 0);
  const referralXp = referralsCount * XP_PER_REFERRAL;
  const dailyCheckinXp = effectiveDailyCheckinCount * XP_DAILY_CHECKIN;
  const totalXp = stakingXp + referralXp + dailyCheckinXp;

  const completedCount =
    (isCheckedInToday ? 1 : 0) +
    (isUsdGoalMet ? 1 : 0) +
    (isBuildGoalMet ? 1 : 0) +
    (isGramGoalMet ? 1 : 0) +
    (referralsCount > 0 ? 1 : 0);

  const ambientFlakes = SNOWFLAKES.filter((f) => !f.inFrontOfLogo);
  const foregroundFlakes = SNOWFLAKES.filter((f) => f.inFrontOfLogo);

  return (
    <section
      aria-label="Winter Season Campaign"
      className="min-h-screen w-full flex flex-col bg-[#131722]"
    >
      {/* Floating XP Claim Toast */}
      <AnimatePresence>
        {rewardToast && (
          <motion.div
            key="winter-xp-toast"
            initial={{ opacity: 0, y: -40, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -32, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 380, damping: 26 }}
            className="fixed top-4 inset-x-4 z-50 max-w-md mx-auto pointer-events-none"
          >
            <div className="rounded-2xl bg-[#0F291E]/95 backdrop-blur-xl border border-emerald-400/40 px-4 py-2.5 shadow-[0_16px_36px_rgba(16,185,129,0.28)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shrink-0">
                  <Zap className="w-4 h-4" />
                </div>
                <div>
                  <p className="text-xs font-bold text-white">
                    {rewardToast.title}
                  </p>
                  <p className="text-[11px] text-emerald-200/90">
                    Experience points added to your Winter score
                  </p>
                </div>
              </div>
              <span className="font-mono-num text-xs font-extrabold px-2.5 py-1 rounded-lg bg-emerald-500/20 border border-emerald-400/30 text-emerald-300 shrink-0">
                +{rewardToast.xp} XP
              </span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Top Hero Section: Emerald Winter Gradient */}
      <div className="relative min-h-[42vh] px-5 pt-5 pb-12 flex flex-col justify-between overflow-hidden bg-gradient-to-b from-[#16A34A] via-[#15803D] to-[#131722]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-full bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.24),transparent_68%)]"
        />

        {/* Ambient Snowfall Layer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden z-10"
        >
          {ambientFlakes.map((flake) => (
            <motion.div
              key={flake.id}
              style={{ left: `${flake.leftPercent}%`, top: 0 }}
              initial={{
                y: flake.startY,
                x: 0,
                opacity: 0,
                rotate: 0,
                scale: 0.75,
              }}
              animate={{
                y: [flake.startY, flake.endY],
                x: [0, flake.driftX, -flake.driftX * 0.6, flake.driftX * 0.4],
                opacity: [0, flake.maxOpacity, flake.maxOpacity * 0.85, 0],
                rotate: [0, 120, 240, 360],
                scale: [0.75, 1, 0.95, 0.7],
              }}
              transition={{
                duration: flake.duration,
                delay: flake.delay,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="absolute text-white drop-shadow-[0_2px_6px_rgba(255,255,255,0.45)]"
            >
              <Snowflake
                style={{ width: flake.sizePx, height: flake.sizePx }}
                className="stroke-[2]"
              />
            </motion.div>
          ))}
        </div>

        {/* Top Navigation Bar */}
        <div className="relative z-30 flex items-center justify-between max-w-md w-full mx-auto">
          <button
            type="button"
            onClick={onBack}
            className="h-9 px-3.5 rounded-xl bg-black/25 hover:bg-black/40 backdrop-blur-md border border-white/20 text-xs font-medium text-white flex items-center gap-2 transition-all active:scale-95"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-black/25 backdrop-blur-md border border-white/20 text-[11px] font-semibold text-emerald-100">
            <Sparkles className="w-3.5 h-3.5 text-emerald-200" />
            <span>$50,000 · Top 1,000 Users</span>
          </span>
        </div>

        {/* Centered 3D Winter Season Logo & Headline */}
        <div className="relative z-20 flex flex-col items-center justify-center text-center my-auto pt-2 max-w-md mx-auto">
          <div className="relative flex items-center justify-center mb-3 w-48 h-36">
            <div className="absolute w-36 h-36 rounded-full bg-white/15 blur-2xl pointer-events-none" />

            <img
              src={WINTER_SEASON_LOGO_URL}
              alt="Winter Season"
              className="relative z-10 w-32 h-32 sm:w-36 sm:h-36 object-contain select-none drop-shadow-[0_14px_28px_rgba(0,0,0,0.42)]"
            />

            {/* Foreground Snowflakes Layer */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-x-8 -top-6 -bottom-4 z-20 overflow-hidden"
            >
              {foregroundFlakes.map((flake, idx) => {
                const localLeft = 14 + idx * 14;
                return (
                  <motion.div
                    key={flake.id}
                    style={{ left: `${localLeft}%`, top: 0 }}
                    initial={{
                      y: flake.startY,
                      x: 0,
                      opacity: 0,
                      rotate: 0,
                      scale: 0.7,
                    }}
                    animate={{
                      y: [flake.startY, flake.endY],
                      x: [
                        0,
                        flake.driftX,
                        -flake.driftX * 0.7,
                        flake.driftX * 0.3,
                      ],
                      opacity: [0, flake.maxOpacity, flake.maxOpacity, 0],
                      rotate: [0, 180, 360],
                      scale: [0.7, 1.08, 0.92, 0.65],
                    }}
                    transition={{
                      duration: flake.duration,
                      delay: flake.delay,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="absolute text-white drop-shadow-[0_4px_10px_rgba(255,255,255,0.65)]"
                  >
                    <Snowflake
                      style={{ width: flake.sizePx, height: flake.sizePx }}
                      className="stroke-[2.2]"
                    />
                  </motion.div>
                );
              })}
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.3)]">
            Winter Season
          </h1>

          <p className="mt-1.5 text-xs sm:text-sm font-medium text-emerald-50/95 max-w-xs sm:max-w-sm leading-relaxed">
            $50,000 distributed among the Top 1,000 users by XP
          </p>
        </div>
      </div>

      {/* Bottom Rounded Sheet in App Background (#131722) with Frameless Tasks & Prize Distribution */}
      <div className="relative z-20 flex-1 -mt-6 rounded-t-[34px] bg-[#131722] border-t border-white/[0.08] px-5 sm:px-6 pt-6 pb-14 shadow-[0_-16px_40px_rgba(0,0,0,0.65)]">
        <div className="max-w-md w-full mx-auto space-y-6">
          {/* Compact Frameless Header Bar: Total XP + Active Tasks */}
          <div className="flex items-center justify-between pb-3.5 border-b border-white/[0.07]">
            <div className="flex items-center gap-2.5">
              <div className="w-8 h-8 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400 shrink-0">
                <Trophy className="w-4 h-4" />
              </div>
              <div>
                <p className="text-[11px] font-medium text-slate-400 leading-none">
                  Your Season XP
                </p>
                <p className="font-mono-num text-sm sm:text-base font-bold text-white mt-1 leading-none">
                  {totalXp.toLocaleString('en-US')}{' '}
                  <span className="text-xs font-semibold text-emerald-400">XP</span>
                </p>
              </div>
            </div>

            <div className="text-right">
              <p className="text-[11px] font-medium text-slate-400 leading-none">
                Completed
              </p>
              <p className="font-mono-num text-xs font-semibold text-slate-200 mt-1 leading-none">
                {completedCount} / 5 Tasks
              </p>
            </div>
          </div>

          {/* Frameless Organized Tasks List (No Card Boxes, Compact Typography) */}
          <div>
            <div className="flex items-center justify-between pb-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-400">
                XP Missions
              </h2>
              <span className="text-[11px] text-emerald-400 font-medium">
                Earn XP to Rank
              </span>
            </div>

            <div className="divide-y divide-white/[0.06]">
              {/* Task 1: Daily Check-In (+30 XP) */}
              <div
                onClick={() => {
                  if (!isCheckedInToday) {
                    handleDailyCheckinClick();
                  }
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (!isCheckedInToday) {
                      handleDailyCheckinClick();
                    }
                  }
                }}
                className="flex items-center justify-between gap-3 py-3 cursor-pointer group transition-opacity active:opacity-80"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <img
                    src={DAILY_CHECKIN_ICON_URL}
                    alt="Daily Check-In"
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 sm:w-10 sm:h-10 object-contain shrink-0 select-none"
                  />

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs sm:text-[13px] font-semibold text-white leading-snug truncate">
                        Daily Check-In
                      </p>
                      {effectiveDailyCheckinCount > 0 && (
                        <span className="font-mono-num text-[11px] font-medium text-slate-400 shrink-0">
                          ({effectiveDailyCheckinCount}d)
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px] leading-snug">
                      <span className="inline-flex items-center gap-0.5 font-mono-num font-bold text-emerald-400">
                        <Zap className="w-3 h-3 shrink-0" />
                        <span>+{XP_DAILY_CHECKIN} XP</span>
                      </span>
                      <span className="text-slate-500">·</span>
                      <span className="text-slate-400 truncate">Daily reward</span>
                    </div>
                  </div>
                </div>

                {isCheckedInToday ? (
                  <span className="min-w-[70px] px-2.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[11px] font-semibold flex items-center justify-center gap-1 shrink-0">
                    <CheckCircle2 className="w-3 h-3 shrink-0" />
                    <span>Done</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDailyCheckinClick();
                    }}
                    className="min-w-[70px] px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#2AABEE] to-[#0284C7] hover:brightness-110 text-[11px] font-semibold text-white text-center shrink-0 shadow-[0_4px_12px_rgba(42,171,238,0.25)] transition-all active:scale-95"
                  >
                    Check In
                  </button>
                )}
              </div>

              {/* Task 2: Stake 20 USD (+1,000 XP) */}
              <div
                onClick={() => {
                  if (!isUsdGoalMet) {
                    onOpenUsdStaking();
                  }
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (!isUsdGoalMet) {
                      onOpenUsdStaking();
                    }
                  }
                }}
                className="flex items-center justify-between gap-3 py-3 cursor-pointer group transition-opacity active:opacity-80"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <img
                    src={USD_STAKE_ICON_URL}
                    alt="Stake 20 USD"
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 sm:w-10 sm:h-10 object-contain shrink-0 select-none"
                  />

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs sm:text-[13px] font-semibold text-white leading-snug truncate">
                        Stake 20 USD
                      </p>
                      <span className="font-mono-num text-[11px] font-medium text-slate-400 shrink-0">
                        ({Math.min(stakedUsdt, TARGET_STAKE_USD).toLocaleString('en-US', { maximumFractionDigits: 1 })}/{TARGET_STAKE_USD})
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px] leading-snug">
                      <span className="inline-flex items-center gap-0.5 font-mono-num font-bold text-emerald-400">
                        <Zap className="w-3 h-3 shrink-0" />
                        <span>+{XP_STAKE_USD_REWARD.toLocaleString('en-US')} XP</span>
                      </span>
                      <span className="text-slate-500">·</span>
                      <span className="text-slate-400 truncate">9% APY USD Pool</span>
                    </div>
                  </div>
                </div>

                {isUsdGoalMet ? (
                  <span className="min-w-[70px] px-2.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[11px] font-semibold flex items-center justify-center gap-1 shrink-0">
                    <CheckCircle2 className="w-3 h-3 shrink-0" />
                    <span>Done</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenUsdStaking();
                    }}
                    className="min-w-[70px] px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#2AABEE] to-[#0284C7] hover:brightness-110 text-[11px] font-semibold text-white text-center shrink-0 shadow-[0_4px_12px_rgba(42,171,238,0.25)] transition-all active:scale-95"
                  >
                    Stake
                  </button>
                )}
              </div>

              {/* Task 3: Stake 10,000 BUILD (+1,000 XP) */}
              <div
                onClick={() => {
                  if (!isBuildGoalMet) {
                    onOpenBuildStaking();
                  }
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (!isBuildGoalMet) {
                      onOpenBuildStaking();
                    }
                  }
                }}
                className="flex items-center justify-between gap-3 py-3 cursor-pointer group transition-opacity active:opacity-80"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <img
                    src={BUILD_STAKE_ICON_URL}
                    alt="Stake 10,000 BUILD"
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 sm:w-10 sm:h-10 object-contain shrink-0 select-none"
                  />

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs sm:text-[13px] font-semibold text-white leading-snug truncate">
                        Stake 10,000 BUILD
                      </p>
                      <span className="font-mono-num text-[11px] font-medium text-slate-400 shrink-0">
                        ({Math.min(stakedBuild, TARGET_STAKE_BUILD).toLocaleString('en-US', { maximumFractionDigits: 0 })}/10k)
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px] leading-snug">
                      <span className="inline-flex items-center gap-0.5 font-mono-num font-bold text-emerald-400">
                        <Zap className="w-3 h-3 shrink-0" />
                        <span>+{XP_STAKE_BUILD_REWARD.toLocaleString('en-US')} XP</span>
                      </span>
                      <span className="text-slate-500">·</span>
                      <span className="text-slate-400 truncate">6.50% APY BUILD Pool</span>
                    </div>
                  </div>
                </div>

                {isBuildGoalMet ? (
                  <span className="min-w-[70px] px-2.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[11px] font-semibold flex items-center justify-center gap-1 shrink-0">
                    <CheckCircle2 className="w-3 h-3 shrink-0" />
                    <span>Done</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenBuildStaking();
                    }}
                    className="min-w-[70px] px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#2AABEE] to-[#0284C7] hover:brightness-110 text-[11px] font-semibold text-white text-center shrink-0 shadow-[0_4px_12px_rgba(42,171,238,0.25)] transition-all active:scale-95"
                  >
                    Stake
                  </button>
                )}
              </div>

              {/* Task 4: Stake 30 GRAM (+1,000 XP) */}
              <div
                onClick={() => {
                  if (!isGramGoalMet) {
                    onOpenGramStaking();
                  }
                }}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    if (!isGramGoalMet) {
                      onOpenGramStaking();
                    }
                  }
                }}
                className="flex items-center justify-between gap-3 py-3 cursor-pointer group transition-opacity active:opacity-80"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <img
                    src={GRAM_STAKE_ICON_URL}
                    alt="Stake 30 GRAM"
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 sm:w-10 sm:h-10 object-contain shrink-0 select-none"
                  />

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs sm:text-[13px] font-semibold text-white leading-snug truncate">
                        Stake 30 GRAM
                      </p>
                      <span className="font-mono-num text-[11px] font-medium text-slate-400 shrink-0">
                        ({Math.min(stakedGram, TARGET_STAKE_GRAM).toLocaleString('en-US', { maximumFractionDigits: 1 })}/{TARGET_STAKE_GRAM})
                      </span>
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px] leading-snug">
                      <span className="inline-flex items-center gap-0.5 font-mono-num font-bold text-emerald-400">
                        <Zap className="w-3 h-3 shrink-0" />
                        <span>+{XP_STAKE_GRAM_REWARD.toLocaleString('en-US')} XP</span>
                      </span>
                      <span className="text-slate-500">·</span>
                      <span className="text-slate-400 truncate">5.20% APY GRAM Pool</span>
                    </div>
                  </div>
                </div>

                {isGramGoalMet ? (
                  <span className="min-w-[70px] px-2.5 py-1.5 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-400 text-[11px] font-semibold flex items-center justify-center gap-1 shrink-0">
                    <CheckCircle2 className="w-3 h-3 shrink-0" />
                    <span>Done</span>
                  </span>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onOpenGramStaking();
                    }}
                    className="min-w-[70px] px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#2AABEE] to-[#0284C7] hover:brightness-110 text-[11px] font-semibold text-white text-center shrink-0 shadow-[0_4px_12px_rgba(42,171,238,0.25)] transition-all active:scale-95"
                  >
                    Stake
                  </button>
                )}
              </div>

              {/* Task 5: Invite Friends (+500 XP per referral) */}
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
                className="flex items-center justify-between gap-3 py-3 cursor-pointer group transition-opacity active:opacity-80"
              >
                <div className="flex items-center gap-3 min-w-0 flex-1">
                  <img
                    src={REFERRAL_TASK_ICON_URL}
                    alt="Invite Friends"
                    referrerPolicy="no-referrer"
                    className="w-9 h-9 sm:w-10 sm:h-10 object-contain shrink-0 select-none"
                  />

                  <div className="min-w-0 flex-1 space-y-0.5">
                    <div className="flex items-center gap-1.5">
                      <p className="text-xs sm:text-[13px] font-semibold text-white leading-snug truncate">
                        Invite Friends
                      </p>
                      {referralsCount > 0 && (
                        <span className="font-mono-num text-[11px] font-medium text-[#38BDF8] shrink-0">
                          ({referralsCount})
                        </span>
                      )}
                    </div>

                    <div className="flex items-center gap-1.5 text-[11px] leading-snug">
                      <span className="inline-flex items-center gap-0.5 font-mono-num font-bold text-emerald-400">
                        <Zap className="w-3 h-3 shrink-0" />
                        <span>+{XP_PER_REFERRAL} XP</span>
                      </span>
                      <span className="text-slate-500">·</span>
                      <span className="text-slate-400 truncate">Per invited friend</span>
                    </div>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenReferrals();
                  }}
                  className="min-w-[70px] px-3 py-1.5 rounded-xl bg-gradient-to-r from-[#2AABEE] to-[#0284C7] hover:brightness-110 text-[11px] font-semibold text-white text-center shrink-0 shadow-[0_4px_12px_rgba(42,171,238,0.25)] transition-all active:scale-95"
                >
                  Invite
                </button>
              </div>
            </div>
          </div>

          {/* $50,000 Prize Pool Distribution across 1,000 Users (Frameless, Compact & Organized) */}
          <div className="pt-2 border-t border-white/[0.08]">
            <div className="flex items-center justify-between pb-2.5">
              <div className="flex items-center gap-1.5">
                <Award className="w-3.5 h-3.5 text-emerald-400" />
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  $50,000 Prize Distribution
                </h2>
              </div>
              <span className="inline-flex items-center gap-1 font-mono-num text-[11px] font-semibold text-emerald-400">
                <Users className="w-3 h-3" />
                <span>Top 1,000 Users</span>
              </span>
            </div>

            {/* Compact Column Labels */}
            <div className="grid grid-cols-12 items-center py-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500 border-b border-white/[0.06]">
              <div className="col-span-6">Rank & Winners</div>
              <div className="col-span-3 text-right">Per User</div>
              <div className="col-span-3 text-right">Total Pool</div>
            </div>

            {/* Frameless Prize Tiers */}
            <div className="divide-y divide-white/[0.05]">
              {PRIZE_DISTRIBUTION_TIERS.map((tier) => {
                const badgeStyle =
                  tier.accent === 'gold'
                    ? 'bg-amber-500/15 border-amber-400/35 text-amber-300'
                    : tier.accent === 'silver'
                    ? 'bg-slate-300/15 border-slate-300/35 text-slate-200'
                    : tier.accent === 'bronze'
                    ? 'bg-orange-500/15 border-orange-400/35 text-orange-300'
                    : tier.accent === 'emerald'
                    ? 'bg-emerald-500/15 border-emerald-400/30 text-emerald-300'
                    : 'bg-[#2AABEE]/15 border-[#38BDF8]/30 text-[#38BDF8]';

                return (
                  <div
                    key={tier.id}
                    className="grid grid-cols-12 items-center py-2.5 gap-2"
                  >
                    <div className="col-span-6 flex items-center gap-2.5 min-w-0">
                      <span
                        className={`inline-flex items-center justify-center gap-1 px-2 py-1 rounded-lg border font-mono-num text-[11px] font-bold shrink-0 ${badgeStyle}`}
                      >
                        {tier.accent === 'gold' && (
                          <Crown className="w-3 h-3 shrink-0" />
                        )}
                        {(tier.accent === 'silver' ||
                          tier.accent === 'bronze') && (
                          <Medal className="w-3 h-3 shrink-0" />
                        )}
                        <span>{tier.rankLabel}</span>
                      </span>

                      <div className="min-w-0">
                        <p className="text-xs font-semibold text-white truncate leading-tight">
                          {tier.title}
                        </p>
                        <p className="font-mono-num text-[10px] text-slate-400 mt-0.5 leading-tight">
                          {tier.winnersCount.toLocaleString('en-US')}{' '}
                          {tier.winnersCount === 1 ? 'Winner' : 'Winners'}
                        </p>
                      </div>
                    </div>

                    <div className="col-span-3 text-right">
                      <p className="font-mono-num text-xs font-bold text-emerald-400">
                        ${tier.rewardPerUserUsd.toLocaleString('en-US')}
                      </p>
                      <p className="text-[10px] text-slate-500">each</p>
                    </div>

                    <div className="col-span-3 text-right">
                      <p className="font-mono-num text-xs font-semibold text-slate-200">
                        ${tier.totalPoolUsd.toLocaleString('en-US')}
                      </p>
                      <p className="font-mono-num text-[10px] text-slate-500">
                        {Math.round((tier.totalPoolUsd / 50000) * 100)}% pool
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Total Summary Footer Row */}
            <div className="mt-1 pt-2.5 border-t border-white/[0.08] flex items-center justify-between text-[11px]">
              <span className="text-slate-400 font-medium">
                Total Guaranteed Distribution
              </span>
              <div className="flex items-center gap-2 font-mono-num">
                <span className="text-slate-300 font-semibold">
                  1,000 Winners
                </span>
                <span className="text-slate-600">·</span>
                <span className="text-emerald-400 font-bold">$50,000 USD</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
