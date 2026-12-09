import React, { useMemo, useState } from 'react';
import {
  ArrowLeft,
  ArrowUpRight,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Users,
  Wallet,
  XCircle,
} from 'lucide-react';
import {
  TelegramUserDirectoryRecord,
  TelegramUserInfo,
  WithdrawalRequestRecord,
  WithdrawalStatus,
} from '../types/wallet';
import {
  ADMIN_TELEGRAM_USERNAME,
  getAvatarGradientForId,
  isAdminTelegramUser,
} from '../utils/telegram';
import { CryptoIcon } from './CryptoIcons';
import { TelegramUserAvatar } from './TelegramUserAvatar';

const TOKEN_ICONS: Record<string, string> = {
  USDT: '/images/token-usdt.webp',
  BUILD: '/images/token-build.webp',
  GRAM: '/images/token-gram.webp',
  DOGS: '/images/token-dogs.webp',
  NOT: '/images/token-not.webp',
};

interface AdminDashboardViewProps {
  currentUser: TelegramUserInfo;
  users: TelegramUserDirectoryRecord[];
  withdrawals: WithdrawalRequestRecord[];
  isRefreshing?: boolean;
  onRefresh: () => void;
  onUpdateWithdrawalStatus: (
    withdrawalId: string,
    status: 'approved' | 'rejected'
  ) => void;
  onBack: () => void;
}

export const AdminDashboardView: React.FC<AdminDashboardViewProps> = ({
  currentUser,
  users,
  withdrawals,
  isRefreshing = false,
  onRefresh,
  onUpdateWithdrawalStatus,
  onBack,
}) => {
  const [activeSection, setActiveSection] = useState<'withdrawals' | 'users'>(
    'withdrawals'
  );
  const [withdrawalFilter, setWithdrawalFilter] = useState<
    'all' | WithdrawalStatus
  >('all');
  const [userSearchQuery, setUserSearchQuery] = useState('');
  const [userFilter, setUserFilter] = useState<
    'all' | 'has_username' | 'has_referrals' | 'has_balance'
  >('all');
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  const isAuthorizedAdmin = isAdminTelegramUser(currentUser);

  const isPublicTelegramUsername = (username: string, telegramId: string) => {
    const clean = username.replace(/^@/, '').trim().toLowerCase();
    return (
      Boolean(clean) &&
      clean !== 'build_wallet' &&
      clean !== `user_${telegramId.toLowerCase()}` &&
      clean !== `tg_${telegramId.toLowerCase()}` &&
      !/^tg_user_\d+$/i.test(clean)
    );
  };

  const handleCopyText = async (text: string, key: string) => {
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = text;
      textarea.style.position = 'fixed';
      textarea.style.opacity = '0';
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
    }
    setCopiedKey(key);
    window.setTimeout(() => {
      setCopiedKey((prev) => (prev === key ? null : prev));
    }, 2000);
  };

  const pendingWithdrawalsCount = useMemo(
    () => withdrawals.filter((w) => w.status === 'pending').length,
    [withdrawals]
  );

  const totalReferralsAcrossUsers = useMemo(
    () => users.reduce((sum, u) => sum + (u.referralsCount || 0), 0),
    [users]
  );

  const filteredWithdrawals = useMemo(() => {
    if (withdrawalFilter === 'all') return withdrawals;
    return withdrawals.filter((w) => w.status === withdrawalFilter);
  }, [withdrawalFilter, withdrawals]);

  const filteredUsers = useMemo(() => {
    const q = userSearchQuery.trim().toLowerCase().replace(/^@/, '');
    return users.filter((u) => {
      if (
        userFilter === 'has_username' &&
        !isPublicTelegramUsername(u.username, u.telegramId)
      ) {
        return false;
      }
      if (userFilter === 'has_referrals' && (u.referralsCount || 0) <= 0) {
        return false;
      }
      if (
        userFilter === 'has_balance' &&
        u.usdtBalance +
          u.buildBalance +
          u.gramBalance +
          u.dogsBalance +
          u.notBalance <=
          0
      ) {
        return false;
      }
      if (!q) return true;
      return (
        u.username.toLowerCase().includes(q) ||
        u.firstName.toLowerCase().includes(q) ||
        (u.lastName && u.lastName.toLowerCase().includes(q)) ||
        u.telegramId.toLowerCase().includes(q)
      );
    });
  }, [userFilter, userSearchQuery, users]);

  if (!isAuthorizedAdmin) {
    return (
      <section className="min-h-screen w-full flex flex-col items-center justify-center bg-[#131722] px-5 text-center">
        <div className="max-w-sm rounded-3xl bg-[#1C2230] border border-white/[0.08] p-6 space-y-4">
          <div className="w-12 h-12 rounded-2xl bg-rose-500/15 border border-rose-500/30 flex items-center justify-center text-rose-400 mx-auto">
            <XCircle className="w-6 h-6" />
          </div>
          <h1 className="text-lg font-bold text-white">Restricted Access</h1>
          <p className="text-xs text-slate-400 leading-relaxed">
            This Admin Panel is restricted exclusively to Telegram account{' '}
            <span className="font-mono-num text-white font-semibold">
              @{ADMIN_TELEGRAM_USERNAME}
            </span>
            .
          </p>
          <button
            type="button"
            onClick={onBack}
            className="w-full h-11 rounded-xl bg-[#2AABEE] text-white text-xs font-semibold"
          >
            Return to Wallet
          </button>
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Admin Control Panel"
      className="min-h-screen w-full flex flex-col bg-[#131722]"
    >
      {/* Top Hero Header (Telegram Blue -> Slate Gradient) */}
      <div className="relative px-5 pt-5 pb-11 flex flex-col justify-between overflow-hidden bg-gradient-to-b from-[#2AABEE] via-[#0284C7] to-[#131722]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.22),transparent_68%)]"
        />

        {/* Top Bar: Back + Admin Handle Badge + Refresh */}
        <div className="relative z-20 flex items-center justify-between max-w-2xl w-full mx-auto">
          <button
            type="button"
            onClick={onBack}
            className="h-9 px-3.5 rounded-xl bg-black/25 hover:bg-black/40 backdrop-blur-md border border-white/20 text-xs font-medium text-white flex items-center gap-2 transition-all active:scale-95"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-2">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-xl bg-black/25 backdrop-blur-md border border-white/20 text-[11px] font-semibold text-white">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-300" />
              <span>@{ADMIN_TELEGRAM_USERNAME}</span>
            </span>

            <button
              type="button"
              onClick={onRefresh}
              aria-label="Refresh Admin Data"
              className="w-9 h-9 rounded-xl bg-black/25 hover:bg-black/40 backdrop-blur-md border border-white/20 flex items-center justify-center text-white transition-all active:scale-95"
            >
              <RefreshCw
                className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`}
              />
            </button>
          </div>
        </div>

        {/* Title Row */}
        <div className="relative z-20 max-w-2xl w-full mx-auto mt-4 flex items-center justify-between gap-4">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-sky-100/90">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Executive Admin Panel</span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.3)]">
              BUILD Admin Center
            </h1>
            <p className="text-xs sm:text-sm text-sky-50/90">
              Telegram users directory, token balances, referrals & TON withdrawals
            </p>
          </div>

          <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-white/15 backdrop-blur-md border border-white/25 flex items-center justify-center text-white shrink-0 shadow-[0_12px_24px_rgba(0,0,0,0.28)]">
            <ShieldCheck className="w-8 h-8" />
          </div>
        </div>
      </div>

      {/* Bottom Rounded Sheet (#131722) */}
      <div className="relative z-20 flex-1 -mt-6 rounded-t-[34px] bg-[#131722] border-t border-white/[0.08] px-4 sm:px-6 pt-6 pb-14 shadow-[0_-16px_40px_rgba(0,0,0,0.65)]">
        <div className="max-w-2xl w-full mx-auto space-y-5">
          {/* 3-Column KPI Overview Row */}
          <div className="grid grid-cols-3 gap-2.5">
            <div className="rounded-2xl bg-[#1C2230] border border-white/[0.07] p-3.5 space-y-1">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Telegram Users</span>
                <Users className="w-3.5 h-3.5 text-[#38BDF8]" />
              </div>
              <p className="font-mono-num text-lg sm:text-xl font-bold text-white">
                {users.length.toLocaleString('en-US')}
              </p>
              <p className="text-[10px] text-[#38BDF8] font-medium truncate">
                Registered wallets
              </p>
            </div>

            <div className="rounded-2xl bg-[#1C2230] border border-white/[0.07] p-3.5 space-y-1">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Withdrawals</span>
                <ArrowUpRight className="w-3.5 h-3.5 text-amber-400" />
              </div>
              <p className="font-mono-num text-lg sm:text-xl font-bold text-white">
                {withdrawals.length.toLocaleString('en-US')}
              </p>
              <p className="text-[10px] text-amber-400 font-medium truncate">
                {pendingWithdrawalsCount} pending review
              </p>
            </div>

            <div className="rounded-2xl bg-[#1C2230] border border-white/[0.07] p-3.5 space-y-1">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span>Referrals</span>
                <Wallet className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <p className="font-mono-num text-lg sm:text-xl font-bold text-white">
                {totalReferralsAcrossUsers.toLocaleString('en-US')}
              </p>
              <p className="text-[10px] text-emerald-400 font-medium truncate">
                Invited friends
              </p>
            </div>
          </div>

          {/* Primary Navigation Switcher: Withdrawals vs Telegram Users */}
          <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-[#1C2230] border border-white/[0.08]">
            <button
              type="button"
              onClick={() => setActiveSection('withdrawals')}
              className={`h-10 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                activeSection === 'withdrawals'
                  ? 'bg-gradient-to-r from-[#2AABEE] to-[#0284C7] text-white shadow-[0_4px_14px_rgba(42,171,238,0.28)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <ArrowUpRight className="w-3.5 h-3.5" />
              <span>Withdrawals ({withdrawals.length})</span>
              {pendingWithdrawalsCount > 0 && (
                <span className="px-1.5 py-0.5 rounded-md bg-amber-500/25 border border-amber-400/40 font-mono-num text-[10px] text-amber-200">
                  {pendingWithdrawalsCount}
                </span>
              )}
            </button>

            <button
              type="button"
              onClick={() => setActiveSection('users')}
              className={`h-10 rounded-xl text-xs font-semibold flex items-center justify-center gap-2 transition-all ${
                activeSection === 'users'
                  ? 'bg-gradient-to-r from-[#2AABEE] to-[#0284C7] text-white shadow-[0_4px_14px_rgba(42,171,238,0.28)]'
                  : 'text-slate-400 hover:text-white'
              }`}
            >
              <Users className="w-3.5 h-3.5" />
              <span>Telegram Users ({users.length})</span>
            </button>
          </div>

          {activeSection === 'withdrawals' ? (
            /* SECTION 1: Withdrawals Verification (Amount, Coin, TON Wallet Address Link, Copy Button, Confirm/Reject) */
            <div className="space-y-4">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#1C2230] border border-white/[0.07]">
                  {(['all', 'pending', 'approved', 'rejected'] as const).map(
                    (statusKey) => (
                      <button
                        key={statusKey}
                        type="button"
                        onClick={() => setWithdrawalFilter(statusKey)}
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize transition-colors ${
                          withdrawalFilter === statusKey
                            ? 'bg-[#0EA5E9] text-white'
                            : 'text-slate-400 hover:text-white'
                        }`}
                      >
                        {statusKey}
                      </button>
                    )
                  )}
                </div>

                <span className="text-[11px] text-slate-400 font-mono-num">
                  Showing {filteredWithdrawals.length} requests
                </span>
              </div>

              {filteredWithdrawals.length === 0 ? (
                <div className="rounded-2xl bg-[#1C2230] border border-white/[0.07] p-8 text-center space-y-2">
                  <div className="w-11 h-11 rounded-2xl bg-[#2AABEE]/15 border border-[#38BDF8]/30 flex items-center justify-center text-[#38BDF8] mx-auto">
                    <ArrowUpRight className="w-5 h-5" />
                  </div>
                  <p className="text-sm font-semibold text-white">
                    No Withdrawal Requests Yet
                  </p>
                  <p className="text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                    When users submit a coin withdrawal with their TON wallet
                    address and amount, it will appear here for verification.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredWithdrawals.map((item) => {
                    const symbol = item.assetSymbol.toUpperCase();
                    const iconUrl = TOKEN_ICONS[symbol];
                    const explorerUrl = `https://tonviewer.com/${encodeURIComponent(
                      item.walletAddress
                    )}`;
                    const copyAddrKey = `addr_${item.id}`;
                    const copyAmtKey = `amt_${item.id}`;

                    return (
                      <div
                        key={item.id}
                        className="rounded-2xl bg-[#1C2230] border border-white/[0.08] p-4 space-y-3.5 shadow-[0_10px_24px_rgba(0,0,0,0.3)]"
                      >
                        {/* Top Row: User Info + Withdrawal Amount & Coin */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-2.5 min-w-0">
                            <TelegramUserAvatar
                              telegramId={item.telegramId}
                              username={item.telegramUsername}
                              initials={
                                item.firstName.slice(0, 2).toUpperCase() || 'TU'
                              }
                              gradientClass={getAvatarGradientForId(
                                item.telegramId
                              )}
                              alt={item.firstName}
                              sizeClassName="w-10 h-10"
                              textClassName="text-xs"
                            />
                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-bold text-white truncate">
                                {item.firstName}
                                {item.lastName ? ` ${item.lastName}` : ''}
                              </p>
                              <div className="flex items-center gap-1.5 text-[11px] font-mono-num text-[#38BDF8]">
                                <span className="truncate">
                                  @{item.telegramUsername}
                                </span>
                                <span className="text-slate-600">·</span>
                                <span className="text-slate-400">
                                  ID: {item.telegramId}
                                </span>
                              </div>
                            </div>
                          </div>

                          {/* Amount & Coin Pill + Copy Amount */}
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-[#111723] border border-white/10">
                              <CryptoIcon
                                symbol={symbol}
                                iconUrl={iconUrl}
                                className="w-4 h-4"
                              />
                              <span className="font-mono-num text-xs sm:text-sm font-extrabold text-white">
                                {item.amount.toLocaleString('en-US', {
                                  maximumFractionDigits: 4,
                                })}
                              </span>
                              <span className="text-xs font-bold text-[#38BDF8]">
                                {symbol}
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  void handleCopyText(
                                    String(item.amount),
                                    copyAmtKey
                                  )
                                }
                                title="Copy Amount"
                                className="ml-0.5 text-slate-400 hover:text-white transition-colors"
                              >
                                {copiedKey === copyAmtKey ? (
                                  <Check className="w-3 h-3 text-emerald-400" />
                                ) : (
                                  <Copy className="w-3 h-3" />
                                )}
                              </button>
                            </div>

                            {/* Status Badge */}
                            {item.status === 'pending' ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-300">
                                <Clock className="w-3 h-3" />
                                <span>Pending Verification</span>
                              </span>
                            ) : item.status === 'approved' ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-400">
                                <CheckCircle2 className="w-3 h-3" />
                                <span>Confirmed & Sent</span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-400">
                                <XCircle className="w-3 h-3" />
                                <span>Rejected</span>
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Middle Box: Destination TON Wallet Address + Copy Button + Wallet Explorer Link */}
                        <div className="rounded-xl bg-[#111723] border border-white/[0.07] p-3 space-y-2">
                          <div className="flex items-center justify-between text-[11px] text-slate-400">
                            <span>Destination TON Wallet Address</span>
                            <a
                              href={explorerUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-[#38BDF8] hover:underline font-medium"
                            >
                              <span>Open Wallet Link</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          </div>

                          <div className="flex items-center justify-between gap-2">
                            <p className="font-mono-num text-xs text-slate-200 break-all select-all">
                              {item.walletAddress}
                            </p>

                            <button
                              type="button"
                              onClick={() =>
                                void handleCopyText(
                                  item.walletAddress,
                                  copyAddrKey
                                )
                              }
                              className={`px-3 py-1.5 rounded-xl border text-xs font-semibold flex items-center gap-1.5 shrink-0 transition-all active:scale-95 ${
                                copiedKey === copyAddrKey
                                  ? 'bg-emerald-500/20 border-emerald-400/40 text-emerald-300'
                                  : 'bg-[#1C2230] hover:bg-[#242C3D] border-white/10 text-white'
                              }`}
                            >
                              {copiedKey === copyAddrKey ? (
                                <>
                                  <Check className="w-3.5 h-3.5" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>Copy</span>
                                </>
                              )}
                            </button>
                          </div>
                        </div>

                        {/* Bottom Action Row: Verify / Confirm or Reject Withdrawal */}
                        <div className="flex items-center justify-between gap-2 pt-0.5">
                          <span className="font-mono-num text-[10px] text-slate-500">
                            {new Date(item.createdAt).toLocaleString('en-US', {
                              month: 'short',
                              day: 'numeric',
                              hour: '2-digit',
                              minute: '2-digit',
                            })}
                          </span>

                          {item.status === 'pending' && (
                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateWithdrawalStatus(item.id, 'rejected')
                                }
                                className="px-3 py-1.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold transition-all active:scale-95"
                              >
                                Reject
                              </button>

                              <button
                                type="button"
                                onClick={() =>
                                  onUpdateWithdrawalStatus(item.id, 'approved')
                                }
                                className="px-3.5 py-1.5 rounded-xl bg-gradient-to-r from-[#22C55E] to-[#16A34A] hover:brightness-110 text-white text-xs font-semibold flex items-center gap-1.5 shadow-[0_4px_12px_rgba(34,197,94,0.28)] transition-all active:scale-95"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5" />
                                <span>Confirm Withdrawal</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          ) : (
            /* SECTION 2: Telegram Users Directory (Usernames, Coins Owned & Referrals Count) */
            <div className="space-y-4">
              {/* Search Bar + Copy All @Usernames Button */}
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="text"
                    value={userSearchQuery}
                    onChange={(e) => setUserSearchQuery(e.target.value)}
                    placeholder="Search by @username, name, or Telegram ID..."
                    className="w-full h-11 pl-10 pr-4 rounded-2xl bg-[#1C2230] border border-white/[0.08] focus:border-[#38BDF8] focus:outline-none text-xs sm:text-sm text-white placeholder:text-slate-500"
                  />
                </div>

                {filteredUsers.length > 0 && (
                  <button
                    type="button"
                    onClick={() => {
                      const listText = filteredUsers
                        .map(
                          (u) =>
                            `@${u.username.replace(/^@/, '')} (${u.firstName}${
                              u.lastName ? ` ${u.lastName}` : ''
                            } · ID: ${u.telegramId})`
                        )
                        .join('\n');
                      void handleCopyText(listText, 'copy_all_usernames');
                    }}
                    className="h-11 px-3.5 rounded-2xl bg-[#1C2230] hover:bg-[#242C3D] border border-white/[0.08] text-xs font-semibold text-[#38BDF8] flex items-center justify-center gap-1.5 shrink-0 transition-all active:scale-95"
                  >
                    {copiedKey === 'copy_all_usernames' ? (
                      <>
                        <Check className="w-3.5 h-3.5 text-emerald-400" />
                        <span className="text-emerald-300">
                          Copied {filteredUsers.length} Users
                        </span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3.5 h-3.5" />
                        <span>Copy All @Usernames</span>
                      </>
                    )}
                  </button>
                )}
              </div>

              {/* Directory Filter Pills */}
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#1C2230] border border-white/[0.07] flex-wrap">
                  {(
                    [
                      { id: 'all', label: 'All Users' },
                      { id: 'has_username', label: 'Has @Username' },
                      { id: 'has_referrals', label: 'With Referrals' },
                      { id: 'has_balance', label: 'With Balance' },
                    ] as const
                  ).map((tab) => (
                    <button
                      key={tab.id}
                      type="button"
                      onClick={() => setUserFilter(tab.id)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors ${
                        userFilter === tab.id
                          ? 'bg-[#0EA5E9] text-white'
                          : 'text-slate-400 hover:text-white'
                      }`}
                    >
                      {tab.label}
                    </button>
                  ))}
                </div>

                <span className="text-[11px] text-slate-400 font-mono-num">
                  Showing {filteredUsers.length} of {users.length} users
                </span>
              </div>

              {filteredUsers.length === 0 ? (
                <div className="rounded-2xl bg-[#1C2230] border border-white/[0.07] p-8 text-center space-y-2">
                  <p className="text-sm font-semibold text-white">
                    No Matching Telegram Users
                  </p>
                  <p className="text-xs text-slate-400">
                    Try changing the filter or searching for a different Telegram
                    @username or ID.
                  </p>
                </div>
              ) : (
                <div className="space-y-3">
                  {filteredUsers.map((u) => {
                    const cleanUsername = u.username.replace(/^@/, '');
                    const hasPublicHandle = isPublicTelegramUsername(
                      cleanUsername,
                      u.telegramId
                    );
                    const userBalances = [
                      { symbol: 'USDT', amount: u.usdtBalance },
                      { symbol: 'BUILD', amount: u.buildBalance },
                      { symbol: 'GRAM', amount: u.gramBalance },
                      { symbol: 'DOGS', amount: u.dogsBalance },
                      { symbol: 'NOT', amount: u.notBalance },
                    ];
                    const copyUserKey = `user_${u.telegramId}`;
                    const copyIdKey = `id_${u.telegramId}`;

                    return (
                      <div
                        key={u.telegramId}
                        className="rounded-2xl bg-[#1C2230] border border-white/[0.08] p-4 space-y-3.5 shadow-[0_8px_20px_rgba(0,0,0,0.25)]"
                      >
                        {/* Top Row: Avatar + Display Name + @username + Referrals Count */}
                        <div className="flex items-start justify-between gap-3">
                          <div className="flex items-center gap-3 min-w-0">
                            <TelegramUserAvatar
                              telegramId={u.telegramId}
                              username={cleanUsername}
                              initials={u.initials}
                              gradientClass={getAvatarGradientForId(
                                u.telegramId
                              )}
                              alt={u.firstName}
                              sizeClassName="w-11 h-11"
                              textClassName="text-xs"
                            />
                            <div className="min-w-0 space-y-0.5">
                              <div className="flex items-center gap-1.5 flex-wrap">
                                <p className="text-xs sm:text-sm font-bold text-white truncate">
                                  {u.firstName}
                                  {u.lastName ? ` ${u.lastName}` : ''}
                                </p>
                                {hasPublicHandle && (
                                  <a
                                    href={`https://t.me/${encodeURIComponent(
                                      cleanUsername
                                    )}`}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    title={`Open @${cleanUsername} on Telegram`}
                                    className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded-md bg-[#2AABEE]/15 border border-[#38BDF8]/30 text-[10px] font-semibold text-[#38BDF8] hover:bg-[#2AABEE]/25 transition-colors"
                                  >
                                    <span>Telegram</span>
                                    <ExternalLink className="w-2.5 h-2.5" />
                                  </a>
                                )}
                              </div>

                              <div className="flex items-center gap-1.5 text-[11px] font-mono-num flex-wrap">
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleCopyText(
                                      `@${cleanUsername}`,
                                      copyUserKey
                                    )
                                  }
                                  title="Copy Telegram @username"
                                  className="text-[#38BDF8] hover:underline inline-flex items-center gap-1 truncate font-semibold"
                                >
                                  <span>@{cleanUsername}</span>
                                  {copiedKey === copyUserKey ? (
                                    <Check className="w-3 h-3 text-emerald-400 shrink-0" />
                                  ) : (
                                    <Copy className="w-2.5 h-2.5 opacity-75 shrink-0" />
                                  )}
                                </button>
                                <span className="text-slate-600">·</span>
                                <button
                                  type="button"
                                  onClick={() =>
                                    void handleCopyText(u.telegramId, copyIdKey)
                                  }
                                  title="Copy Telegram ID"
                                  className="text-slate-400 hover:text-white inline-flex items-center gap-1"
                                >
                                  <span>ID: {u.telegramId}</span>
                                  {copiedKey === copyIdKey && (
                                    <Check className="w-2.5 h-2.5 text-emerald-400 shrink-0" />
                                  )}
                                </button>
                              </div>
                            </div>
                          </div>

                          {/* Referrals Count Badge & Last Active */}
                          <div className="flex flex-col items-end gap-1 shrink-0">
                            <div className="px-2.5 py-1 rounded-xl bg-emerald-500/15 border border-emerald-500/30 text-emerald-300 font-mono-num text-xs font-bold flex items-center gap-1.5">
                              <Users className="w-3.5 h-3.5 text-emerald-400" />
                              <span>{u.referralsCount} Referrals</span>
                            </div>
                            {u.updatedAt && (
                              <span className="font-mono-num text-[10px] text-slate-500">
                                Active: {u.updatedAt}
                              </span>
                            )}
                          </div>
                        </div>

                        {/* Coins Owned Grid (All 5 Tokens) */}
                        <div className="grid grid-cols-5 gap-1.5 pt-0.5">
                          {userBalances.map((coin) => (
                            <div
                              key={coin.symbol}
                              className="rounded-xl bg-[#111723] border border-white/[0.06] px-2 py-2 flex flex-col items-center text-center gap-1"
                            >
                              <CryptoIcon
                                symbol={coin.symbol}
                                iconUrl={TOKEN_ICONS[coin.symbol]}
                                className="w-5 h-5"
                              />
                              <span className="text-[10px] font-semibold text-slate-400 leading-none">
                                {coin.symbol}
                              </span>
                              <span className="font-mono-num text-[11px] font-bold text-white truncate max-w-full leading-tight">
                                {coin.amount.toLocaleString('en-US', {
                                  maximumFractionDigits: 2,
                                })}
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
