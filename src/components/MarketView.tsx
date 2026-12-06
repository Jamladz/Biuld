import React, { useEffect, useMemo, useState } from 'react';
import {
  Activity,
  ArrowLeft,
  ArrowLeftRight,
  ArrowUpRight,
  BarChart3,
  Check,
  Coins,
  Copy,
  DollarSign,
  ExternalLink,
  LineChart,
  PieChart,
  RefreshCw,
  Search,
  ShieldCheck,
  TrendingDown,
  TrendingUp,
  WifiOff,
  X,
} from 'lucide-react';
import { motion } from 'motion/react';
import {
  ChartTimeframe,
  LiveTokenMarketData,
  MarketOhlcvCandle,
  SUPPORTED_MARKET_TOKENS,
  SUPPORTED_TON_CONTRACTS_MAP,
} from '../constants/marketTokens';
import {
  fetchVerifiedTokenChart,
  MarketConnectionStatus,
} from '../hooks/useLiveMarket';
import { CryptoIcon } from './CryptoIcons';

type MarketFloatingIconKind =
  | 'candlestick'
  | 'trending-up'
  | 'bar-chart'
  | 'coins'
  | 'dollar'
  | 'pie-chart'
  | 'line-chart'
  | 'activity'
  | 'swap';

interface MarketFloatingIconConfig {
  id: string;
  kind: MarketFloatingIconKind;
  leftPercent: number;
  topPercent: number;
  sizePx: number;
  duration: number;
  delay: number;
}

const MARKET_FLOATING_ICONS: readonly MarketFloatingIconConfig[] = [
  { id: 'mk-1', kind: 'candlestick', leftPercent: 12, topPercent: 22, sizePx: 18, duration: 2.9, delay: 0.1 },
  { id: 'mk-2', kind: 'trending-up', leftPercent: 24, topPercent: 36, sizePx: 19, duration: 3.2, delay: 0.6 },
  { id: 'mk-3', kind: 'coins', leftPercent: 18, topPercent: 68, sizePx: 16, duration: 2.7, delay: 1.2 },
  { id: 'mk-4', kind: 'bar-chart', leftPercent: 34, topPercent: 18, sizePx: 17, duration: 3.1, delay: 0.4 },
  { id: 'mk-5', kind: 'dollar', leftPercent: 66, topPercent: 18, sizePx: 16, duration: 2.6, delay: 1.5 },
  { id: 'mk-6', kind: 'pie-chart', leftPercent: 31, topPercent: 72, sizePx: 15, duration: 3.3, delay: 0.9 },
  { id: 'mk-7', kind: 'line-chart', leftPercent: 86, topPercent: 22, sizePx: 17, duration: 2.8, delay: 0.3 },
  { id: 'mk-8', kind: 'activity', leftPercent: 76, topPercent: 38, sizePx: 16, duration: 3.0, delay: 1.7 },
  { id: 'mk-9', kind: 'candlestick', leftPercent: 82, topPercent: 70, sizePx: 17, duration: 2.7, delay: 1.0 },
  { id: 'mk-10', kind: 'swap', leftPercent: 68, topPercent: 72, sizePx: 15, duration: 3.4, delay: 1.3 },
];

function renderMarketFloatingGlyph(kind: MarketFloatingIconKind, sizePx: number) {
  switch (kind) {
    case 'candlestick':
      return (
        <svg
          width={sizePx}
          height={sizePx}
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2.1"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <line x1="7" y1="3" x2="7" y2="21" />
          <rect x="4.5" y="7" width="5" height="9" rx="1" fill="currentColor" />
          <line x1="17" y1="4" x2="17" y2="20" />
          <rect x="14.5" y="9" width="5" height="7" rx="1" fill="currentColor" />
        </svg>
      );
    case 'trending-up':
      return <TrendingUp style={{ width: sizePx, height: sizePx }} strokeWidth={2.3} />;
    case 'bar-chart':
      return <BarChart3 style={{ width: sizePx, height: sizePx }} strokeWidth={2.2} />;
    case 'coins':
      return <Coins style={{ width: sizePx, height: sizePx }} strokeWidth={2.2} />;
    case 'dollar':
      return <DollarSign style={{ width: sizePx, height: sizePx }} strokeWidth={2.4} />;
    case 'pie-chart':
      return <PieChart style={{ width: sizePx, height: sizePx }} strokeWidth={2.2} />;
    case 'line-chart':
      return <LineChart style={{ width: sizePx, height: sizePx }} strokeWidth={2.2} />;
    case 'activity':
      return <Activity style={{ width: sizePx, height: sizePx }} strokeWidth={2.2} />;
    case 'swap':
      return <ArrowLeftRight style={{ width: sizePx, height: sizePx }} strokeWidth={2.2} />;
  }
}

interface MarketViewProps {
  tokens: LiveTokenMarketData[];
  status: MarketConnectionStatus;
  provider: 'dexscreener' | 'geckoterminal' | 'hybrid';
  lastUpdatedAt: string | null;
  isRefreshing: boolean;
  errorMessage: string | null;
  secondsUntilNextPoll: number;
  onRefresh: () => void;
  onOpenSwapForToken?: (tokenId: string) => void;
}

export function formatVerifiedUsdPrice(price: number | null): string {
  if (price === null || !Number.isFinite(price)) {
    return 'Price unavailable';
  }
  if (price < 0.0001) {
    return `$${price.toLocaleString('en-US', {
      minimumFractionDigits: 6,
      maximumFractionDigits: 7,
    })}`;
  }
  if (price < 0.01) {
    return `$${price.toLocaleString('en-US', {
      minimumFractionDigits: 5,
      maximumFractionDigits: 6,
    })}`;
  }
  if (price < 1) {
    return `$${price.toLocaleString('en-US', {
      minimumFractionDigits: 4,
      maximumFractionDigits: 4,
    })}`;
  }
  return `$${price.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 4,
  })}`;
}

function formatCompactUsdMetric(value: number | null): string {
  if (value === null || !Number.isFinite(value)) {
    return 'Unavailable';
  }
  if (value >= 1_000_000_000) {
    return `$${(value / 1_000_000_000).toFixed(2)}B`;
  }
  if (value >= 1_000_000) {
    return `$${(value / 1_000_000).toFixed(2)}M`;
  }
  if (value >= 1_000) {
    return `$${(value / 1_000).toFixed(2)}K`;
  }
  return `$${value.toLocaleString('en-US', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function shortenTonContract(address: string): string {
  if (!address || address.length < 14) return address;
  return `${address.slice(0, 6)}...${address.slice(-6)}`;
}

function formatTimeOnly(iso: string | null): string {
  if (!iso) return 'Syncing...';
  try {
    const d = new Date(iso);
    return d.toLocaleTimeString('en-US', {
      hour12: false,
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
    });
  } catch {
    return 'Syncing...';
  }
}

const MARKET_HERO_LOGO_URL =
  'https://i.ibb.co/XxqV2V7V/file-000000008e8481f4aed6321fdc63eb95.png';

export const MarketView: React.FC<MarketViewProps> = ({
  tokens,
  status,
  provider,
  lastUpdatedAt,
  isRefreshing,
  errorMessage,
  secondsUntilNextPoll,
  onRefresh,
  onOpenSwapForToken,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedContractAddress, setSelectedContractAddress] = useState<
    string | null
  >(null);

  // Ordered strictly per the 5 supported tokens: GRAM, DOGS, NOT, BUILD, USDT
  const orderedTokens = useMemo(() => {
    const byContract = new Map(
      tokens.map((item) => [item.contractAddress, item])
    );
    return SUPPORTED_MARKET_TOKENS.map((meta) => {
      const live = byContract.get(meta.contractAddress);
      return (
        live ?? {
          id: meta.id,
          symbol: meta.symbol,
          name: meta.name,
          contractAddress: meta.contractAddress,
          iconUrl: meta.iconUrl,
          priceUsd: null,
          change24h: null,
          change1h: null,
          change6h: null,
          volume24h: null,
          liquidityUsd: null,
          marketCapUsd: null,
          fdvUsd: null,
          pairAddress: meta.defaultPoolAddress,
          dexId: null,
          pairUrl: null,
          buys24h: null,
          sells24h: null,
          provider: 'unavailable' as const,
          updatedAt: new Date().toISOString(),
        }
      );
    });
  }, [tokens]);

  const filteredTokens = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return orderedTokens;
    return orderedTokens.filter(
      (token) =>
        token.symbol.toLowerCase().includes(q) ||
        token.name.toLowerCase().includes(q) ||
        token.contractAddress.toLowerCase().includes(q)
    );
  }, [orderedTokens, searchQuery]);

  const selectedToken = useMemo(() => {
    if (!selectedContractAddress) return null;
    return (
      orderedTokens.find(
        (t) => t.contractAddress === selectedContractAddress
      ) ?? null
    );
  }, [orderedTokens, selectedContractAddress]);

  const total24hVolumeUsd = useMemo(() => {
    let sum = 0;
    let count = 0;
    for (const t of orderedTokens) {
      if (t.volume24h !== null && Number.isFinite(t.volume24h)) {
        sum += t.volume24h;
        count++;
      }
    }
    return count > 0 ? sum : null;
  }, [orderedTokens]);

  if (selectedToken) {
    return (
      <div className="max-w-xl w-full mx-auto px-4 pt-4 pb-10">
        <TokenMarketDetailView
          token={selectedToken}
          status={status}
          lastUpdatedAt={lastUpdatedAt}
          isRefreshing={isRefreshing}
          onRefresh={onRefresh}
          onBack={() => setSelectedContractAddress(null)}
          onOpenSwap={
            onOpenSwapForToken
              ? () => onOpenSwapForToken(selectedToken.id)
              : undefined
          }
        />
      </div>
    );
  }

  return (
    <section
      aria-label="Cryptocurrency Market"
      className="min-h-screen w-full flex flex-col bg-gradient-to-b from-[#2AABEE] via-[#0284C7] to-[#131722]"
    >
      {/* Top Compact Header Section (Matching GRAM Staking Pool / Active Yield Pool Layout) */}
      <div className="relative px-5 pt-6 pb-11 flex flex-col justify-between overflow-hidden [contain:layout_paint]">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(255,255,255,0.22),transparent_68%)]"
        />

        {/* White Market-Related Icons Appearing & Disappearing Layer */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 overflow-hidden z-10"
        >
          {MARKET_FLOATING_ICONS.map((icon) => (
            <motion.div
              key={icon.id}
              style={{
                left: `${icon.leftPercent}%`,
                top: `${icon.topPercent}%`,
              }}
              initial={{ opacity: 0, scale: 0.4, y: 4 }}
              animate={{
                opacity: [0, 0.88, 0.35, 0.92, 0],
                scale: [0.4, 1.08, 0.86, 1.04, 0.4],
                y: [4, -2, 1, -3, 4],
              }}
              transition={{
                duration: icon.duration,
                delay: icon.delay,
                repeat: Infinity,
                ease: 'easeInOut',
              }}
              className="absolute -translate-x-1/2 -translate-y-1/2 text-white"
            >
              {renderMarketFloatingGlyph(icon.kind, icon.sizePx)}
            </motion.div>
          ))}
        </div>

        {/* Hero Summary (Left Kicker + Title + Subtitle, Right 3D Hero Logo) */}
        <div className="relative z-20 flex items-center justify-between gap-4 max-w-xl w-full mx-auto mt-1">
          <div className="space-y-1">
            <div className="flex items-center gap-2.5 flex-wrap">
              <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-white/90">
                <Activity className="w-3.5 h-3.5" />
                <span>Active TON Market</span>
              </span>

              {status === 'live' && (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-emerald-200">
                  <span className="relative flex h-2 w-2">
                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-300 opacity-75" />
                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-300" />
                  </span>
                  <span>LIVE</span>
                </span>
              )}
              {status === 'connecting' && (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-white/90">
                  <span className="h-2 w-2 rounded-full bg-white animate-pulse" />
                  <span>SYNCING</span>
                </span>
              )}
              {status === 'reconnecting' && (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-200">
                  <span className="h-2 w-2 rounded-full bg-amber-300 animate-pulse" />
                  <span>RECONNECTING</span>
                </span>
              )}
              {status === 'error' && (
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-rose-200">
                  <WifiOff className="w-3.5 h-3.5" />
                  <span>OFFLINE</span>
                </span>
              )}
            </div>

            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-white drop-shadow-[0_2px_8px_rgba(0,0,0,0.3)]">
              Market
            </h1>

            <p className="text-xs sm:text-sm font-medium text-white/90">
              Verified TON blockchain assets & live liquidity pools
            </p>
          </div>

          <img
            src={MARKET_HERO_LOGO_URL}
            alt="Market"
            loading="eager"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-20 h-20 sm:w-24 sm:h-24 object-contain shrink-0 select-none drop-shadow-[0_12px_24px_rgba(0,0,0,0.4)]"
          />
        </div>

        {errorMessage && (
          <div className="relative z-20 max-w-xl w-full mx-auto mt-3 rounded-xl bg-black/25 backdrop-blur-md border border-white/20 px-3.5 py-2 text-xs text-white flex items-center justify-between gap-2.5">
            <span>{errorMessage}</span>
            <button
              type="button"
              onClick={onRefresh}
              className="underline font-semibold shrink-0"
            >
              Retry
            </button>
          </div>
        )}
      </div>

      {/* Bottom Rounded Sheet in App Background (#131722) */}
      <div className="relative z-20 flex-1 -mt-6 rounded-t-[34px] bg-[#131722] border-t border-white/[0.08] px-5 sm:px-6 pt-7 pb-10 shadow-[0_-16px_40px_rgba(0,0,0,0.65)]">
        <div className="max-w-xl w-full mx-auto space-y-5">
          {/* Summary Row (Matching GRAM Staking Pool 2-column summary cards) */}
          <div className="grid grid-cols-2 gap-3">
            <div className="rounded-2xl bg-[#1C2230] border border-white/[0.07] p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>Verified Assets</span>
                <ShieldCheck className="w-3.5 h-3.5 text-[#38BDF8]" />
              </div>
              <p className="font-mono-num text-base sm:text-lg font-bold text-white pt-0.5">
                {orderedTokens.length}{' '}
                <span className="text-xs font-semibold text-slate-400">TON Tokens</span>
              </p>
              <p className="text-[11px] text-[#38BDF8] font-medium truncate">
                GRAM · DOGS · NOT · BUILD · USDT
              </p>
            </div>

            <div className="rounded-2xl bg-[#1C2230] border border-white/[0.07] p-4 space-y-1">
              <div className="flex items-center justify-between text-xs text-slate-400">
                <span>24h DEX Volume</span>
                <BarChart3 className="w-3.5 h-3.5 text-emerald-400" />
              </div>
              <p className="font-mono-num text-base sm:text-lg font-bold text-white pt-0.5 truncate">
                {formatCompactUsdMetric(total24hVolumeUsd)}
              </p>
              <button
                type="button"
                onClick={onRefresh}
                className="text-[11px] font-semibold text-emerald-400 hover:underline text-left"
              >
                {isRefreshing ? 'Refreshing feed...' : 'Live TON DEX feed'}
              </button>
            </div>
          </div>

          {/* Search bar for the 5 supported tokens */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search GRAM, DOGS, NOT, BUILD, USDT or contract address..."
              aria-label="Search supported TON cryptocurrencies"
              className="w-full h-11 pl-10 pr-9 rounded-2xl bg-[#1C2230] border border-white/[0.08] focus:border-[#0EA5E9] focus:outline-none text-xs sm:text-sm text-white placeholder:text-slate-500 transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                aria-label="Clear search"
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-white p-1"
              >
                <X className="w-3.5 h-3.5" />
              </button>
            )}
          </div>

          {/* Five Cryptocurrency Cards */}
          {filteredTokens.length === 0 ? (
            <div className="rounded-2xl bg-[#1C2230] border border-white/[0.07] p-8 text-center space-y-2">
              <p className="text-sm font-medium text-slate-300">
                No matching TON asset found
              </p>
              <p className="text-xs text-slate-500">
                BUILD Wallet Market exclusively supports verified GRAM, DOGS, NOT,
                BUILD, and USDT tokens on TON.
              </p>
            </div>
          ) : (
            <div className="space-y-2.5">
              {filteredTokens.map((token) => {
                const hasPrice =
                  token.priceUsd !== null && Number.isFinite(token.priceUsd);
                const hasChange =
                  token.change24h !== null && Number.isFinite(token.change24h);
                const isPositive = (token.change24h ?? 0) >= 0;

                return (
                  <button
                    key={token.contractAddress}
                    type="button"
                    onClick={() =>
                      setSelectedContractAddress(token.contractAddress)
                    }
                    className="w-full rounded-2xl bg-[#1C2230] border border-white/[0.07] hover:border-[#0EA5E9]/45 hover:bg-[#111723] p-4 flex items-center justify-between gap-3 transition-all active:scale-[0.99] text-left focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0EA5E9]"
                  >
                    {/* Left: Token Logo + Name + Symbol + Verified Contract + 24h Volume */}
                    <div className="flex items-center gap-3.5 min-w-0">
                      <CryptoIcon
                        symbol={token.symbol}
                        iconUrl={token.iconUrl}
                        className="w-11 h-11 shrink-0"
                      />

                      <div className="min-w-0 space-y-1">
                        <div className="flex items-center gap-2">
                          <span className="text-sm font-semibold text-white truncate">
                            {token.name}
                          </span>
                          <span className="font-display text-xs font-semibold text-[#38BDF8]">
                            {token.symbol}
                          </span>
                          <span className="hidden sm:inline-flex items-center font-mono-num text-[10px] text-slate-400">
                            · {shortenTonContract(token.contractAddress)}
                          </span>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-slate-400 font-mono-num">
                          <span>
                            Vol 24h:{' '}
                            <strong className="text-slate-300 font-medium">
                              {formatCompactUsdMetric(token.volume24h)}
                            </strong>
                          </span>
                          <span aria-hidden="true" className="text-slate-600">
                            ·
                          </span>
                          <span>
                            Liq:{' '}
                            <strong className="text-slate-300 font-medium">
                              {formatCompactUsdMetric(token.liquidityUsd)}
                            </strong>
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Right: Current USD Price + 24h Change Indicator */}
                    <div className="flex flex-col items-end shrink-0 gap-1">
                      <span
                        className={`font-mono-num text-sm font-semibold ${
                          hasPrice ? 'text-white' : 'text-slate-400 text-xs'
                        }`}
                      >
                        {formatVerifiedUsdPrice(token.priceUsd)}
                      </span>

                      {hasChange ? (
                        <span
                          className={`inline-flex items-center gap-1 font-mono-num text-xs font-semibold ${
                            isPositive ? 'text-emerald-400' : 'text-rose-400'
                          }`}
                        >
                          {isPositive ? (
                            <TrendingUp className="w-3 h-3" />
                          ) : (
                            <TrendingDown className="w-3 h-3" />
                          )}
                          {isPositive ? '+' : ''}
                          {token.change24h!.toFixed(2)}%
                        </span>
                      ) : (
                        <span className="font-mono-num text-[11px] text-slate-500">
                          24h N/A
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};

interface TokenMarketDetailViewProps {
  token: LiveTokenMarketData;
  status: MarketConnectionStatus;
  lastUpdatedAt: string | null;
  isRefreshing: boolean;
  onRefresh: () => void;
  onBack: () => void;
  onOpenSwap?: () => void;
}

const TokenMarketDetailView: React.FC<TokenMarketDetailViewProps> = ({
  token,
  status,
  lastUpdatedAt,
  isRefreshing,
  onRefresh,
  onBack,
  onOpenSwap,
}) => {
  const [timeframe, setTimeframe] = useState<ChartTimeframe>('24H');
  const [candles, setCandles] = useState<MarketOhlcvCandle[]>([]);
  const [chartLoading, setChartLoading] = useState<boolean>(true);
  const [chartError, setChartError] = useState<string | null>(null);
  const [copiedContract, setCopiedContract] = useState<boolean>(false);
  const [hoveredCandle, setHoveredCandle] = useState<MarketOhlcvCandle | null>(
    null
  );

  const tokenMeta = SUPPORTED_TON_CONTRACTS_MAP.get(token.contractAddress);

  useEffect(() => {
    let active = true;
    setChartLoading(true);
    setChartError(null);

    void fetchVerifiedTokenChart(token.contractAddress, timeframe).then(
      (res) => {
        if (!active) return;
        if (res.ok && res.candles.length > 0) {
          setCandles(res.candles);
          setChartError(null);
        } else {
          setCandles([]);
          setChartError(
            res.error || 'Historical chart data unavailable for this timeframe.'
          );
        }
        setChartLoading(false);
      }
    );

    return () => {
      active = false;
    };
  }, [token.contractAddress, timeframe]);

  const handleCopyContract = async () => {
    try {
      await navigator.clipboard.writeText(token.contractAddress);
      setCopiedContract(true);
      window.setTimeout(() => setCopiedContract(false), 1800);
    } catch {
      // Clipboard API unavailable
    }
  };

  const hasChange =
    token.change24h !== null && Number.isFinite(token.change24h);
  const isPositive = (token.change24h ?? 0) >= 0;

  return (
    <section aria-label={`${token.name} Market Details`} className="space-y-4">
      {/* Top navigation bar */}
      <div className="flex items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="h-10 px-3.5 rounded-2xl bg-[#1C2230] border border-white/[0.08] hover:border-[#0EA5E9]/45 text-xs font-medium text-slate-200 flex items-center gap-2 transition-all active:scale-95"
        >
          <ArrowLeft className="w-4 h-4 text-[#38BDF8]" />
          <span>Back to Market</span>
        </button>

        <div className="flex items-center gap-2">
          {status === 'live' && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-xl bg-emerald-500/12 border border-emerald-500/30 text-[11px] font-semibold text-emerald-400">
              <span className="h-2 w-2 rounded-full bg-emerald-400 animate-pulse" />
              LIVE
            </span>
          )}
          <button
            type="button"
            onClick={onRefresh}
            disabled={isRefreshing}
            className="h-10 w-10 rounded-2xl bg-[#1C2230] border border-white/[0.08] hover:border-[#0EA5E9]/45 flex items-center justify-center text-[#38BDF8] transition-all active:scale-95"
            aria-label="Refresh token market data"
          >
            <RefreshCw
              className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`}
            />
          </button>
        </div>
      </div>

      {/* Hero Price & Token Info Card */}
      <div className="rounded-3xl bg-gradient-to-b from-[#0E1522] to-[#090D14] border border-white/[0.08] p-5 space-y-4 shadow-[0_14px_34px_rgba(0,0,0,0.45)]">
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-3.5">
            <CryptoIcon
              symbol={token.symbol}
              iconUrl={token.iconUrl}
              className="w-12 h-12 shrink-0"
            />
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-lg font-bold text-white">{token.name}</h1>
                <span className="px-2 py-0.5 rounded-md bg-[#0EA5E9]/15 border border-[#0EA5E9]/30 font-display text-xs font-semibold text-[#38BDF8]">
                  {token.symbol}
                </span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">
                TON Blockchain
              </p>
            </div>
          </div>

          {onOpenSwap && (
            <button
              type="button"
              onClick={onOpenSwap}
              className="px-3.5 py-2 rounded-xl bg-[#2AABEE] hover:bg-[#0EA5E9] text-xs font-semibold text-white flex items-center gap-1.5 transition-all active:scale-95 shrink-0 shadow-[0_6px_18px_rgba(42,171,238,0.3)]"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span>Swap {token.symbol}</span>
            </button>
          )}
        </div>

        {/* Large Live Price & 24h Delta */}
        <div className="pt-2 flex flex-wrap items-baseline justify-between gap-3">
          <div>
            <p className="text-[11px] uppercase tracking-wider text-slate-400">
              Current Verified Price (USD)
            </p>
            <p className="font-mono-num text-2xl sm:text-3xl font-bold text-white mt-0.5">
              {hoveredCandle
                ? formatVerifiedUsdPrice(hoveredCandle.close)
                : formatVerifiedUsdPrice(token.priceUsd)}
            </p>
            {hoveredCandle && (
              <p className="font-mono-num text-[11px] text-[#38BDF8] mt-0.5">
                Candle:{' '}
                {new Date(hoveredCandle.timestamp).toLocaleString('en-US', {
                  month: 'short',
                  day: 'numeric',
                  hour: '2-digit',
                  minute: '2-digit',
                })}{' '}
                · Vol: {formatCompactUsdMetric(hoveredCandle.volume)}
              </p>
            )}
          </div>

          {hasChange ? (
            <div
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl font-mono-num text-sm font-semibold ${
                isPositive
                  ? 'bg-emerald-500/15 text-emerald-400 border border-emerald-500/30'
                  : 'bg-rose-500/15 text-rose-400 border border-rose-500/30'
              }`}
            >
              {isPositive ? (
                <TrendingUp className="w-4 h-4" />
              ) : (
                <TrendingDown className="w-4 h-4" />
              )}
              <span>
                {isPositive ? '+' : ''}
                {token.change24h!.toFixed(2)}% (24h)
              </span>
            </div>
          ) : (
            <span className="text-xs text-slate-500 font-mono-num">
              24h Change Unavailable
            </span>
          )}
        </div>

        {/* Multi-interval price changes when available */}
        {(token.change1h !== null ||
          token.change6h !== null ||
          token.change24h !== null) && (
          <div className="grid grid-cols-3 gap-2 pt-2 border-t border-white/[0.06]">
            {[
              { label: '1H Change', val: token.change1h },
              { label: '6H Change', val: token.change6h },
              { label: '24H Change', val: token.change24h },
            ].map((item) => {
              const ok = item.val !== null && Number.isFinite(item.val);
              const pos = (item.val ?? 0) >= 0;
              return (
                <div
                  key={item.label}
                  className="rounded-xl bg-[#0B0F17] border border-white/[0.05] px-3 py-2"
                >
                  <p className="text-[10px] text-slate-400">{item.label}</p>
                  <p
                    className={`font-mono-num text-xs font-semibold mt-0.5 ${
                      !ok
                        ? 'text-slate-500'
                        : pos
                        ? 'text-emerald-400'
                        : 'text-rose-400'
                    }`}
                  >
                    {ok
                      ? `${pos ? '+' : ''}${item.val!.toFixed(2)}%`
                      : 'N/A'}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Real Historical Price Chart Card */}
      <div className="rounded-3xl bg-[#1C2230] border border-white/[0.08] p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Activity className="w-4 h-4 text-[#38BDF8]" />
            <h2 className="text-sm font-semibold text-white">
              Verified On-Chain Price Chart (OHLCV)
            </h2>
          </div>

          <div className="flex items-center gap-1 p-1 rounded-xl bg-[#080B11] border border-white/[0.06]">
            {(['1H', '24H', '7D'] as ChartTimeframe[]).map((tf) => (
              <button
                key={tf}
                type="button"
                onClick={() => setTimeframe(tf)}
                className={`px-2.5 py-1 rounded-lg font-mono-num text-xs font-semibold transition-colors ${
                  timeframe === tf
                    ? 'bg-[#2AABEE] text-white'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                {tf}
              </button>
            ))}
          </div>
        </div>

        <RealOhlcvChart
          candles={candles}
          loading={chartLoading}
          error={chartError}
          isPositive={isPositive}
          onHoverCandle={setHoveredCandle}
        />
      </div>

      {/* Key Market Metrics Grid: Liquidity, 24h Volume, Market Cap, FDV */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        <div className="rounded-2xl bg-[#1C2230] border border-white/[0.07] p-3.5 space-y-1">
          <p className="text-xs text-slate-400">24h Trading Volume</p>
          <p className="font-mono-num text-base font-bold text-white">
            {formatCompactUsdMetric(token.volume24h)}
          </p>
          {(token.buys24h !== null || token.sells24h !== null) && (
            <p className="font-mono-num text-[11px] text-slate-400">
              <span className="text-emerald-400">
                {token.buys24h ?? 0} buys
              </span>{' '}
              /{' '}
              <span className="text-rose-400">{token.sells24h ?? 0} sells</span>
            </p>
          )}
        </div>

        <div className="rounded-2xl bg-[#1C2230] border border-white/[0.07] p-3.5 space-y-1">
          <p className="text-xs text-slate-400">Liquidity (USD)</p>
          <p className="font-mono-num text-base font-bold text-white">
            {formatCompactUsdMetric(token.liquidityUsd)}
          </p>
          <p className="text-[11px] text-slate-500">
            Active TON DEX Pool
          </p>
        </div>

        <div className="rounded-2xl bg-[#1C2230] border border-white/[0.07] p-3.5 space-y-1">
          <p className="text-xs text-slate-400">Market Cap</p>
          <p className="font-mono-num text-base font-bold text-white">
            {formatCompactUsdMetric(token.marketCapUsd)}
          </p>
          <p className="text-[11px] text-slate-500">Verified Valuation</p>
        </div>

        <div className="rounded-2xl bg-[#1C2230] border border-white/[0.07] p-3.5 space-y-1">
          <p className="text-xs text-slate-400">Fully Diluted (FDV)</p>
          <p className="font-mono-num text-base font-bold text-white">
            {formatCompactUsdMetric(token.fdvUsd)}
          </p>
          <p className="text-[11px] text-slate-500">Total Supply Value</p>
        </div>
      </div>

      {/* Verified Contract & On-Chain Metadata Card */}
      <div className="rounded-3xl bg-[#1C2230] border border-white/[0.08] p-4 sm:p-5 space-y-3.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#2AABEE]" />
            <h3 className="text-sm font-semibold text-white">
              Verified TON Contract Information
            </h3>
          </div>
        </div>

        {tokenMeta?.description && (
          <p className="text-xs text-slate-400 leading-relaxed">
            {tokenMeta.description}
          </p>
        )}

        <div className="rounded-2xl bg-[#080B11] border border-white/[0.06] p-3.5 space-y-2.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-xs text-slate-400">
              Jetton Master Contract
            </span>
            <button
              type="button"
              onClick={handleCopyContract}
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#38BDF8] hover:underline"
            >
              {copiedContract ? (
                <>
                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                  <span className="text-emerald-400">Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  <span>Copy Address</span>
                </>
              )}
            </button>
          </div>

          <p className="font-mono-num text-xs text-slate-200 break-all select-all">
            {token.contractAddress}
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
          <div className="text-xs text-slate-400">
            DEX Pool:{' '}
            <span className="text-slate-200 font-medium uppercase">
              {token.dexId || 'STON.fi / TON DEX'}
            </span>{' '}
            {token.pairAddress && (
              <span className="font-mono-num text-slate-400">
                ({shortenTonContract(token.pairAddress)})
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            {tokenMeta?.explorerUrl && (
              <a
                href={tokenMeta.explorerUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#38BDF8] hover:underline"
              >
                <span>Tonviewer</span>
                <ExternalLink className="w-3.5 h-3.5" />
              </a>
            )}
            {token.pairUrl && (
              <a
                href={token.pairUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-xs font-medium text-[#38BDF8] hover:underline"
              >
                <span>DEX Pair</span>
                <ArrowUpRight className="w-3.5 h-3.5" />
              </a>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};

interface RealOhlcvChartProps {
  candles: MarketOhlcvCandle[];
  loading: boolean;
  error: string | null;
  isPositive: boolean;
  onHoverCandle: (candle: MarketOhlcvCandle | null) => void;
}

const RealOhlcvChart: React.FC<RealOhlcvChartProps> = ({
  candles,
  loading,
  error,
  isPositive,
  onHoverCandle,
}) => {
  if (loading) {
    return (
      <div className="h-52 rounded-2xl bg-[#080B11] border border-white/[0.05] flex flex-col items-center justify-center gap-2 text-xs text-slate-400">
        <RefreshCw className="w-5 h-5 text-[#38BDF8] animate-spin" />
        <span>Loading real on-chain OHLCV candles...</span>
      </div>
    );
  }

  if (error || candles.length < 2) {
    return (
      <div className="h-52 rounded-2xl bg-[#080B11] border border-white/[0.05] p-6 flex flex-col items-center justify-center text-center gap-1.5">
        <p className="text-xs font-medium text-slate-300">
          Historical Chart Data Unavailable
        </p>
        <p className="text-[11px] text-slate-500 max-w-sm">
          {error ||
            'Verified historical OHLCV data is currently unavailable from the provider.'}
        </p>
      </div>
    );
  }

  const width = 640;
  const height = 210;
  const padTop = 18;
  const padBottom = 26;
  const padLeft = 12;
  const padRight = 12;
  const plotW = width - padLeft - padRight;
  const plotH = height - padTop - padBottom;

  const minLow = Math.min(...candles.map((c) => c.low));
  const maxHigh = Math.max(...candles.map((c) => c.high));
  const range = maxHigh - minLow || maxHigh * 0.01 || 1;

  const toY = (price: number) =>
    padTop + plotH - ((price - minLow) / range) * plotH;

  const stepX = plotW / candles.length;
  const bodyWidth = Math.max(4, Math.min(14, stepX * 0.58));

  const linePoints = candles
    .map((c, idx) => {
      const x = padLeft + idx * stepX + stepX / 2;
      const y = toY(c.close);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  const firstX = padLeft + stepX / 2;
  const lastX = padLeft + (candles.length - 1) * stepX + stepX / 2;
  const areaPoints = `${firstX.toFixed(1)},${padTop + plotH} ${linePoints} ${lastX.toFixed(1)},${padTop + plotH}`;
  const strokeColor = isPositive ? '#2AABEE' : '#F43F5E';

  return (
    <div className="space-y-2">
      <div
        className="relative rounded-2xl bg-[#080B11] border border-white/[0.05] p-3 overflow-hidden"
        onMouseLeave={() => onHoverCandle(null)}
      >
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-48 overflow-visible"
          role="img"
          aria-label="Verified historical OHLCV price chart"
        >
          <defs>
            <linearGradient id="marketAreaGrad" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor={strokeColor} stopOpacity="0.24" />
              <stop offset="100%" stopColor={strokeColor} stopOpacity="0.0" />
            </linearGradient>
          </defs>

          {/* Horizontal reference grid lines */}
          {[0.2, 0.5, 0.8].map((ratio) => {
            const y = padTop + plotH * ratio;
            return (
              <line
                key={ratio}
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="rgba(255,255,255,0.05)"
                strokeDasharray="3 3"
              />
            );
          })}

          {/* Subtle area fill under close line */}
          <polygon points={areaPoints} fill="url(#marketAreaGrad)" />

          {/* OHLCV Candlesticks */}
          {candles.map((c, idx) => {
            const cx = padLeft + idx * stepX + stepX / 2;
            const highY = toY(c.high);
            const lowY = toY(c.low);
            const openY = toY(c.open);
            const closeY = toY(c.close);
            const topY = Math.min(openY, closeY);
            const bodyH = Math.max(2.5, Math.abs(closeY - openY));
            const bullish = c.close >= c.open;
            const candleColor = bullish ? '#2AABEE' : '#38BDF8';
            const candleOpacity = bullish ? 1 : 0.55;

            return (
              <g
                key={c.timestamp}
                className="cursor-pointer"
                onMouseEnter={() => onHoverCandle(c)}
                onClick={() => onHoverCandle(c)}
              >
                <rect
                  x={cx - stepX / 2}
                  y={padTop}
                  width={stepX}
                  height={plotH}
                  fill="transparent"
                />
                <line
                  x1={cx}
                  y1={highY}
                  x2={cx}
                  y2={lowY}
                  stroke={candleColor}
                  strokeWidth={1.4}
                  strokeOpacity={candleOpacity}
                />
                <rect
                  x={cx - bodyWidth / 2}
                  y={topY}
                  width={bodyWidth}
                  height={bodyH}
                  rx={1.5}
                  fill={candleColor}
                  fillOpacity={candleOpacity}
                />
              </g>
            );
          })}
        </svg>

        <div className="flex items-center justify-between text-[11px] font-mono-num text-slate-400 px-1 pt-1 border-t border-white/[0.05]">
          <span>Low: {formatVerifiedUsdPrice(minLow)}</span>
          <span>High: {formatVerifiedUsdPrice(maxHigh)}</span>
        </div>
      </div>
    </div>
  );
};
