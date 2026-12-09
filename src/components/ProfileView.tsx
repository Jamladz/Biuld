import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  CheckCircle2,
  ChevronRight,
  Clock,
  Copy,
  RefreshCw,
  ShieldCheck,
  X,
  XCircle,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  TelegramUserInfo,
  WithdrawalRequestRecord,
  WithdrawalStatus,
} from '../types/wallet';
import { isAdminTelegramUser } from '../utils/telegram';
import { CryptoIcon } from './CryptoIcons';
import { TelegramUserAvatar } from './TelegramUserAvatar';

export const PROFILE_WITHDRAW_HISTORY_ICON_URL =
  '/images/profile-withdraw-history.webp';
export const PROFILE_PLAN_ICON_URL = '/images/profile-plan.webp';
export const PROFILE_KYC_LEVEL_ICON_URL = '/images/profile-kyc-level.webp';

interface ProfileViewProps {
  user: TelegramUserInfo;
  withdrawals?: WithdrawalRequestRecord[];
  isRefreshingWithdrawals?: boolean;
  onRefreshWithdrawals?: () => void;
  onOpenAdmin?: () => void;
  onBack: () => void;
}

interface ProfileStarConfig {
  id: string;
  leftPercent: number;
  topPercent: number;
  sizePx: number;
  duration: number;
  delay: number;
}

const PROFILE_STARS: readonly ProfileStarConfig[] = [
  { id: 'pf-1', leftPercent: 14, topPercent: 20, sizePx: 14, duration: 2.8, delay: 0.1 },
  { id: 'pf-2', leftPercent: 26, topPercent: 38, sizePx: 18, duration: 3.1, delay: 0.6 },
  { id: 'pf-3', leftPercent: 19, topPercent: 68, sizePx: 13, duration: 2.5, delay: 1.2 },
  { id: 'pf-4', leftPercent: 36, topPercent: 16, sizePx: 16, duration: 2.9, delay: 0.4 },
  { id: 'pf-5', leftPercent: 64, topPercent: 16, sizePx: 17, duration: 2.8, delay: 1.0 },
  { id: 'pf-6', leftPercent: 75, topPercent: 34, sizePx: 19, duration: 3.3, delay: 0.3 },
  { id: 'pf-7', leftPercent: 85, topPercent: 22, sizePx: 14, duration: 2.6, delay: 1.5 },
  { id: 'pf-8', leftPercent: 80, topPercent: 66, sizePx: 15, duration: 3.0, delay: 0.8 },
];

const TOKEN_ICON_BY_ASSET_ID: Record<string, string> = {
  usdt: '/images/token-usdt.webp',
  build: '/images/token-build.webp',
  gram: '/images/token-gram.webp',
  dogs: '/images/token-dogs.webp',
  not: '/images/token-not.webp',
};

function shortenTonAddress(addr: string): string {
  const clean = addr.trim();
  if (clean.length <= 16) return clean;
  return `${clean.slice(0, 8)}...${clean.slice(-6)}`;
}

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  withdrawals = [],
  isRefreshingWithdrawals = false,
  onRefreshWithdrawals,
  onOpenAdmin,
  onBack,
}) => {
  const [isHistoryPageOpen, setIsHistoryPageOpen] = useState(false);
  const [activeProfileSheet, setActiveProfileSheet] = useState<
    'none' | 'plan' | 'kyc'
  >('none');
  const [statusFilter, setStatusFilter] = useState<'all' | WithdrawalStatus>(
    'all'
  );
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const fullName = `${user.firstName}${user.lastName ? ` ${user.lastName}` : ''}`;
  const isAdmin = isAdminTelegramUser(user);

  const myWithdrawals = useMemo(() => {
    const myId = String(user.id);
    return withdrawals
      .filter((w) => String(w.telegramId) === myId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [user.id, withdrawals]);

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    for (const item of myWithdrawals) {
      if (item.status === 'approved') approved += 1;
      else if (item.status === 'rejected') rejected += 1;
      else pending += 1;
    }
    return {
      total: myWithdrawals.length,
      pending,
      approved,
      rejected,
    };
  }, [myWithdrawals]);

  const filteredWithdrawals = useMemo(() => {
    if (statusFilter === 'all') return myWithdrawals;
    return myWithdrawals.filter((item) => item.status === statusFilter);
  }, [myWithdrawals, statusFilter]);

  const handleCopyAddress = async (id: string, address: string) => {
    try {
      await navigator.clipboard.writeText(address);
      setCopiedId(id);
      window.setTimeout(() => {
        setCopiedId((prev) => (prev === id ? null : prev));
      }, 1800);
    } catch {
      // Ignore clipboard permission errors
    }
  };

  if (isHistoryPageOpen) {
    return (
      <section
        aria-label="Withdrawal History"
        className="min-h-screen w-full flex flex-col bg-gradient-to-b from-[#2AABEE] via-[#0284C7] to-[#131722]"
      >
        {/* Top Hero Header for Withdrawal History Page */}
        <div className="relative px-5 pt-5 pb-12 flex flex-col justify-between overflow-hidden [contain:layout_paint]">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.24),transparent_68%)]"
          />

          {/* Twinkling Stars Layer */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 overflow-hidden z-10"
          >
            {PROFILE_STARS.map((star) => (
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

          {/* Top Navigation Bar */}
          <div className="relative z-30 flex items-center justify-between max-w-xl w-full mx-auto">
            <button
              type="button"
              onClick={() => setIsHistoryPageOpen(false)}
              className="h-9 px-3.5 rounded-xl bg-black/25 hover:bg-black/40 backdrop-blur-md border border-white/20 text-xs font-medium text-white flex items-center gap-2 transition-all active:scale-95"
            >
              <ArrowLeft className="w-4 h-4" />
              <span>Back to Profile</span>
            </button>

            {onRefreshWithdrawals && (
              <button
                type="button"
                onClick={onRefreshWithdrawals}
                disabled={isRefreshingWithdrawals}
                className="h-9 px-3.5 rounded-xl bg-black/25 hover:bg-black/40 backdrop-blur-md border border-white/20 text-xs font-medium text-white flex items-center gap-1.5 transition-all active:scale-95 disabled:opacity-60"
              >
                <RefreshCw
                  className={`w-3.5 h-3.5 ${
                    isRefreshingWithdrawals ? 'animate-spin' : ''
                  }`}
                />
                <span>Refresh</span>
              </button>
            )}
          </div>

          {/* Hero Title & Icon */}
          <div className="relative z-20 flex items-center justify-between gap-4 max-w-xl w-full mx-auto mt-5">
            <div className="space-y-1">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-100/95">
                <Clock className="w-3.5 h-3.5" />
                <span>TON Network Payouts</span>
              </span>

              <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.3)]">
                Withdrawal History
              </h1>

              <p className="text-xs sm:text-sm font-medium text-sky-50/90">
                Live status of all your token withdrawal requests
              </p>
            </div>

            <img
              src={PROFILE_WITHDRAW_HISTORY_ICON_URL}
              alt="Withdrawal History"
              referrerPolicy="no-referrer"
              onError={(e) => {
                const target = e.currentTarget;
                if (!target.dataset.fallbackApplied) {
                  target.dataset.fallbackApplied = '1';
                  target.src = '/images/feature-zero-fees.webp';
                }
              }}
              className="w-20 h-20 sm:w-24 sm:h-24 object-contain shrink-0 select-none drop-shadow-[0_12px_24px_rgba(0,0,0,0.38)]"
            />
          </div>
        </div>

        {/* Bottom Rounded Sheet in App Background (#131722) */}
        <div className="relative z-20 flex-1 -mt-6 rounded-t-[34px] bg-[#131722] border-t border-white/[0.08] px-5 sm:px-6 pt-7 pb-14 shadow-[0_-16px_40px_rgba(0,0,0,0.65)]">
          <div className="max-w-xl w-full mx-auto space-y-5">
            {/* 3-Column Status Summary Cards */}
            <div className="grid grid-cols-3 gap-2.5">
              <div className="rounded-2xl bg-[#1C2230] border border-amber-400/20 p-3.5 space-y-1">
                <div className="flex items-center justify-between text-[11px] font-medium text-amber-300/90">
                  <span>Pending</span>
                  <Clock className="w-3.5 h-3.5 text-amber-400" />
                </div>
                <p className="font-mono-num text-lg sm:text-xl font-bold text-white">
                  {counts.pending}
                </p>
                <p className="text-[10px] text-slate-400 truncate">
                  Under review
                </p>
              </div>

              <div className="rounded-2xl bg-[#1C2230] border border-emerald-400/20 p-3.5 space-y-1">
                <div className="flex items-center justify-between text-[11px] font-medium text-emerald-300/90">
                  <span>Completed</span>
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                </div>
                <p className="font-mono-num text-lg sm:text-xl font-bold text-white">
                  {counts.approved}
                </p>
                <p className="text-[10px] text-slate-400 truncate">
                  Sent on TON
                </p>
              </div>

              <div className="rounded-2xl bg-[#1C2230] border border-rose-400/20 p-3.5 space-y-1">
                <div className="flex items-center justify-between text-[11px] font-medium text-rose-300/90">
                  <span>Rejected</span>
                  <XCircle className="w-3.5 h-3.5 text-rose-400" />
                </div>
                <p className="font-mono-num text-lg sm:text-xl font-bold text-white">
                  {counts.rejected}
                </p>
                <p className="text-[10px] text-slate-400 truncate">
                  Balance refunded
                </p>
              </div>
            </div>

            {/* Status Filter Tabs */}
            <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#1C2230] border border-white/[0.07] overflow-x-auto no-scrollbar">
              {(
                [
                  { id: 'all', label: `All (${counts.total})` },
                  { id: 'pending', label: `Pending (${counts.pending})` },
                  { id: 'approved', label: `Completed (${counts.approved})` },
                  { id: 'rejected', label: `Rejected (${counts.rejected})` },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                    statusFilter === tab.id
                      ? 'bg-[#2AABEE] text-white shadow-sm'
                      : 'text-slate-400 hover:text-white'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Withdrawal Requests List */}
            {filteredWithdrawals.length === 0 ? (
              <div className="rounded-3xl bg-[#1C2230]/80 border border-white/[0.07] px-6 py-12 text-center space-y-3">
                <div className="w-16 h-16 mx-auto rounded-2xl bg-[#2AABEE]/10 border border-[#2AABEE]/25 flex items-center justify-center">
                  <img
                    src={PROFILE_WITHDRAW_HISTORY_ICON_URL}
                    alt="No Withdrawals"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      const target = e.currentTarget;
                      if (!target.dataset.fallbackApplied) {
                        target.dataset.fallbackApplied = '1';
                        target.src = '/images/feature-zero-fees.webp';
                      }
                    }}
                    className="w-11 h-11 object-contain select-none"
                  />
                </div>
                <div className="space-y-1">
                  <p className="text-base font-bold text-white">
                    {statusFilter === 'all'
                      ? 'No withdrawal requests yet'
                      : `No ${
                          statusFilter === 'approved'
                            ? 'completed'
                            : statusFilter
                        } withdrawals`}
                  </p>
                  <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                    When you submit a token withdrawal from your wallet, its live
                    processing status and TON destination address will appear here.
                  </p>
                </div>
              </div>
            ) : (
              <div className="space-y-3">
                {filteredWithdrawals.map((item) => {
                  const iconUrl =
                    TOKEN_ICON_BY_ASSET_ID[item.assetId.toLowerCase()] ||
                    '/images/token-gram.webp';
                  const isPending = item.status === 'pending';
                  const isApproved = item.status === 'approved';

                  return (
                    <div
                      key={item.id}
                      className="rounded-2xl bg-[#1C2230] border border-white/[0.08] p-4 space-y-3.5 transition-colors hover:border-white/[0.14]"
                    >
                      {/* Top Row: Token + Amount on Left, Status Pill on Right */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <CryptoIcon
                            symbol={item.assetSymbol}
                            iconUrl={iconUrl}
                            className="w-10 h-10 shrink-0"
                          />
                          <div className="min-w-0">
                            <div className="flex items-center gap-1.5">
                              <p className="font-mono-num text-base font-bold text-white truncate">
                                {item.amount.toLocaleString('en-US', {
                                  maximumFractionDigits: 4,
                                })}{' '}
                                {item.assetSymbol}
                              </p>
                            </div>
                            <p className="text-xs text-slate-400">
                              TON Network Withdrawal
                            </p>
                          </div>
                        </div>

                        {/* Status Badge */}
                        {isPending ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300 text-xs font-semibold shrink-0">
                            <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                            <span>Pending Review</span>
                          </span>
                        ) : isApproved ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-500/15 border border-emerald-400/30 text-emerald-300 text-xs font-semibold shrink-0">
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                            <span>Completed</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-rose-500/15 border border-rose-400/30 text-rose-300 text-xs font-semibold shrink-0">
                            <XCircle className="w-3.5 h-3.5 text-rose-400" />
                            <span>Rejected • Refunded</span>
                          </span>
                        )}
                      </div>

                      {/* Destination Wallet Address Row */}
                      <div className="rounded-xl bg-[#131722]/90 border border-white/[0.06] px-3.5 py-2.5 flex items-center justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-[11px] font-medium text-slate-400">
                            Destination TON Address
                          </p>
                          <p
                            title={item.walletAddress}
                            className="font-mono-num text-xs font-semibold text-slate-200 truncate mt-0.5"
                          >
                            {shortenTonAddress(item.walletAddress)}
                          </p>
                        </div>

                        <button
                          type="button"
                          onClick={() =>
                            void handleCopyAddress(item.id, item.walletAddress)
                          }
                          className="h-8 px-2.5 rounded-lg bg-[#1C2230] hover:bg-white/[0.08] border border-white/[0.08] text-[11px] font-semibold text-sky-300 flex items-center gap-1 shrink-0 transition-all active:scale-95"
                        >
                          {copiedId === item.id ? (
                            <>
                              <Check className="w-3.5 h-3.5 text-emerald-400" />
                              <span className="text-emerald-300">Copied</span>
                            </>
                          ) : (
                            <>
                              <Copy className="w-3.5 h-3.5" />
                              <span>Copy</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Footer Metadata: Timestamp & Status Note */}
                      <div className="flex items-center justify-between gap-2 text-[11px] text-slate-400 pt-0.5">
                        <span>Submitted: {item.createdAt}</span>
                        <span className="font-mono-num text-slate-500">
                          {isPending
                            ? 'Awaiting payout confirmation'
                            : isApproved
                            ? `Approved ${item.updatedAt}`
                            : `Refunded ${item.updatedAt}`}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Profile"
      className="min-h-screen w-full flex flex-col bg-gradient-to-b from-[#2AABEE] via-[#0284C7] to-[#131722]"
    >
      {/* Top Half: Blue Hero Section with User Avatar & Username */}
      <div className="relative min-h-[42vh] px-5 pt-5 pb-12 flex flex-col justify-between overflow-hidden [contain:layout_paint]">
        {/* Soft radial highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.24),transparent_68%)]"
        />

        {/* Twinkling Stars Layer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden z-10"
        >
          {PROFILE_STARS.map((star) => (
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

        {/* Top Bar with Back Button & Exclusive @sekanedr_is Admin Button */}
        <div className="relative z-30 flex items-center justify-between max-w-5xl w-full mx-auto">
          <button
            type="button"
            onClick={onBack}
            className="h-9 px-3.5 rounded-xl bg-black/25 hover:bg-black/40 backdrop-blur-md border border-white/20 text-xs font-medium text-white flex items-center gap-2 transition-all active:scale-95"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          {isAdmin && onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="h-9 px-3.5 rounded-xl bg-black/30 hover:bg-black/45 backdrop-blur-md border border-emerald-300/45 text-xs font-semibold text-emerald-200 flex items-center gap-1.5 transition-all active:scale-95"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-300" />
              <span>Admin Panel</span>
            </button>
          )}
        </div>

        {/* Center User Avatar & Username */}
        <div className="relative z-20 flex flex-col items-center justify-center text-center my-auto pt-3 max-w-md mx-auto">
          <div className="relative flex items-center justify-center mb-4">
            <div className="absolute w-36 h-36 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.34)_0%,transparent_70%)] pointer-events-none" />
            <TelegramUserAvatar
              telegramId={user.isTelegramEnv ? user.id : undefined}
              username={user.username}
              photoUrl={user.photoUrl}
              initials={user.initials}
              gradientClass={user.gradientClass}
              alt={fullName}
              sizeClassName="w-24 h-24 sm:w-28 sm:h-28"
              textClassName="text-2xl sm:text-3xl"
              ringClassName="ring-4 ring-white/30 shadow-[0_14px_30px_rgba(0,0,0,0.35)]"
            />
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.3)] leading-snug">
            {fullName}
          </h1>

          {user.username && (
            <p className="mt-1 text-sm sm:text-base font-medium font-mono-num text-sky-50/95">
              @{user.username}
            </p>
          )}
        </div>
      </div>

      {/* Bottom Half: Rounded Edges in App Color (#131722) with Withdrawal History, Account Plan & Identity Verification Level */}
      <div className="relative z-20 flex-1 -mt-6 rounded-t-[34px] bg-[#131722] border-t border-white/[0.08] px-5 sm:px-6 pt-8 pb-12 shadow-[0_-16px_40px_rgba(0,0,0,0.65)]">
        <div className="max-w-md w-full mx-auto space-y-3.5">
          {/* Row 1: Withdrawal History (Opens Withdrawal Status Page on Click) */}
          <div
            onClick={() => setIsHistoryPageOpen(true)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setIsHistoryPageOpen(true);
              }
            }}
            className="rounded-2xl bg-[#1C2230] hover:bg-[#22293A] border border-white/[0.08] hover:border-[#2AABEE]/40 p-4 flex items-center justify-between gap-3.5 cursor-pointer group transition-all active:scale-[0.99]"
          >
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <img
                src={PROFILE_WITHDRAW_HISTORY_ICON_URL}
                alt="Withdrawal History"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  const target = e.currentTarget;
                  if (!target.dataset.fallbackApplied) {
                    target.dataset.fallbackApplied = '1';
                    target.src = '/images/feature-zero-fees.webp';
                  }
                }}
                className="w-12 h-12 object-contain shrink-0 select-none"
              />

              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex items-center gap-2">
                  <p className="text-[15px] sm:text-base font-semibold text-white leading-snug tracking-tight truncate">
                    Withdrawal History
                  </p>
                  {counts.total > 0 && (
                    <span className="font-mono-num px-2 py-0.5 rounded-full bg-[#2AABEE]/15 border border-[#2AABEE]/30 text-[11px] font-semibold text-[#38BDF8] shrink-0">
                      {counts.total}
                    </span>
                  )}
                </div>

                <p className="text-xs text-slate-400 truncate">
                  {counts.pending > 0
                    ? `${counts.pending} pending review • Tap to check status`
                    : counts.total > 0
                    ? `${counts.approved} completed • Tap to view withdrawal status`
                    : 'View your withdrawal requests & payout status'}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              {counts.pending > 0 && (
                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-amber-500/15 border border-amber-400/30 text-amber-300 text-[11px] font-semibold">
                  <span className="w-1.5 h-1.5 rounded-full bg-amber-400 animate-pulse" />
                  <span>Pending</span>
                </span>
              )}
              <div className="w-8 h-8 rounded-xl bg-[#131722] border border-white/[0.08] group-hover:border-[#2AABEE]/40 flex items-center justify-center text-slate-300 group-hover:text-white transition-colors">
                <ChevronRight className="w-4 h-4" />
              </div>
            </div>
          </div>

          {/* Row 2: Account Plan (الباقة) */}
          <div
            onClick={() => setActiveProfileSheet('plan')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setActiveProfileSheet('plan');
              }
            }}
            className="rounded-2xl bg-[#1C2230] hover:bg-[#22293A] border border-white/[0.08] hover:border-[#2AABEE]/40 p-4 flex items-center justify-between gap-3.5 cursor-pointer group transition-all active:scale-[0.99]"
          >
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <img
                src={PROFILE_PLAN_ICON_URL}
                alt="Account Plan"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  const target = e.currentTarget;
                  if (!target.dataset.fallbackApplied) {
                    target.dataset.fallbackApplied = '1';
                    target.src = '/images/feature-apy-token.webp';
                  }
                }}
                className="w-12 h-12 object-contain shrink-0 select-none"
              />

              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex items-center gap-2">
                  <p className="text-[15px] sm:text-base font-semibold text-white leading-snug tracking-tight truncate">
                    Account Plan
                  </p>
                </div>

                <p className="text-xs text-slate-400 truncate">
                  Standard Plan • Zero-fee TON & Airdrop access
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-[#2AABEE]/15 border border-[#2AABEE]/35 text-[#38BDF8] text-[11px] font-semibold">
                <span>Standard</span>
              </span>
              <div className="w-8 h-8 rounded-xl bg-[#131722] border border-white/[0.08] group-hover:border-[#2AABEE]/40 flex items-center justify-center text-slate-300 group-hover:text-white transition-colors">
                <ChevronRight className="w-4 h-4" />
              </div>
            </div>
          </div>

          {/* Row 3 (Directly under Account Plan): Identity Verification Level (مستوى تحديد الهوية) */}
          <div
            onClick={() => setActiveProfileSheet('kyc')}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter' || e.key === ' ') {
                e.preventDefault();
                setActiveProfileSheet('kyc');
              }
            }}
            className="rounded-2xl bg-[#1C2230] hover:bg-[#22293A] border border-white/[0.08] hover:border-[#2AABEE]/40 p-4 flex items-center justify-between gap-3.5 cursor-pointer group transition-all active:scale-[0.99]"
          >
            <div className="flex items-center gap-3.5 min-w-0 flex-1">
              <img
                src={PROFILE_KYC_LEVEL_ICON_URL}
                alt="Identity Verification Level"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  const target = e.currentTarget;
                  if (!target.dataset.fallbackApplied) {
                    target.dataset.fallbackApplied = '1';
                    target.src = '/images/feature-unlocked-airdrop.webp';
                  }
                }}
                className="w-12 h-12 object-contain shrink-0 select-none"
              />

              <div className="min-w-0 flex-1 space-y-0.5">
                <div className="flex items-center gap-2">
                  <p className="text-[15px] sm:text-base font-semibold text-white leading-snug tracking-tight truncate">
                    Identity Verification
                  </p>
                </div>

                <p className="text-xs text-slate-400 truncate">
                  Level 1 • Telegram Verified Identity
                </p>
              </div>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-emerald-500/15 border border-emerald-400/35 text-emerald-300 text-[11px] font-semibold">
                <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                <span>Level 1</span>
              </span>
              <div className="w-8 h-8 rounded-xl bg-[#131722] border border-white/[0.08] group-hover:border-[#2AABEE]/40 flex items-center justify-center text-slate-300 group-hover:text-white transition-colors">
                <ChevronRight className="w-4 h-4" />
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Interactive Bottom-to-Top Detail Sheets for Account Plan & Identity Verification Level */}
      <AnimatePresence>
        {activeProfileSheet !== 'none' && (
          <div className="fixed inset-0 z-50 flex items-end justify-center">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setActiveProfileSheet('none')}
              className="absolute inset-0 bg-black/75 backdrop-blur-sm"
            />

            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              className="relative z-10 w-full max-w-lg rounded-t-[32px] bg-[#161E2E] border-t border-white/[0.12] px-6 pt-5 pb-9 overflow-hidden shadow-2xl"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-52 bg-gradient-to-b from-[#2AABEE]/30 via-[#1C96D9]/10 to-transparent"
              />

              <div className="relative z-10">
                <div className="w-11 h-1 rounded-full bg-white/25 mx-auto mb-4" />

                <div className="flex items-center justify-between mb-4">
                  <span className="text-xs font-semibold uppercase tracking-wider text-sky-300">
                    {activeProfileSheet === 'plan'
                      ? 'Membership Tier'
                      : 'Account Security & KYC'}
                  </span>
                  <button
                    type="button"
                    onClick={() => setActiveProfileSheet('none')}
                    aria-label="Close"
                    className="w-8 h-8 rounded-full bg-black/25 hover:bg-black/40 border border-white/20 flex items-center justify-center text-white transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {activeProfileSheet === 'plan' ? (
                  <div className="flex flex-col items-center text-center space-y-4">
                    <img
                      src={PROFILE_PLAN_ICON_URL}
                      alt="Account Plan"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const target = e.currentTarget;
                        if (!target.dataset.fallbackApplied) {
                          target.dataset.fallbackApplied = '1';
                          target.src = '/images/feature-apy-token.webp';
                        }
                      }}
                      className="w-24 h-24 object-contain select-none drop-shadow-[0_12px_24px_rgba(0,0,0,0.4)]"
                    />

                    <div className="space-y-1">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#2AABEE]/20 border border-[#38BDF8]/40 text-xs font-semibold text-[#38BDF8]">
                        Active Plan
                      </span>
                      <h3 className="text-xl font-bold text-white pt-1">
                        BUILD Standard Plan
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-300 max-w-xs mx-auto leading-relaxed">
                        Your account is enrolled in the official BUILD Standard
                        Plan with full access to staking pools, daily airdrops,
                        and zero platform fees.
                      </p>
                    </div>

                    <div className="w-full rounded-2xl bg-[#131722]/90 border border-white/[0.08] p-4 space-y-2.5 text-left text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Platform Fee</span>
                        <span className="font-mono-num font-semibold text-emerald-400">
                          0.00% (Zero Fees)
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Max Staking APY</span>
                        <span className="font-mono-num font-semibold text-[#38BDF8]">
                          Up to 9.00% APY
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">
                          Daily Game Tickets
                        </span>
                        <span className="font-mono-num font-semibold text-amber-300">
                          3 Tickets / 24h
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveProfileSheet('none')}
                      className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#2AABEE] to-[#0284C7] text-sm font-semibold text-white shadow-[0_8px_20px_rgba(42,171,238,0.3)] transition-all active:scale-[0.99]"
                    >
                      Done
                    </button>
                  </div>
                ) : (
                  <div className="flex flex-col items-center text-center space-y-4">
                    <img
                      src={PROFILE_KYC_LEVEL_ICON_URL}
                      alt="Identity Verification Level"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        const target = e.currentTarget;
                        if (!target.dataset.fallbackApplied) {
                          target.dataset.fallbackApplied = '1';
                          target.src = '/images/feature-unlocked-airdrop.webp';
                        }
                      }}
                      className="w-24 h-24 object-contain select-none drop-shadow-[0_12px_24px_rgba(0,0,0,0.4)]"
                    />

                    <div className="space-y-1">
                      <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500/20 border border-emerald-400/40 text-xs font-semibold text-emerald-300">
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Level 1 Verified</span>
                      </span>
                      <h3 className="text-xl font-bold text-white pt-1">
                        Telegram Identity Verified
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-300 max-w-xs mx-auto leading-relaxed">
                        Your wallet identity is cryptographically linked to your
                        Telegram account, enabling instant TON deposits, staking,
                        and airdrop rewards.
                      </p>
                    </div>

                    <div className="w-full rounded-2xl bg-[#131722]/90 border border-white/[0.08] p-4 space-y-2.5 text-left text-xs">
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Telegram ID</span>
                        <span className="font-mono-num font-semibold text-white">
                          #{user.id}
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">Verification Tier</span>
                        <span className="font-mono-num font-semibold text-emerald-400">
                          Level 1 (Telegram Auth)
                        </span>
                      </div>
                      <div className="flex items-center justify-between">
                        <span className="text-slate-400">
                          TON Deposit & Staking
                        </span>
                        <span className="font-mono-num font-semibold text-[#38BDF8]">
                          Unlimited
                        </span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => setActiveProfileSheet('none')}
                      className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-[#2AABEE] to-[#0284C7] text-sm font-semibold text-white shadow-[0_8px_20px_rgba(42,171,238,0.3)] transition-all active:scale-[0.99]"
                    >
                      Done
                    </button>
                  </div>
                )}
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </section>
  );
};

