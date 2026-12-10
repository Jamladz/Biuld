import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Clock,
  Flame,
  Heart,
  Play,
  Shield,
  Square,
  Ticket,
  Trophy,
  X,
  Zap,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';

export const MAX_BUILD_PER_ROUND = 5;
export const BUILD_PER_COIN = 0.001;
export const MAX_DAILY_TICKETS = 3;
export const TICKET_RESET_WINDOW_MS = 24 * 60 * 60 * 1000;

interface SpaceExplorerGameViewProps {
  telegramId: string | number;
  currentBuildBalance: number;
  onEarnBuildReward: (amountBuild: number) => void;
  onBack: () => void;
}

interface TicketStorageState {
  ticketsLeft: number;
  cycleStartMs: number | null;
}

type AssetKey =
  | 'bomb'
  | 'buildCoin'
  | 'life'
  | 'shield'
  | 'ticket'
  | 'buildToken';

// Primary local .webp paths in public/images/
const LOCAL_WEBP_ASSETS: Record<AssetKey, string> = {
  bomb: '/images/game-bomb.webp',
  buildCoin: '/images/game-build.webp',
  life: '/images/game-life.webp',
  shield: '/images/game-shield.webp',
  ticket: '/images/game-ticket.webp',
  buildToken: '/images/token-build.webp',
};

// Secondary local/remote fallbacks
const SECONDARY_FALLBACK_ASSETS: Partial<Record<AssetKey, string>> = {
  bomb: '/images/game-meteor.webp',
  buildCoin: '/images/game-star.webp.webp',
  life: 'https://i.suar.me/7aEB2/l',
  shield: 'https://i.suar.me/xpreX/l',
};

// Final built-in SVG Data-URI fallbacks (guaranteed 100% visibility even offline)
const SVG_FALLBACK_ASSETS: Record<AssetKey, string> = {
  bomb:
    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><radialGradient id="bbody" cx="35%" cy="32%" r="65%"><stop offset="0%" stop-color="%23475569"/><stop offset="55%" stop-color="%231E293B"/><stop offset="100%" stop-color="%230F172A"/></radialGradient><radialGradient id="bspark" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="%23FEF08A"/><stop offset="55%" stop-color="%23F97316"/><stop offset="100%" stop-color="%23EF4444" stop-opacity="0"/></radialGradient></defs><path d="M37 16 C40 10 47 9 51 13" fill="none" stroke="%23F59E0B" stroke-width="3" stroke-linecap="round"/><circle cx="52" cy="13" r="6" fill="url(%23bspark)"/><path d="M52 7 L53.5 11.5 L58 13 L53.5 14.5 L52 19 L50.5 14.5 L46 13 L50.5 11.5 Z" fill="%23FEF08A"/><rect x="27" y="15" width="10" height="6" rx="2" fill="%2364748B" stroke="%2394A3B8" stroke-width="1.5"/><circle cx="32" cy="38" r="19" fill="url(%23bbody)" stroke="%23F43F5E" stroke-width="2"/><ellipse cx="25" cy="31" rx="5" ry="3" transform="rotate(-28 25 31)" fill="%23FFFFFF" fill-opacity="0.28"/><circle cx="32" cy="38" r="7" fill="%23F43F5E" fill-opacity="0.22"/></svg>',
  buildCoin:
    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="bg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="%2338BDF8"/><stop offset="100%" stop-color="%230284C7"/></linearGradient></defs><circle cx="32" cy="32" r="28" fill="url(%23bg)" stroke="%23FEF08A" stroke-width="3"/><circle cx="32" cy="32" r="22" fill="none" stroke="%23E0F2FE" stroke-opacity="0.4" stroke-width="1.5"/><text x="32" y="41" text-anchor="middle" fill="%23FFFFFF" font-family="Arial, sans-serif" font-weight="900" font-size="26">B</text></svg>',
  life:
    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 56 C32 56 8 40 8 22 C8 13 15 6 24 6 C28 6 32 9 32 13 C32 9 36 6 40 6 C49 6 56 13 56 22 C56 40 32 56 32 56 Z" fill="%23F43F5E" stroke="%23FFE4E6" stroke-width="2"/></svg>',
  shield:
    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 6 L54 16 V32 C54 46 44 55 32 59 C20 55 10 46 10 32 V16 Z" fill="%232AABEE" stroke="%23E0F2FE" stroke-width="2"/><path d="M35 16 L21 34 H32 L29 48 L43 30 H32 Z" fill="%23FEF08A"/></svg>',
  ticket:
    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="tg" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="%23FACC15"/><stop offset="100%" stop-color="%23F59E0B"/></linearGradient></defs><path d="M8 18 H56 V26 C52 26 49 29 49 32 C49 35 52 38 56 38 V46 H8 V38 C12 38 15 35 15 32 C15 29 12 26 8 26 Z" fill="url(%23tg)" stroke="%23FEF08A" stroke-width="2"/><polygon points="32,21 35,28 42,29 37,34 38,41 32,37 26,41 27,34 22,29 29,28" fill="%2378350F"/></svg>',
  buildToken:
    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="bg2" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="%2338BDF8"/><stop offset="100%" stop-color="%230284C7"/></linearGradient></defs><circle cx="32" cy="32" r="28" fill="url(%23bg2)" stroke="%23E0F2FE" stroke-width="2.5"/><text x="32" y="41" text-anchor="middle" fill="%23FFFFFF" font-family="Arial, sans-serif" font-weight="900" font-size="26">B</text></svg>',
};

const EXPLOSION_DATA_URI =
  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="explosionGrad" cx="50%" cy="50%" r="50%" fx="50%" fy="50%"><stop offset="0%" style="stop-color:%23FEF08A;stop-opacity:1" /><stop offset="42%" style="stop-color:%23F97316;stop-opacity:0.95" /><stop offset="75%" style="stop-color:%23F43F5E;stop-opacity:0.75" /><stop offset="100%" style="stop-color:%23991B1B;stop-opacity:0" /></radialGradient></defs><circle cx="50" cy="50" r="50" fill="url(%23explosionGrad)" /></svg>';

interface ArenaTwinkleStar {
  id: string;
  leftPercent: number;
  topPercent: number;
  sizePx: number;
  duration: number;
  delay: number;
}

const ARENA_TWINKLE_STARS: readonly ArenaTwinkleStar[] = [
  { id: 'gs-1', leftPercent: 12, topPercent: 14, sizePx: 14, duration: 2.8, delay: 0.1 },
  { id: 'gs-2', leftPercent: 28, topPercent: 24, sizePx: 17, duration: 3.2, delay: 0.6 },
  { id: 'gs-3', leftPercent: 46, topPercent: 12, sizePx: 13, duration: 2.6, delay: 1.1 },
  { id: 'gs-4', leftPercent: 68, topPercent: 18, sizePx: 18, duration: 3.0, delay: 0.4 },
  { id: 'gs-5', leftPercent: 86, topPercent: 15, sizePx: 15, duration: 2.7, delay: 1.4 },
  { id: 'gs-6', leftPercent: 18, topPercent: 48, sizePx: 15, duration: 3.1, delay: 0.8 },
  { id: 'gs-7', leftPercent: 54, topPercent: 42, sizePx: 16, duration: 2.9, delay: 0.3 },
  { id: 'gs-8', leftPercent: 82, topPercent: 52, sizePx: 14, duration: 3.3, delay: 1.0 },
  { id: 'gs-9', leftPercent: 24, topPercent: 76, sizePx: 16, duration: 2.8, delay: 1.5 },
  { id: 'gs-10', leftPercent: 72, topPercent: 78, sizePx: 15, duration: 3.0, delay: 0.5 },
];

type FallingItemKind = 'coin' | 'bomb' | 'life' | 'shield';

interface FallingEntity {
  id: number;
  kind: FallingItemKind;
  el: HTMLDivElement;
  x: number;
  y: number;
  baseX: number;
  swayAmp: number;
  swayFreq: number;
  swayPhase: number;
  speed: number;
  rotation: number;
  rotationSpeed: number;
  size: number;
  collected: boolean;
}

function formatCountdownMs(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const hours = Math.floor(totalSec / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return [hours, minutes, seconds]
    .map((v) => String(v).padStart(2, '0'))
    .join(':');
}

export const SpaceExplorerGameView: React.FC<SpaceExplorerGameViewProps> = ({
  telegramId,
  currentBuildBalance,
  onEarnBuildReward,
  onBack,
}) => {
  const highScoreStorageKey = `build_space_explorer_best_${telegramId}`;
  const ticketStorageKey = `build_space_game_tickets_v1_${telegramId}`;

  const readBestScore = (): number => {
    try {
      const raw = localStorage.getItem(highScoreStorageKey);
      const parsed = raw ? Number(raw) : 0;
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  };

  const readAndNormalizeTicketState = useCallback((): TicketStorageState => {
    try {
      const raw = localStorage.getItem(ticketStorageKey);
      if (!raw) {
        return { ticketsLeft: MAX_DAILY_TICKETS, cycleStartMs: null };
      }
      const parsed = JSON.parse(raw) as Partial<TicketStorageState>;
      const cycleStartMs =
        typeof parsed.cycleStartMs === 'number' &&
        Number.isFinite(parsed.cycleStartMs)
          ? parsed.cycleStartMs
          : null;
      const ticketsLeft =
        typeof parsed.ticketsLeft === 'number' &&
        Number.isFinite(parsed.ticketsLeft)
          ? Math.max(
              0,
              Math.min(MAX_DAILY_TICKETS, Math.floor(parsed.ticketsLeft))
            )
          : MAX_DAILY_TICKETS;

      if (
        cycleStartMs !== null &&
        Date.now() - cycleStartMs >= TICKET_RESET_WINDOW_MS
      ) {
        const resetState: TicketStorageState = {
          ticketsLeft: MAX_DAILY_TICKETS,
          cycleStartMs: null,
        };
        localStorage.setItem(ticketStorageKey, JSON.stringify(resetState));
        return resetState;
      }

      if (ticketsLeft >= MAX_DAILY_TICKETS) {
        return { ticketsLeft: MAX_DAILY_TICKETS, cycleStartMs: null };
      }

      return {
        ticketsLeft,
        cycleStartMs: cycleStartMs ?? Date.now(),
      };
    } catch {
      return { ticketsLeft: MAX_DAILY_TICKETS, cycleStartMs: null };
    }
  }, [ticketStorageKey]);

  const writeTicketState = useCallback(
    (next: TicketStorageState) => {
      try {
        localStorage.setItem(ticketStorageKey, JSON.stringify(next));
      } catch {
        // Ignore storage errors
      }
    },
    [ticketStorageKey]
  );

  const [resolvedSprites, setResolvedSprites] = useState<
    Record<AssetKey, string>
  >({
    bomb: LOCAL_WEBP_ASSETS.bomb,
    buildCoin: '/images/token-build.webp',
    life: LOCAL_WEBP_ASSETS.life,
    shield: LOCAL_WEBP_ASSETS.shield,
    ticket: '/images/game-ticket.webp',
    buildToken: '/images/token-build.webp',
  });

  const [ticketState, setTicketState] = useState<TicketStorageState>(() =>
    readAndNormalizeTicketState()
  );
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [coinsTapped, setCoinsTapped] = useState(0);
  const [comboStreak, setComboStreak] = useState(0);
  const [bestCoinsTapped, setBestCoinsTapped] = useState<number>(readBestScore);
  const [roundBuildEarned, setRoundBuildEarned] = useState(0);
  const [lives, setLives] = useState(3);
  const [gameRunning, setGameRunning] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [finalCoinsCount, setFinalCoinsCount] = useState(0);
  const [shieldActive, setShieldActive] = useState(false);
  const [balancePulse, setBalancePulse] = useState(false);
  const [screenShake, setScreenShake] = useState<'none' | 'left' | 'right'>(
    'none'
  );

  const containerRef = useRef<HTMLDivElement | null>(null);
  const onEarnBuildRewardRef = useRef(onEarnBuildReward);
  useEffect(() => {
    onEarnBuildRewardRef.current = onEarnBuildReward;
  }, [onEarnBuildReward]);

  // Mutable 60fps engine refs
  const gameRunningRef = useRef(false);
  const shieldActiveRef = useRef(false);
  const coinsTappedRef = useRef(0);
  const comboStreakRef = useRef(0);
  const roundBuildRef = useRef(0);
  const livesRef = useRef(3);
  const arenaSizeRef = useRef({ width: 360, height: 560 });
  const entitiesRef = useRef<FallingEntity[]>([]);
  const shieldTimeoutRef = useRef<number | null>(null);
  const isPointerDownRef = useRef(false);

  // 1-second timer to refresh 24h ticket countdown & auto-refill 3 tickets
  useEffect(() => {
    const timer = window.setInterval(() => {
      setNowMs(Date.now());
      setTicketState((prev) => {
        if (
          prev.cycleStartMs !== null &&
          Date.now() - prev.cycleStartMs >= TICKET_RESET_WINDOW_MS
        ) {
          const reset: TicketStorageState = {
            ticketsLeft: MAX_DAILY_TICKETS,
            cycleStartMs: null,
          };
          writeTicketState(reset);
          return reset;
        }
        return prev;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [writeTicketState]);

  const msUntilTicketReset =
    ticketState.cycleStartMs !== null
      ? Math.max(0, ticketState.cycleStartMs + TICKET_RESET_WINDOW_MS - nowMs)
      : 0;

  // Resolve local .webp assets silently in the background with secondary/SVG fallbacks
  useEffect(() => {
    let isCancelled = false;
    const keys = Object.keys(LOCAL_WEBP_ASSETS) as AssetKey[];
    const total = keys.length;
    let completed = 0;
    const resolved: Record<AssetKey, string> = { ...SVG_FALLBACK_ASSETS };

    const markLoaded = (key: AssetKey, finalSrc: string) => {
      if (isCancelled) return;
      resolved[key] = finalSrc;
      completed += 1;
      if (completed >= total) {
        setResolvedSprites({ ...resolved });
      }
    };

    keys.forEach((key) => {
      const localImg = new Image();
      localImg.referrerPolicy = 'no-referrer';
      localImg.onload = () => {
        if (localImg.naturalWidth > 1) {
          markLoaded(key, LOCAL_WEBP_ASSETS[key]);
        } else {
          localImg.onerror?.(new Event('error'));
        }
      };
      localImg.onerror = () => {
        const secondaryUrl = SECONDARY_FALLBACK_ASSETS[key];
        if (secondaryUrl) {
          const secImg = new Image();
          secImg.referrerPolicy = 'no-referrer';
          secImg.onload = () => {
            if (secImg.naturalWidth > 1) {
              markLoaded(key, secondaryUrl);
            } else if (key === 'buildCoin') {
              markLoaded(key, '/images/token-build.webp');
            } else {
              markLoaded(key, SVG_FALLBACK_ASSETS[key]);
            }
          };
          secImg.onerror = () => {
            if (key === 'buildCoin') {
              markLoaded(key, '/images/token-build.webp');
            } else {
              markLoaded(key, SVG_FALLBACK_ASSETS[key]);
            }
          };
          secImg.src = secondaryUrl;
        } else {
          markLoaded(key, SVG_FALLBACK_ASSETS[key]);
        }
      };
      localImg.src = LOCAL_WEBP_ASSETS[key];
    });

    return () => {
      isCancelled = true;
    };
  }, []);

  const measureArena = useCallback(() => {
    const container = containerRef.current;
    if (!container) return;
    arenaSizeRef.current = {
      width: container.clientWidth || 360,
      height: container.clientHeight || 560,
    };
  }, []);

  useEffect(() => {
    measureArena();
    window.addEventListener('resize', measureArena);
    return () => window.removeEventListener('resize', measureArena);
  }, [measureArena]);

  const clearDynamicEntities = useCallback(() => {
    const container = containerRef.current;
    entitiesRef.current.forEach((ent) => {
      if (container && ent.el.parentNode === container) {
        container.removeChild(ent.el);
      }
    });
    entitiesRef.current = [];

    if (shieldTimeoutRef.current) {
      window.clearTimeout(shieldTimeoutRef.current);
      shieldTimeoutRef.current = null;
    }
    shieldActiveRef.current = false;
    setShieldActive(false);
  }, []);

  const updateBestScoreIfNeeded = useCallback(
    (candidateCount: number) => {
      setBestCoinsTapped((prevBest) => {
        if (candidateCount > prevBest) {
          try {
            localStorage.setItem(highScoreStorageKey, String(candidateCount));
          } catch {
            // Ignore storage errors
          }
          return candidateCount;
        }
        return prevBest;
      });
    },
    [highScoreStorageKey]
  );

  const spawnExplosion = useCallback((x: number, y: number) => {
    const container = containerRef.current;
    if (!container) return;
    const explosion = document.createElement('div');
    const size = 84;
    explosion.style.position = 'absolute';
    explosion.style.width = `${size}px`;
    explosion.style.height = `${size}px`;
    explosion.style.left = `${x - size / 2}px`;
    explosion.style.top = `${y - size / 2}px`;
    explosion.style.backgroundImage = `url('${EXPLOSION_DATA_URI}')`;
    explosion.style.backgroundSize = 'contain';
    explosion.style.backgroundRepeat = 'no-repeat';
    explosion.style.pointerEvents = 'none';
    explosion.style.zIndex = '24';
    explosion.style.transition =
      'transform 0.42s ease-out, opacity 0.42s ease-out';
    explosion.style.transform = 'scale(0.2)';
    explosion.style.opacity = '1';
    container.appendChild(explosion);

    requestAnimationFrame(() => {
      explosion.style.transform = 'scale(1.75)';
      explosion.style.opacity = '0';
    });

    window.setTimeout(() => {
      if (explosion.parentNode === container) {
        container.removeChild(explosion);
      }
    }, 440);
  }, []);

  const spawnCoinCollectRing = useCallback((x: number, y: number) => {
    const container = containerRef.current;
    if (!container) return;
    const ring = document.createElement('div');
    const size = 54;
    ring.style.position = 'absolute';
    ring.style.width = `${size}px`;
    ring.style.height = `${size}px`;
    ring.style.left = `${x - size / 2}px`;
    ring.style.top = `${y - size / 2}px`;
    ring.style.borderRadius = '9999px';
    ring.style.border = '2.5px solid #38BDF8';
    ring.style.boxShadow =
      '0 0 18px rgba(42,171,238,0.85), inset 0 0 12px rgba(16,185,129,0.65)';
    ring.style.pointerEvents = 'none';
    ring.style.zIndex = '23';
    ring.style.transition = 'transform 0.36s ease-out, opacity 0.36s ease-out';
    ring.style.transform = 'scale(0.35)';
    ring.style.opacity = '1';
    container.appendChild(ring);

    requestAnimationFrame(() => {
      ring.style.transform = 'scale(1.65)';
      ring.style.opacity = '0';
    });

    window.setTimeout(() => {
      if (ring.parentNode === container) {
        container.removeChild(ring);
      }
    }, 380);
  }, []);

  const spawnFloatingText = useCallback(
    (x: number, y: number, label: string, colorHex: string) => {
      const container = containerRef.current;
      if (!container) return;
      const effect = document.createElement('div');
      effect.textContent = label;
      effect.style.position = 'absolute';
      effect.style.left = `${x}px`;
      effect.style.top = `${y}px`;
      effect.style.color = colorHex;
      effect.style.fontSize = '13px';
      effect.style.fontWeight = '800';
      effect.style.fontFamily = "'JetBrains Mono', monospace";
      effect.style.padding = '3px 8px';
      effect.style.borderRadius = '9999px';
      effect.style.background = 'rgba(19, 23, 34, 0.85)';
      effect.style.border = `1px solid ${colorHex}55`;
      effect.style.transform = 'translate(-50%, -50%) scale(0.9)';
      effect.style.zIndex = '26';
      effect.style.pointerEvents = 'none';
      effect.style.textShadow = '0 2px 8px rgba(0,0,0,0.9)';
      effect.style.whiteSpace = 'nowrap';
      effect.style.transition =
        'transform 0.48s cubic-bezier(0.16, 1, 0.3, 1), opacity 0.48s ease-out';
      effect.style.opacity = '1';
      container.appendChild(effect);

      requestAnimationFrame(() => {
        effect.style.transform = 'translate(-50%, -185%) scale(1.04)';
        effect.style.opacity = '0';
      });

      window.setTimeout(() => {
        if (effect.parentNode === container) {
          container.removeChild(effect);
        }
      }, 500);
    },
    []
  );

  const activateEnergyShield = useCallback(() => {
    shieldActiveRef.current = true;
    setShieldActive(true);

    if (shieldTimeoutRef.current) {
      window.clearTimeout(shieldTimeoutRef.current);
    }
    shieldTimeoutRef.current = window.setTimeout(() => {
      shieldActiveRef.current = false;
      setShieldActive(false);
      shieldTimeoutRef.current = null;
    }, 5000);
  }, []);

  const finishRound = useCallback(() => {
    gameRunningRef.current = false;
    setGameRunning(false);
    setFinalCoinsCount(coinsTappedRef.current);
    updateBestScoreIfNeeded(coinsTappedRef.current);
    setIsGameOver(true);
  }, [updateBestScoreIfNeeded]);

  // Handle tapping/collecting a specific falling entity
  const triggerEntityTap = useCallback(
    (ent: FallingEntity, isDirectTap: boolean) => {
      if (!gameRunningRef.current || ent.collected) return;

      // Bombs only detonate on a direct tap so swiping across coins feels smooth and fair
      if (ent.kind === 'bomb' && !isDirectTap) return;

      ent.collected = true;
      const container = containerRef.current;
      const centerX = ent.x + ent.size / 2;
      const centerY = ent.y + ent.size / 2;

      if (container && ent.el.parentNode === container) {
        container.removeChild(ent.el);
      }

      if (ent.kind === 'coin') {
        coinsTappedRef.current += 1;
        comboStreakRef.current += 1;
        setCoinsTapped(coinsTappedRef.current);
        setComboStreak(comboStreakRef.current);
        updateBestScoreIfNeeded(coinsTappedRef.current);

        const prevBuild = roundBuildRef.current;
        const remainingAllowance = Math.max(
          0,
          Number((MAX_BUILD_PER_ROUND - prevBuild).toFixed(3))
        );
        const incrementalBuild = Math.min(BUILD_PER_COIN, remainingAllowance);

        if (incrementalBuild > 0) {
          const nextBuild = Number(
            (prevBuild + incrementalBuild).toFixed(3)
          );
          roundBuildRef.current = nextBuild;
          setRoundBuildEarned(nextBuild);
          onEarnBuildRewardRef.current(incrementalBuild);
          setBalancePulse(true);
          window.setTimeout(() => setBalancePulse(false), 180);
        }

        spawnCoinCollectRing(centerX, centerY);
        spawnFloatingText(
          centerX,
          centerY,
          incrementalBuild > 0
            ? `+${incrementalBuild.toFixed(3)} BUILD`
            : 'MAX 5 BUILD',
          '#34D399'
        );

        if (roundBuildRef.current >= MAX_BUILD_PER_ROUND) {
          finishRound();
        }
        return;
      }

      if (ent.kind === 'bomb') {
        spawnExplosion(centerX, centerY);

        if (shieldActiveRef.current) {
          spawnFloatingText(centerX, centerY, 'SHIELD BLOCKED!', '#38BDF8');
          return;
        }

        comboStreakRef.current = 0;
        setComboStreak(0);
        livesRef.current -= 1;
        setLives(livesRef.current);

        spawnFloatingText(centerX, centerY, 'BOOM! -1 LIFE', '#FB7185');

        setScreenShake('right');
        window.setTimeout(() => setScreenShake('left'), 45);
        window.setTimeout(() => setScreenShake('none'), 100);

        if (livesRef.current <= 0) {
          finishRound();
        }
        return;
      }

      if (ent.kind === 'life') {
        livesRef.current = Math.min(5, livesRef.current + 1);
        setLives(livesRef.current);
        spawnCoinCollectRing(centerX, centerY);
        spawnFloatingText(centerX, centerY, '+1 LIFE', '#FB7185');
        return;
      }

      if (ent.kind === 'shield') {
        activateEnergyShield();
        spawnCoinCollectRing(centerX, centerY);
        spawnFloatingText(centerX, centerY, '5s BOMB SHIELD!', '#38BDF8');
      }
    },
    [
      activateEnergyShield,
      finishRound,
      spawnCoinCollectRing,
      spawnExplosion,
      spawnFloatingText,
      updateBestScoreIfNeeded,
    ]
  );

  const startNewRoundWithTicket = useCallback(() => {
    const currentTickets = readAndNormalizeTicketState();
    if (currentTickets.ticketsLeft <= 0) {
      setTicketState(currentTickets);
      return;
    }

    const nextTicketState: TicketStorageState = {
      ticketsLeft: currentTickets.ticketsLeft - 1,
      cycleStartMs: currentTickets.cycleStartMs ?? Date.now(),
    };
    writeTicketState(nextTicketState);
    setTicketState(nextTicketState);

    clearDynamicEntities();
    coinsTappedRef.current = 0;
    comboStreakRef.current = 0;
    roundBuildRef.current = 0;
    livesRef.current = 3;
    setCoinsTapped(0);
    setComboStreak(0);
    setRoundBuildEarned(0);
    setLives(3);
    setIsGameOver(false);
    setScreenShake('none');
    measureArena();
    gameRunningRef.current = true;
    setGameRunning(true);
  }, [
    clearDynamicEntities,
    measureArena,
    readAndNormalizeTicketState,
    writeTicketState,
  ]);

  // Spawning and 60fps falling animation loop
  useEffect(() => {
    if (!gameRunning) return;

    let entityCounter = 1;
    let animFrameId = 0;

    const createFallingSpriteNode = (
      kind: FallingItemKind,
      sizePx: number,
      x: number,
      topPx: number
    ): HTMLDivElement => {
      const wrapper = document.createElement('div');
      wrapper.style.position = 'absolute';
      wrapper.style.width = `${sizePx}px`;
      wrapper.style.height = `${sizePx}px`;
      wrapper.style.left = `${x}px`;
      wrapper.style.top = `${topPx}px`;
      wrapper.style.zIndex =
        kind === 'coin' ? '14' : kind === 'bomb' ? '12' : '15';
      wrapper.style.cursor = 'pointer';
      wrapper.style.touchAction = 'none';
      wrapper.style.userSelect = 'none';
      wrapper.style.willChange = 'transform, top, left';

      if (kind === 'coin') {
        wrapper.style.filter =
          'drop-shadow(0 6px 14px rgba(42, 171, 238, 0.55))';
      } else if (kind === 'bomb') {
        wrapper.style.filter =
          'drop-shadow(0 6px 14px rgba(244, 63, 94, 0.55))';
      } else if (kind === 'life') {
        wrapper.style.filter =
          'drop-shadow(0 0 12px rgba(244, 63, 94, 0.7))';
      } else {
        wrapper.style.filter =
          'drop-shadow(0 0 12px rgba(56, 189, 248, 0.8))';
      }

      const img = document.createElement('img');
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      img.draggable = false;
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.pointerEvents = 'none';

      if (kind === 'coin') {
        img.src = resolvedSprites.buildCoin;
        img.style.objectFit = 'cover';
        img.style.borderRadius = '9999px';
        img.style.border = '2.5px solid rgba(56, 189, 248, 0.9)';
        img.style.boxShadow =
          '0 0 16px rgba(42, 171, 238, 0.75), inset 0 0 8px rgba(255,255,255,0.35)';
        img.onerror = () => {
          if (img.src !== SVG_FALLBACK_ASSETS.buildCoin) {
            img.src = SVG_FALLBACK_ASSETS.buildCoin;
          }
        };
      } else if (kind === 'bomb') {
        img.src = resolvedSprites.bomb;
        img.style.objectFit = 'contain';
        img.onerror = () => {
          if (img.src !== SVG_FALLBACK_ASSETS.bomb) {
            img.src = SVG_FALLBACK_ASSETS.bomb;
          }
        };
      } else if (kind === 'life') {
        img.src = resolvedSprites.life;
        img.style.objectFit = 'contain';
        img.onerror = () => {
          if (img.src !== SVG_FALLBACK_ASSETS.life) {
            img.src = SVG_FALLBACK_ASSETS.life;
          }
        };
      } else {
        img.src = resolvedSprites.shield;
        img.style.objectFit = 'contain';
        img.onerror = () => {
          if (img.src !== SVG_FALLBACK_ASSETS.shield) {
            img.src = SVG_FALLBACK_ASSETS.shield;
          }
        };
      }

      wrapper.appendChild(img);
      return wrapper;
    };

    const spawnEntity = (kind: FallingItemKind) => {
      if (!gameRunningRef.current) return;
      const container = containerRef.current;
      if (!container) return;

      const { width: arenaW } = arenaSizeRef.current;
      const sizePx =
        kind === 'coin'
          ? Math.round(48 + Math.random() * 10)
          : kind === 'bomb'
          ? Math.round(46 + Math.random() * 10)
          : 44;

      const margin = 16;
      const baseX =
        margin +
        Math.random() * Math.max(20, arenaW - sizePx - margin * 2);
      const startY = -(sizePx + 12);

      const el = createFallingSpriteNode(kind, sizePx, baseX, startY);
      const speedBoost = Math.min(1.6, coinsTappedRef.current / 90);

      const entity: FallingEntity = {
        id: entityCounter++,
        kind,
        el,
        x: baseX,
        y: startY,
        baseX,
        swayAmp: 0,
        swayFreq: 0,
        swayPhase: 0,
        speed:
          kind === 'coin'
            ? 2.1 + Math.random() * 1.8 + speedBoost
            : kind === 'bomb'
            ? 2.4 + Math.random() * 2.0 + speedBoost
            : 2.0 + Math.random() * 1.4,
        rotation: 0,
        rotationSpeed:
          kind === 'bomb'
            ? (Math.random() - 0.5) * 4.5
            : (Math.random() - 0.5) * 1.8,
        size: sizePx,
        collected: false,
      };

      el.addEventListener('pointerdown', (ev) => {
        ev.stopPropagation();
        isPointerDownRef.current = true;
        triggerEntityTap(entity, true);
      });

      container.appendChild(el);
      entitiesRef.current.push(entity);
    };

    const tick = () => {
      if (!gameRunningRef.current) return;
      const container = containerRef.current;
      const { height: arenaH } = arenaSizeRef.current;

      for (let i = entitiesRef.current.length - 1; i >= 0; i--) {
        const ent = entitiesRef.current[i];
        if (ent.collected) {
          entitiesRef.current.splice(i, 1);
          continue;
        }

        ent.y += ent.speed;
        ent.rotation += ent.rotationSpeed;
        ent.x = ent.baseX;

        ent.el.style.top = `${ent.y}px`;
        if (ent.kind === 'bomb') {
          ent.el.style.transform = `rotate(${ent.rotation.toFixed(1)}deg)`;
        }

        if (ent.y > arenaH + 64) {
          if (container && ent.el.parentNode === container) {
            container.removeChild(ent.el);
          }
          entitiesRef.current.splice(i, 1);
        }
      }

      animFrameId = requestAnimationFrame(tick);
    };

    const t1 = window.setTimeout(() => spawnEntity('coin'), 120);
    const t2 = window.setTimeout(() => spawnEntity('coin'), 340);
    const t3 = window.setTimeout(() => spawnEntity('coin'), 580);

    const coinInterval = window.setInterval(() => {
      spawnEntity('coin');
      if (Math.random() > 0.42) {
        window.setTimeout(() => spawnEntity('coin'), 190);
      }
    }, 460);

    const bombInterval = window.setInterval(() => {
      spawnEntity('bomb');
    }, 1050);

    const powerUpInterval = window.setInterval(() => {
      if (Math.random() > 0.45) {
        spawnEntity(Math.random() > 0.5 ? 'shield' : 'life');
      }
    }, 6400);

    animFrameId = requestAnimationFrame(tick);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
      window.clearInterval(coinInterval);
      window.clearInterval(bombInterval);
      window.clearInterval(powerUpInterval);
      cancelAnimationFrame(animFrameId);
    };
  }, [
    gameRunning,
    resolvedSprites.bomb,
    resolvedSprites.buildCoin,
    resolvedSprites.life,
    resolvedSprites.shield,
    triggerEntityTap,
  ]);

  const checkPointerHitAt = (
    clientX: number,
    clientY: number,
    isDirectTap: boolean
  ) => {
    if (!gameRunningRef.current) return;
    const container = containerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const localX = clientX - rect.left;
    const localY = clientY - rect.top;
    const hitPadding = isDirectTap ? 16 : 12;

    for (let i = entitiesRef.current.length - 1; i >= 0; i--) {
      const ent = entitiesRef.current[i];
      if (ent.collected) continue;
      if (ent.kind === 'bomb' && !isDirectTap) continue;

      const cx = ent.x + ent.size / 2;
      const cy = ent.y + ent.size / 2;
      const radius = ent.size / 2 + hitPadding;
      const dx = localX - cx;
      const dy = localY - cy;

      if (dx * dx + dy * dy <= radius * radius) {
        triggerEntityTap(ent, isDirectTap);
        if (isDirectTap) break;
      }
    }
  };

  const handleArenaPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    isPointerDownRef.current = true;
    checkPointerHitAt(e.clientX, e.clientY, true);
  };

  const handleArenaPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!isPointerDownRef.current || !gameRunningRef.current) return;
    checkPointerHitAt(e.clientX, e.clientY, false);
  };

  const handleArenaPointerUp = () => {
    isPointerDownRef.current = false;
  };

  const handleExitToWallet = () => {
    clearDynamicEntities();
    onBack();
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="BUILD Coin Drop Game"
      className="fixed inset-0 z-50 flex items-end justify-center select-none"
    >
      {/* Blurred Dark Backdrop */}
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        onClick={() => {
          if (!gameRunning) {
            handleExitToWallet();
          }
        }}
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
      />

      {/* Bottom-to-Top Sheet Container */}
      <motion.section
        initial={{ y: '100%' }}
        animate={{ y: 0 }}
        exit={{ y: '100%' }}
        transition={{ type: 'spring', damping: 28, stiffness: 300 }}
        className="relative z-10 w-full max-w-2xl h-[93dvh] rounded-t-[34px] bg-[#131722] border-t border-white/[0.14] text-[#F8FAFC] flex flex-col overflow-hidden shadow-[0_-24px_64px_rgba(0,0,0,0.85)]"
      >
        {/* Top Ambient Telegram-Blue Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-[#2AABEE]/25 via-[#1C96D9]/10 to-transparent"
        />

        {/* Sheet Top Grab Handle & Header Bar */}
        <header className="relative z-30 px-4 pt-3 pb-2.5 border-b border-white/[0.08] shrink-0">
          <div className="w-11 h-1 rounded-full bg-white/25 mx-auto mb-2.5" />

          <div className="flex items-center justify-between gap-2">
            {/* Left: Title + Daily Tickets Pill */}
            <div className="flex items-center gap-2 min-w-0">
              <div
                title="3 Tickets every 24 hours"
                className="h-9 px-2.5 rounded-xl bg-[#1C2230] border border-amber-400/25 flex items-center gap-1.5 text-xs font-semibold shrink-0"
              >
                <img
                  src={resolvedSprites.ticket}
                  alt="Ticket"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.currentTarget.src = SVG_FALLBACK_ASSETS.ticket;
                  }}
                  className="w-4 h-4 object-contain"
                />
                <span className="font-mono-num text-amber-300 font-bold">
                  {ticketState.ticketsLeft}/{MAX_DAILY_TICKETS}
                </span>
                {ticketState.ticketsLeft < MAX_DAILY_TICKETS &&
                  msUntilTicketReset > 0 && (
                    <span className="font-mono-num text-[10px] text-slate-400 hidden sm:inline">
                      ({formatCountdownMs(msUntilTicketReset)})
                    </span>
                  )}
              </div>

              <div
                className={`h-9 px-3 rounded-xl bg-[#1C2230] border flex items-center gap-1.5 text-xs font-semibold transition-transform duration-150 ${
                  balancePulse
                    ? 'scale-105 border-emerald-400/65 shadow-[0_0_14px_rgba(16,185,129,0.35)]'
                    : 'border-[#38BDF8]/35'
                }`}
              >
                <img
                  src={resolvedSprites.buildToken}
                  alt="BUILD"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.currentTarget.src = SVG_FALLBACK_ASSETS.buildToken;
                  }}
                  className="w-4 h-4 rounded-full object-cover"
                />
                <span className="font-mono-num text-white font-bold">
                  {currentBuildBalance.toLocaleString('en-US', {
                    minimumFractionDigits: 3,
                    maximumFractionDigits: 3,
                  })}
                </span>
                <span className="text-[10px] text-[#38BDF8] font-bold">
                  BUILD
                </span>
              </div>
            </div>

            {/* Right: Finish Round Button (while playing) + Close Sheet Button */}
            <div className="flex items-center gap-2 shrink-0">
              {gameRunning && (
                <button
                  type="button"
                  onClick={finishRound}
                  title="Finish Round"
                  className="h-9 px-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-1 transition-all active:scale-95"
                >
                  <Square className="w-3 h-3 fill-current" />
                  <span>Finish</span>
                </button>
              )}

              <button
                type="button"
                onClick={handleExitToWallet}
                aria-label="Close BUILD Coin Drop"
                className="w-9 h-9 rounded-full bg-[#1C2230] hover:bg-[#242C3D] border border-white/15 flex items-center justify-center text-white transition-all active:scale-95"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>

        {/* Main Tap-to-Collect Arena Harmonized with BUILD Wallet Aesthetic */}
        <div className="relative flex-1 flex flex-col w-full p-2.5 sm:p-3.5 min-h-0">
          <div
            ref={containerRef}
            onPointerDown={handleArenaPointerDown}
            onPointerMove={handleArenaPointerMove}
            onPointerUp={handleArenaPointerUp}
            onPointerCancel={handleArenaPointerUp}
            className={`relative flex-1 w-full rounded-[30px] overflow-hidden border touch-none bg-[radial-gradient(125%_75%_at_50%_0%,rgba(42,171,238,0.30)_0%,rgba(2,132,199,0.14)_44%,#131722_100%)] transition-all duration-100 ${
              shieldActive
                ? 'border-[#38BDF8]/70 shadow-[0_20px_50px_rgba(0,0,0,0.65),inset_0_0_28px_rgba(56,189,248,0.28)]'
                : 'border-white/[0.1] shadow-[0_20px_50px_rgba(0,0,0,0.65)]'
            } ${
              screenShake === 'right'
                ? 'translate-x-2'
                : screenShake === 'left'
                ? '-translate-x-2'
                : 'translate-x-0'
            }`}
          >
            {/* Ambient Top Azure Glow */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-56 rounded-full bg-[#2AABEE]/20 blur-3xl"
            />

            {/* Signature BUILD Wallet Twinkling 4-Point Stars */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden z-0"
            >
              {ARENA_TWINKLE_STARS.map((star) => (
                <div
                  key={star.id}
                  style={{
                    left: `${star.leftPercent}%`,
                    top: `${star.topPercent}%`,
                    animationDuration: `${star.duration}s`,
                    animationDelay: `${star.delay}s`,
                  }}
                  className="airdrop-star-twinkle absolute text-white/75"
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

            {/* Top Non-Intrusive Glass HUD */}
            <div className="absolute top-3 inset-x-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
              {/* Coins Tapped & Combo Streak Pill */}
              <div className="px-3 py-1.5 rounded-2xl bg-[#1C2230]/90 backdrop-blur-md border border-white/12 flex items-center gap-2 shadow-lg">
                <Zap className="w-4 h-4 text-[#38BDF8] shrink-0" />
                <span className="font-mono-num text-sm sm:text-base font-extrabold text-white">
                  {coinsTapped}
                </span>
                {comboStreak >= 3 && (
                  <span className="px-1.5 py-0.5 rounded-md bg-emerald-500/20 border border-emerald-400/35 font-mono-num text-[10px] font-bold text-emerald-300">
                    x{comboStreak}
                  </span>
                )}
              </div>

              {/* Live Round BUILD Earnings Meter (+0.001 BUILD per coin, Max 5 BUILD / Round) */}
              <div className="px-3.5 py-1.5 rounded-2xl bg-[#1C2230]/90 backdrop-blur-md border border-[#38BDF8]/40 flex items-center gap-2.5 shadow-lg">
                <img
                  src={resolvedSprites.buildCoin}
                  alt="BUILD Coin"
                  referrerPolicy="no-referrer"
                  onError={(e) => {
                    e.currentTarget.src = SVG_FALLBACK_ASSETS.buildCoin;
                  }}
                  className="w-5 h-5 rounded-full object-cover border border-[#38BDF8]/70 shrink-0"
                />
                <div className="flex flex-col">
                  <div className="flex items-center gap-1 leading-none">
                    <span className="font-mono-num text-xs sm:text-sm font-extrabold text-emerald-300">
                      +{roundBuildEarned.toFixed(3)}
                    </span>
                    <span className="text-[10px] font-semibold text-slate-300">
                      / {MAX_BUILD_PER_ROUND} BUILD
                    </span>
                  </div>
                  <div className="w-24 h-1 rounded-full bg-white/10 overflow-hidden mt-1">
                    <div
                      style={{
                        width: `${Math.min(
                          100,
                          (roundBuildEarned / MAX_BUILD_PER_ROUND) * 100
                        )}%`,
                      }}
                      className="h-full bg-gradient-to-r from-[#2AABEE] to-emerald-400 transition-all duration-150"
                    />
                  </div>
                </div>
              </div>

              {/* Shield + Lives Pill */}
              <div className="flex items-center gap-1.5">
                {shieldActive && (
                  <div className="px-2.5 py-1.5 rounded-2xl bg-[#0EA5E9]/25 backdrop-blur-md border border-[#38BDF8]/50 flex items-center gap-1 text-[11px] font-bold text-[#38BDF8] animate-pulse">
                    <Shield className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">5s</span>
                  </div>
                )}

                <div className="px-3 py-1.5 rounded-2xl bg-[#1C2230]/90 backdrop-blur-md border border-white/12 flex items-center gap-1.5 shadow-lg">
                  <img
                    src={resolvedSprites.life}
                    alt="Lives"
                    referrerPolicy="no-referrer"
                    onError={(e) => {
                      e.currentTarget.src = SVG_FALLBACK_ASSETS.life;
                    }}
                    className="w-4 h-4 object-contain"
                  />
                  <span className="font-mono-num text-sm sm:text-base font-extrabold text-white">
                    {lives}
                  </span>
                </div>
              </div>
            </div>

            {/* Pre-Game Launch Bottom-to-Top Sheet Overlay */}
            <AnimatePresence>
              {!gameRunning && !isGameOver && (
                <motion.div
                  key="pre-game-bottom-sheet"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-25 bg-black/55 backdrop-blur-[2px] flex items-end justify-center"
                >
                  <motion.div
                    initial={{ y: '100%' }}
                    animate={{ y: 0 }}
                    exit={{ y: '100%' }}
                    transition={{ type: 'spring', damping: 28, stiffness: 300 }}
                    className="relative w-full rounded-t-[32px] bg-[#161E2E] border-t border-white/[0.14] px-5 pt-4 pb-6 text-center space-y-4 overflow-hidden shadow-[0_-20px_50px_rgba(0,0,0,0.75)]"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-[#2AABEE]/25 via-[#1C96D9]/10 to-transparent"
                    />

                    <div className="relative z-10 space-y-4 max-w-sm mx-auto">
                      <div className="w-10 h-1 rounded-full bg-white/25 mx-auto" />

                      {/* Dual Icon Header: BUILD Coin + Bomb */}
                      <div className="flex items-center justify-center gap-3">
                        <div className="relative w-14 h-14 rounded-2xl bg-gradient-to-b from-[#2AABEE]/25 to-[#0284C7]/10 border border-[#38BDF8]/40 flex items-center justify-center shadow-[0_8px_20px_rgba(42,171,238,0.25)]">
                          <img
                            src={resolvedSprites.buildCoin}
                            alt="BUILD Coin"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.src =
                                SVG_FALLBACK_ASSETS.buildCoin;
                            }}
                            className="w-10 h-10 rounded-full object-cover border-2 border-[#38BDF8]"
                          />
                        </div>

                        <div className="relative w-14 h-14 rounded-2xl bg-rose-500/15 border border-rose-400/35 flex items-center justify-center shadow-[0_8px_20px_rgba(244,63,94,0.2)]">
                          <img
                            src={resolvedSprites.bomb}
                            alt="Bomb"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.src = SVG_FALLBACK_ASSETS.bomb;
                            }}
                            className="w-10 h-10 object-contain"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <h2 className="font-display text-xl font-extrabold text-white tracking-tight">
                          BUILD Coin Drop
                        </h2>
                        <p className="text-xs text-slate-300 leading-relaxed">
                          Tap falling{' '}
                          <span className="font-semibold text-[#38BDF8]">
                            BUILD
                          </span>{' '}
                          coins to earn{' '}
                          <span className="font-mono-num font-bold text-emerald-300">
                            +0.001 BUILD
                          </span>{' '}
                          per tap (up to{' '}
                          <span className="font-mono-num font-bold text-white">
                            5 BUILD
                          </span>{' '}
                          per round) and avoid tapping bombs!
                        </p>
                      </div>

                      {/* Tickets & Round Cap Summary */}
                      <div className="grid grid-cols-2 gap-2.5 text-left">
                        <div className="rounded-2xl bg-[#131722]/90 border border-white/[0.08] p-3 flex items-center gap-2.5">
                          <img
                            src={resolvedSprites.ticket}
                            alt="Ticket"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.src = SVG_FALLBACK_ASSETS.ticket;
                            }}
                            className="w-6 h-6 object-contain shrink-0"
                          />
                          <div className="min-w-0">
                            <span className="text-[10px] text-slate-400 block">
                              Daily Tickets
                            </span>
                            <span className="font-mono-num text-xs font-extrabold text-amber-300">
                              {ticketState.ticketsLeft} / {MAX_DAILY_TICKETS}{' '}
                              Left
                            </span>
                          </div>
                        </div>

                        <div className="rounded-2xl bg-[#131722]/90 border border-white/[0.08] p-3 flex items-center gap-2.5">
                          <img
                            src={resolvedSprites.buildCoin}
                            alt="BUILD Coin"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.src =
                                SVG_FALLBACK_ASSETS.buildCoin;
                            }}
                            className="w-6 h-6 rounded-full object-cover shrink-0"
                          />
                          <div className="min-w-0">
                            <span className="text-[10px] text-slate-400 block">
                              Max / Round
                            </span>
                            <span className="font-mono-num text-xs font-extrabold text-[#38BDF8]">
                              {MAX_BUILD_PER_ROUND} BUILD
                            </span>
                          </div>
                        </div>
                      </div>

                      {/* 24h Ticket Refill Countdown if < 3 tickets */}
                      {ticketState.ticketsLeft < MAX_DAILY_TICKETS &&
                        msUntilTicketReset > 0 && (
                          <div className="rounded-xl bg-amber-500/10 border border-amber-400/25 px-3 py-2 flex items-center justify-between text-xs">
                            <span className="text-amber-200/90 flex items-center gap-1.5">
                              <Clock className="w-3.5 h-3.5 text-amber-400" />
                              <span>Next 3 Tickets Refill</span>
                            </span>
                            <span className="font-mono-num font-bold text-amber-300">
                              {formatCountdownMs(msUntilTicketReset)}
                            </span>
                          </div>
                        )}

                      {/* Launch Button */}
                      <button
                        type="button"
                        onClick={startNewRoundWithTicket}
                        disabled={ticketState.ticketsLeft <= 0}
                        className={`w-full h-12 rounded-2xl font-display text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all active:scale-95 ${
                          ticketState.ticketsLeft > 0
                            ? 'bg-gradient-to-r from-[#2AABEE] to-[#0284C7] text-white shadow-[0_10px_24px_rgba(42,171,238,0.38)] hover:brightness-110'
                            : 'bg-[#131722] text-slate-500 border border-white/10 cursor-not-allowed'
                        }`}
                      >
                        {ticketState.ticketsLeft > 0 ? (
                          <>
                            <Play className="w-4 h-4 fill-current" />
                            <span>Start Round (1 Ticket)</span>
                          </>
                        ) : (
                          <>
                            <Ticket className="w-4 h-4" />
                            <span>
                              Refills in {formatCountdownMs(msUntilTicketReset)}
                            </span>
                          </>
                        )}
                      </button>

                      {/* Quick Item Guide */}
                      <div className="pt-0.5 flex items-center justify-center gap-3.5 text-[11px] text-slate-400">
                        <span className="inline-flex items-center gap-1">
                          <img
                            src={resolvedSprites.buildCoin}
                            alt="BUILD Coin"
                            onError={(e) => {
                              e.currentTarget.src =
                                SVG_FALLBACK_ASSETS.buildCoin;
                            }}
                            className="w-4 h-4 rounded-full object-cover"
                          />
                          <span className="font-mono-num text-emerald-300 font-semibold">
                            +0.001
                          </span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Flame className="w-3.5 h-3.5 text-rose-400" />
                          <span>Bomb -1</span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Heart className="w-3.5 h-3.5 text-rose-400" />
                          <span>+1 Life</span>
                        </span>
                        <span className="inline-flex items-center gap-1">
                          <Shield className="w-3.5 h-3.5 text-[#38BDF8]" />
                          <span>Shield</span>
                        </span>
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>

            {/* Round Complete Bottom-to-Top Sheet Overlay */}
            <AnimatePresence>
              {isGameOver && (
                <motion.div
                  key="round-complete-bottom-sheet"
                  initial={{ opacity: 0 }}
                  animate={{ opacity: 1 }}
                  exit={{ opacity: 0 }}
                  className="absolute inset-0 z-30 bg-black/65 backdrop-blur-sm flex items-end justify-center"
                >
                  <motion.div
                    initial={{ y: '100%' }}
                    animate={{ y: 0 }}
                    exit={{ y: '100%' }}
                    transition={{ type: 'spring', damping: 28, stiffness: 300 }}
                    className="relative w-full rounded-t-[32px] bg-[#161E2E] border-t border-white/[0.14] px-5 pt-4 pb-6 text-center space-y-4 overflow-hidden shadow-[0_-20px_50px_rgba(0,0,0,0.85)]"
                  >
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-gradient-to-b from-[#2AABEE]/25 via-[#1C96D9]/10 to-transparent"
                    />

                    <div className="relative z-10 space-y-4 max-w-sm mx-auto">
                      <div className="w-10 h-1 rounded-full bg-white/25 mx-auto" />

                      <div className="w-13 h-13 rounded-2xl bg-[#2AABEE]/15 border border-[#38BDF8]/35 flex items-center justify-center mx-auto text-[#38BDF8]">
                        <Trophy className="w-6 h-6" />
                      </div>

                      <div className="space-y-0.5">
                        <h2 className="font-display text-xl font-extrabold text-white tracking-tight">
                          Round Complete!
                        </h2>
                        <p className="text-xs text-slate-400">
                          Your BUILD rewards were credited directly to your
                          wallet
                        </p>
                      </div>

                      {/* Highlighted BUILD Reward Box */}
                      <div className="rounded-2xl bg-gradient-to-r from-[#0F2442] to-[#112A4A] border border-[#38BDF8]/40 p-3.5 flex items-center justify-between">
                        <div className="flex items-center gap-2.5">
                          <img
                            src={resolvedSprites.buildCoin}
                            alt="BUILD"
                            referrerPolicy="no-referrer"
                            onError={(e) => {
                              e.currentTarget.src =
                                SVG_FALLBACK_ASSETS.buildCoin;
                            }}
                            className="w-8 h-8 rounded-full object-cover border border-[#38BDF8]/60"
                          />
                          <div className="text-left">
                            <span className="text-[10px] text-sky-200/80 block">
                              Round Reward (Max {MAX_BUILD_PER_ROUND} BUILD)
                            </span>
                            <span className="font-mono-num text-base font-extrabold text-emerald-300">
                              +{roundBuildEarned.toFixed(3)} BUILD
                            </span>
                          </div>
                        </div>
                        <span className="text-[10px] font-bold text-[#38BDF8]">
                          CREDITED
                        </span>
                      </div>

                      <div className="grid grid-cols-2 gap-2.5">
                        <div className="rounded-2xl bg-[#131722]/90 border border-white/[0.08] p-2.5">
                          <span className="text-[10px] text-slate-400 block">
                            Coins Collected
                          </span>
                          <span className="font-mono-num text-lg font-extrabold text-white">
                            {finalCoinsCount}
                          </span>
                        </div>
                        <div className="rounded-2xl bg-[#131722]/90 border border-white/[0.08] p-2.5">
                          <span className="text-[10px] text-slate-400 block">
                            Best Round
                          </span>
                          <span className="font-mono-num text-lg font-extrabold text-amber-400">
                            {bestCoinsTapped}
                          </span>
                        </div>
                      </div>

                      {/* Tickets Remaining Info */}
                      <div className="rounded-xl bg-[#131722]/90 border border-white/[0.08] px-3 py-2 flex items-center justify-between text-xs">
                        <span className="text-slate-300 flex items-center gap-1.5">
                          <img
                            src={resolvedSprites.ticket}
                            alt="Ticket"
                            onError={(e) => {
                              e.currentTarget.src = SVG_FALLBACK_ASSETS.ticket;
                            }}
                            className="w-4 h-4 object-contain"
                          />
                          <span>Tickets Left</span>
                        </span>
                        <span className="font-mono-num font-bold text-amber-300">
                          {ticketState.ticketsLeft} / {MAX_DAILY_TICKETS}
                        </span>
                      </div>

                      {ticketState.ticketsLeft < MAX_DAILY_TICKETS &&
                        msUntilTicketReset > 0 && (
                          <p className="text-[11px] text-slate-400 font-mono-num">
                            Next 3 tickets refill in{' '}
                            <span className="text-amber-300 font-semibold">
                              {formatCountdownMs(msUntilTicketReset)}
                            </span>
                          </p>
                        )}

                      <div className="space-y-2 pt-1">
                        <button
                          type="button"
                          onClick={startNewRoundWithTicket}
                          disabled={ticketState.ticketsLeft <= 0}
                          className={`w-full h-11 rounded-2xl font-display text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all active:scale-95 ${
                            ticketState.ticketsLeft > 0
                              ? 'bg-gradient-to-r from-[#2AABEE] to-[#0284C7] hover:brightness-110 text-white shadow-[0_8px_20px_rgba(42,171,238,0.35)]'
                              : 'bg-[#131722] text-slate-500 border border-white/10 cursor-not-allowed'
                          }`}
                        >
                          {ticketState.ticketsLeft > 0 ? (
                            <>
                              <Play className="w-4 h-4 fill-current" />
                              <span>Play Again (1 Ticket)</span>
                            </>
                          ) : (
                            <>
                              <Clock className="w-4 h-4" />
                              <span>
                                Refills in{' '}
                                {formatCountdownMs(msUntilTicketReset)}
                              </span>
                            </>
                          )}
                        </button>

                        <button
                          type="button"
                          onClick={handleExitToWallet}
                          className="w-full h-10 rounded-2xl bg-[#131722] hover:bg-[#192030] border border-white/10 text-xs font-semibold text-slate-300 transition-all active:scale-95"
                        >
                          Return to Wallet
                        </button>
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </motion.section>
    </div>
  );
};
