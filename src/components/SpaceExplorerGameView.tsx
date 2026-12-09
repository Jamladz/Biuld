import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Clock,
  Heart,
  Play,
  Shield,
  Sparkles,
  Square,
  Ticket,
  Trophy,
} from 'lucide-react';

export const MAX_BUILD_PER_ROUND = 5;
export const BUILD_PER_COIN = 0.5;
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
  | 'player'
  | 'meteor'
  | 'buildCoin'
  | 'life'
  | 'shield'
  | 'ticket'
  | 'buildToken';

// Primary local .webp paths in public/images/
// Note: buildCoin checks /images/game-build.webp, /images/game-star.webp, /images/game-star.webp.webp, and /images/token-build.webp
const LOCAL_WEBP_ASSETS: Record<AssetKey, string> = {
  player: '/images/game-player.webp',
  meteor: '/images/game-meteor.webp',
  buildCoin: '/images/game-build.webp',
  life: '/images/game-life.webp',
  shield: '/images/game-shield.webp',
  ticket: '/images/game-ticket.webp',
  buildToken: '/images/token-build.webp',
};

// Secondary local/remote fallbacks
const SECONDARY_FALLBACK_ASSETS: Partial<Record<AssetKey, string>> = {
  player: 'https://i.suar.me/rpaLz/l',
  meteor: 'https://i.suar.me/opyZ7/l',
  buildCoin: '/images/game-star.webp.webp',
  life: 'https://i.suar.me/7aEB2/l',
  shield: 'https://i.suar.me/xpreX/l',
};

// Final built-in SVG Data-URI fallbacks (guaranteed 100% visibility even offline)
const SVG_FALLBACK_ASSETS: Record<AssetKey, string> = {
  player:
    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="hull" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="%2338BDF8"/><stop offset="100%" stop-color="%230284C7"/></linearGradient></defs><path d="M32 4 L44 26 L56 44 L42 44 L38 55 L26 55 L22 44 L8 44 L20 26 Z" fill="url(%23hull)" stroke="%23E0F2FE" stroke-width="2"/><circle cx="32" cy="26" r="6" fill="%230F172A" stroke="%23E0F2FE" stroke-width="2"/><path d="M26 55 L32 63 L38 55 Z" fill="%23F59E0B"/></svg>',
  meteor:
    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><polygon points="32,6 50,14 58,32 48,52 28,58 10,46 8,24 20,10" fill="%2364748B" stroke="%2394A3B8" stroke-width="2"/><circle cx="24" cy="24" r="5" fill="%23475569"/><circle cx="40" cy="36" r="7" fill="%23475569"/><circle cx="26" cy="44" r="4" fill="%23475569"/></svg>',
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
  'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="explosionGrad" cx="50%" cy="50%" r="50%" fx="50%" fy="50%"><stop offset="0%" style="stop-color:%2338BDF8;stop-opacity:1" /><stop offset="45%" style="stop-color:%23ff8800;stop-opacity:0.95" /><stop offset="100%" style="stop-color:%23ff0000;stop-opacity:0" /></radialGradient></defs><circle cx="50" cy="50" r="50" fill="url(%23explosionGrad)" /></svg>';

interface MeteorEntity {
  id: number;
  el: HTMLDivElement;
  x: number;
  y: number;
  speed: number;
  rotation: number;
  rotationSpeed: number;
  width: number;
  height: number;
}

interface BuildCoinEntity {
  id: number;
  el: HTMLDivElement;
  x: number;
  y: number;
  speed: number;
  width: number;
  height: number;
}

interface PowerUpEntity {
  id: number;
  el: HTMLDivElement;
  x: number;
  y: number;
  speed: number;
  width: number;
  height: number;
  type: 'life' | 'shield';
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
          ? Math.max(0, Math.min(MAX_DAILY_TICKETS, Math.floor(parsed.ticketsLeft)))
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

  const [isLoadingAssets, setIsLoadingAssets] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [resolvedSprites, setResolvedSprites] = useState<
    Record<AssetKey, string>
  >({
    player: SVG_FALLBACK_ASSETS.player,
    meteor: SVG_FALLBACK_ASSETS.meteor,
    buildCoin: '/images/token-build.webp',
    life: SVG_FALLBACK_ASSETS.life,
    shield: SVG_FALLBACK_ASSETS.shield,
    ticket: '/images/game-ticket.webp',
    buildToken: '/images/token-build.webp',
  });

  const [ticketState, setTicketState] = useState<TicketStorageState>(() =>
    readAndNormalizeTicketState()
  );
  const [nowMs, setNowMs] = useState(() => Date.now());

  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState<number>(readBestScore);
  const [roundBuildEarned, setRoundBuildEarned] = useState(0);
  const [lives, setLives] = useState(3);
  const [gameRunning, setGameRunning] = useState(false);
  const [isGameOver, setIsGameOver] = useState(false);
  const [finalScore, setFinalScore] = useState(0);
  const [shieldActive, setShieldActive] = useState(false);
  const [screenShake, setScreenShake] = useState<'none' | 'left' | 'right'>(
    'none'
  );

  const containerRef = useRef<HTMLDivElement | null>(null);
  const playerRef = useRef<HTMLDivElement | null>(null);
  const shieldRef = useRef<HTMLDivElement | null>(null);
  const starsLayerRef = useRef<HTMLDivElement | null>(null);
  const onEarnBuildRewardRef = useRef(onEarnBuildReward);
  useEffect(() => {
    onEarnBuildRewardRef.current = onEarnBuildReward;
  }, [onEarnBuildReward]);

  // Mutable 60fps engine refs
  const gameRunningRef = useRef(false);
  const shieldActiveRef = useRef(false);
  const scoreRef = useRef(0);
  const roundBuildRef = useRef(0);
  const livesRef = useRef(3);
  const playerPosRef = useRef({
    x: 0,
    y: 0,
    targetX: 0,
    targetY: 0,
    width: 56,
    height: 56,
    tilt: 0,
  });
  const arenaSizeRef = useRef({ width: 360, height: 540 });
  const meteorsRef = useRef<MeteorEntity[]>([]);
  const coinsRef = useRef<BuildCoinEntity[]>([]);
  const powerUpsRef = useRef<PowerUpEntity[]>([]);
  const shieldTimeoutRef = useRef<number | null>(null);
  const activeKeysRef = useRef<Set<string>>(new Set());
  const pointerDragRef = useRef<{
    active: boolean;
    pointerId: number | null;
    offsetX: number;
    offsetY: number;
  }>({
    active: false,
    pointerId: null,
    offsetX: 0,
    offsetY: 0,
  });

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

  // Preload local .webp assets first -> secondary fallback -> SVG Data-URI fallback
  // Also verifies image naturalWidth > 1 so 1x1 blank responses are rejected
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
      setLoadingProgress(Math.round((completed / total) * 100));
      if (completed >= total) {
        setResolvedSprites({ ...resolved });
        window.setTimeout(() => {
          if (!isCancelled) {
            setIsLoadingAssets(false);
          }
        }, 150);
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
            } else {
              markLoaded(key, SVG_FALLBACK_ASSETS[key]);
            }
          };
          secImg.onerror = () => markLoaded(key, SVG_FALLBACK_ASSETS[key]);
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

  // Build starfield layer background
  useEffect(() => {
    const layer = starsLayerRef.current;
    if (!layer) return;
    const gradients: string[] = [];
    for (let i = 0; i < 110; i++) {
      const x = (Math.random() * 100).toFixed(1);
      const y = (Math.random() * 100).toFixed(1);
      const size = (Math.random() * 1.9 + 0.9).toFixed(1);
      const opacity = (Math.random() * 0.75 + 0.2).toFixed(2);
      gradients.push(
        `radial-gradient(${size}px ${size}px at ${x}% ${y}%, rgba(255,255,255,${opacity}), rgba(0,0,0,0))`
      );
    }
    layer.style.backgroundImage = gradients.join(', ');
  }, []);

  const syncPlayerDom = useCallback(() => {
    const playerEl = playerRef.current;
    if (!playerEl) return;
    const { x, y, width, height, tilt } = playerPosRef.current;
    playerEl.style.left = `${x}px`;
    playerEl.style.top = `${y}px`;
    playerEl.style.transform = `rotate(${tilt.toFixed(1)}deg)`;

    const shieldEl = shieldRef.current;
    if (shieldEl && shieldActiveRef.current) {
      const shieldSize = Math.round(width * 1.42);
      shieldEl.style.width = `${shieldSize}px`;
      shieldEl.style.height = `${shieldSize}px`;
      shieldEl.style.left = `${x - (shieldSize - width) / 2}px`;
      shieldEl.style.top = `${y - (shieldSize - height) / 2}px`;
    }
  }, []);

  const measureArenaAndInitPlayer = useCallback(
    (preserveNormalizedPos = false) => {
      const container = containerRef.current;
      const playerEl = playerRef.current;
      if (!container || !playerEl) return;

      const prevW = arenaSizeRef.current.width || container.clientWidth || 360;
      const prevH = arenaSizeRef.current.height || container.clientHeight || 540;

      const width = container.clientWidth || 360;
      const height = container.clientHeight || 540;
      const pWidth = playerEl.offsetWidth || 56;
      const pHeight = playerEl.offsetHeight || 56;

      arenaSizeRef.current = { width, height };

      if (preserveNormalizedPos && prevW > 0 && prevH > 0) {
        const nextX = Math.max(
          0,
          Math.min(width - pWidth, (playerPosRef.current.x / prevW) * width)
        );
        const nextY = Math.max(
          0,
          Math.min(height - pHeight, (playerPosRef.current.y / prevH) * height)
        );
        playerPosRef.current = {
          x: nextX,
          y: nextY,
          targetX: nextX,
          targetY: nextY,
          width: pWidth,
          height: pHeight,
          tilt: 0,
        };
      } else {
        const startX = width / 2 - pWidth / 2;
        const startY = Math.max(20, height - pHeight - 36);
        playerPosRef.current = {
          x: startX,
          y: startY,
          targetX: startX,
          targetY: startY,
          width: pWidth,
          height: pHeight,
          tilt: 0,
        };
      }

      syncPlayerDom();
    },
    [syncPlayerDom]
  );

  useEffect(() => {
    if (isLoadingAssets) return;
    measureArenaAndInitPlayer(false);

    const handleResize = () => {
      measureArenaAndInitPlayer(true);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [isLoadingAssets, measureArenaAndInitPlayer]);

  const clearDynamicEntities = useCallback(() => {
    const container = containerRef.current;
    meteorsRef.current.forEach((m) => {
      if (container && m.el.parentNode === container) {
        container.removeChild(m.el);
      }
    });
    coinsRef.current.forEach((c) => {
      if (container && c.el.parentNode === container) {
        container.removeChild(c.el);
      }
    });
    powerUpsRef.current.forEach((p) => {
      if (container && p.el.parentNode === container) {
        container.removeChild(p.el);
      }
    });
    meteorsRef.current = [];
    coinsRef.current = [];
    powerUpsRef.current = [];

    if (shieldTimeoutRef.current) {
      window.clearTimeout(shieldTimeoutRef.current);
      shieldTimeoutRef.current = null;
    }
    shieldActiveRef.current = false;
    setShieldActive(false);
  }, []);

  const updateBestScoreIfNeeded = useCallback(
    (candidateScore: number) => {
      setBestScore((prevBest) => {
        if (candidateScore > prevBest) {
          try {
            localStorage.setItem(highScoreStorageKey, String(candidateScore));
          } catch {
            // Ignore storage errors
          }
          return candidateScore;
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
    const size = 68;
    explosion.style.position = 'absolute';
    explosion.style.width = `${size}px`;
    explosion.style.height = `${size}px`;
    explosion.style.left = `${x - size / 2}px`;
    explosion.style.top = `${y - size / 2}px`;
    explosion.style.backgroundImage = `url('${EXPLOSION_DATA_URI}')`;
    explosion.style.backgroundSize = 'contain';
    explosion.style.backgroundRepeat = 'no-repeat';
    explosion.style.pointerEvents = 'none';
    explosion.style.zIndex = '18';
    explosion.style.transition =
      'transform 0.42s ease-out, opacity 0.42s ease-out';
    explosion.style.transform = 'scale(0.2)';
    explosion.style.opacity = '1';
    container.appendChild(explosion);

    requestAnimationFrame(() => {
      explosion.style.transform = 'scale(1.6)';
      explosion.style.opacity = '0';
    });

    window.setTimeout(() => {
      if (explosion.parentNode === container) {
        container.removeChild(explosion);
      }
    }, 440);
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
      effect.style.fontSize = '14px';
      effect.style.fontWeight = '800';
      effect.style.fontFamily = "'JetBrains Mono', monospace";
      effect.style.transform = 'translate(-50%, -50%)';
      effect.style.zIndex = '22';
      effect.style.pointerEvents = 'none';
      effect.style.textShadow = '0 2px 8px rgba(0,0,0,0.9)';
      effect.style.transition =
        'transform 0.48s ease-out, opacity 0.48s ease-out';
      effect.style.opacity = '1';
      container.appendChild(effect);

      requestAnimationFrame(() => {
        effect.style.transform = 'translate(-50%, -175%)';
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
    syncPlayerDom();

    if (shieldTimeoutRef.current) {
      window.clearTimeout(shieldTimeoutRef.current);
    }
    shieldTimeoutRef.current = window.setTimeout(() => {
      shieldActiveRef.current = false;
      setShieldActive(false);
      shieldTimeoutRef.current = null;
    }, 5000);
  }, [syncPlayerDom]);

  const finishRound = useCallback(() => {
    gameRunningRef.current = false;
    setGameRunning(false);
    setFinalScore(scoreRef.current);
    updateBestScoreIfNeeded(scoreRef.current);
    setIsGameOver(true);
  }, [updateBestScoreIfNeeded]);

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
    scoreRef.current = 0;
    roundBuildRef.current = 0;
    livesRef.current = 3;
    setScore(0);
    setRoundBuildEarned(0);
    setLives(3);
    setIsGameOver(false);
    setScreenShake('none');
    measureArenaAndInitPlayer(false);
    gameRunningRef.current = true;
    setGameRunning(true);
  }, [
    clearDynamicEntities,
    measureArenaAndInitPlayer,
    readAndNormalizeTicketState,
    writeTicketState,
  ]);

  // Spawning and 60fps loop when gameRunning is true
  useEffect(() => {
    if (!gameRunning) return;

    let entityCounter = 1;
    let animFrameId = 0;

    // Helper that creates a resilient <img> inside an entity wrapper so CSS background-image hotlink blocks never hide sprites
    const createEntitySpriteNode = (
      sizePx: number,
      x: number,
      topPx: number,
      primarySrc: string,
      fallbackSvgSrc: string,
      zIndex: string,
      glowFilter?: string,
      isRoundCoin = false
    ): HTMLDivElement => {
      const wrapper = document.createElement('div');
      wrapper.style.position = 'absolute';
      wrapper.style.width = `${sizePx}px`;
      wrapper.style.height = `${sizePx}px`;
      wrapper.style.left = `${x}px`;
      wrapper.style.top = `${topPx}px`;
      wrapper.style.zIndex = zIndex;
      wrapper.style.pointerEvents = 'none';
      wrapper.style.willChange = 'transform, top';
      if (glowFilter) {
        wrapper.style.filter = glowFilter;
      }

      const img = document.createElement('img');
      img.src = primarySrc;
      img.alt = '';
      img.referrerPolicy = 'no-referrer';
      img.draggable = false;
      img.style.width = '100%';
      img.style.height = '100%';
      img.style.objectFit = isRoundCoin ? 'cover' : 'contain';
      if (isRoundCoin) {
        img.style.borderRadius = '9999px';
        img.style.border = '2px solid rgba(56, 189, 248, 0.85)';
        img.style.boxShadow = '0 0 12px rgba(42, 171, 238, 0.75)';
      }
      img.onerror = () => {
        if (img.src !== fallbackSvgSrc) {
          img.src = fallbackSvgSrc;
        }
      };

      wrapper.appendChild(img);
      return wrapper;
    };

    const spawnMeteor = () => {
      if (!gameRunningRef.current) return;
      const container = containerRef.current;
      if (!container) return;

      const { width: arenaW } = arenaSizeRef.current;
      const sizePx = Math.round(36 + Math.random() * 22);
      const x = Math.random() * Math.max(12, arenaW - sizePx);

      const el = createEntitySpriteNode(
        sizePx,
        x,
        -(sizePx + 10),
        resolvedSprites.meteor,
        SVG_FALLBACK_ASSETS.meteor,
        '8'
      );
      container.appendChild(el);

      const difficultyBoost = Math.min(2.2, scoreRef.current / 180);
      meteorsRef.current.push({
        id: entityCounter++,
        el,
        x,
        y: -(sizePx + 10),
        speed: 2.7 + Math.random() * 3.1 + difficultyBoost,
        rotation: 0,
        rotationSpeed: (Math.random() - 0.5) * 8.5,
        width: sizePx,
        height: sizePx,
      });
    };

    // Spawn collectible BUILD coin
    const spawnBuildCoin = () => {
      if (!gameRunningRef.current) return;
      const container = containerRef.current;
      if (!container) return;

      const { width: arenaW } = arenaSizeRef.current;
      const sizePx = 38;
      const x = Math.random() * Math.max(12, arenaW - sizePx);

      const el = createEntitySpriteNode(
        sizePx,
        x,
        -44,
        resolvedSprites.buildCoin,
        SVG_FALLBACK_ASSETS.buildCoin,
        '9',
        'drop-shadow(0 0 10px rgba(56, 189, 248, 0.75))',
        true
      );
      container.appendChild(el);

      coinsRef.current.push({
        id: entityCounter++,
        el,
        x,
        y: -44,
        speed: 2.2 + Math.random() * 2.1,
        width: sizePx,
        height: sizePx,
      });
    };

    const spawnPowerUp = () => {
      if (!gameRunningRef.current || Math.random() > 0.5) return;
      const container = containerRef.current;
      if (!container) return;

      const { width: arenaW } = arenaSizeRef.current;
      const sizePx = 36;
      const x = Math.random() * Math.max(12, arenaW - sizePx);
      const type: 'life' | 'shield' = Math.random() > 0.5 ? 'life' : 'shield';

      const el = createEntitySpriteNode(
        sizePx,
        x,
        -46,
        type === 'life' ? resolvedSprites.life : resolvedSprites.shield,
        type === 'life'
          ? SVG_FALLBACK_ASSETS.life
          : SVG_FALLBACK_ASSETS.shield,
        '9',
        type === 'life'
          ? 'drop-shadow(0 0 10px rgba(244, 63, 94, 0.65))'
          : 'drop-shadow(0 0 10px rgba(56, 189, 248, 0.75))'
      );
      container.appendChild(el);

      powerUpsRef.current.push({
        id: entityCounter++,
        el,
        x,
        y: -46,
        speed: 1.7 + Math.random() * 1.6,
        width: sizePx,
        height: sizePx,
        type,
      });
    };

    const checkOverlap = (
      x1: number,
      y1: number,
      w1: number,
      h1: number,
      x2: number,
      y2: number,
      w2: number,
      h2: number,
      pad = 6
    ) => {
      return (
        x1 + pad < x2 + w2 - pad &&
        x1 + w1 - pad > x2 + pad &&
        y1 + pad < y2 + h2 - pad &&
        y1 + h1 - pad > y2 + pad
      );
    };

    const tick = () => {
      if (!gameRunningRef.current) return;
      const container = containerRef.current;
      const { width: arenaW, height: arenaH } = arenaSizeRef.current;
      const p = playerPosRef.current;

      // Keyboard input updates targetX/targetY
      const keys = activeKeysRef.current;
      const moveStep = 6.2;
      let keyDx = 0;
      let keyDy = 0;
      if (keys.has('ArrowLeft') || keys.has('a') || keys.has('A'))
        keyDx -= moveStep;
      if (keys.has('ArrowRight') || keys.has('d') || keys.has('D'))
        keyDx += moveStep;
      if (keys.has('ArrowUp') || keys.has('w') || keys.has('W'))
        keyDy -= moveStep;
      if (keys.has('ArrowDown') || keys.has('s') || keys.has('S'))
        keyDy += moveStep;

      if (keyDx !== 0 || keyDy !== 0) {
        p.targetX = Math.max(0, Math.min(arenaW - p.width, p.targetX + keyDx));
        p.targetY = Math.max(
          48,
          Math.min(arenaH - p.height, p.targetY + keyDy)
        );
      }

      // Silky-smooth interpolation towards target position for effortless control
      const diffX = p.targetX - p.x;
      const diffY = p.targetY - p.y;
      if (Math.abs(diffX) > 0.1 || Math.abs(diffY) > 0.1) {
        p.x += diffX * 0.34;
        p.y += diffY * 0.34;
        p.tilt = Math.max(-24, Math.min(24, diffX * 0.85));
        syncPlayerDom();
      } else if (Math.abs(p.tilt) > 0.2) {
        p.tilt *= 0.82;
        syncPlayerDom();
      }

      // 1. Update meteors
      for (let i = meteorsRef.current.length - 1; i >= 0; i--) {
        const m = meteorsRef.current[i];
        m.y += m.speed;
        m.rotation += m.rotationSpeed;
        m.el.style.top = `${m.y}px`;
        m.el.style.transform = `rotate(${m.rotation}deg)`;

        if (
          checkOverlap(
            p.x,
            p.y,
            p.width,
            p.height,
            m.x,
            m.y,
            m.width,
            m.height,
            7
          )
        ) {
          spawnExplosion(m.x + m.width / 2, m.y + m.height / 2);
          if (container && m.el.parentNode === container) {
            container.removeChild(m.el);
          }
          meteorsRef.current.splice(i, 1);

          if (shieldActiveRef.current) {
            spawnFloatingText(
              m.x + m.width / 2,
              m.y + m.height / 2,
              'SHIELD BLOCK',
              '#38BDF8'
            );
            continue;
          }

          livesRef.current -= 1;
          setLives(livesRef.current);

          setScreenShake('right');
          window.setTimeout(() => setScreenShake('left'), 45);
          window.setTimeout(() => setScreenShake('none'), 100);

          if (livesRef.current <= 0) {
            finishRound();
            return;
          }
          continue;
        }

        if (m.y > arenaH + 60) {
          if (container && m.el.parentNode === container) {
            container.removeChild(m.el);
          }
          meteorsRef.current.splice(i, 1);
        }
      }

      // 2. Update collectible BUILD coins (+10 Score & immediate +0.5 BUILD credited to wallet up to 5 BUILD/round)
      for (let i = coinsRef.current.length - 1; i >= 0; i--) {
        const c = coinsRef.current[i];
        c.y += c.speed;
        c.el.style.top = `${c.y}px`;

        if (
          checkOverlap(
            p.x,
            p.y,
            p.width,
            p.height,
            c.x,
            c.y,
            c.width,
            c.height,
            2
          )
        ) {
          scoreRef.current += 10;
          setScore(scoreRef.current);
          updateBestScoreIfNeeded(scoreRef.current);

          const prevBuild = roundBuildRef.current;
          const remainingAllowance = Math.max(
            0,
            Number((MAX_BUILD_PER_ROUND - prevBuild).toFixed(2))
          );
          const incrementalBuild = Math.min(BUILD_PER_COIN, remainingAllowance);

          if (incrementalBuild > 0) {
            const nextBuild = Number(
              (prevBuild + incrementalBuild).toFixed(2)
            );
            roundBuildRef.current = nextBuild;
            setRoundBuildEarned(nextBuild);
            // Credit immediately to wallet so the user sees their BUILD balance increase live inside the game!
            onEarnBuildRewardRef.current(incrementalBuild);
          }

          if (container && c.el.parentNode === container) {
            container.removeChild(c.el);
          }
          coinsRef.current.splice(i, 1);

          const floatingLabel =
            incrementalBuild > 0
              ? `+${incrementalBuild} BUILD`
              : 'MAX 5 BUILD (+10 PTS)';
          const floatingColor =
            incrementalBuild > 0 ? '#38BDF8' : '#FACC15';

          spawnFloatingText(
            c.x + c.width / 2,
            c.y + c.height / 2,
            floatingLabel,
            floatingColor
          );
          continue;
        }

        if (c.y > arenaH + 50) {
          if (container && c.el.parentNode === container) {
            container.removeChild(c.el);
          }
          coinsRef.current.splice(i, 1);
        }
      }

      // 3. Update power-ups
      for (let i = powerUpsRef.current.length - 1; i >= 0; i--) {
        const pw = powerUpsRef.current[i];
        pw.y += pw.speed;
        pw.el.style.top = `${pw.y}px`;

        if (
          checkOverlap(
            p.x,
            p.y,
            p.width,
            p.height,
            pw.x,
            pw.y,
            pw.width,
            pw.height,
            2
          )
        ) {
          if (pw.type === 'life') {
            livesRef.current = Math.min(5, livesRef.current + 1);
            setLives(livesRef.current);
            spawnFloatingText(
              pw.x + pw.width / 2,
              pw.y + pw.height / 2,
              'LIFE +1',
              '#FB7185'
            );
          } else {
            activateEnergyShield();
            spawnFloatingText(
              pw.x + pw.width / 2,
              pw.y + pw.height / 2,
              'SHIELD 5s!',
              '#38BDF8'
            );
          }

          if (container && pw.el.parentNode === container) {
            container.removeChild(pw.el);
          }
          powerUpsRef.current.splice(i, 1);
          continue;
        }

        if (pw.y > arenaH + 50) {
          if (container && pw.el.parentNode === container) {
            container.removeChild(pw.el);
          }
          powerUpsRef.current.splice(i, 1);
        }
      }

      animFrameId = requestAnimationFrame(tick);
    };

    // Spawn initial BUILD coin right away so the player sees collectible BUILD coins immediately
    const initialCoinTimer = window.setTimeout(spawnBuildCoin, 250);
    const meteorTimer = window.setInterval(spawnMeteor, 820);
    const coinTimer = window.setInterval(spawnBuildCoin, 980);
    const powerUpTimer = window.setInterval(spawnPowerUp, 6200);
    animFrameId = requestAnimationFrame(tick);

    return () => {
      window.clearTimeout(initialCoinTimer);
      window.clearInterval(meteorTimer);
      window.clearInterval(coinTimer);
      window.clearInterval(powerUpTimer);
      cancelAnimationFrame(animFrameId);
    };
  }, [
    activateEnergyShield,
    finishRound,
    gameRunning,
    resolvedSprites.buildCoin,
    resolvedSprites.life,
    resolvedSprites.meteor,
    resolvedSprites.shield,
    spawnExplosion,
    spawnFloatingText,
    syncPlayerDom,
    updateBestScoreIfNeeded,
  ]);

  // Keyboard listeners
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      activeKeysRef.current.add(e.key);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      activeKeysRef.current.delete(e.key);
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, []);

  // Effortless relative touch / pointer drag anywhere on the arena
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!gameRunningRef.current) return;
    const container = containerRef.current;
    if (!container) return;

    try {
      container.setPointerCapture(e.pointerId);
    } catch {
      // Ignore if pointer capture is unsupported
    }

    const rect = container.getBoundingClientRect();
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;
    const p = playerPosRef.current;

    pointerDragRef.current = {
      active: true,
      pointerId: e.pointerId,
      offsetX: localX - p.targetX,
      offsetY: localY - p.targetY,
    };
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (
      !gameRunningRef.current ||
      !pointerDragRef.current.active ||
      pointerDragRef.current.pointerId !== e.pointerId
    ) {
      return;
    }
    const container = containerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;
    const p = playerPosRef.current;
    const { width: arenaW, height: arenaH } = arenaSizeRef.current;

    const nextTargetX = Math.max(
      0,
      Math.min(arenaW - p.width, localX - pointerDragRef.current.offsetX)
    );
    const nextTargetY = Math.max(
      48,
      Math.min(arenaH - p.height - 6, localY - pointerDragRef.current.offsetY)
    );

    p.targetX = nextTargetX;
    p.targetY = nextTargetY;
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerDragRef.current.pointerId === e.pointerId) {
      pointerDragRef.current.active = false;
      pointerDragRef.current.pointerId = null;
    }
  };

  const handleExitToWallet = () => {
    clearDynamicEntities();
    onBack();
  };

  return (
    <section
      aria-label="Space Explorer Galactic Adventure"
      className="h-[100dvh] w-full flex flex-col bg-[#131722] text-[#F8FAFC] select-none overflow-hidden"
    >
      {/* Compact Top App Header — all action buttons stay up here so the gameplay arena has ZERO intrusive controls */}
      <header className="relative z-30 px-3.5 py-2.5 bg-[#131722]/95 border-b border-white/[0.08] backdrop-blur-md shrink-0">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={handleExitToWallet}
            className="h-9 px-3 rounded-xl bg-[#1C2230] hover:bg-[#242C3D] border border-white/10 text-xs font-semibold text-white flex items-center gap-1.5 transition-all active:scale-95 shrink-0"
          >
            <ArrowLeft className="w-4 h-4 text-[#38BDF8]" />
            <span>Wallet</span>
          </button>

          {/* Daily Tickets Pill (3 Tickets / 24h) + Live Wallet BUILD Balance */}
          <div className="flex items-center gap-2">
            <div
              title="3 Tickets every 24 hours"
              className="h-9 px-2.5 rounded-xl bg-[#1C2230] border border-amber-400/25 flex items-center gap-1.5 text-xs font-semibold"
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

            <div className="h-9 px-2.5 rounded-xl bg-[#1C2230] border border-[#38BDF8]/30 flex items-center gap-1.5 text-xs font-semibold">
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
                  maximumFractionDigits: 1,
                })}
              </span>
              <span className="text-[10px] text-[#38BDF8] font-bold">
                BUILD
              </span>
            </div>

            {/* Tiny End-Round Button ONLY in top bar while playing so bottom screen stays 100% clear */}
            {gameRunning && (
              <button
                type="button"
                onClick={finishRound}
                title="Finish Round"
                className="h-9 px-2.5 rounded-xl bg-rose-500/15 hover:bg-rose-500/25 border border-rose-500/30 text-rose-300 text-xs font-semibold flex items-center gap-1 transition-all active:scale-95"
              >
                <Square className="w-3 h-3 fill-current" />
                <span className="hidden sm:inline">Finish</span>
              </button>
            )}
          </div>
        </div>
      </header>

      {/* Full-Height Obstacle-Free Galactic Arena */}
      <div className="relative flex-1 flex flex-col max-w-2xl w-full mx-auto p-2.5 sm:p-3.5 min-h-0">
        <div
          ref={containerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUpOrCancel}
          onPointerCancel={handlePointerUpOrCancel}
          className={`relative flex-1 w-full rounded-3xl overflow-hidden border border-white/[0.1] shadow-[0_20px_50px_rgba(0,0,0,0.65)] touch-none bg-[radial-gradient(ellipse_at_center,#0F1C3F_0%,#070B19_65%,#03050C_100%)] transition-transform duration-75 ${
            gameRunning ? 'cursor-grab active:cursor-grabbing' : ''
          } ${
            screenShake === 'right'
              ? 'translate-x-2'
              : screenShake === 'left'
              ? '-translate-x-2'
              : 'translate-x-0'
          }`}
        >
          {/* Animated Starfield Backdrop */}
          <div
            ref={starsLayerRef}
            aria-hidden="true"
            className="absolute inset-0 pointer-events-none opacity-85"
          />

          {/* Subtle Cosmic Nebula Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-56 rounded-full bg-[#2AABEE]/15 blur-3xl"
          />

          {/* Top Non-Intrusive In-Game HUD (pointer-events-none so it never blocks dragging) */}
          <div className="absolute top-3 inset-x-3 z-20 flex items-center justify-between gap-2 pointer-events-none">
            {/* Score Pill */}
            <div className="px-3 py-1.5 rounded-2xl bg-[#131722]/80 backdrop-blur-md border border-white/12 flex items-center gap-2 shadow-lg">
              <Trophy className="w-4 h-4 text-amber-400 shrink-0" />
              <span className="font-mono-num text-sm sm:text-base font-extrabold text-white">
                {score}
              </span>
            </div>

            {/* Live Round BUILD Earnings Meter (Max 5 BUILD / Round) */}
            <div className="px-3 py-1.5 rounded-2xl bg-[#131722]/85 backdrop-blur-md border border-[#38BDF8]/35 flex items-center gap-2 shadow-lg">
              <img
                src={resolvedSprites.buildCoin}
                alt="BUILD Coin"
                referrerPolicy="no-referrer"
                onError={(e) => {
                  e.currentTarget.src = SVG_FALLBACK_ASSETS.buildCoin;
                }}
                className="w-5 h-5 rounded-full object-cover border border-[#38BDF8]/60"
              />
              <div className="flex flex-col">
                <div className="flex items-center gap-1 leading-none">
                  <span className="font-mono-num text-xs sm:text-sm font-extrabold text-emerald-300">
                    +{roundBuildEarned.toFixed(1)}
                  </span>
                  <span className="text-[10px] font-semibold text-slate-300">
                    / {MAX_BUILD_PER_ROUND} BUILD
                  </span>
                </div>
                <div className="w-20 h-1 rounded-full bg-white/10 overflow-hidden mt-1">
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

              <div className="px-3 py-1.5 rounded-2xl bg-[#131722]/80 backdrop-blur-md border border-white/12 flex items-center gap-1.5 shadow-lg">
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

          {/* Player Spaceship (uses resilient <img> inside positioned container) */}
          <div
            ref={playerRef}
            className="absolute w-14 h-14 z-10 pointer-events-none drop-shadow-[0_0_12px_rgba(56,189,248,0.85)]"
          >
            <img
              src={resolvedSprites.player}
              alt="Spaceship"
              referrerPolicy="no-referrer"
              draggable={false}
              onError={(e) => {
                e.currentTarget.src = SVG_FALLBACK_ASSETS.player;
              }}
              className="w-full h-full object-contain"
            />
          </div>

          {/* Energy Shield Ring around Player */}
          {shieldActive && (
            <div
              ref={shieldRef}
              className="absolute rounded-full border-2 border-[#38BDF8] shadow-[0_0_24px_6px_rgba(56,189,248,0.45)] z-10 pointer-events-none animate-pulse"
            />
          )}

          {/* Pre-Game Launch Overlay (ONLY visible before starting so zero buttons clutter the screen during play) */}
          {!gameRunning && !isGameOver && !isLoadingAssets && (
            <div className="absolute inset-0 z-25 bg-[#080C16]/75 backdrop-blur-sm flex flex-col items-center justify-center p-5 text-center">
              <div className="w-full max-w-xs rounded-3xl bg-[#1C2230]/95 border border-white/12 p-5 space-y-4 shadow-[0_20px_50px_rgba(0,0,0,0.75)]">
                <div className="flex items-center justify-center gap-3">
                  <div className="w-14 h-14 rounded-2xl bg-[#2AABEE]/15 border border-[#38BDF8]/35 flex items-center justify-center">
                    <img
                      src={resolvedSprites.player}
                      alt="Spaceship"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.src = SVG_FALLBACK_ASSETS.player;
                      }}
                      className="w-10 h-10 object-contain drop-shadow-[0_4px_10px_rgba(56,189,248,0.6)]"
                    />
                  </div>
                </div>

                <div className="space-y-1">
                  <h2 className="font-display text-xl font-extrabold text-white tracking-tight">
                    Space Explorer
                  </h2>
                  <p className="text-xs text-slate-300 leading-relaxed">
                    Slide your finger anywhere to pilot your ship, dodge meteors,
                    and collect{' '}
                    <span className="font-semibold text-[#38BDF8]">BUILD</span>{' '}
                    coins (up to{' '}
                    <span className="font-mono-num font-bold text-emerald-300">
                      5 BUILD
                    </span>{' '}
                    per round).
                  </p>
                </div>

                {/* Tickets & Round Cap Summary */}
                <div className="grid grid-cols-2 gap-2 text-left">
                  <div className="rounded-2xl bg-[#131722] border border-white/[0.07] p-2.5 flex items-center gap-2">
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
                        {ticketState.ticketsLeft} / {MAX_DAILY_TICKETS} Left
                      </span>
                    </div>
                  </div>

                  <div className="rounded-2xl bg-[#131722] border border-white/[0.07] p-2.5 flex items-center gap-2">
                    <img
                      src={resolvedSprites.buildCoin}
                      alt="BUILD Coin"
                      referrerPolicy="no-referrer"
                      onError={(e) => {
                        e.currentTarget.src = SVG_FALLBACK_ASSETS.buildCoin;
                      }}
                      className="w-6 h-6 rounded-full object-cover shrink-0"
                    />
                    <div className="min-w-0">
                      <span className="text-[10px] text-slate-400 block">
                        Max Reward
                      </span>
                      <span className="font-mono-num text-xs font-extrabold text-[#38BDF8]">
                        {MAX_BUILD_PER_ROUND} BUILD / Round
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
                      <span>Start Mission (1 Ticket)</span>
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
                <div className="pt-1 flex items-center justify-center gap-4 text-[11px] text-slate-400">
                  <span className="inline-flex items-center gap-1">
                    <img
                      src={resolvedSprites.buildCoin}
                      alt="BUILD Coin"
                      onError={(e) => {
                        e.currentTarget.src = SVG_FALLBACK_ASSETS.buildCoin;
                      }}
                      className="w-4 h-4 rounded-full object-cover"
                    />
                    <span className="text-emerald-300 font-semibold">
                      +0.5 BUILD
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Heart className="w-3.5 h-3.5 text-rose-400" />
                    <span>+1 Life</span>
                  </span>
                  <span className="inline-flex items-center gap-1">
                    <Shield className="w-3.5 h-3.5 text-[#38BDF8]" />
                    <span>5s Shield</span>
                  </span>
                </div>
              </div>
            </div>
          )}

          {/* Asset Loading Screen Overlay */}
          {isLoadingAssets && (
            <div className="absolute inset-0 z-40 bg-[#0B0F1A] flex flex-col items-center justify-center p-6 text-center space-y-4">
              <div className="w-14 h-14 rounded-2xl bg-[#2AABEE]/15 border border-[#38BDF8]/30 flex items-center justify-center text-[#38BDF8]">
                <Sparkles className="w-7 h-7 animate-spin" />
              </div>
              <div className="space-y-1">
                <h2 className="font-display text-lg font-bold text-white">
                  Loading Galactic Arena...
                </h2>
                <p className="text-xs text-slate-400">
                  Preparing starship thrusters & BUILD coins
                </p>
              </div>
              <div className="w-64 max-w-full h-2.5 rounded-full bg-[#1C2230] overflow-hidden border border-white/10">
                <div
                  style={{ width: `${loadingProgress}%` }}
                  className="h-full bg-gradient-to-r from-[#2AABEE] to-[#38BDF8] transition-all duration-200"
                />
              </div>
            </div>
          )}

          {/* Game Over Overlay Modal */}
          {isGameOver && (
            <div className="absolute inset-0 z-30 bg-[#090D16]/90 backdrop-blur-md flex flex-col items-center justify-center p-5 text-center">
              <div className="w-full max-w-xs rounded-3xl bg-[#1C2230] border border-white/12 p-5 space-y-4 shadow-[0_20px_50px_rgba(0,0,0,0.75)]">
                <div className="w-13 h-13 rounded-2xl bg-[#2AABEE]/15 border border-[#38BDF8]/35 flex items-center justify-center mx-auto text-[#38BDF8]">
                  <Trophy className="w-6 h-6" />
                </div>

                <div className="space-y-0.5">
                  <h2 className="font-display text-xl font-extrabold text-white tracking-tight">
                    Mission Complete!
                  </h2>
                  <p className="text-xs text-slate-400">
                    Your BUILD rewards were credited to your wallet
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
                        e.currentTarget.src = SVG_FALLBACK_ASSETS.buildCoin;
                      }}
                      className="w-8 h-8 rounded-full object-cover"
                    />
                    <div className="text-left">
                      <span className="text-[10px] text-sky-200/80 block">
                        Round Reward (Max {MAX_BUILD_PER_ROUND} BUILD)
                      </span>
                      <span className="font-mono-num text-base font-extrabold text-emerald-300">
                        +{roundBuildEarned.toFixed(1)} BUILD
                      </span>
                    </div>
                  </div>
                  <span className="text-[10px] font-bold text-[#38BDF8]">
                    CREDITED
                  </span>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl bg-[#131722] border border-white/[0.07] p-2.5">
                    <span className="text-[10px] text-slate-400 block">
                      Final Score
                    </span>
                    <span className="font-mono-num text-lg font-extrabold text-white">
                      {finalScore}
                    </span>
                  </div>
                  <div className="rounded-2xl bg-[#131722] border border-white/[0.07] p-2.5">
                    <span className="text-[10px] text-slate-400 block">
                      Best Score
                    </span>
                    <span className="font-mono-num text-lg font-extrabold text-amber-400">
                      {bestScore}
                    </span>
                  </div>
                </div>

                {/* Tickets Remaining Info */}
                <div className="rounded-xl bg-[#131722] border border-white/[0.07] px-3 py-2 flex items-center justify-between text-xs">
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
                          Refills in {formatCountdownMs(msUntilTicketReset)}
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
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
