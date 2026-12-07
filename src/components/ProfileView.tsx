import React from 'react';
import { ArrowLeft, ShieldCheck } from 'lucide-react';
import { TelegramUserInfo } from '../types/wallet';
import { isAdminTelegramUser } from '../utils/telegram';
import { TelegramUserAvatar } from './TelegramUserAvatar';

interface ProfileViewProps {
  user: TelegramUserInfo;
  onOpenAdmin?: () => void;
  onBack: () => void;
}

interface ProfileStarConfig {
  id: string;
  leftPercent: number;
  topPercent: number;
  sizePx: number;
  duration: number;
  delay: number;
}

const PROFILE_STARS: readonly ProfileStarConfig[] = [
  { id: 'pf-1', leftPercent: 14, topPercent: 20, sizePx: 14, duration: 2.8, delay: 0.1 },
  { id: 'pf-2', leftPercent: 26, topPercent: 38, sizePx: 18, duration: 3.1, delay: 0.6 },
  { id: 'pf-3', leftPercent: 19, topPercent: 68, sizePx: 13, duration: 2.5, delay: 1.2 },
  { id: 'pf-4', leftPercent: 36, topPercent: 16, sizePx: 16, duration: 2.9, delay: 0.4 },
  { id: 'pf-5', leftPercent: 64, topPercent: 16, sizePx: 17, duration: 2.8, delay: 1.0 },
  { id: 'pf-6', leftPercent: 75, topPercent: 34, sizePx: 19, duration: 3.3, delay: 0.3 },
  { id: 'pf-7', leftPercent: 85, topPercent: 22, sizePx: 14, duration: 2.6, delay: 1.5 },
  { id: 'pf-8', leftPercent: 80, topPercent: 66, sizePx: 15, duration: 3.0, delay: 0.8 },
];

export const ProfileView: React.FC<ProfileViewProps> = ({
  user,
  onOpenAdmin,
  onBack,
}) => {
  const fullName = `${user.firstName}${user.lastName ? ` ${user.lastName}` : ''}`;
  const isAdmin = isAdminTelegramUser(user);

  return (
    <section
      aria-label="Profile"
      className="min-h-screen w-full flex flex-col bg-gradient-to-b from-[#2AABEE] via-[#0284C7] to-[#131722]"
    >
      {/* Top Half: Blue Hero Section with User Avatar & Username */}
      <div className="relative min-h-[42vh] px-5 pt-5 pb-12 flex flex-col justify-between overflow-hidden [contain:layout_paint]">
        {/* Soft radial highlight */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.24),transparent_68%)]"
        />

        {/* Twinkling Stars Layer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden z-10"
        >
          {PROFILE_STARS.map((star) => (
            <div
              key={star.id}
              style={{
                left: `${star.leftPercent}%`,
                top: `${star.topPercent}%`,
                animationDuration: `${star.duration}s`,
                animationDelay: `${star.delay}s`,
              }}
              className="airdrop-star-twinkle absolute text-white"
            >
              <svg
                width={star.sizePx}
                height={star.sizePx}
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M12 1.5L14.6 9.4L22.5 12L14.6 14.6L12 22.5L9.4 14.6L1.5 12L9.4 9.4L12 1.5Z" />
              </svg>
            </div>
          ))}
        </div>

        {/* Top Bar with Back Button & Exclusive @sekanedr_is Admin Button */}
        <div className="relative z-30 flex items-center justify-between max-w-5xl w-full mx-auto">
          <button
            type="button"
            onClick={onBack}
            className="h-9 px-3.5 rounded-xl bg-black/25 hover:bg-black/40 backdrop-blur-md border border-white/20 text-xs font-medium text-white flex items-center gap-2 transition-all active:scale-95"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          {isAdmin && onOpenAdmin && (
            <button
              type="button"
              onClick={onOpenAdmin}
              className="h-9 px-3.5 rounded-xl bg-black/30 hover:bg-black/45 backdrop-blur-md border border-emerald-300/45 text-xs font-semibold text-emerald-200 flex items-center gap-1.5 transition-all active:scale-95"
            >
              <ShieldCheck className="w-4 h-4 text-emerald-300" />
              <span>Admin Panel</span>
            </button>
          )}
        </div>

        {/* Center User Avatar & Username */}
        <div className="relative z-20 flex flex-col items-center justify-center text-center my-auto pt-3 max-w-md mx-auto">
          <div className="relative flex items-center justify-center mb-4">
            <div className="absolute w-36 h-36 rounded-full bg-[radial-gradient(circle,rgba(255,255,255,0.34)_0%,transparent_70%)] pointer-events-none" />
            <TelegramUserAvatar
              telegramId={user.isTelegramEnv ? user.id : undefined}
              username={user.username}
              photoUrl={user.photoUrl}
              initials={user.initials}
              gradientClass={user.gradientClass}
              alt={fullName}
              sizeClassName="w-24 h-24 sm:w-28 sm:h-28"
              textClassName="text-2xl sm:text-3xl"
              ringClassName="ring-4 ring-white/30 shadow-[0_14px_30px_rgba(0,0,0,0.35)]"
            />
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.3)] leading-snug">
            {fullName}
          </h1>

          {user.username && (
            <p className="mt-1 text-sm sm:text-base font-medium font-mono-num text-sky-50/95">
              @{user.username}
            </p>
          )}
        </div>
      </div>

      {/* Bottom Half: Rounded Edges in App Color (#131722), Intentionally Empty for Future Additions */}
      <div className="relative z-20 flex-1 -mt-6 rounded-t-[34px] bg-[#131722] border-t border-white/[0.08] px-6 pt-8 pb-12 shadow-[0_-16px_40px_rgba(0,0,0,0.65)]">
        <div className="max-w-md w-full mx-auto" />
      </div>
    </section>
  );
};
