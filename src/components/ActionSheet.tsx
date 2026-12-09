import React, { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowDownLeft,
  ArrowUpRight,
  CheckCircle2,
  ClipboardPaste,
  Loader2,
  Wallet,
  X,
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { CryptoAsset, WalletAction } from '../types/wallet';
import { CryptoIcon } from './CryptoIcons';
import { executeTonConnectDeposit } from '../utils/tonConnect';

const COMING_SOON_LOGO_URL = '/images/modal-coming-soon.webp';

const PLAY_STORE_LOGO_URL = '/images/modal-play-store.webp';

const UNLOCK_WITHDRAW_LOGO_URL = '/images/modal-unlock-withdraw.webp';

export const REQUIRED_REFERRALS_FOR_BUILD_WITHDRAW = 3;

export type SheetState =
  | { kind: 'closed' }
  | { kind: 'action'; action: WalletAction; preselectedAssetId?: string }
  | { kind: 'asset'; asset: CryptoAsset }
  | { kind: 'coming_soon'; label?: string }
  | { kind: 'play_store' };

interface ActionSheetProps {
  sheet: SheetState;
  assets?: CryptoAsset[];
  referralsCount?: number;
  isCloudSynced?: boolean;
  isTonWalletConnected?: boolean;
  tonRawAddress?: string;
  tonShortAddress?: string;
  onConnectTonWallet?: () => Promise<void> | void;
  onConnectCloud?: () => void;
  onOpenReferrals?: () => void;
  onClose: () => void;
  onExecuteSwap?: (fromId: string, toId: string, amount: number) => void;
  onExecuteDeposit?: (assetId: string, amount: number) => void;
  onExecuteWithdraw?: (assetId: string, amount: number, address: string) => void;
  onExecuteTransfer?: (assetId: string, amount: number, recipient: string) => void;
}

const ACTION_LABELS: Record<WalletAction, string> = {
  swap: 'Swap',
  withdraw: 'Withdraw',
  deposit: 'Deposit',
  transfer: 'Transfer',
};

const QUICK_AMOUNTS = [1, 5, 10, 50, 100];
const WITHDRAW_PERCENT_PRESETS = [25, 50, 75, 100] as const;

export const ActionSheet: React.FC<ActionSheetProps> = ({
  sheet,
  assets = [],
  referralsCount = 0,
  isTonWalletConnected = false,
  tonRawAddress = '',
  tonShortAddress = '',
  onConnectTonWallet,
  onOpenReferrals,
  onClose,
  onExecuteDeposit,
  onExecuteWithdraw,
}) => {
  const isOpen = sheet.kind !== 'closed';
  const isPlayStore = sheet.kind === 'play_store';

  const isAssetSheet = sheet.kind === 'asset';
  const isDirectDeposit =
    sheet.kind === 'action' && sheet.action === 'deposit';
  const isDirectWithdraw =
    sheet.kind === 'action' && sheet.action === 'withdraw';
  const isDepositOrWithdrawSheet =
    isAssetSheet || isDirectDeposit || isDirectWithdraw;

  const [flowMode, setFlowMode] = useState<'withdraw' | 'deposit'>('withdraw');
  const [selectedAssetId, setSelectedAssetId] = useState<string>('gram');
  const [amountInput, setAmountInput] = useState<string>('');
  const [withdrawAddressInput, setWithdrawAddressInput] = useState<string>('');
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [depositSuccess, setDepositSuccess] = useState<{
    amount: number;
    symbol: string;
  } | null>(null);
  const [withdrawSuccess, setWithdrawSuccess] = useState<{
    amount: number;
    symbol: string;
    address: string;
  } | null>(null);
  const [showUnlockBuildWithdrawSheet, setShowUnlockBuildWithdrawSheet] =
    useState<boolean>(false);

  useEffect(() => {
    if (sheet.kind === 'asset') {
      setFlowMode('withdraw');
      setSelectedAssetId(sheet.asset.id);
      setAmountInput('');
      setWithdrawAddressInput('');
      setIsSubmitting(false);
      setErrorMessage(null);
      setDepositSuccess(null);
      setWithdrawSuccess(null);
      setShowUnlockBuildWithdrawSheet(false);
    } else if (sheet.kind === 'action' && sheet.action === 'deposit') {
      setFlowMode('deposit');
      setSelectedAssetId(sheet.preselectedAssetId || 'gram');
      setAmountInput('10');
      setWithdrawAddressInput('');
      setIsSubmitting(false);
      setErrorMessage(null);
      setDepositSuccess(null);
      setWithdrawSuccess(null);
      setShowUnlockBuildWithdrawSheet(false);
    } else if (sheet.kind === 'action' && sheet.action === 'withdraw') {
      setFlowMode('withdraw');
      const firstWithBalance =
        assets.find((a) => a.balance > 0)?.id ||
        sheet.preselectedAssetId ||
        'build';
      setSelectedAssetId(sheet.preselectedAssetId || firstWithBalance);
      setAmountInput('');
      setWithdrawAddressInput('');
      setIsSubmitting(false);
      setErrorMessage(null);
      setDepositSuccess(null);
      setWithdrawSuccess(null);
      setShowUnlockBuildWithdrawSheet(false);
    } else if (sheet.kind === 'closed') {
      setShowUnlockBuildWithdrawSheet(false);
    }
  }, [sheet]);

  const selectedAsset =
    assets.find((a) => a.id === selectedAssetId) ||
    (sheet.kind === 'asset' ? sheet.asset : undefined) ||
    assets.find((a) => a.id === 'gram') ||
    assets[0];

  const gramAsset = assets.find((a) => a.id === 'gram');
  const gramPriceUsd = gramAsset?.priceUsd ?? 0;

  const handleSwitchMode = (nextMode: 'withdraw' | 'deposit') => {
    setFlowMode(nextMode);
    setErrorMessage(null);
    setDepositSuccess(null);
    setWithdrawSuccess(null);
    setShowUnlockBuildWithdrawSheet(false);
    if (nextMode === 'deposit' && !amountInput) {
      setAmountInput('10');
    } else if (nextMode === 'withdraw') {
      setAmountInput('');
      setWithdrawAddressInput('');
    }
  };

  const handlePasteWalletAddress = async () => {
    try {
      if (navigator.clipboard?.readText) {
        const text = await navigator.clipboard.readText();
        if (text && text.trim()) {
          setWithdrawAddressInput(text.trim());
          setErrorMessage(null);
        }
      }
    } catch {
      // Clipboard read permission denied or unavailable; user can paste directly into input
    }
  };

  const handleConfirmDeposit = async () => {
    if (!selectedAsset) return;
    if (!isTonWalletConnected || !tonRawAddress) {
      await onConnectTonWallet?.();
      return;
    }

    const numericAmount = Number(amountInput);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setErrorMessage('Please enter a valid deposit amount greater than 0.');
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      const completed = await executeTonConnectDeposit({
        asset: selectedAsset,
        amount: numericAmount,
        senderRawAddress: tonRawAddress,
        gramPriceUsd,
      });

      if (!completed) {
        return;
      }

      onExecuteDeposit?.(selectedAsset.id, numericAmount);
      setDepositSuccess({
        amount: numericAmount,
        symbol: selectedAsset.symbol,
      });
    } catch {
      // Silently ignore TON wallet cancellation or insufficient balance rejection
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleConfirmWithdraw = () => {
    if (!selectedAsset) return;

    const cleanAddress = withdrawAddressInput.trim();
    if (!cleanAddress || cleanAddress.length < 10) {
      setErrorMessage(
        'Please enter a valid destination TON wallet address (e.g. UQ... or EQ...).'
      );
      return;
    }

    const numericAmount = Number(amountInput);
    if (!Number.isFinite(numericAmount) || numericAmount <= 0) {
      setErrorMessage('Please enter a withdrawal amount greater than 0.');
      return;
    }

    // For BUILD (Airdrop token), require 3 friend referrals before unlocking withdrawal
    if (
      selectedAsset.id === 'build' &&
      referralsCount < REQUIRED_REFERRALS_FOR_BUILD_WITHDRAW
    ) {
      setErrorMessage(null);
      setShowUnlockBuildWithdrawSheet(true);
      return;
    }

    if (numericAmount > selectedAsset.balance) {
      setErrorMessage(
        `Insufficient ${selectedAsset.symbol} balance. Available: ${selectedAsset.balance.toLocaleString('en-US', { maximumFractionDigits: 4 })} ${selectedAsset.symbol}.`
      );
      return;
    }

    setIsSubmitting(true);
    setErrorMessage(null);

    try {
      onExecuteWithdraw?.(selectedAsset.id, numericAmount, cleanAddress);
      setWithdrawSuccess({
        amount: numericAmount,
        symbol: selectedAsset.symbol,
        address: cleanAddress,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  let featureTitle = 'Feature';
  if (sheet.kind === 'action') {
    featureTitle = ACTION_LABELS[sheet.action];
  } else if (sheet.kind === 'asset') {
    featureTitle = `${sheet.asset.nameEn} (${sheet.asset.symbol})`;
  } else if (sheet.kind === 'coming_soon' && sheet.label) {
    featureTitle = sheet.label;
  } else if (isPlayStore) {
    featureTitle = 'Google Play Store';
  }

  return (
    <AnimatePresence>
      {isOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end justify-center"
          role="dialog"
          aria-modal="true"
          aria-label={
            isDepositOrWithdrawSheet
              ? flowMode === 'withdraw'
                ? 'Withdraw Coins to TON Wallet'
                : 'Deposit via TON Connect'
              : isPlayStore
              ? 'Launching Soon on Google Play'
              : 'Coming Soon'
          }
        >
          {/* Backdrop */}
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.22 }}
            onClick={onClose}
            className="fixed inset-0 bg-black/70 backdrop-blur-sm"
          />

          {isDepositOrWithdrawSheet ? (
            /* Unified Withdraw & Deposit Sheet (Opens on Coin Click, Withdraw Button, or Deposit Button) */
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="relative z-10 w-full max-w-lg overflow-hidden bg-[#171C28] border-t border-[#7DD3FC]/35 rounded-t-[32px] px-6 pt-3.5 pb-7 shadow-[0_-18px_48px_rgba(0,0,0,0.75)] flex flex-col justify-between"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[52%] bg-gradient-to-b from-[#2AABEE]/90 via-[#1C96D9]/50 via-45% to-transparent"
              />

              {/* Drag Handle & Close Button */}
              <div className="relative z-10 flex items-center justify-center mb-3">
                <div className="w-11 h-1.5 bg-white/45 rounded-full" />
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  className="absolute right-0 top-0 w-8 h-8 rounded-xl bg-black/25 hover:bg-black/40 backdrop-blur-md border border-white/20 flex items-center justify-center text-white/90 hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Segmented Mode Switcher: Withdraw | Deposit */}
              <div className="relative z-10 mb-3.5 grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-[#111520]/85 border border-white/15 backdrop-blur-md">
                <button
                  type="button"
                  onClick={() => handleSwitchMode('withdraw')}
                  className={`h-10 rounded-xl font-display text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                    flowMode === 'withdraw'
                      ? 'bg-gradient-to-r from-[#2AABEE] to-[#0284C7] text-white shadow-[0_6px_16px_rgba(42,171,238,0.35)]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <ArrowUpRight className="w-4 h-4" />
                  <span>Withdraw</span>
                </button>
                <button
                  type="button"
                  onClick={() => handleSwitchMode('deposit')}
                  className={`h-10 rounded-xl font-display text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all ${
                    flowMode === 'deposit'
                      ? 'bg-gradient-to-r from-[#2AABEE] to-[#0284C7] text-white shadow-[0_6px_16px_rgba(42,171,238,0.35)]'
                      : 'text-slate-300 hover:text-white'
                  }`}
                >
                  <ArrowDownLeft className="w-4 h-4" />
                  <span>Deposit</span>
                </button>
              </div>

              {flowMode === 'deposit' ? (
                /* DEPOSIT VIEW */
                !isTonWalletConnected ? (
                  <div className="relative z-10 py-5 flex flex-col items-center text-center space-y-4">
                    <div className="w-16 h-16 rounded-2xl bg-[#2AABEE]/20 border border-[#7DD3FC]/40 flex items-center justify-center text-white shadow-[0_8px_24px_rgba(42,171,238,0.3)]">
                      <Wallet className="w-8 h-8" />
                    </div>

                    <div className="space-y-1.5 max-w-sm">
                      <h3 className="text-xl font-bold text-white">
                        Connect TON Wallet to Deposit {selectedAsset?.symbol}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-200/90 leading-relaxed">
                        Connect your external TON wallet via TON Connect to
                        deposit {selectedAsset?.nameEn} ({selectedAsset?.symbol}
                        ). Once confirmed, tokens are credited automatically to
                        your balance.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => void onConnectTonWallet?.()}
                      className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#2AABEE] to-[#0284C7] hover:brightness-110 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-[0_8px_22px_rgba(42,171,238,0.35)] transition-all active:scale-[0.98]"
                    >
                      <Wallet className="w-4 h-4" />
                      <span>Connect Wallet via TON Connect</span>
                    </button>
                  </div>
                ) : depositSuccess ? (
                  <div className="relative z-10 py-6 flex flex-col items-center text-center space-y-4">
                    <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shadow-[0_8px_24px_rgba(16,185,129,0.28)]">
                      <CheckCircle2 className="w-8 h-8" />
                    </div>

                    <div className="space-y-1">
                      <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[11px] font-semibold text-emerald-300">
                        TON Connect Transfer Confirmed
                      </span>
                      <h3 className="text-2xl font-bold text-white pt-1 font-mono-num">
                        +{depositSuccess.amount.toLocaleString('en-US')}{' '}
                        {depositSuccess.symbol}
                      </h3>
                      <p className="text-xs sm:text-sm text-slate-300 max-w-xs">
                        Your deposit has been sent via TON Connect and credited
                        directly to your BUILD Wallet balance.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={onClose}
                      className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#2AABEE] to-[#0284C7] text-white text-sm font-semibold shadow-[0_8px_22px_rgba(42,171,238,0.3)] hover:brightness-110 transition-all active:scale-[0.98]"
                    >
                      Done
                    </button>
                  </div>
                ) : (
                  <div className="relative z-10 space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        {selectedAsset && (
                          <CryptoIcon
                            symbol={selectedAsset.symbol}
                            iconUrl={selectedAsset.iconUrl}
                            className="w-9 h-9"
                          />
                        )}
                        <div>
                          <h3 className="text-base sm:text-lg font-bold text-white leading-tight">
                            Deposit {selectedAsset?.symbol}
                          </h3>
                          <p className="text-[11px] text-sky-100/85">
                            Instant transfer via TON Connect
                          </p>
                        </div>
                      </div>

                      <span className="px-2.5 py-1 rounded-xl bg-black/30 backdrop-blur-md border border-white/15 font-mono-num text-[11px] font-semibold text-emerald-300 flex items-center gap-1.5 shrink-0">
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                        {tonShortAddress}
                      </span>
                    </div>

                    {/* Select Token to Deposit */}
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-200">
                        Select Asset
                      </label>
                      <div className="grid grid-cols-5 gap-1.5">
                        {assets.map((asset) => {
                          const isSelected = asset.id === selectedAsset?.id;
                          return (
                            <button
                              key={asset.id}
                              type="button"
                              onClick={() => {
                                setSelectedAssetId(asset.id);
                                setErrorMessage(null);
                              }}
                              className={`py-2 px-1.5 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${
                                isSelected
                                  ? 'bg-[#2AABEE]/25 border-[#38BDF8] text-white shadow-[0_4px_12px_rgba(42,171,238,0.25)]'
                                  : 'bg-[#1C2230]/90 border-white/[0.08] text-slate-300 hover:border-white/20'
                              }`}
                            >
                              <CryptoIcon
                                symbol={asset.symbol}
                                iconUrl={asset.iconUrl}
                                className="w-6 h-6"
                              />
                              <span className="font-display text-[11px] font-semibold">
                                {asset.symbol}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    {/* Enter Deposit Amount */}
                    <div className="space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-200">
                          Amount to Deposit ({selectedAsset?.symbol})
                        </span>
                        {selectedAsset && selectedAsset.priceUsd > 0 && (
                          <span className="font-mono-num text-slate-400">
                            ≈ $
                            {(
                              (Number(amountInput) || 0) *
                              selectedAsset.priceUsd
                            ).toLocaleString('en-US', {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </span>
                        )}
                      </div>

                      <div className="relative">
                        <input
                          type="number"
                          inputMode="decimal"
                          min="0"
                          step="any"
                          value={amountInput}
                          onChange={(e) => {
                            setAmountInput(e.target.value);
                            setErrorMessage(null);
                          }}
                          placeholder="0.00"
                          className="w-full h-12 pl-4 pr-20 rounded-2xl bg-[#111520] border border-white/15 focus:border-[#38BDF8] focus:outline-none font-mono-num text-lg font-bold text-white placeholder:text-slate-600"
                        />
                        <span className="absolute right-3.5 top-1/2 -translate-y-1/2 font-display text-xs font-bold text-[#38BDF8]">
                          {selectedAsset?.symbol}
                        </span>
                      </div>

                      <div className="grid grid-cols-5 gap-1.5">
                        {QUICK_AMOUNTS.map((preset) => (
                          <button
                            key={preset}
                            type="button"
                            onClick={() => {
                              setAmountInput(String(preset));
                              setErrorMessage(null);
                            }}
                            className={`h-8 rounded-xl border font-mono-num text-xs font-semibold transition-all active:scale-95 ${
                              Number(amountInput) === preset
                                ? 'bg-[#2AABEE]/20 border-[#38BDF8]/60 text-[#38BDF8]'
                                : 'bg-[#1C2230] border-white/[0.07] text-slate-300 hover:text-white'
                            }`}
                          >
                            +{preset}
                          </button>
                        ))}
                      </div>
                    </div>

                    {errorMessage && (
                      <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 px-3.5 py-2.5 flex items-start gap-2 text-xs text-rose-200">
                        <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                        <span>{errorMessage}</span>
                      </div>
                    )}

                    <button
                      type="button"
                      disabled={isSubmitting}
                      onClick={() => void handleConfirmDeposit()}
                      className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#2AABEE] to-[#0284C7] hover:brightness-110 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-[0_8px_22px_rgba(42,171,238,0.3)] transition-all active:scale-[0.98]"
                    >
                      {isSubmitting ? (
                        <>
                          <Loader2 className="w-4 h-4 animate-spin" />
                          <span>Confirming in TON Wallet...</span>
                        </>
                      ) : (
                        <>
                          <ArrowDownLeft className="w-4 h-4" />
                          <span>
                            Deposit {Number(amountInput) > 0 ? amountInput : ''}{' '}
                            {selectedAsset?.symbol}
                          </span>
                        </>
                      )}
                    </button>
                  </div>
                )
              ) : withdrawSuccess ? (
                /* WITHDRAW SUCCESS VIEW */
                <div className="relative z-10 py-6 flex flex-col items-center text-center space-y-4">
                  <div className="w-16 h-16 rounded-2xl bg-emerald-500/20 border border-emerald-400/40 flex items-center justify-center text-emerald-300 shadow-[0_8px_24px_rgba(16,185,129,0.28)]">
                    <CheckCircle2 className="w-8 h-8" />
                  </div>

                  <div className="space-y-1.5 max-w-sm">
                    <span className="px-3 py-1 rounded-full bg-emerald-500/15 border border-emerald-400/30 text-[11px] font-semibold text-emerald-300">
                      Withdrawal Request Submitted
                    </span>
                    <h3 className="text-2xl font-bold text-white pt-1 font-mono-num">
                      -{withdrawSuccess.amount.toLocaleString('en-US', {
                        maximumFractionDigits: 4,
                      })}{' '}
                      {withdrawSuccess.symbol}
                    </h3>
                    <p className="text-xs text-slate-300 leading-relaxed">
                      Destination TON Wallet:
                    </p>
                    <p className="font-mono-num text-[11px] text-[#38BDF8] bg-[#111520] border border-white/10 rounded-xl px-3 py-2 break-all">
                      {withdrawSuccess.address}
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={onClose}
                    className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#2AABEE] to-[#0284C7] text-white text-sm font-semibold shadow-[0_8px_22px_rgba(42,171,238,0.3)] hover:brightness-110 transition-all active:scale-[0.98]"
                  >
                    Done
                  </button>
                </div>
              ) : (
                /* WITHDRAW FORM VIEW (Empty Wallet Address Input Entered by User) */
                <div className="relative z-10 space-y-4">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2.5">
                      {selectedAsset && (
                        <CryptoIcon
                          symbol={selectedAsset.symbol}
                          iconUrl={selectedAsset.iconUrl}
                          className="w-9 h-9"
                        />
                      )}
                      <div>
                        <h3 className="text-base sm:text-lg font-bold text-white leading-tight">
                          Withdraw {selectedAsset?.symbol}
                        </h3>
                        <p className="text-[11px] text-sky-100/85">
                          Send to external TON network wallet
                        </p>
                      </div>
                    </div>

                    <div className="text-right">
                      <p className="text-[10px] text-sky-100/80">Available</p>
                      <p className="font-mono-num text-xs font-bold text-white">
                        {(selectedAsset?.balance ?? 0).toLocaleString('en-US', {
                          maximumFractionDigits: 4,
                        })}{' '}
                        {selectedAsset?.symbol}
                      </p>
                    </div>
                  </div>

                  {/* Select Token to Withdraw */}
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-200">
                      Select Asset
                    </label>
                    <div className="grid grid-cols-5 gap-1.5">
                      {assets.map((asset) => {
                        const isSelected = asset.id === selectedAsset?.id;
                        return (
                          <button
                            key={asset.id}
                            type="button"
                            onClick={() => {
                              setSelectedAssetId(asset.id);
                              setErrorMessage(null);
                            }}
                            className={`py-2 px-1.5 rounded-xl border flex flex-col items-center justify-center gap-1 transition-all active:scale-95 ${
                              isSelected
                                ? 'bg-[#2AABEE]/25 border-[#38BDF8] text-white shadow-[0_4px_12px_rgba(42,171,238,0.25)]'
                                : 'bg-[#1C2230]/90 border-white/[0.08] text-slate-300 hover:border-white/20'
                            }`}
                          >
                            <CryptoIcon
                              symbol={asset.symbol}
                              iconUrl={asset.iconUrl}
                              className="w-6 h-6"
                            />
                            <span className="font-display text-[11px] font-semibold">
                              {asset.symbol}
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  {/* Destination TON Wallet Address (Strictly Empty by Default for User Entry) */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-xs">
                      <label className="font-medium text-slate-200">
                        Destination TON Wallet Address
                      </label>
                      <span className="font-mono-num text-[11px] font-semibold text-[#38BDF8]">
                        TON Network (UQ / EQ)
                      </span>
                    </div>

                    <div className="relative">
                      <input
                        type="text"
                        autoComplete="off"
                        spellCheck={false}
                        value={withdrawAddressInput}
                        onChange={(e) => {
                          setWithdrawAddressInput(e.target.value);
                          setErrorMessage(null);
                        }}
                        placeholder="Paste or enter your TON wallet address..."
                        className="w-full h-12 pl-3.5 pr-20 rounded-2xl bg-[#111520] border border-white/15 focus:border-[#38BDF8] focus:outline-none font-mono-num text-xs sm:text-sm text-white placeholder:text-slate-500"
                      />
                      {withdrawAddressInput ? (
                        <button
                          type="button"
                          onClick={() => {
                            setWithdrawAddressInput('');
                            setErrorMessage(null);
                          }}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg bg-white/[0.07] hover:bg-white/[0.14] text-[11px] font-semibold text-slate-300 hover:text-white transition-colors"
                        >
                          Clear
                        </button>
                      ) : (
                        <button
                          type="button"
                          onClick={() => void handlePasteWalletAddress()}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg bg-[#2AABEE]/15 hover:bg-[#2AABEE]/25 border border-[#38BDF8]/30 text-[11px] font-semibold text-[#38BDF8] flex items-center gap-1 transition-colors"
                        >
                          <ClipboardPaste className="w-3 h-3" />
                          <span>Paste</span>
                        </button>
                      )}
                    </div>
                  </div>

                  {/* Withdrawal Amount */}
                  <div className="space-y-2">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-medium text-slate-200">
                        Amount ({selectedAsset?.symbol})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setAmountInput(
                            String(selectedAsset?.balance ?? 0)
                          );
                          setErrorMessage(null);
                        }}
                        className="font-mono-num text-[11px] font-semibold text-[#38BDF8] hover:underline"
                      >
                        Max:{' '}
                        {(selectedAsset?.balance ?? 0).toLocaleString('en-US', {
                          maximumFractionDigits: 4,
                        })}{' '}
                        {selectedAsset?.symbol}
                      </button>
                    </div>

                    <div className="relative">
                      <input
                        type="number"
                        inputMode="decimal"
                        min="0"
                        step="any"
                        value={amountInput}
                        onChange={(e) => {
                          setAmountInput(e.target.value);
                          setErrorMessage(null);
                        }}
                        placeholder="0.00"
                        className="w-full h-12 pl-4 pr-20 rounded-2xl bg-[#111520] border border-white/15 focus:border-[#38BDF8] focus:outline-none font-mono-num text-lg font-bold text-white placeholder:text-slate-600"
                      />
                      <span className="absolute right-3.5 top-1/2 -translate-y-1/2 font-display text-xs font-bold text-[#38BDF8]">
                        {selectedAsset?.symbol}
                      </span>
                    </div>

                    <div className="grid grid-cols-4 gap-1.5">
                      {WITHDRAW_PERCENT_PRESETS.map((pct) => (
                        <button
                          key={pct}
                          type="button"
                          onClick={() => {
                            const bal = selectedAsset?.balance ?? 0;
                            const val =
                              pct === 100
                                ? bal
                                : Number(((bal * pct) / 100).toFixed(4));
                            setAmountInput(val > 0 ? String(val) : '0');
                            setErrorMessage(null);
                          }}
                          className="h-8 rounded-xl border border-white/[0.07] bg-[#1C2230] hover:border-[#38BDF8]/50 font-mono-num text-xs font-semibold text-slate-300 hover:text-white transition-all active:scale-95"
                        >
                          {pct === 100 ? 'MAX' : `${pct}%`}
                        </button>
                      ))}
                    </div>
                  </div>

                  {errorMessage && (
                    <div className="rounded-xl bg-rose-500/15 border border-rose-500/30 px-3.5 py-2.5 flex items-start gap-2 text-xs text-rose-200">
                      <AlertCircle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                      <span>{errorMessage}</span>
                    </div>
                  )}

                  <button
                    type="button"
                    disabled={isSubmitting}
                    onClick={handleConfirmWithdraw}
                    className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#2AABEE] to-[#0284C7] hover:brightness-110 disabled:opacity-60 text-white text-sm font-semibold flex items-center justify-center gap-2 shadow-[0_8px_22px_rgba(42,171,238,0.3)] transition-all active:scale-[0.98]"
                  >
                    <ArrowUpRight className="w-4 h-4" />
                    <span>
                      Withdraw {Number(amountInput) > 0 ? amountInput : ''}{' '}
                      {selectedAsset?.symbol}
                    </span>
                  </button>
                </div>
              )}
            </motion.div>
          ) : (
            /* Half-screen (50vh) bottom-to-top sheet for Coming Soon / Play Store */
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ type: 'spring', damping: 28, stiffness: 300 }}
              onClick={(e) => e.stopPropagation()}
              className="relative z-10 w-full max-w-lg h-[50vh] min-h-[340px] max-h-[450px] overflow-hidden bg-[#171C28] border-t border-[#7DD3FC]/35 rounded-t-[32px] px-6 pt-3.5 pb-7 shadow-[0_-18px_48px_rgba(0,0,0,0.75)] flex flex-col justify-between"
            >
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[62%] bg-gradient-to-b from-[#2AABEE] via-[#1C96D9]/75 via-45% to-transparent"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-x-0 top-0 h-[42%] bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.22),transparent_70%)]"
              />

              {/* Top Drag Handle & Close Button */}
              <div className="relative z-10 flex items-center justify-center">
                <div className="w-11 h-1.5 bg-white/45 rounded-full" />
                <button
                  type="button"
                  onClick={onClose}
                  aria-label="Close"
                  className="absolute right-0 top-0 w-8 h-8 rounded-xl bg-black/20 hover:bg-black/35 backdrop-blur-md border border-white/20 flex items-center justify-center text-white/90 hover:text-white transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Center Content */}
              <div className="relative z-10 flex flex-col items-center justify-center text-center my-auto px-2">
                <div className="relative flex items-center justify-center mb-3">
                  <div className="absolute w-32 h-32 rounded-full bg-white/15 blur-2xl pointer-events-none" />
                  <img
                    src={
                      isPlayStore ? PLAY_STORE_LOGO_URL : COMING_SOON_LOGO_URL
                    }
                    alt={isPlayStore ? 'Google Play Release' : 'Coming Soon'}
                    className="relative w-28 h-28 sm:w-32 sm:h-32 object-contain select-none drop-shadow-[0_12px_26px_rgba(0,0,0,0.42)]"
                  />
                </div>

                <span className="px-3 py-1 rounded-full bg-[#171C28]/65 backdrop-blur-md border border-[#38BDF8]/35 text-[11px] font-semibold uppercase tracking-wider text-[#7DD3FC] mb-2 shadow-sm">
                  {featureTitle}
                </span>

                <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)]">
                  {isPlayStore
                    ? 'Launching Soon on Google Play'
                    : 'Coming Soon'}
                </h3>

                <p className="text-xs sm:text-sm text-slate-300/90 mt-1.5 max-w-sm leading-relaxed">
                  {isPlayStore
                    ? 'The official BUILD Wallet application will be available soon on the Google Play Store. Enjoy fast, secure, and seamless crypto management on Android.'
                    : 'This feature is currently under development and will be unlocked soon in BUILD Wallet.'}
                </p>
              </div>

              {/* Bottom Dismiss Button */}
              <button
                type="button"
                onClick={onClose}
                className="relative z-10 w-full h-12 rounded-2xl bg-gradient-to-r from-[#2AABEE] to-[#0284C7] text-white text-sm font-semibold shadow-[0_8px_22px_rgba(42,171,238,0.3)] hover:brightness-110 transition-all active:scale-[0.98]"
              >
                {isPlayStore ? 'Stay Tuned' : 'Got It'}
              </button>
            </motion.div>
          )}

          {/* Bottom-to-Top Sheet: Invite 3 Friends to Unlock BUILD Airdrop Withdrawal */}
          <AnimatePresence>
            {showUnlockBuildWithdrawSheet && (
              <div className="fixed inset-0 z-50 flex items-end justify-center">
                <motion.div
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.2 }}
                  onClick={() => setShowUnlockBuildWithdrawSheet(false)}
                  className="fixed inset-0 bg-black/75 backdrop-blur-sm"
                />

                <motion.div
                  initial={{ y: '100%' }}
                  animate={{ y: 0 }}
                  exit={{ y: '100%' }}
                  transition={{ type: 'spring', damping: 28, stiffness: 300 }}
                  onClick={(e) => e.stopPropagation()}
                  className="relative z-10 w-full max-w-lg overflow-hidden bg-[#171C28] border-t border-[#7DD3FC]/35 rounded-t-[32px] px-6 pt-3.5 pb-7 shadow-[0_-20px_52px_rgba(0,0,0,0.85)] flex flex-col justify-between"
                >
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[58%] bg-gradient-to-b from-[#2AABEE] via-[#1C96D9]/75 via-45% to-transparent"
                  />
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute inset-x-0 top-0 h-[40%] bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.24),transparent_70%)]"
                  />

                  {/* Top Drag Handle & Close Button */}
                  <div className="relative z-10 flex items-center justify-center mb-2">
                    <div className="w-11 h-1.5 bg-white/45 rounded-full" />
                    <button
                      type="button"
                      onClick={() => setShowUnlockBuildWithdrawSheet(false)}
                      aria-label="Close"
                      className="absolute right-0 top-0 w-8 h-8 rounded-xl bg-black/25 hover:bg-black/40 backdrop-blur-md border border-white/20 flex items-center justify-center text-white/90 hover:text-white transition-colors"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  {/* Center Unlock Airdrop Withdrawal Content */}
                  <div className="relative z-10 flex flex-col items-center justify-center text-center py-3 px-1">
                    <div className="relative flex items-center justify-center mb-3">
                      <div className="absolute w-32 h-32 rounded-full bg-white/15 blur-2xl pointer-events-none" />
                      <img
                        src={UNLOCK_WITHDRAW_LOGO_URL}
                        alt="Unlock BUILD Airdrop Withdrawal"
                        referrerPolicy="no-referrer"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (
                            !target.src.endsWith(
                              '/images/task-invite-friends.webp'
                            )
                          ) {
                            target.src = '/images/task-invite-friends.webp';
                          }
                        }}
                        className="relative w-28 h-28 sm:w-32 sm:h-32 object-contain select-none drop-shadow-[0_12px_26px_rgba(0,0,0,0.45)]"
                      />
                    </div>

                    <div className="flex items-center gap-1.5 text-xs font-semibold text-sky-100/95 mb-1.5">
                      <span>Airdrop Withdrawal Locked</span>
                      <span aria-hidden="true">·</span>
                      <span className="font-mono-num text-emerald-300">
                        {Math.min(
                          referralsCount,
                          REQUIRED_REFERRALS_FOR_BUILD_WITHDRAW
                        )}
                        /{REQUIRED_REFERRALS_FOR_BUILD_WITHDRAW} Friends
                      </span>
                    </div>

                    <h3 className="text-xl sm:text-2xl font-bold tracking-tight text-white drop-shadow-[0_2px_6px_rgba(0,0,0,0.35)]">
                      Invite 3 Friends to Unlock Withdrawal
                    </h3>

                    <p className="text-xs sm:text-sm text-slate-200/90 mt-1.5 max-w-sm leading-relaxed">
                      To unlock{' '}
                      <span className="font-semibold text-white">
                        BUILD Airdrop
                      </span>{' '}
                      token withdrawals to your external TON wallet, you need to
                      refer at least{' '}
                      <span className="font-mono-num font-bold text-[#38BDF8]">
                        3 friends
                      </span>{' '}
                      to BUILD Wallet.
                    </p>

                    {/* Referral Progress Card */}
                    <div className="w-full max-w-sm mt-4 rounded-2xl bg-[#111520]/90 border border-white/12 p-3.5 space-y-2 text-left">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-medium text-slate-300">
                          Your Referral Progress
                        </span>
                        <span className="font-mono-num font-bold text-[#38BDF8]">
                          {Math.min(
                            referralsCount,
                            REQUIRED_REFERRALS_FOR_BUILD_WITHDRAW
                          )}{' '}
                          / {REQUIRED_REFERRALS_FOR_BUILD_WITHDRAW} Invited
                        </span>
                      </div>

                      <div className="w-full h-2 rounded-full bg-white/10 overflow-hidden">
                        <div
                          style={{
                            width: `${Math.min(
                              100,
                              (referralsCount /
                                REQUIRED_REFERRALS_FOR_BUILD_WITHDRAW) *
                                100
                            )}%`,
                          }}
                          className="h-full bg-gradient-to-r from-[#2AABEE] to-emerald-400 transition-all duration-300"
                        />
                      </div>

                      <p className="text-[11px] text-slate-400">
                        {Math.max(
                          0,
                          REQUIRED_REFERRALS_FOR_BUILD_WITHDRAW - referralsCount
                        )}{' '}
                        more{' '}
                        {REQUIRED_REFERRALS_FOR_BUILD_WITHDRAW -
                          referralsCount ===
                        1
                          ? 'friend'
                          : 'friends'}{' '}
                        needed to unlock instant BUILD withdrawals.
                      </p>
                    </div>
                  </div>

                  {/* Bottom CTA Buttons */}
                  <div className="relative z-10 space-y-2 pt-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowUnlockBuildWithdrawSheet(false);
                        onClose();
                        onOpenReferrals?.();
                      }}
                      className="w-full h-12 rounded-2xl bg-gradient-to-r from-[#2AABEE] to-[#0284C7] text-white text-sm font-semibold shadow-[0_8px_22px_rgba(42,171,238,0.35)] hover:brightness-110 transition-all active:scale-[0.98]"
                    >
                      Invite Friends to Unlock
                    </button>

                    <button
                      type="button"
                      onClick={() => setShowUnlockBuildWithdrawSheet(false)}
                      className="w-full h-10 rounded-2xl bg-[#111520] hover:bg-[#1C2230] border border-white/10 text-xs font-semibold text-slate-300 transition-all active:scale-[0.98]"
                    >
                      Back
                    </button>
                  </div>
                </motion.div>
              </div>
            )}
          </AnimatePresence>
        </div>
      )}
    </AnimatePresence>
  );
};
