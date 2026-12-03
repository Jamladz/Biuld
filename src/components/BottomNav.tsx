import React from 'react';
import { Wallet, BarChart3, CandlestickChart, TrendingUp, Gift } from 'lucide-react';
import { WalletTab } from '../types/wallet';

interface BottomNavProps {
  activeTab: WalletTab;
  onSelectTab: (tab: WalletTab) => void;
}

const NAV_ITEMS: {
  id: WalletTab;
  label: string;
  icon: React.FC<{ className?: string }>;
}[] = [
  { id: 'walt', label: 'Walt', icon: Wallet },
  { id: 'market', label: 'Market', icon: BarChart3 },
  { id: 'trade', label: 'Trade', icon: CandlestickChart },
  { id: 'earn', label: 'Earn', icon: TrendingUp },
  { id: 'rewards', label: 'Rewards', icon: Gift },
];

export const BottomNav: React.FC<BottomNavProps> = ({ activeTab, onSelectTab }) => {
  return (
    <nav
      aria-label="Bottom Navigation"
      className="fixed bottom-3 left-3 right-3 z-40 pointer-events-none pb-safe"
    >
      <div className="pointer-events-auto max-w-lg mx-auto rounded-3xl bg-[#0B1018]/92 backdrop-blur-2xl border border-white/[0.1] shadow-[0_12px_36px_rgba(0,0,0,0.65)] p-1.5 grid grid-cols-5 items-center gap-1">
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;

          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelectTab(item.id)}
              aria-current={isActive ? 'page' : undefined}
              className={`min-h-[48px] py-1.5 flex flex-col items-center justify-center gap-1 rounded-2xl transition-all active:scale-95 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9] ${
                isActive
                  ? 'bg-[#0EA5E9]/14 text-[#38BDF8]'
                  : 'text-slate-400 hover:text-slate-200 hover:bg-white/[0.03]'
              }`}
            >
              <Icon className="w-[19px] h-[19px]" />
              <span
                className={`text-[11px] font-medium whitespace-nowrap leading-none ${
                  item.id === 'walt' ? 'font-display tracking-wide' : ''
                }`}
              >
                {item.label}
              </span>
            </button>
          );
        })}
      </div>
    </nav>
  );
};
