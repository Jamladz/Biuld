import React, { useState } from 'react';
import { BarChart3, LogOut, ScanLine, ShieldCheck, Wallet } from 'lucide-react';
import { TelegramUserInfo } from '../types/wallet';
import { isAdminTelegramUser } from '../utils/telegram';
import { TelegramUserAvatar } from './TelegramUserAvatar';

const APP_LOGO_URL = '/images/app-logo.webp';
const SLOT_ONE_ICON_URL = '/images/header-referral-icon.webp';
const ANALYTICS_ICON_URL = '/images/header-analytics-icon.webp';

interface WalletHeaderProps {
  user: TelegramUserInfo;
  showWalletControls?: boolean;
  isAnalyticsActive?: boolean;
  isTonWalletConnected?: boolean;
  tonShortAddress?: string;
  onConnectTonWallet?: () => void;
  onDisconnectTonWallet?: () => void;
  onOpenProfile?: () => void;
  onOpenAdmin?: () => void;
  onOpenSlotOne?: () => void;
  onOpenAnalytics: () => void;
}

export const WalletHeader: React.FC<WalletHeaderProps> = ({
  user,
  showWalletControls = true,
  isAnalyticsActive = false,
  isTonWalletConnected = false,
  tonShortAddress = '',
  onConnectTonWallet,
  onDisconnectTonWallet,
  onOpenProfile,
  onOpenAdmin,
  onOpenSlotOne,
  onOpenAnalytics,
}) => {
  const [logoError, setLogoError] = useState(false);
  const [slotOneIconError, setSlotOneIconError] = useState(false);
  const [analyticsIconError, setAnalyticsIconError] = useState(false);

  const isAdmin = isAdminTelegramUser(user);

  return (
    <>
      {/* Top Telegram Mini App Bar */}
      <header className="sticky top-0 z-40 h-12 bg-[#131722]/95 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto h-full px-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2 min-w-0">
            <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
              Build
            </span>
            {!logoError && (
              <img
                src={APP_LOGO_URL}
                alt="Build Logo"
                loading="eager"
                decoding="async"
                fetchPriority="high"
                referrerPolicy="no-referrer"
                onError={() => setLogoError(true)}
                className="w-7 h-7 object-contain shrink-0 select-none"
              />
            )}
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {/* Admin Button visible ONLY to Telegram username @sekanedr_is */}
            {isAdmin && onOpenAdmin && (
              <button
                type="button"
                onClick={onOpenAdmin}
                aria-label="Open Admin Panel"
                className="h-8 px-3 rounded-xl bg-emerald-500/15 hover:bg-emerald-500/25 border border-emerald-400/40 text-xs font-semibold text-emerald-300 flex items-center gap-1.5 shrink-0 transition-all active:scale-95"
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Admin</span>
              </button>
            )}

            {isTonWalletConnected ? (
              <button
                type="button"
                onClick={onDisconnectTonWallet}
                title="Connected via TON Connect (Click to disconnect)"
                className="h-8 px-3 rounded-xl bg-[#1C2230] hover:bg-[#232A3B] border border-[#38BDF8]/40 text-xs font-semibold text-white flex items-center gap-2 shrink-0 transition-all active:scale-95"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-400 animate-pulse" />
                <span className="font-mono-num text-[11px] text-[#38BDF8]">
                  {tonShortAddress}
                </span>
                <LogOut className="w-3.5 h-3.5 text-slate-400 hover:text-rose-400 transition-colors" />
              </button>
            ) : (
              <button
                type="button"
                onClick={onConnectTonWallet}
                className="h-8 px-3.5 rounded-xl bg-gradient-to-r from-[#2AABEE] to-[#0284C7] hover:brightness-110 text-white text-xs font-semibold flex items-center gap-1.5 shrink-0 shadow-[0_4px_14px_rgba(42,171,238,0.3)] transition-all active:scale-95"
              >
                <Wallet className="w-3.5 h-3.5" />
                <span>Connect Wallet</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Sub-header Row: Telegram Official Profile Picture Avatar + 2 Action Icons (Walt page only) */}
      {showWalletControls && (
        <div className="max-w-5xl mx-auto px-4 pt-4 pb-2 flex items-center justify-between gap-4">
          <button
            type="button"
            onClick={onOpenProfile}
            aria-label="Open Profile"
            className="flex items-center gap-3 min-h-[44px] text-left py-1 pr-2 rounded-2xl transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9]"
          >
            <TelegramUserAvatar
              telegramId={user.isTelegramEnv ? user.id : undefined}
              username={user.username}
              photoUrl={user.photoUrl}
              initials={user.initials}
              gradientClass={user.gradientClass}
              alt={`${user.firstName}${user.lastName ? ` ${user.lastName}` : ''}`}
              sizeClassName="w-11 h-11"
              textClassName="text-sm"
              ringClassName="ring-2 ring-[#2AABEE]/40 shadow-[0_0_20px_rgba(42,171,238,0.24)]"
            />

            <div className="flex flex-col items-start min-w-0">
              <span className="text-sm font-semibold text-white truncate max-w-[140px]">
                {user.firstName}
                {user.lastName ? ` ${user.lastName}` : ''}
              </span>
              <span className="text-xs text-slate-400 font-mono-num truncate max-w-[150px]">
                @{user.username}
              </span>
            </div>
          </button>

          {/* Action icons: Slot 1 + Portfolio Analytics Icon */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={onOpenSlotOne}
              aria-label="Quick Action"
              className="w-11 h-11 rounded-xl bg-[#1C2230] border border-white/[0.09] hover:border-[#0EA5E9]/50 hover:bg-[#232A3B] flex items-center justify-center text-slate-300 hover:text-[#38BDF8] transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9]"
            >
              {!slotOneIconError ? (
                <img
                  src={SLOT_ONE_ICON_URL}
                  alt="Quick Action"
                  loading="eager"
                  decoding="async"
                  fetchPriority="high"
                  referrerPolicy="no-referrer"
                  onError={() => setSlotOneIconError(true)}
                  className="w-6 h-6 object-contain"
                />
              ) : (
                <ScanLine className="w-5 h-5" />
              )}
            </button>

            <button
              type="button"
              onClick={onOpenAnalytics}
              aria-label="Portfolio Analytics"
              aria-pressed={isAnalyticsActive}
              className={`w-11 h-11 rounded-xl border flex items-center justify-center transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] ${
                isAnalyticsActive
                  ? 'bg-[#0EA5E9]/15 border-[#0EA5E9]/60 text-[#38BDF8]'
                  : 'bg-[#1C2230] border-white/[0.09] hover:border-[#0EA5E9]/50 hover:bg-[#232A3B] text-slate-300 hover:text-[#38BDF8]'
              }`}
            >
              {!analyticsIconError ? (
                <img
                  src={ANALYTICS_ICON_URL}
                  alt="Portfolio Analytics"
                  loading="eager"
                  decoding="async"
                  fetchPriority="high"
                  referrerPolicy="no-referrer"
                  onError={() => setAnalyticsIconError(true)}
                  className="w-6 h-6 object-contain"
                />
              ) : (
                <BarChart3 className="w-5 h-5" />
              )}
            </button>
          </div>
        </div>
      )}
    </>
  );
};
