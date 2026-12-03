import React, { useState } from 'react';
import { BarChart3, ScanLine } from 'lucide-react';
import { TelegramUserInfo } from '../types/wallet';

const APP_LOGO_URL = 'https://i.ibb.co/sJcj1cHH/IMG-20261201-215544-224.jpg';
const SLOT_ONE_ICON_URL = 'https://i.ibb.co/m5SBqKTy/file-00000000e1908210b3c32f17f41ce58a.png';
const ANALYTICS_ICON_URL = 'https://i.ibb.co/MzZhH6F/file-00000000b5e08210a16152eaa5f0255b.png';

interface WalletHeaderProps {
  user: TelegramUserInfo;
  showWalletControls?: boolean;
  isAnalyticsActive?: boolean;
  onOpenSlotOne?: () => void;
  onOpenAnalytics: () => void;
}

export const WalletHeader: React.FC<WalletHeaderProps> = ({
  user,
  showWalletControls = true,
  isAnalyticsActive = false,
  onOpenSlotOne,
  onOpenAnalytics,
}) => {
  const [logoError, setLogoError] = useState(false);
  const [slotOneIconError, setSlotOneIconError] = useState(false);
  const [analyticsIconError, setAnalyticsIconError] = useState(false);

  return (
    <>
      {/* Top Telegram Mini App Bar */}
      <header className="sticky top-0 z-40 h-12 bg-[#131722]/95 backdrop-blur-xl">
        <div className="max-w-5xl mx-auto h-full px-4 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-lg overflow-hidden bg-gradient-to-br from-[#2AABEE] to-[#0284C7] border border-white/10 flex items-center justify-center shrink-0">
              {!logoError ? (
                <img
                  src={APP_LOGO_URL}
                  alt="Build Logo"
                  referrerPolicy="no-referrer"
                  onError={() => setLogoError(true)}
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="font-display text-xs font-bold text-white leading-none">B</span>
              )}
            </div>
            <span className="font-display text-base font-bold tracking-tight text-white whitespace-nowrap">
              Build
            </span>
          </div>

          <span className="text-[11px] font-medium text-[#38BDF8] whitespace-nowrap shrink-0">
            Gram Network
          </span>
        </div>
      </header>

      {/* Sub-header Row: Telegram 2-Letter Official Avatar + 2 Action Icons (Walt page only) */}
      {showWalletControls && (
        <div className="max-w-5xl mx-auto px-4 pt-4 pb-2 flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-h-[44px] text-left py-1 pr-2">
          <div
            className={`relative w-11 h-11 rounded-full bg-gradient-to-br ${user.gradientClass} flex items-center justify-center shadow-[0_0_20px_rgba(42,171,238,0.22)] ring-2 ring-[#0EA5E9]/30 shrink-0`}
          >
            <span className="font-display text-sm font-bold tracking-wider text-white select-none">
              {user.initials}
            </span>
          </div>

          <div className="flex flex-col items-start min-w-0">
            <span className="text-sm font-semibold text-white truncate max-w-[140px]">
              {user.firstName}
              {user.lastName ? ` ${user.lastName}` : ''}
            </span>
            <span className="text-xs text-slate-400 font-mono-num truncate max-w-[150px]">
              @{user.username}
            </span>
          </div>
        </div>

        {/* Two dedicated action icons: Slot 1 + Portfolio Analytics Icon */}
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
