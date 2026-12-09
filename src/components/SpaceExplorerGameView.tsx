import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Heart,
  Play,
  RotateCcw,
  Shield,
  Sparkles,
  Trophy,
} from 'lucide-react';

interface SpaceExplorerGameViewProps {
  telegramId: string | number;
  onBack: () => void;
}

const GAME_ASSETS = {
  player: 'https://i.suar.me/rpaLz/l',
  meteor: 'https://i.suar.me/opyZ7/l',
  star: 'https://i.suar.me/3AJBm/l',
  life: 'https://i.suar.me/7aEB2/l',
  energy: 'https://i.suar.me/xpreX/l',
  explosion:
    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><defs><radialGradient id="explosionGrad" cx="50%" cy="50%" r="50%" fx="50%" fy="50%"><stop offset="0%" style="stop-color:%2338BDF8;stop-opacity:1" /><stop offset="45%" style="stop-color:%23ff8800;stop-opacity:0.95" /><stop offset="100%" style="stop-color:%23ff0000;stop-opacity:0" /></radialGradient></defs><circle cx="50" cy="50" r="50" fill="url(%23explosionGrad)" /></svg>',
};

// Resilient SVG Data-URI fallbacks if any external image host is unreachable
const FALLBACK_ASSETS: Record<keyof typeof GAME_ASSETS, string> = {
  player:
    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><defs><linearGradient id="hull" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="%2338BDF8"/><stop offset="100%" stop-color="%230284C7"/></linearGradient></defs><path d="M32 4 L44 28 L56 44 L42 44 L38 56 L26 56 L22 44 L8 44 L20 28 Z" fill="url(%23hull)" stroke="%23E0F2FE" stroke-width="2"/><circle cx="32" cy="26" r="6" fill="%23E0F2FE"/><path d="M26 56 L32 63 L38 56 Z" fill="%23F59E0B"/></svg>',
  meteor:
    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><polygon points="32,6 50,14 58,32 48,52 28,58 10,46 8,24 20,10" fill="%2364748B" stroke="%2394A3B8" stroke-width="2"/><circle cx="24" cy="24" r="5" fill="%23475569"/><circle cx="40" cy="36" r="7" fill="%23475569"/><circle cx="26" cy="44" r="4" fill="%23475569"/></svg>',
  star:
    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><polygon points="32,4 40,22 60,24 45,38 49,58 32,48 15,58 19,38 4,24 24,22" fill="%23FACC15" stroke="%23FEF08A" stroke-width="2"/></svg>',
  life:
    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 56 C32 56 8 40 8 22 C8 13 15 6 24 6 C28 6 32 9 32 13 C32 9 36 6 40 6 C49 6 56 13 56 22 C56 40 32 56 32 56 Z" fill="%23F43F5E" stroke="%23FFE4E6" stroke-width="2"/></svg>',
  energy:
    'data:image/svg+xml;utf8,<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><path d="M32 6 L54 16 V32 C54 46 44 55 32 59 C20 55 10 46 10 32 V16 Z" fill="%232AABEE" stroke="%23E0F2FE" stroke-width="2"/><path d="M35 16 L21 34 H32 L29 48 L43 30 H32 Z" fill="%23FEF08A"/></svg>',
  explosion: GAME_ASSETS.explosion,
};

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

interface StarEntity {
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
  type: 'life' | 'energy';
}

export const SpaceExplorerGameView: React.FC<SpaceExplorerGameViewProps> = ({
  telegramId,
  onBack,
}) => {
  const highScoreStorageKey = `build_space_explorer_best_${telegramId}`;

  const readBestScore = () => {
    try {
      const raw = localStorage.getItem(highScoreStorageKey);
      const parsed = raw ? Number(raw) : 0;
      return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
    } catch {
      return 0;
    }
  };

  const [isLoadingAssets, setIsLoadingAssets] = useState(true);
  const [loadingProgress, setLoadingProgress] = useState(0);
  const [resolvedSprites, setResolvedSprites] =
    useState<Record<keyof typeof GAME_ASSETS, string>>(GAME_ASSETS);

  const [score, setScore] = useState(0);
  const [bestScore, setBestScore] = useState<number>(readBestScore);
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

  // Mutable game engine state refs for 60fps loop
  const gameRunningRef = useRef(false);
  const shieldActiveRef = useRef(false);
  const scoreRef = useRef(0);
  const livesRef = useRef(3);
  const playerPosRef = useRef({
    x: 0,
    y: 0,
    width: 56,
    height: 56,
    tilt: 0,
  });
  const arenaSizeRef = useRef({ width: 360, height: 540 });
  const meteorsRef = useRef<MeteorEntity[]>([]);
  const starsRef = useRef<StarEntity[]>([]);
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

  // Preload all sprites with fallback protection
  useEffect(() => {
    let isCancelled = false;
    const keys = Object.keys(GAME_ASSETS) as Array<keyof typeof GAME_ASSETS>;
    const total = keys.length;
    let completed = 0;
    const nextSprites: Record<keyof typeof GAME_ASSETS, string> = {
      ...GAME_ASSETS,
    };

    keys.forEach((key) => {
      const img = new Image();
      const handleDone = (useFallback: boolean) => {
        if (isCancelled) return;
        if (useFallback) {
          nextSprites[key] = FALLBACK_ASSETS[key];
        }
        completed += 1;
        setLoadingProgress(Math.round((completed / total) * 100));
        if (completed >= total) {
          setResolvedSprites({ ...nextSprites });
          window.setTimeout(() => {
            if (!isCancelled) {
              setIsLoadingAssets(false);
            }
          }, 260);
        }
      };

      img.onload = () => handleDone(false);
      img.onerror = () => handleDone(true);
      img.src = GAME_ASSETS[key];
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
    for (let i = 0; i < 95; i++) {
      const x = (Math.random() * 100).toFixed(1);
      const y = (Math.random() * 100).toFixed(1);
      const size = (Math.random() * 1.8 + 1).toFixed(1);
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
    playerEl.style.transform = `rotate(${tilt}deg)`;

    const shieldEl = shieldRef.current;
    if (shieldEl && shieldActiveRef.current) {
      const shieldSize = Math.round(width * 1.38);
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
      const prevH = arenaSizeRef.current.height || container.clientHeight || 520;

      const width = container.clientWidth || 360;
      const height = container.clientHeight || 520;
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
          width: pWidth,
          height: pHeight,
          tilt: 0,
        };
      } else {
        playerPosRef.current = {
          x: width / 2 - pWidth / 2,
          y: Math.max(16, height - pHeight - 28),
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
    starsRef.current.forEach((s) => {
      if (container && s.el.parentNode === container) {
        container.removeChild(s.el);
      }
    });
    powerUpsRef.current.forEach((p) => {
      if (container && p.el.parentNode === container) {
        container.removeChild(p.el);
      }
    });
    meteorsRef.current = [];
    starsRef.current = [];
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

  const spawnExplosion = useCallback(
    (x: number, y: number) => {
      const container = containerRef.current;
      if (!container) return;
      const explosion = document.createElement('div');
      const size = 64;
      explosion.style.position = 'absolute';
      explosion.style.width = `${size}px`;
      explosion.style.height = `${size}px`;
      explosion.style.left = `${x - size / 2}px`;
      explosion.style.top = `${y - size / 2}px`;
      explosion.style.backgroundImage = `url('${resolvedSprites.explosion}')`;
      explosion.style.backgroundSize = 'contain';
      explosion.style.backgroundRepeat = 'no-repeat';
      explosion.style.pointerEvents = 'none';
      explosion.style.zIndex = '18';
      explosion.style.transition =
        'transform 0.45s ease-out, opacity 0.45s ease-out';
      explosion.style.transform = 'scale(0.2)';
      explosion.style.opacity = '1';
      container.appendChild(explosion);

      requestAnimationFrame(() => {
        explosion.style.transform = 'scale(1.55)';
        explosion.style.opacity = '0';
      });

      window.setTimeout(() => {
        if (explosion.parentNode === container) {
          container.removeChild(explosion);
        }
      }, 460);
    },
    [resolvedSprites.explosion]
  );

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
      effect.style.fontSize = '15px';
      effect.style.fontWeight = '800';
      effect.style.fontFamily = "'JetBrains Mono', monospace";
      effect.style.transform = 'translate(-50%, -50%)';
      effect.style.zIndex = '22';
      effect.style.pointerEvents = 'none';
      effect.style.textShadow = '0 2px 8px rgba(0,0,0,0.85)';
      effect.style.transition =
        'transform 0.5s ease-out, opacity 0.5s ease-out';
      effect.style.opacity = '1';
      container.appendChild(effect);

      requestAnimationFrame(() => {
        effect.style.transform = 'translate(-50%, -170%)';
        effect.style.opacity = '0';
      });

      window.setTimeout(() => {
        if (effect.parentNode === container) {
          container.removeChild(effect);
        }
      }, 520);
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

  const endGame = useCallback(() => {
    gameRunningRef.current = false;
    setGameRunning(false);
    setFinalScore(scoreRef.current);
    updateBestScoreIfNeeded(scoreRef.current);
    setIsGameOver(true);
  }, [updateBestScoreIfNeeded]);

  const resetGame = useCallback(() => {
    gameRunningRef.current = false;
    setGameRunning(false);
    setIsGameOver(false);
    clearDynamicEntities();
    scoreRef.current = 0;
    livesRef.current = 3;
    setScore(0);
    setLives(3);
    setScreenShake('none');
    measureArenaAndInitPlayer(false);
  }, [clearDynamicEntities, measureArenaAndInitPlayer]);

  const startGame = useCallback(() => {
    clearDynamicEntities();
    scoreRef.current = 0;
    livesRef.current = 3;
    setScore(0);
    setLives(3);
    setIsGameOver(false);
    setScreenShake('none');
    measureArenaAndInitPlayer(false);
    gameRunningRef.current = true;
    setGameRunning(true);
  }, [clearDynamicEntities, measureArenaAndInitPlayer]);

  // Spawning and 60fps loop when gameRunning is true
  useEffect(() => {
    if (!gameRunning) return;

    let entityCounter = 1;
    let animFrameId = 0;

    const spawnMeteor = () => {
      if (!gameRunningRef.current) return;
      const container = containerRef.current;
      if (!container) return;

      const { width: arenaW } = arenaSizeRef.current;
      const sizePx = Math.round(34 + Math.random() * 26);
      const x = Math.random() * Math.max(12, arenaW - sizePx);

      const el = document.createElement('div');
      el.style.position = 'absolute';
      el.style.width = `${sizePx}px`;
      el.style.height = `${sizePx}px`;
      el.style.left = `${x}px`;
      el.style.top = `-${sizePx + 10}px`;
      el.style.backgroundImage = `url('${resolvedSprites.meteor}')`;
      el.style.backgroundSize = 'contain';
      el.style.backgroundRepeat = 'no-repeat';
      el.style.backgroundPosition = 'center';
      el.style.zIndex = '8';
      el.style.pointerEvents = 'none';
      el.style.willChange = 'transform, top';
      container.appendChild(el);

      meteorsRef.current.push({
        id: entityCounter++,
        el,
        x,
        y: -(sizePx + 10),
        speed: 3 + Math.random() * 3.8,
        rotation: 0,
        rotationSpeed: (Math.random() - 0.5) * 9,
        width: sizePx,
        height: sizePx,
      });
    };

    const spawnStar = () => {
      if (!gameRunningRef.current) return;
      const container = containerRef.current;
      if (!container) return;

      const { width: arenaW } = arenaSizeRef.current;
      const sizePx = 34;
      const x = Math.random() * Math.max(12, arenaW - sizePx);

      const el = document.createElement('div');
      el.style.position = 'absolute';
      el.style.width = `${sizePx}px`;
      el.style.height = `${sizePx}px`;
      el.style.left = `${x}px`;
      el.style.top = '-44px';
      el.style.backgroundImage = `url('${resolvedSprites.star}')`;
      el.style.backgroundSize = 'contain';
      el.style.backgroundRepeat = 'no-repeat';
      el.style.backgroundPosition = 'center';
      el.style.zIndex = '7';
      el.style.pointerEvents = 'none';
      el.style.filter = 'drop-shadow(0 0 8px rgba(250, 204, 21, 0.55))';
      container.appendChild(el);

      starsRef.current.push({
        id: entityCounter++,
        el,
        x,
        y: -44,
        speed: 2.2 + Math.random() * 2.5,
        width: sizePx,
        height: sizePx,
      });
    };

    const spawnPowerUp = () => {
      if (!gameRunningRef.current || Math.random() > 0.45) return;
      const container = containerRef.current;
      if (!container) return;

      const { width: arenaW } = arenaSizeRef.current;
      const sizePx = 36;
      const x = Math.random() * Math.max(12, arenaW - sizePx);
      const type: 'life' | 'energy' = Math.random() > 0.5 ? 'life' : 'energy';

      const el = document.createElement('div');
      el.style.position = 'absolute';
      el.style.width = `${sizePx}px`;
      el.style.height = `${sizePx}px`;
      el.style.left = `${x}px`;
      el.style.top = '-46px';
      el.style.backgroundImage = `url('${
        type === 'life' ? resolvedSprites.life : resolvedSprites.energy
      }')`;
      el.style.backgroundSize = 'contain';
      el.style.backgroundRepeat = 'no-repeat';
      el.style.backgroundPosition = 'center';
      el.style.zIndex = '9';
      el.style.pointerEvents = 'none';
      el.style.filter =
        type === 'life'
          ? 'drop-shadow(0 0 10px rgba(244, 63, 94, 0.6))'
          : 'drop-shadow(0 0 10px rgba(56, 189, 248, 0.7))';
      container.appendChild(el);

      powerUpsRef.current.push({
        id: entityCounter++,
        el,
        x,
        y: -46,
        speed: 1.6 + Math.random() * 1.8,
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
      h2: number
    ) => {
      // Slightly forgiving hitbox padding (6px) for fairer feel
      const pad = 6;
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

      // Keyboard movement support
      const keys = activeKeysRef.current;
      const moveStep = 5.5;
      let dx = 0;
      let dy = 0;
      if (keys.has('ArrowLeft') || keys.has('a') || keys.has('A')) dx -= moveStep;
      if (keys.has('ArrowRight') || keys.has('d') || keys.has('D')) dx += moveStep;
      if (keys.has('ArrowUp') || keys.has('w') || keys.has('W')) dy -= moveStep;
      if (keys.has('ArrowDown') || keys.has('s') || keys.has('S')) dy += moveStep;

      if (dx !== 0 || dy !== 0) {
        const p = playerPosRef.current;
        p.x = Math.max(0, Math.min(arenaW - p.width, p.x + dx));
        p.y = Math.max(0, Math.min(arenaH - p.height, p.y + dy));
        p.tilt = dx * 2.5;
        syncPlayerDom();
      }

      const p = playerPosRef.current;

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
            m.height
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
              'Blocked!',
              '#38BDF8'
            );
            continue;
          }

          livesRef.current -= 1;
          setLives(livesRef.current);

          setScreenShake('right');
          window.setTimeout(() => setScreenShake('left'), 50);
          window.setTimeout(() => setScreenShake('none'), 110);

          if (livesRef.current <= 0) {
            endGame();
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

      // 2. Update collectible stars
      for (let i = starsRef.current.length - 1; i >= 0; i--) {
        const s = starsRef.current[i];
        s.y += s.speed;
        s.el.style.top = `${s.y}px`;

        if (
          checkOverlap(
            p.x,
            p.y,
            p.width,
            p.height,
            s.x,
            s.y,
            s.width,
            s.height
          )
        ) {
          scoreRef.current += 10;
          setScore(scoreRef.current);
          updateBestScoreIfNeeded(scoreRef.current);

          if (container && s.el.parentNode === container) {
            container.removeChild(s.el);
          }
          starsRef.current.splice(i, 1);

          spawnFloatingText(
            s.x + s.width / 2,
            s.y + s.height / 2,
            '+10',
            '#FACC15'
          );
          continue;
        }

        if (s.y > arenaH + 50) {
          if (container && s.el.parentNode === container) {
            container.removeChild(s.el);
          }
          starsRef.current.splice(i, 1);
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
            pw.height
          )
        ) {
          if (pw.type === 'life') {
            livesRef.current += 1;
            setLives(livesRef.current);
            spawnFloatingText(
              pw.x + pw.width / 2,
              pw.y + pw.height / 2,
              'Life +1',
              '#FB7185'
            );
          } else {
            activateEnergyShield();
            spawnFloatingText(
              pw.x + pw.width / 2,
              pw.y + pw.height / 2,
              'Shield!',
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

    const meteorTimer = window.setInterval(spawnMeteor, 780);
    const starTimer = window.setInterval(spawnStar, 1350);
    const powerUpTimer = window.setInterval(spawnPowerUp, 6500);
    animFrameId = requestAnimationFrame(tick);

    return () => {
      window.clearInterval(meteorTimer);
      window.clearInterval(starTimer);
      window.clearInterval(powerUpTimer);
      cancelAnimationFrame(animFrameId);
    };
  }, [
    activateEnergyShield,
    endGame,
    gameRunning,
    resolvedSprites.energy,
    resolvedSprites.life,
    resolvedSprites.meteor,
    resolvedSprites.star,
    spawnExplosion,
    spawnFloatingText,
    syncPlayerDom,
    updateBestScoreIfNeeded,
  ]);

  // Keyboard listeners for desktop convenience
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      activeKeysRef.current.add(e.key);
    };
    const onKeyUp = (e: KeyboardEvent) => {
      activeKeysRef.current.delete(e.key);
      if (playerPosRef.current.tilt !== 0) {
        playerPosRef.current.tilt = 0;
        syncPlayerDom();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    window.addEventListener('keyup', onKeyUp);
    return () => {
      window.removeEventListener('keydown', onKeyDown);
      window.removeEventListener('keyup', onKeyUp);
    };
  }, [syncPlayerDom]);

  // Unified pointer (touch + mouse drag) handler inside game arena
  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!gameRunningRef.current) return;
    const container = containerRef.current;
    if (!container) return;

    const rect = container.getBoundingClientRect();
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;
    const p = playerPosRef.current;

    pointerDragRef.current = {
      active: true,
      pointerId: e.pointerId,
      offsetX: localX - (p.x + p.width / 2),
      offsetY: localY - (p.y + p.height / 2),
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

    const targetCenterX = localX - pointerDragRef.current.offsetX;
    const targetCenterY = localY - pointerDragRef.current.offsetY;

    const nextX = Math.max(
      0,
      Math.min(arenaW - p.width, targetCenterX - p.width / 2)
    );
    const nextY = Math.max(
      0,
      Math.min(arenaH - p.height, targetCenterY - p.height / 2)
    );

    const deltaX = nextX - p.x;
    p.x = nextX;
    p.y = nextY;
    p.tilt = Math.max(-22, Math.min(22, deltaX * 1.4));
    syncPlayerDom();
  };

  const handlePointerUpOrCancel = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerDragRef.current.pointerId === e.pointerId) {
      pointerDragRef.current.active = false;
      pointerDragRef.current.pointerId = null;
      playerPosRef.current.tilt = 0;
      syncPlayerDom();
    }
  };

  return (
    <section
      aria-label="Space Explorer Galactic Adventure"
      className="min-h-screen w-full flex flex-col bg-[#131722] text-[#F8FAFC] select-none overflow-hidden"
    >
      {/* Top App Bar matching BUILD Wallet aesthetic */}
      <header className="relative z-30 px-4 pt-3.5 pb-3 bg-[#131722]/95 border-b border-white/[0.08] backdrop-blur-md">
        <div className="max-w-2xl mx-auto flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              clearDynamicEntities();
              onBack();
            }}
            className="h-9 px-3.5 rounded-xl bg-[#1C2230] hover:bg-[#242C3D] border border-white/10 text-xs font-semibold text-white flex items-center gap-2 transition-all active:scale-95 shrink-0"
          >
            <ArrowLeft className="w-4 h-4 text-[#38BDF8]" />
            <span>Back to Wallet</span>
          </button>

          <div className="flex items-center gap-2 min-w-0">
            <Sparkles className="w-4 h-4 text-[#38BDF8] shrink-0" />
            <h1 className="font-display text-sm sm:text-base font-bold text-white truncate">
              Space Explorer
            </h1>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1C2230] border border-white/10 text-xs font-semibold shrink-0">
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span className="text-slate-400 text-[11px]">Best</span>
            <span className="font-mono-num text-white font-bold">
              {bestScore}
            </span>
          </div>
        </div>
      </header>

      {/* Main Galactic Game Arena */}
      <div className="relative flex-1 flex flex-col max-w-2xl w-full mx-auto px-3 sm:px-4 py-3">
        <div
          ref={containerRef}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUpOrCancel}
          onPointerCancel={handlePointerUpOrCancel}
          className={`relative flex-1 w-full min-h-[470px] rounded-3xl overflow-hidden border border-white/[0.1] shadow-[0_20px_50px_rgba(0,0,0,0.65)] touch-none bg-[radial-gradient(ellipse_at_center,#0F1C3F_0%,#070B19_65%,#03050C_100%)] transition-transform duration-75 ${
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
            className="absolute inset-0 pointer-events-none opacity-85 animate-pulse"
          />

          {/* Subtle Nebula Glow */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute -top-24 left-1/2 -translate-x-1/2 w-96 h-56 rounded-full bg-[#2AABEE]/15 blur-3xl"
          />

          {/* Top In-Game HUD (Score, Shield Indicator & Lives) */}
          <div className="absolute top-3.5 inset-x-3.5 z-20 flex items-center justify-between pointer-events-none">
            {/* Score Panel */}
            <div className="px-3.5 py-2 rounded-2xl bg-[#131722]/85 backdrop-blur-md border border-white/15 flex items-center gap-2.5 shadow-lg">
              <img
                src={resolvedSprites.star}
                alt="Star Score"
                referrerPolicy="no-referrer"
                className="w-5 h-5 object-contain"
              />
              <div className="flex items-baseline gap-1.5">
                <span className="text-[11px] font-medium text-slate-400">
                  Score
                </span>
                <span className="font-mono-num text-base sm:text-lg font-extrabold text-white">
                  {score}
                </span>
              </div>
            </div>

            <div className="flex items-center gap-2">
              {shieldActive && (
                <div className="px-3 py-2 rounded-2xl bg-[#0EA5E9]/25 backdrop-blur-md border border-[#38BDF8]/50 flex items-center gap-1.5 text-xs font-bold text-[#38BDF8] animate-pulse">
                  <Shield className="w-4 h-4" />
                  <span>Shield Active</span>
                </div>
              )}

              {/* Lives Panel */}
              <div className="px-3.5 py-2 rounded-2xl bg-[#131722]/85 backdrop-blur-md border border-white/15 flex items-center gap-2 shadow-lg">
                <img
                  src={resolvedSprites.life}
                  alt="Lives"
                  referrerPolicy="no-referrer"
                  className="w-5 h-5 object-contain"
                />
                <span className="font-mono-num text-base sm:text-lg font-extrabold text-white">
                  {lives}
                </span>
              </div>
            </div>
          </div>

          {/* Player Spaceship */}
          <div
            ref={playerRef}
            style={{
              backgroundImage: `url('${resolvedSprites.player}')`,
            }}
            className="absolute w-14 h-14 bg-contain bg-no-repeat bg-center z-10 pointer-events-none transition-transform duration-75 drop-shadow-[0_0_12px_rgba(56,189,248,0.85)]"
          />

          {/* Energy Shield Ring around Player */}
          {shieldActive && (
            <div
              ref={shieldRef}
              className="absolute rounded-full border-2 border-[#38BDF8] shadow-[0_0_24px_6px_rgba(56,189,248,0.45)] z-10 pointer-events-none animate-pulse"
            />
          )}

          {/* Touch Drag Guidance Pill at bottom when playing */}
          {gameRunning && (
            <div className="absolute bottom-20 inset-x-0 z-15 flex justify-center pointer-events-none">
              <div className="px-5 py-2 rounded-full bg-white/[0.06] border border-white/[0.1] backdrop-blur-sm text-[11px] font-medium text-slate-300/85">
                Drag anywhere to pilot your spaceship
              </div>
            </div>
          )}

          {/* Bottom Control Buttons (Start Game / Reset) */}
          <div className="absolute bottom-4 inset-x-4 z-20 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={startGame}
              disabled={gameRunning}
              className={`h-11 px-6 rounded-2xl font-display text-xs sm:text-sm font-bold flex items-center justify-center gap-2 transition-all active:scale-95 ${
                gameRunning
                  ? 'bg-[#1C2230]/75 text-slate-500 border border-white/5 cursor-not-allowed'
                  : 'bg-gradient-to-r from-[#2AABEE] to-[#0284C7] text-white shadow-[0_8px_20px_rgba(42,171,238,0.35)] hover:brightness-110'
              }`}
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{gameRunning ? 'Mission Active' : 'Start Game'}</span>
            </button>

            <button
              type="button"
              onClick={resetGame}
              className="h-11 px-5 rounded-2xl bg-[#1C2230]/90 hover:bg-[#252D3F] border border-white/15 font-display text-xs sm:text-sm font-semibold text-slate-200 flex items-center justify-center gap-2 transition-all active:scale-95"
            >
              <RotateCcw className="w-4 h-4 text-[#38BDF8]" />
              <span>Reset</span>
            </button>
          </div>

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
                  Preparing starship thrusters & cosmic objects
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
            <div className="absolute inset-0 z-30 bg-[#090D16]/90 backdrop-blur-md flex flex-col items-center justify-center p-6 text-center">
              <div className="w-full max-w-xs rounded-3xl bg-[#1C2230] border border-white/12 p-6 space-y-5 shadow-[0_20px_50px_rgba(0,0,0,0.75)]">
                <div className="w-14 h-14 rounded-2xl bg-[#2AABEE]/15 border border-[#38BDF8]/35 flex items-center justify-center mx-auto text-[#38BDF8]">
                  <Trophy className="w-7 h-7" />
                </div>

                <div className="space-y-1">
                  <h2 className="font-display text-2xl font-extrabold text-white tracking-tight">
                    Game Over!
                  </h2>
                  <p className="text-xs text-slate-400">
                    Galactic mission completed
                  </p>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div className="rounded-2xl bg-[#131722] border border-white/[0.07] p-3">
                    <span className="text-[11px] text-slate-400 block">
                      Final Score
                    </span>
                    <span className="font-mono-num text-xl font-extrabold text-[#38BDF8]">
                      {finalScore}
                    </span>
                  </div>
                  <div className="rounded-2xl bg-[#131722] border border-white/[0.07] p-3">
                    <span className="text-[11px] text-slate-400 block">
                      Best Score
                    </span>
                    <span className="font-mono-num text-xl font-extrabold text-amber-400">
                      {bestScore}
                    </span>
                  </div>
                </div>

                <div className="space-y-2.5 pt-1">
                  <button
                    type="button"
                    onClick={startGame}
                    className="w-full h-11 rounded-2xl bg-gradient-to-r from-[#2AABEE] to-[#0284C7] hover:brightness-110 text-white font-display text-xs sm:text-sm font-bold flex items-center justify-center gap-2 shadow-[0_8px_20px_rgba(42,171,238,0.35)] transition-all active:scale-95"
                  >
                    <Play className="w-4 h-4 fill-current" />
                    <span>Play Again</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => {
                      clearDynamicEntities();
                      onBack();
                    }}
                    className="w-full h-10 rounded-2xl bg-[#131722] hover:bg-[#192030] border border-white/10 text-xs font-semibold text-slate-300 transition-all active:scale-95"
                  >
                    Return to Wallet
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Compact Legend Strip under the Arena */}
        <div className="mt-2.5 grid grid-cols-3 gap-2 text-[11px] text-slate-300">
          <div className="rounded-2xl bg-[#1C2230] border border-white/[0.07] px-3 py-2 flex items-center gap-2">
            <img
              src={resolvedSprites.star}
              alt="Star"
              referrerPolicy="no-referrer"
              className="w-4 h-4 object-contain shrink-0"
            />
            <span className="truncate">Star: +10 pts</span>
          </div>
          <div className="rounded-2xl bg-[#1C2230] border border-white/[0.07] px-3 py-2 flex items-center gap-2">
            <Heart className="w-4 h-4 text-rose-400 shrink-0" />
            <span className="truncate">Heart: +1 Life</span>
          </div>
          <div className="rounded-2xl bg-[#1C2230] border border-white/[0.07] px-3 py-2 flex items-center gap-2">
            <Shield className="w-4 h-4 text-[#38BDF8] shrink-0" />
            <span className="truncate">Shield: 5s Armor</span>
          </div>
        </div>
      </div>
    </section>
  );
};
