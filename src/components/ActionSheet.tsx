import React from 'react';
import { X } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { CryptoAsset, WalletAction } from '../types/wallet';

const COMING_SOON_LOGO_URL =
  'https://i.ibb.co/jkft7fmg/file-000000006a7c82109fc8a6bc177c988d.png';

const PLAY_STORE_LOGO_URL =
  'https://i.ibb.co/ccHf9vwC/ei-1790069735597-removebg-preview.png';

export type SheetState =
  | { kind: 'closed' }
  | { kind: 'action'; action: WalletAction; preselectedAssetId?: string }
  | { kind: 'asset'; asset: CryptoAsset }
  | { kind: 'coming_soon'; label?: string }
  | { kind: 'play_store' };

interface ActionSheetProps {
  sheet: SheetState;
  assets?: CryptoAsset[];
  isCloudSynced?: boolean;
  onConnectCloud?: () => void;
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

export const ActionSheet: React.FC<ActionSheetProps> = ({
  sheet,
  onClose,
}) => {
  const isOpen = sheet.kind !== 'closed';
  const isPlayStore = sheet.kind === 'play_store';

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
            isPlayStore ? 'Launching Soon on Google Play' : 'Coming Soon'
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

          {/* Half-screen (50vh) bottom-to-top sheet with Telegram-blue top half smoothly fading at the midpoint */}
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ type: 'spring', damping: 28, stiffness: 300 }}
            onClick={(e) => e.stopPropagation()}
            className="relative z-10 w-full max-w-lg h-[50vh] min-h-[340px] max-h-[450px] overflow-hidden bg-[#171C28] border-t border-[#7DD3FC]/35 rounded-t-[32px] px-6 pt-3.5 pb-7 shadow-[0_-18px_48px_rgba(0,0,0,0.75)] flex flex-col justify-between"
          >
            {/* Harmonious Telegram Blue top-half gradient fading smoothly at the vertical center */}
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
                  src={isPlayStore ? PLAY_STORE_LOGO_URL : COMING_SOON_LOGO_URL}
                  alt={
                    isPlayStore ? 'Google Play Release' : 'Coming Soon'
                  }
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
        </div>
      )}
    </AnimatePresence>
  );
};
