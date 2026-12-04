import React, { useState } from 'react';
import { ArrowLeft, Check, Copy, Send, Users } from 'lucide-react';
import { motion } from 'motion/react';
import { ReferralRecord, TelegramUserInfo } from '../types/wallet';
import {
  buildTelegramReferralLink,
  buildTelegramShareLink,
  getAvatarGradientForId,
} from '../utils/telegram';

const REFERRAL_HERO_LOGO_URL =
  'https://i.ibb.co/xRXjzqZ/file-000000009ae481f4b609dd33710404d8.png';
const BUILD_TOKEN_ICON_URL = 'https://i.ibb.co/TD22kfBv/image.png';

interface ReferralViewProps {
  user: TelegramUserInfo;
  referrals: ReferralRecord[];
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

const NIGHT_STARS: readonly TwinklingStarConfig[] = [
  { id: 'rf-st-1', leftPercent: 12, topPercent: 16, sizePx: 15, duration: 2.7, delay: 0.1 },
  { id: 'rf-st-2', leftPercent: 24, topPercent: 30, sizePx: 21, duration: 3.1, delay: 0.6 },
  { id: 'rf-st-3', leftPercent: 17, topPercent: 56, sizePx: 14, duration: 2.5, delay: 1.3 },
  { id: 'rf-st-4', leftPercent: 34, topPercent: 14, sizePx: 18, duration: 2.9, delay: 0.3 },
  { id: 'rf-st-5', leftPercent: 66, topPercent: 14, sizePx: 19, duration: 2.8, delay: 1.0 },
  { id: 'rf-st-6', leftPercent: 78, topPercent: 28, sizePx: 22, duration: 3.3, delay: 0.2 },
  { id: 'rf-st-7', leftPercent: 86, topPercent: 18, sizePx: 15, duration: 2.6, delay: 1.6 },
  { id: 'rf-st-8', leftPercent: 81, topPercent: 55, sizePx: 17, duration: 3.0, delay: 0.8 },
  { id: 'rf-st-9', leftPercent: 37, topPercent: 46, sizePx: 14, duration: 2.4, delay: 1.4 },
  { id: 'rf-st-10', leftPercent: 63, topPercent: 45, sizePx: 16, duration: 2.7, delay: 0.5 },
  { id: 'rf-st-11', leftPercent: 49, topPercent: 9, sizePx: 20, duration: 3.0, delay: 1.8 },
  { id: 'rf-st-12', leftPercent: 52, topPercent: 60, sizePx: 13, duration: 2.5, delay: 1.1 },
];

export const ReferralView: React.FC<ReferralViewProps> = ({
  user,
  referrals,
  onBack,
}) => {
  const [copied, setCopied] = useState(false);

  const referralLink = buildTelegramReferralLink(user.id);
  const shareUrl = buildTelegramShareLink(referralLink);

  const handleCopyReferralLink = async () => {
    try {
      await navigator.clipboard.writeText(referralLink);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    } catch {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2200);
    }
  };

  const handleShareInsideTelegram = (
    e: React.MouseEvent<HTMLAnchorElement>
  ) => {
    const tgWebApp = window.Telegram?.WebApp;
    if (typeof tgWebApp?.openTelegramLink === 'function') {
      e.preventDefault();
      tgWebApp.openTelegramLink(shareUrl);
    }
  };

  return (
    <section
      aria-label="Referral Program"
      className="min-h-screen w-full flex flex-col bg-gradient-to-b from-[#07132B] via-[#0D2149] to-[#131722]"
    >
      {/* Top Half: Night Blue Background, Centered Logo, Twinkling Stars, Headline & Share/Copy Row */}
      <div className="relative min-h-[50vh] px-5 pt-5 pb-12 flex flex-col justify-between overflow-hidden">
        {/* Night-blue ambient glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(56,189,248,0.22),transparent_68%)]"
        />

        {/* Harmonious Twinkling Stars Layer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden z-20"
        >
          {NIGHT_STARS.map((star) => (
            <motion.div
              key={star.id}
              style={{
                left: `${star.leftPercent}%`,
                top: `${star.topPercent}%`,
              }}
              initial={{ opacity: 0, scale: 0.35, rotate: -15 }}
              animate={{
                opacity: [0, 0.95, 0.35, 1, 0],
                scale: [0.35, 1.12, 0.85, 1.05, 0.35],
                rotate: [-15, 0, 12, 0, -15],
              }}
              transition={{
                duration: star.duration,
                delay: star.delay,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-[#BAE6FD] drop-shadow-[0_0_10px_rgba(186,230,253,0.9)]"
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
            className="h-9 px-3.5 rounded-xl bg-black/30 hover:bg-black/45 backdrop-blur-md border border-white/15 text-xs font-medium text-white flex items-center gap-2 transition-all active:scale-95"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>
        </div>

        {/* Center Logo, Headline & Share + Copy Controls */}
        <div className="relative z-30 flex flex-col items-center justify-center text-center my-auto pt-2 max-w-md w-full mx-auto">
          <div className="relative flex items-center justify-center mb-3.5">
            <div className="absolute w-36 h-36 rounded-full bg-[#38BDF8]/20 blur-2xl pointer-events-none" />
            <img
              src={REFERRAL_HERO_LOGO_URL}
              alt="Earn 10 BUILD for Every Referral"
              referrerPolicy="no-referrer"
              className="relative w-32 h-32 sm:w-36 sm:h-36 object-contain select-none drop-shadow-[0_14px_28px_rgba(0,0,0,0.45)]"
            />
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.35)] leading-snug">
            Earn 10 BUILD for Every Referral
          </h1>

          {/* Share Link Inside Telegram Rectangular Rounded Button + Copy Link Icon Button Next to It */}
          <div className="mt-5 w-full flex items-center gap-2.5">
            <a
              href={shareUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={handleShareInsideTelegram}
              className="flex-1 h-12 rounded-2xl bg-gradient-to-r from-[#2AABEE] to-[#0284C7] hover:from-[#38BDF8] hover:to-[#0369A1] text-white text-sm sm:text-base font-semibold px-4 flex items-center justify-center gap-2.5 shadow-[0_10px_25px_rgba(42,171,238,0.35)] transition-all active:scale-[0.99] select-none"
            >
              <Send className="w-4 h-4 shrink-0" />
              <span>Share Link in Telegram</span>
            </a>

            <button
              type="button"
              onClick={handleCopyReferralLink}
              aria-label="Copy Referral Link"
              title={referralLink}
              className={`w-12 h-12 rounded-2xl border flex items-center justify-center shrink-0 transition-all active:scale-95 ${
                copied
                  ? 'bg-emerald-500/20 border-emerald-400/50 text-emerald-300'
                  : 'bg-white/10 hover:bg-white/15 border-white/20 text-white backdrop-blur-md'
              }`}
            >
              {copied ? (
                <Check className="w-5 h-5" />
              ) : (
                <Copy className="w-5 h-5" />
              )}
            </button>
          </div>

          {/* Unique Referral Link Preview Pill */}
          <div className="mt-2.5 px-3 py-1.5 rounded-xl bg-black/25 border border-white/10 max-w-full">
            <p className="font-mono-num text-[11px] text-sky-200/85 truncate">
              {copied ? 'Referral link copied to clipboard!' : referralLink}
            </p>
          </div>
        </div>
      </div>

      {/* Bottom Half: App Color (#131722) displaying Referred Telegram Users */}
      <div className="relative z-20 flex-1 -mt-6 rounded-t-[34px] bg-[#131722] border-t border-white/[0.08] px-5 pt-7 pb-10 shadow-[0_-16px_40px_rgba(0,0,0,0.65)]">
        <div className="max-w-2xl mx-auto">
          <div className="flex items-center justify-between gap-3 mb-4">
            <div className="flex items-center gap-2">
              <h2 className="font-display text-base sm:text-lg font-bold text-white">
                Referred Telegram Users
              </h2>
              <span className="px-2 py-0.5 rounded-lg bg-[#0EA5E9]/15 border border-[#0EA5E9]/30 font-mono-num text-xs font-semibold text-[#38BDF8]">
                {referrals.length}
              </span>
            </div>

            <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
              <img
                src={BUILD_TOKEN_ICON_URL}
                alt="BUILD"
                referrerPolicy="no-referrer"
                className="w-4 h-4 rounded-full object-cover"
              />
              <span className="font-mono-num">
                +{referrals.length * 10} BUILD
              </span>
            </div>
          </div>

          {referrals.length === 0 ? (
            <div className="rounded-2xl bg-[#1C2230] border border-white/[0.07] p-7 text-center">
              <div className="w-12 h-12 rounded-2xl bg-[#0EA5E9]/10 border border-[#0EA5E9]/20 flex items-center justify-center mx-auto mb-3 text-[#38BDF8]">
                <Users className="w-5 h-5" />
              </div>
              <p className="text-sm font-semibold text-white">
                No Referrals Yet
              </p>
              <p className="mt-1 text-xs text-slate-400 max-w-xs mx-auto leading-relaxed">
                Share your unique Telegram link above. Friends who join via your
                link receive 20 BUILD, and you earn 10 BUILD for every friend.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {referrals.map((item) => {
                const gradient = getAvatarGradientForId(
                  item.referredTelegramId
                );
                const fullName = `${item.referredFirstName}${
                  item.referredLastName ? ` ${item.referredLastName}` : ''
                }`;

                return (
                  <div
                    key={item.id}
                    className="rounded-2xl bg-[#1C2230] border border-white/[0.07] px-4 py-3 flex items-center justify-between gap-3"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <div
                        className={`w-10 h-10 rounded-full bg-gradient-to-br ${gradient} flex items-center justify-center shrink-0 ring-1 ring-white/15`}
                      >
                        <span className="font-display text-xs font-bold text-white select-none">
                          {item.referredInitials}
                        </span>
                      </div>

                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-white truncate">
                          {fullName}
                        </p>
                        <p className="text-xs text-slate-400 font-mono-num truncate">
                          @{item.referredUsername}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-500/10 border border-emerald-500/25 shrink-0">
                      <img
                        src={BUILD_TOKEN_ICON_URL}
                        alt="BUILD"
                        referrerPolicy="no-referrer"
                        className="w-4 h-4 rounded-full object-cover"
                      />
                      <span className="font-mono-num text-xs font-bold text-emerald-400">
                        +{item.rewardBuild} BUILD
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
