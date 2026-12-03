import React from 'react';
import { CryptoAsset } from '../types/wallet';
import { CryptoIcon } from './CryptoIcons';

interface AssetListProps {
  assets: CryptoAsset[];
  hideBalance: boolean;
  onSelectAsset: (asset: CryptoAsset) => void;
}

function formatTokenPrice(price: number): string {
  if (price < 0.0001) {
    return price.toLocaleString('en-US', {
      minimumFractionDigits: 6,
      maximumFractionDigits: 7,
    });
  }
  if (price < 0.01) {
    return price.toLocaleString('en-US', {
      minimumFractionDigits: 4,
      maximumFractionDigits: 6,
    });
  }
  if (price < 1) {
    return price.toLocaleString('en-US', {
      minimumFractionDigits: 3,
      maximumFractionDigits: 4,
    });
  }
  return price.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  });
}

export const AssetList: React.FC<AssetListProps> = ({
  assets,
  hideBalance,
  onSelectAsset,
}) => {
  return (
    <section aria-label="Digital Assets" className="space-y-3">
      <div className="flex items-center justify-between px-0.5">
        <div className="flex items-center gap-2">
          <h2 className="text-sm font-semibold text-slate-200">Assets</h2>
          <span className="text-xs text-slate-500">· {assets.length} tokens</span>
        </div>
        <span className="text-xs text-slate-400">Balance & Value</span>
      </div>

      <div className="space-y-2.5">
        {assets.map((asset) => {
          const hasLivePrice =
            asset.isPriceAvailable !== false &&
            Number.isFinite(asset.priceUsd) &&
            asset.priceUsd > 0;
          const usdValue = hasLivePrice ? asset.balance * asset.priceUsd : 0;
          const isPositive = asset.change24h >= 0;

          return (
            <button
              key={asset.id}
              type="button"
              onClick={() => onSelectAsset(asset)}
              className="w-full rounded-2xl bg-[#0D111A] border border-white/[0.07] hover:border-[#0EA5E9]/45 hover:bg-[#111723] px-4 py-3.5 flex items-center justify-between gap-3 transition-all active:scale-[0.99] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9]"
            >
              {/* Left side: Currency Logo + Currency Name */}
              <div className="flex items-center gap-3.5 min-w-0">
                <CryptoIcon symbol={asset.symbol} iconUrl={asset.iconUrl} className="w-11 h-11" />

                <div className="flex flex-col items-start min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-semibold text-white truncate">
                      {asset.nameEn}
                    </span>
                    <span className="font-display text-xs font-medium text-slate-400">
                      {asset.symbol}
                    </span>
                  </div>

                  <div className="mt-0.5 flex items-center gap-1.5 text-xs text-slate-500 font-mono-num">
                    {hasLivePrice ? (
                      <>
                        <span>${formatTokenPrice(asset.priceUsd)}</span>
                        <span aria-hidden="true">·</span>
                        <span className={isPositive ? 'text-emerald-400' : 'text-rose-400'}>
                          {isPositive ? '+' : ''}
                          {asset.change24h.toFixed(2)}%
                        </span>
                      </>
                    ) : (
                      <span className="text-slate-500">Price unavailable</span>
                    )}
                  </div>
                </div>
              </div>

              {/* Right side: Quantity + USD Value */}
              <div className="flex flex-col items-end shrink-0">
                <span className="font-mono-num text-sm font-semibold text-white">
                  {hideBalance
                    ? '••••'
                    : `${asset.balance.toLocaleString('en-US', {
                        maximumFractionDigits: 4,
                      })} ${asset.symbol}`}
                </span>
                <span className="mt-0.5 font-mono-num text-xs text-slate-400">
                  {hideBalance
                    ? '••••'
                    : `$${usdValue.toLocaleString('en-US', {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}`}
                </span>
              </div>
            </button>
          );
        })}
      </div>
    </section>
  );
};
