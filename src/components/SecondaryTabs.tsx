import React, { useState } from 'react';
import { ArrowLeftRight, TrendingUp, Gift, CheckCircle2 } from 'lucide-react';
import { CryptoAsset } from '../types/wallet';
import { CryptoIcon } from './CryptoIcons';

interface SecondaryTabProps {
  assets: CryptoAsset[];
  onQuickSwap: (assetId: string) => void;
}

export const TradeView: React.FC<SecondaryTabProps> = ({ assets, onQuickSwap }) => {
  const [filter, setFilter] = useState<'all' | 'gainers'>('all');

  const visibleAssets =
    filter === 'gainers' ? assets.filter((a) => a.change24h > 0) : assets;

  return (
    <section className="space-y-4">
      <div className="rounded-3xl bg-gradient-to-b from-[#0E1522] to-[#090D14] border border-white/[0.08] p-5 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-semibold text-white">Spot Markets</h1>
          <p className="text-xs text-slate-400 mt-1">
            Live prices and instant zero-slippage swaps on Build
          </p>
        </div>
        <div className="w-11 h-11 rounded-2xl bg-[#0EA5E9]/15 border border-[#0EA5E9]/30 flex items-center justify-center text-[#38BDF8] shrink-0">
          <ArrowLeftRight className="w-5 h-5" />
        </div>
      </div>

      <div className="flex items-center gap-1.5 p-1 rounded-xl bg-[#0D111A] border border-white/[0.07] w-fit">
        <button
          type="button"
          onClick={() => setFilter('all')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            filter === 'all'
              ? 'bg-[#0EA5E9] text-white'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          All Pairs
        </button>
        <button
          type="button"
          onClick={() => setFilter('gainers')}
          className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
            filter === 'gainers'
              ? 'bg-[#0EA5E9] text-white'
              : 'text-slate-400 hover:text-white'
          }`}
        >
          Top Gainers
        </button>
      </div>

      <div className="space-y-2.5">
        {visibleAssets.map((asset) => {
          const hasLivePrice =
            asset.isPriceAvailable !== false &&
            Number.isFinite(asset.priceUsd) &&
            asset.priceUsd > 0;
          const isPositive = asset.change24h >= 0;
          const priceStr = !hasLivePrice
            ? 'Price unavailable'
            : asset.priceUsd < 0.0001
            ? `$${asset.priceUsd.toLocaleString('en-US', { minimumFractionDigits: 6, maximumFractionDigits: 7 })}`
            : asset.priceUsd < 0.01
            ? `$${asset.priceUsd.toLocaleString('en-US', { minimumFractionDigits: 4, maximumFractionDigits: 6 })}`
            : `$${asset.priceUsd.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 })}`;
          return (
            <div
              key={asset.id}
              className="rounded-2xl bg-[#0D111A] border border-white/[0.07] p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3 min-w-0">
                <CryptoIcon symbol={asset.symbol} iconUrl={asset.iconUrl} className="w-10 h-10" />
                <div>
                  <p className="text-sm font-semibold text-white">
                    {asset.symbol} / USDT
                  </p>
                  <p className="text-xs text-slate-400">{asset.nameEn}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="font-mono-num text-sm font-semibold text-white">
                    {priceStr}
                  </p>
                  {hasLivePrice ? (
                    <p
                      className={`font-mono-num text-xs ${
                        isPositive ? 'text-emerald-400' : 'text-rose-400'
                      }`}
                    >
                      {isPositive ? '+' : ''}
                      {asset.change24h.toFixed(2)}%
                    </p>
                  ) : (
                    <p className="font-mono-num text-xs text-slate-500">N/A</p>
                  )}
                </div>

                <button
                  type="button"
                  onClick={() => onQuickSwap(asset.id)}
                  className="px-3.5 py-2 rounded-xl bg-[#121926] border border-white/[0.08] hover:border-[#0EA5E9]/50 text-xs font-medium text-[#38BDF8] transition-colors whitespace-nowrap"
                >
                  Swap
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export const EarnView: React.FC = () => {
  const [stakedIds, setStakedIds] = useState<string[]>([]);

  const pools = [
    {
      id: 'usdt-flex',
      symbol: 'USDT',
      name: 'Flexible USDT',
      apy: '9.00%',
      term: 'Withdraw anytime',
      iconUrl: 'https://i.ibb.co/WWNT2PZt/file-00000000104c81f49d16e88dea54836c.png',
    },
    {
      id: 'not-vault',
      symbol: 'NOT',
      name: 'Notcoin Pool',
      apy: '6.50%',
      term: 'Daily rewards',
      iconUrl: 'https://i.ibb.co/b5x31Tq5/IMG-20261203-133304-317.jpg',
    },
    {
      id: 'gram-yield',
      symbol: 'GRAM',
      name: 'GRAM Staking',
      apy: '5.20%',
      term: 'Steady yield',
      iconUrl: 'https://i.ibb.co/3HX9tHM/IMG-20261203-133230-052.jpg',
    },
  ];

  const toggleStake = (id: string) => {
    setStakedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <section className="space-y-4">
      <div className="rounded-3xl bg-gradient-to-b from-[#0E1522] to-[#090D14] border border-white/[0.08] p-5 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-semibold text-white">Earn & Yield</h1>
          <p className="text-xs text-slate-400 mt-1">
            Grow your digital assets with transparent APY inside Build
          </p>
        </div>
        <div className="w-11 h-11 rounded-2xl bg-[#0EA5E9]/15 border border-[#0EA5E9]/30 flex items-center justify-center text-[#38BDF8] shrink-0">
          <TrendingUp className="w-5 h-5" />
        </div>
      </div>

      <div className="space-y-2.5">
        {pools.map((pool) => {
          const active = stakedIds.includes(pool.id);
          return (
            <div
              key={pool.id}
              className="rounded-2xl bg-[#0D111A] border border-white/[0.07] p-4 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3">
                <CryptoIcon symbol={pool.symbol} iconUrl={pool.iconUrl} className="w-10 h-10" />
                <div>
                  <p className="text-sm font-semibold text-white">{pool.name}</p>
                  <p className="text-xs text-slate-400">{pool.term}</p>
                </div>
              </div>

              <div className="flex items-center gap-3">
                <div className="text-right">
                  <p className="font-mono-num text-sm font-bold text-[#38BDF8]">{pool.apy}</p>
                  <p className="text-[11px] text-slate-500">APY</p>
                </div>

                <button
                  type="button"
                  onClick={() => toggleStake(pool.id)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors whitespace-nowrap ${
                    active
                      ? 'bg-emerald-500/15 border border-emerald-500/40 text-emerald-400'
                      : 'bg-[#0EA5E9] text-white hover:brightness-110'
                  }`}
                >
                  {active ? 'Active' : 'Stake'}
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
};

export const RewardsView: React.FC = () => {
  const [claimed, setClaimed] = useState<string[]>([]);

  const quests = [
    { id: 'welcome', title: 'Activate Build Wallet', reward: '5.00 USDT', desc: 'Joined via Telegram Mini App' },
    { id: 'first-swap', title: 'Complete First Swap', reward: '2.50 USDT', desc: 'Execute an instant swap between two tokens' },
    { id: 'invite-friend', title: 'Invite a Telegram Friend', reward: '10.00 USDT', desc: 'Earn bonus rewards when your friend joins' },
  ];

  return (
    <section className="space-y-4">
      <div className="rounded-3xl bg-gradient-to-b from-[#0E1522] to-[#090D14] border border-white/[0.08] p-5 flex items-center justify-between gap-4">
        <div>
          <h1 className="text-lg font-semibold text-white">Rewards & Quests</h1>
          <p className="text-xs text-slate-400 mt-1">
            Complete quests and earn instant USDT bonuses in your wallet
          </p>
        </div>
        <div className="w-11 h-11 rounded-2xl bg-[#0EA5E9]/15 border border-[#0EA5E9]/30 flex items-center justify-center text-[#38BDF8] shrink-0">
          <Gift className="w-5 h-5" />
        </div>
      </div>

      <div className="space-y-2.5">
        {quests.map((quest) => {
          const isClaimed = claimed.includes(quest.id);
          return (
            <div
              key={quest.id}
              className="rounded-2xl bg-[#0D111A] border border-white/[0.07] p-4 flex items-center justify-between gap-3"
            >
              <div className="space-y-1 min-w-0">
                <p className="text-sm font-semibold text-white">{quest.title}</p>
                <p className="text-xs text-slate-400">{quest.desc}</p>
                <p className="font-mono-num text-xs font-medium text-[#38BDF8] w-fit">
                  +{quest.reward}
                </p>
              </div>

              <button
                type="button"
                disabled={isClaimed}
                onClick={() => setClaimed((prev) => [...prev, quest.id])}
                className={`px-3.5 py-2 rounded-xl text-xs font-medium flex items-center gap-1.5 shrink-0 transition-colors ${
                  isClaimed
                    ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                    : 'bg-[#0EA5E9] text-white hover:brightness-110'
                }`}
              >
                {isClaimed ? (
                  <>
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Claimed</span>
                  </>
                ) : (
                  <span>Claim</span>
                )}
              </button>
            </div>
          );
        })}
      </div>
    </section>
  );
};
