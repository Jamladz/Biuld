import React, { useState } from 'react';
import {
  ArrowLeft,
  CheckCircle2,
  Lock,
  ShieldCheck,
  Sparkles,
  TrendingUp,
  Wallet,
} from 'lucide-react';
import { motion } from 'motion/react';

export interface StakingPoolPageProps {
  poolId: 'usdt' | 'build' | 'gram';
  title: string;
  symbol: string;
  apyPercent: number;
  rewardSymbol: string;
  heroLogoUrl: string;
  tokenIconUrl: string;
  themeGradient: string;
  accentColorClass: string;
  availableBalance: number;
  stakedBalance: number;
  onBack: () => void;
  onStakeAmount: (amount: number) => void;
  onOpenDeposit: () => void;
}

export const StakingPoolPage: React.FC<StakingPoolPageProps> = ({
  title,
  symbol,
  apyPercent,
  rewardSymbol,
  heroLogoUrl,
  tokenIconUrl,
  themeGradient,
  availableBalance,
  stakedBalance,
  onBack,
  onStakeAmount,
  onOpenDeposit,
}) => {
  const [amountInput, setAmountInput] = useState('');
  const [feedback, setFeedback] = useState<{
    kind: 'error' | 'success';
    text: string;
  } | null>(null);

  const numericAmount = parseFloat(amountInput);
  const validAmount =
    Number.isFinite(numericAmount) && numericAmount > 0 ? numericAmount : 0;

  const effectivePreviewBase = validAmount > 0 ? validAmount : stakedBalance > 0 ? stakedBalance : 100;
  const estimatedDailyYield = (effectivePreviewBase * (apyPercent / 100)) / 365;
  const estimatedMonthlyYield = (effectivePreviewBase * (apyPercent / 100)) / 12;
  const estimatedYearlyYield = effectivePreviewBase * (apyPercent / 100);

  const handleSelectPercentage = (ratio: number) => {
    setFeedback(null);
    if (availableBalance <= 0) {
      setAmountInput('0');
      return;
    }
    const computed = availableBalance * ratio;
    const formatted =
      computed >= 100
        ? computed.toFixed(2)
        : computed >= 1
        ? computed.toFixed(4)
        : computed.toFixed(6);
    setAmountInput(String(parseFloat(formatted)));
  };

  const handleConfirmStake = () => {
    setFeedback(null);

    if (validAmount <= 0) {
      setFeedback({
        kind: 'error',
        text: `Please enter a valid ${symbol} amount to start earning.`,
      });
      return;
    }

    if (validAmount > availableBalance) {
      setFeedback({
        kind: 'error',
        text: `Insufficient ${symbol} balance in your wallet. Please deposit ${symbol} first.`,
      });
      return;
    }

    onStakeAmount(validAmount);
    setAmountInput('');
    setFeedback({
      kind: 'success',
      text: `Successfully staked ${validAmount.toLocaleString('en-US', {
        maximumFractionDigits: 6,
      })} ${symbol}! Your position is active and will unlock at the end of the Airdrop.`,
    });
  };

  return (
    <section
      aria-label={`${title} Staking Page`}
      className={`min-h-screen w-full flex flex-col ${themeGradient}`}
    >
      {/* Top Compact Header Section */}
      <div className="relative px-5 pt-5 pb-11 flex flex-col justify-between overflow-hidden">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.22),transparent_68%)]"
        />

        {/* Navigation Bar */}
        <div className="relative z-20 flex items-center justify-between max-w-xl w-full mx-auto">
          <button
            type="button"
            onClick={onBack}
            className="h-9 px-3.5 rounded-xl bg-black/25 hover:bg-black/40 backdrop-blur-md border border-white/20 text-xs font-medium text-white flex items-center gap-2 transition-all active:scale-95"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/30 backdrop-blur-md border border-white/20 text-[11px] font-semibold text-white">
            <Lock className="w-3.5 h-3.5 text-amber-300" />
            <span>Unlocks at Airdrop End</span>
          </span>
        </div>

        {/* Hero Summary */}
        <div className="relative z-20 flex items-center justify-between gap-4 max-w-xl w-full mx-auto mt-5">
          <div className="space-y-1">
            <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/90">
              <Sparkles className="w-3.5 h-3.5" />
              <span>Active Yield Pool</span>
            </span>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.3)]">
              {title}
            </h1>
            <p className="text-xs sm:text-sm font-medium text-white/90">
              Earn <span className="font-mono-num font-bold">{apyPercent.toFixed(2)}% APY</span> paid daily in {rewardSymbol}
            </p>
          </div>

          <img
            src={heroLogoUrl}
            alt={title}
            referrerPolicy="no-referrer"
            className="w-20 h-20 sm:w-24 sm:h-24 object-contain shrink-0 select-none drop-shadow-[0_12px_24px_rgba(0,0,0,0.4)]"
          />
        </div>
      </div>

      {/* Bottom Rounded Sheet in App Background (#131722) */}
      <div className="relative z-20 flex-1 -mt-6 rounded-t-[34px] bg-[#131722] border-t border-white/[0.08] px-5 sm:px-6 pt-7 pb-10 shadow-[0_-16px_40px_rgba(0,0,0,0.65)]">
        <div className="max-w-xl w-full mx-auto space-y-5">
          {/* Active Staked & Available Balance Summary Row */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[#1C2230] border border-white/[0.07] p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Staked Balance</span>
                <Lock className="w-3.5 h-3.5 text-amber-400" />
              </div>
              <div className="flex items-center gap-2 pt-0.5">
                <img
                  src={tokenIconUrl}
                  alt={symbol}
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 rounded-full object-cover shrink-0"
                />
                <p className="font-mono-num text-base sm:text-lg font-bold text-white truncate">
                  {stakedBalance.toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 4,
                  })}{' '}
                  <span className="text-xs font-semibold text-slate-400">{symbol}</span>
                </p>
              </div>
              <p className="text-[11px] text-amber-300/90 font-medium">
                Unlocks when Airdrop ends
              </p>
            </div>

            <div className="rounded-2xl bg-[#1C2230] border border-white/[0.07] p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Available in Wallet</span>
                <Wallet className="w-3.5 h-3.5 text-[#38BDF8]" />
              </div>
              <div className="flex items-center gap-2 pt-0.5">
                <img
                  src={tokenIconUrl}
                  alt={symbol}
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 rounded-full object-cover shrink-0"
                />
                <p className="font-mono-num text-base sm:text-lg font-bold text-white truncate">
                  {availableBalance.toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 4,
                  })}{' '}
                  <span className="text-xs font-semibold text-slate-400">{symbol}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={onOpenDeposit}
                className="text-[11px] font-semibold text-[#38BDF8] hover:underline text-left"
              >
                + Deposit {symbol}
              </button>
            </div>
          </div>

          {/* Stake Amount Input Box */}
          <div className="rounded-2xl bg-[#1C2230] border border-white/[0.08] p-4 space-y-3.5">
            <div className="flex items-center justify-between">
              <label
                htmlFor={`stake-amount-${symbol}`}
                className="text-xs font-semibold uppercase tracking-wider text-slate-400"
              >
                Amount to Stake
              </label>
              <span className="text-xs text-slate-400">
                Max:{' '}
                <span className="font-mono-num font-semibold text-white">
                  {availableBalance.toLocaleString('en-US', {
                    maximumFractionDigits: 6,
                  })}{' '}
                  {symbol}
                </span>
              </span>
            </div>

            <div className="flex items-center gap-3 rounded-xl bg-[#131722] border border-white/[0.08] focus-within:border-[#2AABEE] px-3.5 py-3 transition-colors">
              <img
                src={tokenIconUrl}
                alt={symbol}
                referrerPolicy="no-referrer"
                className="w-7 h-7 rounded-full object-cover shrink-0"
              />
              <input
                id={`stake-amount-${symbol}`}
                type="number"
                inputMode="decimal"
                min="0"
                step="any"
                placeholder="0.00"
                value={amountInput}
                onChange={(e) => {
                  setFeedback(null);
                  setAmountInput(e.target.value);
                }}
                className="w-full bg-transparent font-mono-num text-lg font-bold text-white placeholder:text-slate-600 focus:outline-none"
              />
              <span className="text-xs font-bold text-slate-300 shrink-0">
                {symbol}
              </span>
            </div>

            {/* Quick Percentage Selector */}
            <div className="grid grid-cols-4 gap-2">
              {[
                { label: '25%', ratio: 0.25 },
                { label: '50%', ratio: 0.5 },
                { label: '75%', ratio: 0.75 },
                { label: 'MAX', ratio: 1 },
              ].map((btn) => (
                <button
                  key={btn.label}
                  type="button"
                  onClick={() => handleSelectPercentage(btn.ratio)}
                  className="py-1.5 rounded-xl bg-[#131722] hover:bg-white/[0.06] border border-white/[0.07] font-mono-num text-xs font-semibold text-[#38BDF8] transition-colors active:scale-95"
                >
                  {btn.label}
                </button>
              ))}
            </div>
          </div>

          {/* Estimated Yield Breakdown */}
          <div className="rounded-2xl bg-[#1C2230] border border-white/[0.07] p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-400" />
                <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
                  Estimated Yield ({apyPercent.toFixed(2)}% APY)
                </span>
              </div>
              <span className="font-mono-num text-[11px] text-slate-400">
                Based on {effectivePreviewBase.toLocaleString('en-US', { maximumFractionDigits: 2 })} {symbol}
              </span>
            </div>

            <div className="grid grid-cols-3 gap-2.5 pt-1">
              <div className="rounded-xl bg-[#131722] p-3 text-center">
                <p className="text-[11px] text-slate-400">Daily</p>
                <p className="font-mono-num text-xs sm:text-sm font-bold text-emerald-400 mt-0.5">
                  +{estimatedDailyYield.toFixed(4)}
                </p>
                <p className="text-[10px] text-slate-500">{rewardSymbol}</p>
              </div>
              <div className="rounded-xl bg-[#131722] p-3 text-center">
                <p className="text-[11px] text-slate-400">Monthly</p>
                <p className="font-mono-num text-xs sm:text-sm font-bold text-emerald-400 mt-0.5">
                  +{estimatedMonthlyYield.toFixed(2)}
                </p>
                <p className="text-[10px] text-slate-500">{rewardSymbol}</p>
              </div>
              <div className="rounded-xl bg-[#131722] p-3 text-center">
                <p className="text-[11px] text-slate-400">Yearly</p>
                <p className="font-mono-num text-xs sm:text-sm font-bold text-emerald-400 mt-0.5">
                  +{estimatedYearlyYield.toFixed(2)}
                </p>
                <p className="text-[10px] text-slate-500">{rewardSymbol}</p>
              </div>
            </div>
          </div>

          {/* Lock & Redemption Terms Notice */}
          <div className="space-y-2.5 px-1">
            <div className="flex items-start gap-3">
              <Lock className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              <p className="text-xs text-slate-300 leading-relaxed">
                <span className="font-semibold text-white">
                  Unlocked at the End of the Airdrop:
                </span>{' '}
                Staked {symbol} and accumulated {rewardSymbol} rewards remain locked during the campaign and are automatically unlocked when the Airdrop concludes.
              </p>
            </div>
            <div className="flex items-start gap-3">
              <ShieldCheck className="w-4 h-4 text-[#38BDF8] shrink-0 mt-0.5" />
              <p className="text-xs text-slate-300 leading-relaxed">
                <span className="font-semibold text-white">
                  Zero Staking Fees:
                </span>{' '}
                100% of your staked {symbol} goes directly into the yield pool with daily reward accrual.
              </p>
            </div>
          </div>

          {feedback && (
            <motion.div
              initial={{ opacity: 0, y: 6 }}
              animate={{ opacity: 1, y: 0 }}
              className={`rounded-2xl px-4 py-3 text-xs font-medium flex items-center gap-2.5 ${
                feedback.kind === 'success'
                  ? 'bg-emerald-500/15 border border-emerald-500/30 text-emerald-300'
                  : 'bg-amber-500/15 border border-amber-500/30 text-amber-300'
              }`}
            >
              {feedback.kind === 'success' && (
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-400" />
              )}
              <span>{feedback.text}</span>
            </motion.div>
          )}

          {/* Primary Action Button */}
          <div className="pt-1">
            {availableBalance <= 0 && validAmount <= 0 ? (
              <button
                type="button"
                onClick={onOpenDeposit}
                className="w-full h-13 rounded-2xl bg-gradient-to-r from-[#2AABEE] to-[#0284C7] hover:brightness-110 text-white text-sm sm:text-base font-semibold shadow-[0_10px_26px_rgba(42,171,238,0.32)] transition-all active:scale-[0.99]"
              >
                Deposit {symbol} to Start Earning
              </button>
            ) : (
              <button
                type="button"
                onClick={handleConfirmStake}
                className="w-full h-13 rounded-2xl bg-gradient-to-r from-[#2AABEE] to-[#0284C7] hover:brightness-110 text-white text-sm sm:text-base font-semibold shadow-[0_10px_26px_rgba(42,171,238,0.32)] transition-all active:scale-[0.99]"
              >
                Confirm & Stake {symbol}
              </button>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
