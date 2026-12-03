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

      {/* 4 Action Buttons: Swap · Withdraw · Deposit · Transfer */}
      <div className="mt-8 grid grid-cols-4 gap-2.5 sm:gap-3">
        {ACTION_BUTTONS.map((btn) => {
          const Icon = btn.icon;
          return (
            <button
              key={btn.id}
              type="button"
              onClick={() => onAction(btn.id)}
              className="group flex flex-col items-center justify-center gap-2 py-2 rounded-2xl transition-transform active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9]"
            >
              <div
                className={`w-13 h-13 sm:w-14 sm:h-14 rounded-2xl flex items-center justify-center transition-all ${
                  btn.primary
                    ? 'bg-gradient-to-br from-[#2AABEE] to-[#0284C7] text-white shadow-[0_8px_20px_rgba(14,165,233,0.28)] group-hover:brightness-110'
                    : 'bg-[#121926] border border-white/[0.08] text-[#38BDF8] group-hover:border-[#0EA5E9]/50 group-hover:bg-[#162032]'
                }`}
              >
                <Icon className="w-5 h-5" />
              </div>
              <span className="text-xs font-medium text-slate-200 group-hover:text-white whitespace-nowrap">
                {btn.label}
              </span>
            </button>
          );
        })}
      </div>
    </section>
  );
};
