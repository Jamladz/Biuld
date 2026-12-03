import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ChartTimeframe,
  isVerifiedSupportedTonContract,
  LiveTokenMarketData,
  MarketChartResponse,
  MarketSnapshotResponse,
  SUPPORTED_MARKET_TOKENS,
} from '../constants/marketTokens';
import {
  getMarketSnapshot,
  getTokenMarketChart,
} from '../server/marketService';

export type MarketConnectionStatus =
  | 'connecting'
  | 'live'
  | 'reconnecting'
  | 'error';

const POLL_INTERVAL_MS = 15_000; // Refresh automatically every 15 seconds

function createInitialUnavailableTokens(): LiveTokenMarketData[] {
  const nowIso = new Date().toISOString();
  return SUPPORTED_MARKET_TOKENS.map((t) => ({
    id: t.id,
    symbol: t.symbol,
    name: t.name,
    contractAddress: t.contractAddress,
    iconUrl: t.iconUrl,
    priceUsd: null,
    change24h: null,
    change1h: null,
    change6h: null,
    volume24h: null,
    liquidityUsd: null,
    marketCapUsd: null,
    fdvUsd: null,
    pairAddress: t.defaultPoolAddress,
    dexId: null,
    pairUrl: null,
    buys24h: null,
    sells24h: null,
    provider: 'unavailable',
    updatedAt: nowIso,
  }));
}

export function useLiveMarket() {
  const [tokens, setTokens] = useState<LiveTokenMarketData[]>(() =>
    createInitialUnavailableTokens()
  );
  const [status, setStatus] = useState<MarketConnectionStatus>('connecting');
  const [provider, setProvider] = useState<
    'dexscreener' | 'geckoterminal' | 'hybrid'
  >('dexscreener');
  const [lastUpdatedAt, setLastUpdatedAt] = useState<string | null>(null);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [secondsUntilNextPoll, setSecondsUntilNextPoll] = useState<number>(15);

  // Prevent duplicate concurrent API requests
  const isFetchingRef = useRef<boolean>(false);
  const mountedRef = useRef<boolean>(true);
  const lastSuccessTimeRef = useRef<number>(0);

  const fetchMarketData = useCallback(async (manual = false) => {
    if (isFetchingRef.current) return;
    isFetchingRef.current = true;
    if (manual && mountedRef.current) {
      setIsRefreshing(true);
    }

    try {
      let payload: MarketSnapshotResponse | null = null;

      try {
        const res = await fetch('/api/market', {
          method: 'GET',
          headers: { Accept: 'application/json' },
        });
        const contentType = res.headers.get('content-type') || '';
        if (res.ok && contentType.includes('application/json')) {
          payload = (await res.json()) as MarketSnapshotResponse;
        }
      } catch {
        // Fallback if backend route is unreachable
      }

      if (!payload || !Array.isArray(payload.tokens)) {
        payload = await getMarketSnapshot(manual);
      }

      if (!mountedRef.current) return;

      const hasVerifiedPrices = payload.tokens.some(
        (t) => typeof t.priceUsd === 'number' && Number.isFinite(t.priceUsd)
      );

      setTokens(payload.tokens);
      setProvider(payload.provider);

      if (hasVerifiedPrices) {
        setLastUpdatedAt(payload.updatedAt);
        lastSuccessTimeRef.current = Date.now();
        setStatus('live');
        setErrorMessage(null);
      } else {
        setStatus(lastSuccessTimeRef.current > 0 ? 'reconnecting' : 'error');
        setErrorMessage(
          payload.error || 'Verified market data temporarily unavailable.'
        );
      }
    } catch (err) {
      if (!mountedRef.current) return;
      setStatus(lastSuccessTimeRef.current > 0 ? 'reconnecting' : 'error');
      setErrorMessage(
        err instanceof Error
          ? err.message
          : 'Unable to reach market data provider.'
      );
    } finally {
      isFetchingRef.current = false;
      if (mountedRef.current) {
        setIsRefreshing(false);
        setSecondsUntilNextPoll(15);
      }
    }
  }, []);

  useEffect(() => {
    mountedRef.current = true;
    void fetchMarketData(false);

    const pollTimer = window.setInterval(() => {
      if (document.visibilityState === 'visible') {
        void fetchMarketData(false);
      }
    }, POLL_INTERVAL_MS);

    const countdownTimer = window.setInterval(() => {
      setSecondsUntilNextPoll((prev) => (prev <= 1 ? 15 : prev - 1));
    }, 1000);

    const handleVisibilityChange = () => {
      if (
        document.visibilityState === 'visible' &&
        Date.now() - lastSuccessTimeRef.current >= POLL_INTERVAL_MS
      ) {
        void fetchMarketData(false);
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      mountedRef.current = false;
      window.clearInterval(pollTimer);
      window.clearInterval(countdownTimer);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [fetchMarketData]);

  return {
    tokens,
    status,
    provider,
    lastUpdatedAt,
    isRefreshing,
    errorMessage,
    secondsUntilNextPoll,
    refreshNow: () => fetchMarketData(true),
  };
}

export async function fetchVerifiedTokenChart(
  contractAddress: string,
  timeframe: ChartTimeframe
): Promise<MarketChartResponse> {
  if (!isVerifiedSupportedTonContract(contractAddress)) {
    return {
      ok: false,
      contractAddress,
      pairAddress: null,
      timeframe,
      provider: 'unavailable',
      cached: false,
      updatedAt: new Date().toISOString(),
      candles: [],
      error: 'Unverified TON contract address.',
    };
  }

  try {
    const params = new URLSearchParams({
      address: contractAddress,
      timeframe,
    });
    const res = await fetch(`/api/market/chart?${params.toString()}`, {
      headers: { Accept: 'application/json' },
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      return (await res.json()) as MarketChartResponse;
    }
  } catch {
    // Fallback if worker endpoint is not reachable directly
  }

  return getTokenMarketChart(contractAddress, timeframe);
}
