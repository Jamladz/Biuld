import React, { useState, useEffect } from 'react';
import { X, Copy, Check, ArrowLeftRight } from 'lucide-react';
import { CryptoAsset, WalletAction } from '../types/wallet';
import { CryptoIcon } from './CryptoIcons';

export type SheetState =
  | { kind: 'closed' }
  | { kind: 'action'; action: WalletAction; preselectedAssetId?: string }
  | { kind: 'asset'; asset: CryptoAsset };

interface ActionSheetProps {
  sheet: SheetState;
  assets: CryptoAsset[];
  isCloudSynced: boolean;
  onConnectCloud: () => void;
  onClose: () => void;
  onExecuteSwap: (fromId: string, toId: string, amount: number) => void;
  onExecuteDeposit: (assetId: string, amount: number) => void;
  onExecuteWithdraw: (assetId: string, amount: number, address: string) => void;
  onExecuteTransfer: (assetId: string, amount: number, recipient: string) => void;
}

export const ActionSheet: React.FC<ActionSheetProps> = ({
  sheet,
  assets,
  isCloudSynced,
  onConnectCloud,
  onClose,
  onExecuteSwap,
  onExecuteDeposit,
  onExecuteWithdraw,
  onExecuteTransfer,
}) => {
  const [selectedAssetId, setSelectedAssetId] = useState<string>('usdt');
  const [toAssetId, setToAssetId] = useState<string>('not');
  const [amountInput, setAmountInput] = useState<string>('100');
  const [targetInput, setTargetInput] = useState<string>('');
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  useEffect(() => {
    setFeedback(null);
    setCopied(false);
    if (sheet.kind === 'action') {
      setSelectedAssetId(sheet.preselectedAssetId || 'usdt');
      setToAssetId(sheet.preselectedAssetId === 'not' ? 'usdt' : 'not');
      setAmountInput('50');
      setTargetInput('');
    }
  }, [sheet]);

  if (sheet.kind === 'closed') return null;

  const currentAsset = assets.find((a) => a.id === selectedAssetId) || assets[0];
  const destinationAsset = assets.find((a) => a.id === toAssetId) || assets[1] || assets[0];

  const handleCopy = async (text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      setCopied(false);
    }
  };

  const handleActionSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (sheet.kind !== 'action') return;
    const num = parseFloat(amountInput);
    if (isNaN(num) || num <= 0) {
      setFeedback('Please enter a valid amount greater than zero.');
      return;
    }

    if (sheet.action === 'deposit') {
      onExecuteDeposit(currentAsset.id, num);
      setFeedback(`Added ${num} ${currentAsset.symbol} to your balance.`);
      return;
    }

    if (num > currentAsset.balance) {
      setFeedback(`Insufficient ${currentAsset.symbol} balance.`);
      return;
    }

    if (sheet.action === 'swap') {
      if (currentAsset.id === destinationAsset.id) {
        setFeedback('Select a different target asset to swap.');
        return;
      }
      onExecuteSwap(currentAsset.id, destinationAsset.id, num);
      setFeedback(`Swapped ${num} ${currentAsset.symbol} to ${destinationAsset.symbol} successfully.`);
    } else if (sheet.action === 'withdraw') {
      if (!targetInput.trim()) {
        setFeedback('Please enter the destination wallet address.');
        return;
      }
      onExecuteWithdraw(currentAsset.id, num, targetInput.trim());
      setFeedback(`Withdrawal request for ${num} ${currentAsset.symbol} submitted.`);
    } else if (sheet.action === 'transfer') {
      if (!targetInput.trim()) {
        setFeedback('Please enter the recipient Telegram username (@username).');
        return;
      }
      onExecuteTransfer(currentAsset.id, num, targetInput.trim());
      setFeedback(`Transferred ${num} ${currentAsset.symbol} to ${targetInput.trim()}.`);
    }
  };

  const actionTitles: Record<WalletAction, string> = {
    swap: 'Swap Assets',
    withdraw: 'Withdraw Funds',
    deposit: 'Deposit Funds',
    transfer: 'Telegram Transfer',
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm"
      role="dialog"
      aria-modal="true"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-[#0B1018] border-t sm:border border-white/[0.1] rounded-t-3xl sm:rounded-3xl p-5 pb-7 max-h-[88vh] overflow-y-auto shadow-2xl"
      >
        {/* Drag handle for mobile */}
        <div className="w-10 h-1 bg-slate-700 rounded-full mx-auto mb-4 sm:hidden" />

        {/* Header */}
        <div className="flex items-center justify-between gap-3 pb-4 border-b border-white/[0.07]">
          <h3 className="text-base font-semibold text-white">
            {sheet.kind === 'action' && actionTitles[sheet.action]}
            {sheet.kind === 'asset' && `${sheet.asset.nameEn} (${sheet.asset.symbol})`}
          </h3>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="w-9 h-9 rounded-xl bg-[#121824] border border-white/[0.08] flex items-center justify-center text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Cloud Sync Status */}
        <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-[#121824]/80 border border-white/[0.06] px-3 py-2">
          <span className="text-xs text-slate-400">
            {isCloudSynced ? 'Synced with Firebase Cloud' : 'Cloud Backup (Firebase)'}
          </span>
          {!isCloudSynced ? (
            <button
              type="button"
              onClick={onConnectCloud}
              className="text-xs font-semibold text-[#38BDF8] hover:text-white transition-colors"
            >
              Connect
            </button>
          ) : (
            <span className="text-xs font-medium text-emerald-400">Connected</span>
          )}
        </div>

        {/* Body based on sheet kind */}
        {sheet.kind === 'action' && (
          <form onSubmit={handleActionSubmit} className="mt-4 space-y-4">
            <div className="space-y-1.5">
              <label className="text-xs text-slate-400">Asset</label>
              <select
                value={currentAsset.id}
                onChange={(e) => setSelectedAssetId(e.target.value)}
                className="w-full h-11 rounded-xl bg-[#121824] border border-white/[0.08] px-3 text-sm text-white focus:outline-none focus:border-[#0EA5E9]"
              >
                {assets.map((a) => (
                  <option key={a.id} value={a.id}>
                    {a.nameEn} ({a.symbol}) — Available: {a.balance.toLocaleString('en-US', { maximumFractionDigits: 4 })}
                  </option>
                ))}
              </select>
            </div>

            {sheet.action === 'swap' && (
              <div className="space-y-1.5">
                <label className="text-xs text-slate-400 flex items-center gap-1.5">
                  <ArrowLeftRight className="w-3.5 h-3.5 text-[#38BDF8]" />
                  Swap To
                </label>
                <select
                  value={destinationAsset.id}
                  onChange={(e) => setToAssetId(e.target.value)}
                  className="w-full h-11 rounded-xl bg-[#121824] border border-white/[0.08] px-3 text-sm text-white focus:outline-none focus:border-[#0EA5E9]"
                >
                  {assets.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.nameEn} ({a.symbol})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {sheet.action === 'deposit' && (
              <div className="rounded-2xl bg-[#121824] border border-white/[0.08] p-3.5 space-y-2">
                <div className="flex items-center justify-between text-xs text-slate-400">
                  <span>Deposit Address ({currentAsset.network})</span>
                  <button
                    type="button"
                    onClick={() => handleCopy(currentAsset.address)}
                    className="inline-flex items-center gap-1 text-[#38BDF8] hover:text-white transition-colors"
                  >
                    {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                    <span>{copied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
                <p className="font-mono-num text-xs text-slate-200 break-all">
                  {currentAsset.address}
                </p>
              </div>
            )}

            {(sheet.action === 'withdraw' || sheet.action === 'transfer') && (
              <div className="space-y-1.5">
                <label className="text-xs text-slate-400">
                  {sheet.action === 'withdraw' ? 'Destination Wallet Address' : 'Telegram Username (@username)'}
                </label>
                <input
                  type="text"
                  value={targetInput}
                  onChange={(e) => setTargetInput(e.target.value)}
                  placeholder={sheet.action === 'withdraw' ? 'UQBx...9f2a' : '@username'}
                  className="w-full h-11 rounded-xl bg-[#121824] border border-white/[0.08] px-3 text-sm text-white placeholder:text-slate-600 focus:outline-none focus:border-[#0EA5E9]"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Amount ({currentAsset.symbol})</span>
                <button
                  type="button"
                  onClick={() => setAmountInput(String(currentAsset.balance))}
                  className="text-[#38BDF8] hover:underline"
                >
                  Max
                </button>
              </div>
              <input
                type="number"
                step="any"
                min="0"
                value={amountInput}
                onChange={(e) => setAmountInput(e.target.value)}
                className="w-full h-11 rounded-xl bg-[#121824] border border-white/[0.08] px-3 font-mono-num text-sm text-white focus:outline-none focus:border-[#0EA5E9]"
              />
            </div>

            {sheet.action === 'swap' && !isNaN(parseFloat(amountInput)) && parseFloat(amountInput) > 0 && (
              <p className="text-xs text-slate-400 font-mono-num">
                ≈ {((parseFloat(amountInput) * currentAsset.priceUsd) / destinationAsset.priceUsd).toFixed(4)} {destinationAsset.symbol}
              </p>
            )}

            {feedback && (
              <p className="text-xs text-[#38BDF8] bg-[#0EA5E9]/10 border border-[#0EA5E9]/25 rounded-xl px-3 py-2">
                {feedback}
              </p>
            )}

            <button
              type="submit"
              className="w-full h-12 rounded-xl bg-gradient-to-r from-[#2AABEE] to-[#0284C7] text-white text-sm font-semibold hover:brightness-110 transition-all active:scale-[0.98]"
            >
              {sheet.action === 'deposit' ? 'Confirm Test Deposit' : `Confirm ${sheet.action.charAt(0).toUpperCase() + sheet.action.slice(1)}`}
            </button>
          </form>
        )}

        {sheet.kind === 'asset' && (
          <div className="mt-4 space-y-5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <CryptoIcon symbol={sheet.asset.symbol} iconUrl={sheet.asset.iconUrl} className="w-12 h-12" />
                <div>
                  <p className="text-sm font-semibold text-white">{sheet.asset.nameEn}</p>
                  <p className="text-xs text-slate-400">Network: {sheet.asset.network}</p>
                </div>
              </div>
              <div className="text-right">
                <p className="font-mono-num text-lg font-bold text-white">
                  {sheet.asset.balance.toLocaleString('en-US', { maximumFractionDigits: 4 })} {sheet.asset.symbol}
                </p>
                <p className="font-mono-num text-xs text-slate-400">
                  ${(sheet.asset.balance * sheet.asset.priceUsd).toLocaleString('en-US', {
                    minimumFractionDigits: 2,
                    maximumFractionDigits: 2,
                  })}
                </p>
              </div>
            </div>

            <div className="rounded-2xl bg-[#121824] border border-white/[0.08] p-3.5 space-y-1.5">
              <span className="text-xs text-slate-400">Receiving Address</span>
              <div className="flex items-center justify-between gap-2">
                <p className="font-mono-num text-xs text-slate-200 truncate">
                  {sheet.asset.address}
                </p>
                <button
                  type="button"
                  onClick={() => handleCopy(sheet.asset.address)}
                  className="text-xs text-[#38BDF8] shrink-0"
                >
                  {copied ? 'Copied' : 'Copy'}
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
