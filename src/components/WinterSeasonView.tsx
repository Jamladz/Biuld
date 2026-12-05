import React from 'react';
import {
  ArrowLeft,
  CalendarClock,
  CheckSquare,
  Snowflake,
  Sparkles,
} from 'lucide-react';
import { motion } from 'motion/react';

const WINTER_SEASON_LOGO_URL =
  'https://i.ibb.co/zWPC2LVb/file-000000008990821098b47b983ca8050c.webp';

interface WinterSeasonViewProps {
  onBack: () => void;
}

interface FallingSnowflakeConfig {
  id: string;
  leftPercent: number;
  startY: number;
  endY: number;
  driftX: number;
  sizePx: number;
  duration: number;
  delay: number;
  maxOpacity: number;
  inFrontOfLogo?: boolean;
}

const SNOWFLAKES: readonly FallingSnowflakeConfig[] = [
  // Ambient background & mid-layer snowfall across the green hero
  { id: 'sf-1', leftPercent: 8, startY: -20, endY: 270, driftX: 14, sizePx: 14, duration: 6.2, delay: 0.1, maxOpacity: 0.7 },
  { id: 'sf-2', leftPercent: 18, startY: -25, endY: 280, driftX: -16, sizePx: 18, duration: 7.4, delay: 1.3, maxOpacity: 0.85 },
  { id: 'sf-3', leftPercent: 28, startY: -18, endY: 260, driftX: 12, sizePx: 12, duration: 5.8, delay: 2.4, maxOpacity: 0.65 },
  { id: 'sf-4', leftPercent: 72, startY: -22, endY: 275, driftX: -14, sizePx: 15, duration: 6.6, delay: 0.7, maxOpacity: 0.75 },
  { id: 'sf-5', leftPercent: 83, startY: -26, endY: 285, driftX: 18, sizePx: 19, duration: 7.8, delay: 1.9, maxOpacity: 0.85 },
  { id: 'sf-6', leftPercent: 92, startY: -15, endY: 255, driftX: -10, sizePx: 13, duration: 5.5, delay: 3.1, maxOpacity: 0.65 },
  // Foreground snowflakes falling directly in front of & around the Winter Season logo
  { id: 'sf-fg-1', leftPercent: 39, startY: -16, endY: 190, driftX: 15, sizePx: 16, duration: 4.8, delay: 0.2, maxOpacity: 0.95, inFrontOfLogo: true },
  { id: 'sf-fg-2', leftPercent: 47, startY: -24, endY: 200, driftX: -12, sizePx: 20, duration: 5.4, delay: 1.6, maxOpacity: 0.9, inFrontOfLogo: true },
  { id: 'sf-fg-3', leftPercent: 54, startY: -18, endY: 195, driftX: 14, sizePx: 14, duration: 4.5, delay: 2.7, maxOpacity: 0.92, inFrontOfLogo: true },
  { id: 'sf-fg-4', leftPercent: 61, startY: -22, endY: 185, driftX: -16, sizePx: 17, duration: 5.1, delay: 0.9, maxOpacity: 0.88, inFrontOfLogo: true },
  { id: 'sf-fg-5', leftPercent: 43, startY: -14, endY: 180, driftX: 10, sizePx: 12, duration: 4.2, delay: 3.4, maxOpacity: 0.85, inFrontOfLogo: true },
  { id: 'sf-fg-6', leftPercent: 57, startY: -20, endY: 190, driftX: -11, sizePx: 15, duration: 4.9, delay: 2.1, maxOpacity: 0.9, inFrontOfLogo: true },
];

export const WinterSeasonView: React.FC<WinterSeasonViewProps> = ({
  onBack,
}) => {
  const ambientFlakes = SNOWFLAKES.filter((f) => !f.inFrontOfLogo);
  const foregroundFlakes = SNOWFLAKES.filter((f) => f.inFrontOfLogo);

  return (
    <section
      aria-label="Winter Season Campaign"
      className="min-h-screen w-full flex flex-col bg-[#131722]"
    >
      {/* Top Half: Green Hero Section fading smoothly into app background */}
      <div className="relative min-h-[50vh] px-5 pt-5 pb-10 flex flex-col justify-between overflow-hidden bg-gradient-to-b from-[#16A34A] via-[#15803D]/85 via-60% to-[#131722]">
        {/* Soft radial highlight behind the emblem */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-full bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.22),transparent_68%)]"
        />

        {/* Ambient Snowfall Layer across Hero */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden z-10"
        >
          {ambientFlakes.map((flake) => (
            <motion.div
              key={flake.id}
              style={{ left: `${flake.leftPercent}%`, top: 0 }}
              initial={{
                y: flake.startY,
                x: 0,
                opacity: 0,
                rotate: 0,
                scale: 0.75,
              }}
              animate={{
                y: [flake.startY, flake.endY],
                x: [0, flake.driftX, -flake.driftX * 0.6, flake.driftX * 0.4],
                opacity: [0, flake.maxOpacity, flake.maxOpacity * 0.85, 0],
                rotate: [0, 120, 240, 360],
                scale: [0.75, 1, 0.95, 0.7],
              }}
              transition={{
                duration: flake.duration,
                delay: flake.delay,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="absolute text-white drop-shadow-[0_2px_6px_rgba(255,255,255,0.45)]"
            >
              <Snowflake
                style={{ width: flake.sizePx, height: flake.sizePx }}
                className="stroke-[2]"
              />
            </motion.div>
          ))}
        </div>

        {/* Back Button */}
        <div className="relative z-30 flex items-center justify-between max-w-5xl w-full mx-auto">
          <button
            type="button"
            onClick={onBack}
            className="h-9 px-3.5 rounded-xl bg-black/25 hover:bg-black/40 backdrop-blur-md border border-white/20 text-xs font-medium text-white flex items-center gap-2 transition-all active:scale-95"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-black/25 backdrop-blur-md border border-white/20 text-[11px] font-semibold text-emerald-100">
            <Sparkles className="w-3.5 h-3.5 text-emerald-200" />
            <span>$50,000 Prize Pool</span>
          </span>
        </div>

        {/* Centered Logo + Foreground Snowflakes Falling in Front of Logo + Title + Description */}
        <div className="relative z-20 flex flex-col items-center justify-center text-center my-auto pt-3 max-w-md mx-auto">
          <div className="relative flex items-center justify-center mb-4 w-52 h-40">
            <div className="absolute w-36 h-36 rounded-full bg-white/15 blur-2xl pointer-events-none" />

            {/* Main Winter Season Logo */}
            <img
              src={WINTER_SEASON_LOGO_URL}
              alt="Winter Season"
              className="relative z-10 w-32 h-32 sm:w-36 sm:h-36 object-contain select-none drop-shadow-[0_14px_28px_rgba(0,0,0,0.42)]"
            />

            {/* Foreground Snowflakes Layer (Directly in front of the logo, appearing & disappearing harmoniously) */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -inset-x-8 -top-6 -bottom-4 z-20 overflow-hidden"
            >
              {foregroundFlakes.map((flake, idx) => {
                const localLeft = 14 + idx * 14;
                return (
                  <motion.div
                    key={flake.id}
                    style={{ left: `${localLeft}%`, top: 0 }}
                    initial={{
                      y: flake.startY,
                      x: 0,
                      opacity: 0,
                      rotate: 0,
                      scale: 0.7,
                    }}
                    animate={{
                      y: [flake.startY, flake.endY],
                      x: [0, flake.driftX, -flake.driftX * 0.7, flake.driftX * 0.3],
                      opacity: [0, flake.maxOpacity, flake.maxOpacity, 0],
                      rotate: [0, 180, 360],
                      scale: [0.7, 1.08, 0.92, 0.65],
                    }}
                    transition={{
                      duration: flake.duration,
                      delay: flake.delay,
                      repeat: Infinity,
                      ease: 'easeInOut',
                    }}
                    className="absolute text-white drop-shadow-[0_4px_10px_rgba(255,255,255,0.65)]"
                  >
                    <Snowflake
                      style={{ width: flake.sizePx, height: flake.sizePx }}
                      className="stroke-[2.2]"
                    />
                  </motion.div>
                );
              })}
            </div>
          </div>

          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.3)]">
            Winter Season
          </h1>

          <p className="mt-2 text-xs sm:text-sm font-medium text-emerald-50/95 max-w-xs sm:max-w-sm leading-relaxed">
            Complete tasks for a chance to win $50,000 in prizes
          </p>
        </div>
      </div>

      {/* Bottom Half: App-Colored Tasks Table Section (Ready for tasks to be added) */}
      <div className="flex-1 bg-[#131722] px-4 pt-2 pb-10">
        <div className="max-w-5xl mx-auto space-y-3.5">
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center gap-2">
              <CheckSquare className="w-4 h-4 text-[#22C55E]" />
              <h2 className="text-sm sm:text-base font-semibold text-white">
                Season Tasks
              </h2>
            </div>
            <span className="font-mono-num text-xs text-slate-400">
              0 / 0 Completed
            </span>
          </div>

          {/* Tasks Table Container */}
          <div className="rounded-3xl bg-[#1C2230] border border-white/[0.08] overflow-hidden shadow-[0_14px_34px_rgba(0,0,0,0.45)]">
            {/* Table Header */}
            <div className="grid grid-cols-12 items-center px-4 py-3 bg-[#111723] border-b border-white/[0.06] text-[11px] font-semibold uppercase tracking-wider text-slate-400">
              <div className="col-span-6 sm:col-span-7">Task</div>
              <div className="col-span-3 sm:col-span-3 text-right">Reward</div>
              <div className="col-span-3 sm:col-span-2 text-right">Status</div>
            </div>

            {/* Empty Tasks Table Body (Tasks to be added later) */}
            <div className="p-8 sm:p-10 flex flex-col items-center justify-center text-center space-y-2">
              <div className="w-11 h-11 rounded-2xl bg-emerald-500/10 border border-emerald-500/25 flex items-center justify-center text-emerald-400 mb-1">
                <CalendarClock className="w-5 h-5" />
              </div>
              <p className="text-sm font-semibold text-slate-200">
                Winter Season Tasks Coming Soon
              </p>
              <p className="text-xs text-slate-500 max-w-xs leading-relaxed">
                Official Winter Season missions and reward tasks will be listed in this schedule soon.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
