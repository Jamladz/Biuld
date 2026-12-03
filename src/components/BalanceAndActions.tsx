import React from 'react';
import {
  ArrowLeftRight,
  ArrowUpRight,
  ArrowDownLeft,
  Send,
  Eye,
  EyeOff,
  TrendingUp,
} from 'lucide-react';
import { WalletAction } from '../types/wallet';

interface BalanceAndActionsProps {
  totalUsdt: number;
  hideBalance: boolean;
  onToggleHide: () => void;
  onAction: (action: WalletAction) => void;
}

const ACTION_BUTTONS: {
  id: WalletAction;
  label: string;
  icon: React.FC<{ className?: string }>;
  primary?: boolean;
}[] = [
  { id: 'swap', label: 'Swap', icon: ArrowLeftRight },
  { id: 'withdraw', label: 'Withdraw', icon: ArrowUpRight },
  { id: 'deposit', label: 'Deposit', icon: ArrowDownLeft, primary: true },
  { id: 'transfer', label: 'Transfer', icon: Send },
];

export const BalanceAndActions: React.FC<BalanceAndActionsProps> = ({
  totalUsdt,
  hideBalance,
  onToggleHide,
  onAction,
}) => {
  const formattedUsdt = totalUsdt.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });

  return (
    <section
      aria-label="Wallet Balance and Quick Actions"
      className="pt-3 pb-1 px-1 sm:px-2"
    >
      {/* Balance Header (Centered) */}
      <div className="relative flex items-center justify-center min-h-[32px]">
        <span className="text-xs font-medium text-slate-400 text-center">
          Total Balance in USDT
        </span>

        <button
          type="button"
          onClick={onToggleHide}
          aria-label={hideBalance ? 'Show Balance' : 'Hide Balance'}
          className="absolute right-0 min-h-[40px] min-w-[40px] flex items-center justify-center text-slate-400 hover:text-[#38BDF8] transition-colors rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9]"
        >
          {hideBalance ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
        </button>
      </div>

      {/* Main USDT Balance Display (Centered) */}
      <div className="mt-2.5 flex items-baseline justify-center gap-2.5 flex-wrap">
        <span className="font-mono-num text-3xl sm:text-4xl font-bold tracking-tight text-white">
          {hideBalance ? '••••••' : formattedUsdt}
        </span>
        <span className="font-display text-base sm:text-lg font-semibold text-[#38BDF8]">
          USDT
        </span>
      </div>

      {/* Subtle 24h change line (Centered) */}
      <div className="mt-2 flex items-center justify-center gap-2 text-xs text-slate-400">
        <span className="inline-flex items-center gap-1 text-emerald-400 font-medium font-mono-num">
          <TrendingUp className="w-3.5 h-3.5" />
          {totalUsdt > 0 ? '+2.48%' : '+0.00%'}
        </span>
        <span aria-hidden="true">·</span>
        <span>Last 24h</span>
      </div>

      {/* 4 Rectangular Framed Action Buttons: Swap · Withdraw · Deposit · Transfer */}
      <div className="mt-7 grid grid-cols-4 gap-2 sm:gap-3">
        {ACTION_BUTTONS.map((btn) => {
          const Icon = btn.icon;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => onAction(btn.id)}
              className={`group w-full h-[58px] sm:h-[64px] px-2 rounded-2xl border flex flex-col items-center justify-center gap-1.5 transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] select-none ${
                btn.primary
                  ? 'bg-gradient-to-br from-[#2AABEE] to-[#0284C7] border-[#38BDF8]/40 text-white shadow-[0_8px_20px_rgba(14,165,233,0.26)] hover:brightness-110'
                  : 'bg-[#1C2230] border-white/[0.09] hover:border-[#0EA5E9]/50 hover:bg-[#232A3B] text-slate-100 shadow-[0_4px_14px_rgba(0,0,0,0.22)]'
              }`}
            >
              <Icon
                className={`w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0 transition-transform group-hover:-translate-y-0.5 ${
                  btn.primary ? 'text-white' : 'text-[#38BDF8]'
                }`}
              />
              <span
                className={`text-[11px] sm:text-xs font-semibold tracking-tight leading-none whitespace-nowrap ${
                  btn.primary
                    ? 'text-white'
                    : 'text-slate-200 group-hover:text-white'
                }`}
              >
                {btn.label}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
