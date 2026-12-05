import React, { useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { motion } from 'motion/react';
import { StakingPoolPage } from './StakingPoolPage';

const GRAM_STAKING_HERO_LOGO_URL =
  'https://i.ibb.co/1Jr0Cknf/file-0000000037488210a9918c703f5595b3.webp';
const GRAM_TOKEN_ICON_URL =
  'https://i.ibb.co/3HX9tHM/IMG-20261203-133230-052.jpg';

interface GramStakingViewProps {
  availableBalance: number;
  stakedBalance: number;
  onStakeAmount: (amount: number) => void;
  onOpenDeposit: () => void;
  onBack: () => void;
}

interface TwinklingStarConfig {
  id: string;
  leftPercent: number;
  topPercent: number;
  sizePx: number;
  duration: number;
  delay: number;
}

const TWINKLING_STARS: readonly TwinklingStarConfig[] = [
  { id: 'gs-1', leftPercent: 14, topPercent: 18, sizePx: 16, duration: 2.8, delay: 0.1 },
  { id: 'gs-2', leftPercent: 26, topPercent: 34, sizePx: 22, duration: 3.2, delay: 0.7 },
  { id: 'gs-3', leftPercent: 20, topPercent: 64, sizePx: 14, duration: 2.5, delay: 1.4 },
  { id: 'gs-4', leftPercent: 35, topPercent: 16, sizePx: 18, duration: 3.0, delay: 0.4 },
  { id: 'gs-5', leftPercent: 65, topPercent: 15, sizePx: 19, duration: 2.9, delay: 1.1 },
  { id: 'gs-6', leftPercent: 76, topPercent: 32, sizePx: 23, duration: 3.4, delay: 0.3 },
  { id: 'gs-7', leftPercent: 84, topPercent: 20, sizePx: 15, duration: 2.6, delay: 1.7 },
  { id: 'gs-8', leftPercent: 79, topPercent: 62, sizePx: 17, duration: 3.1, delay: 0.9 },
  { id: 'gs-9', leftPercent: 38, topPercent: 52, sizePx: 15, duration: 2.4, delay: 1.5 },
  { id: 'gs-10', leftPercent: 62, topPercent: 50, sizePx: 16, duration: 2.7, delay: 0.6 },
  { id: 'gs-11', leftPercent: 48, topPercent: 10, sizePx: 20, duration: 3.0, delay: 1.9 },
  { id: 'gs-12', leftPercent: 52, topPercent: 68, sizePx: 14, duration: 2.5, delay: 1.2 },
];

const GRAM_STAKING_BENEFITS = [
  {
    id: 'gram-apy',
    title: '5.20% Steady APY on GRAM',
    iconUrl:
      'https://i.ibb.co/Xf7Wq74m/file-000000005dfc81f48d9a41f517c093d8.webp',
  },
  {
    id: 'daily-payout',
    title: 'Credited to Your Account Daily',
    iconUrl:
      'https://i.ibb.co/bMNGHwSg/file-00000000740081f4951729441e57bf4a.webp',
  },
  {
    id: 'zero-fees',
    title: 'Zero Staking or Unstaking Fees',
    iconUrl:
      'https://i.ibb.co/svj1zmtg/file-000000004d9481f4bb912c8a7e76cb17.webp',
  },
  {
    id: 'airdrop-unlock',
    title: 'Unlocked at the End of the Airdrop',
    iconUrl:
      'https://i.ibb.co/HfP4KKBL/file-00000000eacc81f4a88cf88ed731a008.webp',
  },
] as const;

export const GramStakingView: React.FC<GramStakingViewProps> = ({
  availableBalance,
  stakedBalance,
  onStakeAmount,
  onOpenDeposit,
  onBack,
}) => {
  const [isStakingPageOpen, setIsStakingPageOpen] = useState(false);

  if (isStakingPageOpen) {
    return (
      <StakingPoolPage
        poolId="gram"
        title="GRAM Staking Pool"
        symbol="GRAM"
        apyPercent={5.2}
        rewardSymbol="GRAM"
        heroLogoUrl={GRAM_STAKING_HERO_LOGO_URL}
        tokenIconUrl={GRAM_TOKEN_ICON_URL}
        themeGradient="bg-gradient-to-b from-[#2AABEE] via-[#0284C7] to-[#131722]"
        accentColorClass="text-[#38BDF8]"
        availableBalance={availableBalance}
        stakedBalance={stakedBalance}
        onBack={() => setIsStakingPageOpen(false)}
        onStakeAmount={onStakeAmount}
        onOpenDeposit={onOpenDeposit}
      />
    );
  }

  return (
    <section
      aria-label="Earn Up to 5.20% APY on GRAM"
      className="min-h-screen w-full flex flex-col bg-gradient-to-b from-[#2AABEE] via-[#0284C7] to-[#131722]"
    >
      {/* Top Half: Blue Hero Section with Center Logo & Harmonious Twinkling Stars */}
      <div className="relative min-h-[46vh] px-5 pt-5 pb-12 flex flex-col justify-between overflow-hidden">
        {/* Soft radial glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.24),transparent_68%)]"
        />

        {/* Twinkling Stars Layer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden z-20"
        >
          {TWINKLING_STARS.map((star) => (
            <motion.div
              key={star.id}
              style={{
                left: `${star.leftPercent}%`,
                top: `${star.topPercent}%`,
              }}
              initial={{ opacity: 0, scale: 0.35, rotate: -15 }}
              animate={{
                opacity: [0, 0.95, 0.4, 1, 0],
                scale: [0.35, 1.12, 0.85, 1.05, 0.35],
                rotate: [-15, 0, 12, 0, -15],
              }}
              transition={{
                duration: star.duration,
                delay: star.delay,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-white drop-shadow-[0_0_10px_rgba(255,255,255,0.85)]"
            >
              <svg
                width={star.sizePx}
                height={star.sizePx}
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M12 1.5L14.6 9.4L22.5 12L14.6 14.6L12 22.5L9.4 14.6L1.5 12L9.4 9.4L12 1.5Z" />
              </svg>
            </motion.div>
          ))}
        </div>

        {/* Top Bar with Back Button */}
        <div className="relative z-30 flex items-center justify-between max-w-5xl w-full mx-auto">
          <button
            type="button"
            onClick={onBack}
            className="h-9 px-3.5 rounded-xl bg-black/25 hover:bg-black/40 backdrop-blur-md border border-white/20 text-xs font-medium text-white flex items-center gap-2 transition-all active:scale-95"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
        </div>

        {/* Center Logo & Headline */}
        <div className="relative z-10 flex flex-col items-center justify-center text-center my-auto pt-3 max-w-md mx-auto">
          <div className="relative flex items-center justify-center mb-4">
            <div className="absolute w-36 h-36 rounded-full bg-white/20 blur-2xl pointer-events-none" />
            <img
              src={GRAM_STAKING_HERO_LOGO_URL}
              alt="Earn Up to 5.20% APY on GRAM"
              loading="eager"
              decoding="async"
              referrerPolicy="no-referrer"
              className="relative w-32 h-32 sm:w-36 sm:h-36 object-contain select-none drop-shadow-[0_14px_28px_rgba(0,0,0,0.4)]"
            />
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.3)] leading-snug">
            Earn Up to 5.20% APY on GRAM
          </h1>
        </div>
      </div>

      {/* Bottom Half: Rounded Edges & App Color (#131722) with Frameless Icons/Texts & Start Earning Button */}
      <div className="relative z-20 flex-1 -mt-6 rounded-t-[34px] bg-[#131722] border-t border-white/[0.08] px-6 pt-8 pb-8 shadow-[0_-16px_40px_rgba(0,0,0,0.65)] flex flex-col justify-between">
        <div className="max-w-md w-full mx-auto space-y-5 my-auto">
          {GRAM_STAKING_BENEFITS.map((item) => (
            <div
              key={item.id}
              className="flex items-center gap-4 px-2"
            >
              <img
                src={item.iconUrl}
                alt={item.title}
                referrerPolicy="no-referrer"
                className="w-10 h-10 sm:w-11 sm:h-11 object-contain shrink-0 select-none"
              />

              <p className="text-base sm:text-[17px] font-semibold text-white leading-snug tracking-tight">
                {item.title}
              </p>
            </div>
          ))}
        </div>

        {/* Bottom CTA Button opening the GRAM Start Earning Page */}
        <div className="max-w-md w-full mx-auto pt-8">
          <button
            type="button"
            onClick={() => setIsStakingPageOpen(true)}
            className="w-full h-13 rounded-2xl bg-gradient-to-r from-[#2AABEE] to-[#0284C7] hover:brightness-110 text-white text-sm sm:text-base font-semibold shadow-[0_10px_26px_rgba(42,171,238,0.32)] transition-all active:scale-[0.99] select-none"
          >
            Start Earning
          </button>
        </div>
      </div>
    </section>
  );
};
