import React, { useRef, useState } from 'react';
import { ChevronLeft, ChevronRight, Layers } from 'lucide-react';
import { SliderFrame } from '../types/wallet';

interface PromoSliderProps {
  frames: SliderFrame[];
  onOpenSpaceGame?: () => void;
  onClickFirstSlide?: () => void;
  onClickSecondSlide?: () => void;
  onClickThirdSlide?: () => void;
  onClickFourthSlide?: () => void;
}

export const PromoSlider: React.FC<PromoSliderProps> = ({
  frames,
  onOpenSpaceGame,
  onClickFirstSlide,
  onClickSecondSlide,
  onClickThirdSlide,
  onClickFourthSlide,
}) => {
  const scrollRef = useRef<HTMLDivElement>(null);
  const [activeIndex, setActiveIndex] = useState(0);
  const [brokenImages, setBrokenImages] = useState<Record<string, boolean>>({});

  const handleScroll = () => {
    const el = scrollRef.current;
    if (!el || el.clientWidth === 0) return;
    const index = Math.round(Math.abs(el.scrollLeft) / el.clientWidth);
    setActiveIndex(Math.min(frames.length - 1, Math.max(0, index)));
  };

  const scrollToFrame = (index: number) => {
    const el = scrollRef.current;
    if (!el) return;
    const targetChild = el.children[index] as HTMLElement | undefined;
    if (targetChild) {
      targetChild.scrollIntoView({ behavior: 'smooth', inline: 'center', block: 'nearest' });
      setActiveIndex(index);
    }
  };

  return (
    <section aria-label="Featured Highlights" className="space-y-2">
      {/* Top padding inside scroll track allows transparent side images to protrude cleanly above the banner */}
      <div className="relative">
        <div
          ref={scrollRef}
          onScroll={handleScroll}
          className="flex w-full overflow-x-auto snap-x snap-mandatory no-scrollbar pt-8"
        >
          {frames.map((frame, index) => {
            const hasHref = Boolean(frame.href);
            const isButtonSlide =
              frame.id === 'slide-space-game' ||
              frame.id === 'slide-1' ||
              frame.id === 'slide-2' ||
              frame.id === 'slide-3' ||
              frame.id === 'slide-4';
            const isInteractive = isButtonSlide || hasHref;
            const hasValidImage = Boolean(frame.imageUrl) && !brokenImages[frame.id];
            const isFeatured =
              frame.variant === 'space-cosmic' ||
              frame.variant === 'telegram-blue' ||
              frame.variant === 'grass-green' ||
              frame.variant === 'light-blue' ||
              frame.variant === 'green-blue-blend' ||
              frame.variant === 'light-purple';

            const handleFrameActivation = () => {
              if (frame.id === 'slide-space-game') {
                onOpenSpaceGame?.();
                return;
              }
              if (frame.id === 'slide-1') {
                onClickFirstSlide?.();
                return;
              }
              if (frame.id === 'slide-2') {
                onClickSecondSlide?.();
                return;
              }
              if (frame.id === 'slide-3') {
                onClickThirdSlide?.();
                return;
              }
              if (frame.id === 'slide-4') {
                onClickFourthSlide?.();
                return;
              }
              if (frame.href) {
                const tgWebApp = (
                  window as unknown as {
                    Telegram?: {
                      WebApp?: {
                        openTelegramLink?: (url: string) => void;
                      };
                    };
                  }
                ).Telegram?.WebApp;
                if (
                  frame.href.startsWith('https://t.me/') &&
                  typeof tgWebApp?.openTelegramLink === 'function'
                ) {
                  tgWebApp.openTelegramLink(frame.href);
                }
              }
            };

            if (isFeatured) {
              const bgGradient =
                frame.variant === 'space-cosmic'
                  ? 'bg-gradient-to-r from-[#0F2042] via-[#1D4ED8] to-[#0EA5E9]'
                  : frame.variant === 'grass-green'
                  ? 'bg-gradient-to-r from-[#16A34A] via-[#1D9E4A] to-[#15803D]'
                  : frame.variant === 'light-blue'
                  ? 'bg-gradient-to-r from-[#0EA5E9] via-[#38BDF8] to-[#7DD3FC]'
                  : frame.variant === 'green-blue-blend'
                  ? 'bg-gradient-to-b from-[#16A34A] via-[#0D9488] to-[#007AB8]'
                  : frame.variant === 'light-purple'
                  ? 'bg-gradient-to-r from-[#8B5CF6] via-[#A78BFA] to-[#C4B5FD]'
                  : 'bg-gradient-to-r from-[#2AABEE] via-[#1C96D9] to-[#007AB8]';

              const Tag = hasHref ? 'a' : 'div';

              return (
                <Tag
                  key={frame.id}
                  href={hasHref ? frame.href : undefined}
                  target={hasHref ? '_blank' : undefined}
                  rel={hasHref ? 'noopener noreferrer' : undefined}
                  role={isButtonSlide ? 'button' : undefined}
                  tabIndex={isInteractive ? 0 : undefined}
                  onClick={isInteractive ? handleFrameActivation : undefined}
                  onKeyDown={
                    isButtonSlide
                      ? (e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            handleFrameActivation();
                          }
                        }
                      : undefined
                  }
                  className={`snap-center shrink-0 w-full h-24 sm:h-28 rounded-2xl relative overflow-visible text-left px-5 pr-36 sm:pr-44 flex items-center justify-between select-none ${
                    isInteractive
                      ? 'cursor-pointer transition-transform active:scale-[0.99] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9]'
                      : ''
                  }`}
                >
                  {/* Clipped rounded background layer (strictly behind text) */}
                  <div
                    aria-hidden="true"
                    className={`absolute inset-0 z-0 rounded-2xl overflow-hidden ${bgGradient} border border-white/15`}
                  >
                    <div className="absolute inset-0 bg-[radial-gradient(circle_at_85%_50%,rgba(255,255,255,0.22),transparent_55%)]" />
                    {frame.hasStars && (
                      <svg
                        viewBox="0 0 400 120"
                        preserveAspectRatio="none"
                        className="absolute inset-0 w-full h-full pointer-events-none"
                        fill="none"
                      >
                        {/* Right open area & lower strip beneath the text */}
                        <path d="M376 18 L377.6 21.8 L381.4 23.4 L377.6 25 L376 28.8 L374.4 25 L370.6 23.4 L374.4 21.8 Z" fill="#FFFFFF" fillOpacity="0.8" />
                        <path d="M304 16 L305.3 19 L308.3 20.3 L305.3 21.6 L304 24.6 L302.7 21.6 L299.7 20.3 L302.7 19 Z" fill="#FFFFFF" fillOpacity="0.65" />
                        <path d="M252 34 L253.4 37.2 L256.6 38.6 L253.4 40 L252 43.2 L250.6 40 L247.4 38.6 L250.6 37.2 Z" fill="#FFFFFF" fillOpacity="0.55" />
                        <path d="M338 88 L339.5 91.5 L343 93 L339.5 94.5 L338 98 L336.5 94.5 L333 93 L336.5 91.5 Z" fill="#FFFFFF" fillOpacity="0.7" />
                        <path d="M212 94 L213.5 97.5 L217 99 L213.5 100.5 L212 104 L210.5 100.5 L207 99 L210.5 97.5 Z" fill="#FFFFFF" fillOpacity="0.65" />
                        <path d="M134 96 L135.4 99.2 L138.6 100.6 L135.4 102 L134 105.2 L132.6 102 L129.4 100.6 L132.6 99.2 Z" fill="#FFFFFF" fillOpacity="0.75" />
                        <path d="M64 94 L65.6 97.6 L69.2 99.2 L65.6 100.8 L64 104.4 L62.4 100.8 L58.8 99.2 L62.4 97.6 Z" fill="#FFFFFF" fillOpacity="0.8" />
                        <path d="M22 88 L23.2 90.8 L26 92 L23.2 93.2 L22 96 L20.8 93.2 L18 92 L20.8 90.8 Z" fill="#FFFFFF" fillOpacity="0.6" />
                        <circle cx="384" cy="58" r="1.2" fill="#FFFFFF" fillOpacity="0.6" />
                        <circle cx="352" cy="44" r="1" fill="#FFFFFF" fillOpacity="0.5" />
                        <circle cx="282" cy="74" r="1.2" fill="#FFFFFF" fillOpacity="0.55" />
                        <circle cx="264" cy="102" r="1.3" fill="#FFFFFF" fillOpacity="0.6" />
                        <circle cx="172" cy="104" r="1.2" fill="#FFFFFF" fillOpacity="0.55" />
                        <circle cx="98" cy="106" r="1.3" fill="#FFFFFF" fillOpacity="0.65" />
                        <circle cx="42" cy="108" r="1.1" fill="#FFFFFF" fillOpacity="0.5" />
                      </svg>
                    )}
                  </div>

                  {/* Left side text (LTR start, strictly above stars) */}
                  <div className="relative z-10 flex flex-col items-start justify-center min-w-0">
                    <p className="text-base sm:text-lg font-bold text-white leading-snug tracking-tight drop-shadow-[0_1px_2px_rgba(0,0,0,0.22)]">
                      {frame.title}
                    </p>
                    <p className="mt-1 inline-flex items-center gap-1 text-xs sm:text-sm font-semibold text-white/95">
                      <span>{frame.subtitle}</span>
                      <ChevronRight
                        aria-hidden="true"
                        className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2.6] text-white shrink-0 translate-y-[0.5px]"
                      />
                    </p>
                  </div>

                  {/* Right side larger transparent image popping cleanly above the top border */}
                  <div className="absolute right-2.5 sm:right-4 bottom-0 z-20 pointer-events-none flex items-end justify-end">
                    {hasValidImage ? (
                      <img
                        src={frame.imageUrl}
                        alt={frame.title}
                        loading="eager"
                        decoding="async"
                        fetchPriority={index <= 1 ? 'high' : 'auto'}
                        referrerPolicy="no-referrer"
                        onError={() =>
                          setBrokenImages((prev) => ({ ...prev, [frame.id]: true }))
                        }
                        className="h-[134px] sm:h-[154px] w-auto max-w-[152px] sm:max-w-[178px] object-contain object-bottom drop-shadow-[0_12px_20px_rgba(0,0,0,0.4)]"
                      />
                    ) : frame.variant === 'space-cosmic' ? (
                      <svg
                        viewBox="0 0 120 120"
                        className="h-[118px] sm:h-[136px] w-auto drop-shadow-[0_12px_20px_rgba(0,0,0,0.45)]"
                        fill="none"
                      >
                        <defs>
                          <linearGradient id="shipBody" x1="0" y1="0" x2="1" y2="1">
                            <stop offset="0%" stopColor="#E0F2FE" />
                            <stop offset="55%" stopColor="#38BDF8" />
                            <stop offset="100%" stopColor="#0284C7" />
                          </linearGradient>
                          <linearGradient id="thrusterFlame" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="0%" stopColor="#FEF08A" />
                            <stop offset="50%" stopColor="#F59E0B" />
                            <stop offset="100%" stopColor="#EF4444" stopOpacity="0" />
                          </linearGradient>
                        </defs>
                        {/* Star coins around the spaceship */}
                        <polygon
                          points="24,24 27,31 35,32 29,37 31,44 24,40 17,44 19,37 13,32 21,31"
                          fill="#FACC15"
                        />
                        <circle cx="96" cy="28" r="6" fill="#FACC15" fillOpacity="0.9" />
                        {/* Spaceship */}
                        <g transform="rotate(-18 64 62)">
                          <path
                            d="M54 88 L64 114 L74 88 Z"
                            fill="url(#thrusterFlame)"
                          />
                          <path
                            d="M64 14 C76 30 82 50 82 72 L98 86 L78 88 L72 94 H56 L50 88 L30 86 L46 72 C46 50 52 30 64 14 Z"
                            fill="url(#shipBody)"
                            stroke="#FFFFFF"
                            strokeWidth="2"
                          />
                          <circle
                            cx="64"
                            cy="48"
                            r="10"
                            fill="#0F172A"
                            stroke="#E0F2FE"
                            strokeWidth="2.5"
                          />
                          <circle cx="61" cy="45" r="3" fill="#38BDF8" />
                        </g>
                      </svg>
                    ) : (
                      <div className="mb-3 w-16 h-16 rounded-xl bg-white/15 flex items-center justify-center text-white/80">
                        <Layers className="w-6 h-6" />
                      </div>
                    )}
                  </div>
                </Tag>
              );
            }

            return (
              <div
                key={frame.id}
                className="snap-center shrink-0 w-full h-24 sm:h-28 rounded-2xl relative overflow-hidden border border-white/[0.08] text-left px-5 flex items-center justify-between gap-4 bg-gradient-to-r from-[#0F1726] to-[#090D14] select-none"
              >
                <div
                  className="absolute inset-0 pointer-events-none opacity-75"
                  aria-hidden="true"
                >
                  <div
                    className={`absolute -right-8 -top-8 w-36 h-36 rounded-full blur-2xl ${
                      frame.accentHue === 'steel' ? 'bg-[#38BDF8]/15' : 'bg-[#0284C7]/18'
                    }`}
                  />
                </div>

                <div className="relative z-10 flex flex-col items-start justify-center min-w-0">
                  <p className="text-sm sm:text-base font-semibold text-white">
                    {frame.title}
                  </p>
                  <p className="mt-1 text-xs text-slate-400 truncate max-w-full">
                    {frame.subtitle}
                  </p>
                </div>

                <div className="relative z-10 flex items-center gap-2 shrink-0">
                  <span className="font-mono-num text-[11px] font-medium text-[#38BDF8]">
                    {frame.indexLabel}
                  </span>
                  <Layers className="w-4 h-4 text-slate-500" />
                </div>
              </div>
            );
          })}
        </div>

        {/* Subtle desktop arrows aligned to card height */}
        <div className="hidden sm:flex items-center justify-between pointer-events-none absolute top-8 bottom-0 inset-x-2">
          <button
            type="button"
            onClick={() => scrollToFrame(Math.max(0, activeIndex - 1))}
            aria-label="Previous slide"
            className={`pointer-events-auto w-7 h-7 rounded-full bg-black/35 backdrop-blur-sm border border-white/15 flex items-center justify-center text-white/85 hover:text-white transition-opacity ${
              activeIndex === 0 ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
          >
            <ChevronLeft className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => scrollToFrame(Math.min(frames.length - 1, activeIndex + 1))}
            aria-label="Next slide"
            className={`pointer-events-auto w-7 h-7 rounded-full bg-black/35 backdrop-blur-sm border border-white/15 flex items-center justify-center text-white/85 hover:text-white transition-opacity ${
              activeIndex === frames.length - 1 ? 'opacity-0 pointer-events-none' : 'opacity-100'
            }`}
          >
            <ChevronRight className="w-4 h-4" />
          </button>
        </div>
      </div>

      {/* Pagination Dots */}
      <div className="flex items-center justify-center gap-1.5">
        {frames.map((frame, index) => (
          <button
            key={frame.id}
            type="button"
            onClick={() => scrollToFrame(index)}
            aria-label={`Go to slide ${index + 1}`}
            className={`h-1.5 rounded-full transition-all ${
              activeIndex === index
                ? 'w-5 bg-[#2AABEE]'
                : 'w-1.5 bg-slate-700 hover:bg-slate-500'
            }`}
          />
        ))}
      </div>
    </section>
  );
};
