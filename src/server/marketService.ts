import {
  ChartTimeframe,
  isVerifiedSupportedTonContract,
  LiveTokenMarketData,
  MarketChartResponse,
  MarketOhlcvCandle,
  MarketSnapshotResponse,
  SUPPORTED_MARKET_TOKENS,
  SUPPORTED_TON_CONTRACTS_MAP,
  SupportedMarketToken,
} from '../constants/marketTokens';

const MARKET_CACHE_TTL_MS = 12_000; // 12 seconds (within 10-15s requirement)
const CHART_CACHE_TTL_MS = 45_000; // 45 seconds for historical OHLCV candles

interface CachedSnapshot {
  timestamp: number;
  data: MarketSnapshotResponse;
}

interface CachedChart {
  timestamp: number;
  data: MarketChartResponse;
}

let snapshotCache: CachedSnapshot | null = null;
let inFlightSnapshotPromise: Promise<MarketSnapshotResponse> | null = null;
const chartCache = new Map<string, CachedChart>();
const inFlightChartPromises = new Map<string, Promise<MarketChartResponse>>();

function parseFiniteNumber(val: unknown): number | null {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  if (typeof val === 'string' && val.trim() !== '') {
    const parsed = Number(val);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

interface DexScreenerPair {
  chainId?: string;
  dexId?: string;
  url?: string;
  pairAddress?: string;
  baseToken?: {
    address?: string;
    name?: string;
    symbol?: string;
  };
  quoteToken?: {
    address?: string;
    name?: string;
    symbol?: string;
  };
  priceNative?: string | number;
  priceUsd?: string | number;
  txns?: {
    h24?: {
      buys?: number;
      sells?: number;
    };
  };
  volume?: {
    h24?: number;
  };
  priceChange?: {
    h1?: number;
    h6?: number;
    h24?: number;
  };
  liquidity?: {
    usd?: number;
  };
  fdv?: number;
  marketCap?: number;
}

const NATIVE_TON_GRAM_ADDRESS =
  'EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c';
const OFFICIAL_USDT_TON_ADDRESS =
  'EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs';

/**
 * Primary Provider: DEX Screener API
 * Uses batch endpoint `/tokens/v1/ton/{commaSeparatedContractAddresses}`
 */
async function fetchFromDexScreener(
  tokens: readonly SupportedMarketToken[]
): Promise<{
  primary: Map<string, LiveTokenMarketData>;
  nativeTonDerivedFallback: LiveTokenMarketData | null;
}> {
  const result = new Map<string, LiveTokenMarketData>();
  let nativeTonDerivedFallback: LiveTokenMarketData | null = null;

  const joinedAddresses = tokens.map((t) => t.contractAddress).join(',');
  const url = `https://api.dexscreener.com/tokens/v1/ton/${joinedAddresses}`;

  const response = await fetch(url, {
    headers: {
      Accept: 'application/json',
      'User-Agent': 'BUILD-Wallet-TON-Market/1.0',
    },
  });

  if (!response.ok) {
    throw new Error(`DEX Screener returned HTTP ${response.status}`);
  }

  const payload = (await response.json()) as unknown;
  const pairs: DexScreenerPair[] = Array.isArray(payload)
    ? (payload as DexScreenerPair[])
    : Array.isArray((payload as { pairs?: DexScreenerPair[] })?.pairs)
    ? ((payload as { pairs: DexScreenerPair[] }).pairs ?? [])
    : [];

  const nowIso = new Date().toISOString();

  // Group pairs by verified baseToken.address and select highest-liquidity TON pair
  for (const token of tokens) {
    const matchingPairs = pairs.filter(
      (p) =>
        (!p.chainId || p.chainId.toLowerCase() === 'ton') &&
        p.baseToken?.address === token.contractAddress
    );

    if (matchingPairs.length === 0) continue;

    matchingPairs.sort(
      (a, b) => (b.liquidity?.usd ?? 0) - (a.liquidity?.usd ?? 0)
    );
    const best = matchingPairs[0];
    const priceUsd = parseFiniteNumber(best.priceUsd);

    if (priceUsd === null) continue;

    result.set(token.contractAddress, {
      id: token.id,
      symbol: token.symbol,
      name: token.name,
      contractAddress: token.contractAddress,
      iconUrl: token.iconUrl,
      priceUsd,
      change24h: parseFiniteNumber(best.priceChange?.h24),
      change1h: parseFiniteNumber(best.priceChange?.h1),
      change6h: parseFiniteNumber(best.priceChange?.h6),
      volume24h: parseFiniteNumber(best.volume?.h24),
      liquidityUsd: parseFiniteNumber(best.liquidity?.usd),
      marketCapUsd:
        parseFiniteNumber(best.marketCap) ?? parseFiniteNumber(best.fdv),
      fdvUsd: parseFiniteNumber(best.fdv),
      pairAddress: best.pairAddress ?? token.defaultPoolAddress,
      dexId: best.dexId ?? null,
      pairUrl: best.url ?? null,
      buys24h: parseFiniteNumber(best.txns?.h24?.buys),
      sells24h: parseFiniteNumber(best.txns?.h24?.sells),
      provider: 'dexscreener',
      updatedAt: nowIso,
    });
  }

  // On DEX Screener, native TON (GRAM = EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c)
  // is the quoteToken in the official USDT / GRAM pool (EQCGScrZe1xbyWqWDvdI6mzP-GAcAWFv6ZXuaJOuSqemxku4).
  // Derive its live USD price from that pool as a fallback if GeckoTerminal is rate-limited.
  const nativeMeta = tokens.find(
    (t) => t.contractAddress === NATIVE_TON_GRAM_ADDRESS
  );
  const usdtTonPair = pairs.find(
    (p) =>
      p.baseToken?.address === OFFICIAL_USDT_TON_ADDRESS &&
      p.quoteToken?.address === NATIVE_TON_GRAM_ADDRESS
  );
  if (nativeMeta && usdtTonPair) {
    const usdtUsd = parseFiniteNumber(usdtTonPair.priceUsd);
    const usdtInGram = parseFiniteNumber(usdtTonPair.priceNative);
    if (usdtUsd !== null && usdtInGram !== null && usdtInGram > 0) {
      const gramPriceUsd = usdtUsd / usdtInGram;
      nativeTonDerivedFallback = {
        id: nativeMeta.id,
        symbol: nativeMeta.symbol,
        name: nativeMeta.name,
        contractAddress: nativeMeta.contractAddress,
        iconUrl: nativeMeta.iconUrl,
        priceUsd: gramPriceUsd,
        change24h: null,
        change1h: null,
        change6h: null,
        volume24h: parseFiniteNumber(usdtTonPair.volume?.h24),
        liquidityUsd: parseFiniteNumber(usdtTonPair.liquidity?.usd),
        marketCapUsd: null,
        fdvUsd: null,
        pairAddress: usdtTonPair.pairAddress ?? nativeMeta.defaultPoolAddress,
        dexId: usdtTonPair.dexId ?? null,
        pairUrl: usdtTonPair.url ?? null,
        buys24h: parseFiniteNumber(usdtTonPair.txns?.h24?.buys),
        sells24h: parseFiniteNumber(usdtTonPair.txns?.h24?.sells),
        provider: 'dexscreener',
        updatedAt: nowIso,
      };
    }
  }

  return { primary: result, nativeTonDerivedFallback };
}

interface GeckoTerminalTokenItem {
  id?: string;
  attributes?: {
    address?: string;
    price_usd?: string | number | null;
    fdv_usd?: string | number | null;
    total_reserve_in_usd?: string | number | null;
    volume_usd?: {
      h24?: string | number | null;
    };
    market_cap_usd?: string | number | null;
  };
  relationships?: {
    top_pools?: {
      data?: { id?: string; type?: string }[];
    };
  };
}

interface GeckoTerminalPoolItem {
  id?: string;
  attributes?: {
    address?: string;
    reserve_in_usd?: string | number | null;
    price_change_percentage?: {
      h1?: string | number | null;
      h6?: string | number | null;
      h24?: string | number | null;
    };
    volume_usd?: {
      h24?: string | number | null;
    };
    transactions?: {
      h24?: {
        buys?: number | null;
        sells?: number | null;
      };
    };
  };
  relationships?: {
    dex?: {
      data?: { id?: string };
    };
  };
}

/**
 * Secondary Provider: GeckoTerminal API
 * Uses batch endpoint `/api/v2/networks/ton/tokens/multi/{commaSeparatedContractAddresses}?include=top_pools`
 */
async function fetchFromGeckoTerminal(
  tokens: readonly SupportedMarketToken[]
): Promise<Map<string, LiveTokenMarketData>> {
  const result = new Map<string, LiveTokenMarketData>();
  const joinedAddresses = tokens.map((t) => t.contractAddress).join(',');
  const url = `https://api.geckoterminal.com/api/v2/networks/ton/tokens/multi/${joinedAddresses}?include=top_pools`;

  const response = await fetch(url, {
    headers: {
      Accept: 'application/json;version=20230302',
      'User-Agent': 'BUILD-Wallet-TON-Market/1.0',
    },
  });

  if (!response.ok) {
    throw new Error(`GeckoTerminal returned HTTP ${response.status}`);
  }

  const payload = (await response.json()) as {
    data?: GeckoTerminalTokenItem[];
    included?: GeckoTerminalPoolItem[];
  };

  const tokenItems = Array.isArray(payload.data) ? payload.data : [];
  const includedPools = new Map<string, GeckoTerminalPoolItem>();
  if (Array.isArray(payload.included)) {
    for (const pool of payload.included) {
      if (pool.id) includedPools.set(pool.id, pool);
    }
  }

  const nowIso = new Date().toISOString();

  for (const token of tokens) {
    const item = tokenItems.find(
      (entry) => entry.attributes?.address === token.contractAddress
    );
    if (!item || !item.attributes) continue;

    const attr = item.attributes;
    const priceUsd = parseFiniteNumber(attr.price_usd);
    if (priceUsd === null) continue;

    const topPoolId = item.relationships?.top_pools?.data?.[0]?.id;
    const topPool = topPoolId ? includedPools.get(topPoolId) : undefined;
    const poolAttr = topPool?.attributes;

    const pairAddress = poolAttr?.address ?? token.defaultPoolAddress;
    const dexId = topPool?.relationships?.dex?.data?.id ?? null;

    result.set(token.contractAddress, {
      id: token.id,
      symbol: token.symbol,
      name: token.name,
      contractAddress: token.contractAddress,
      iconUrl: token.iconUrl,
      priceUsd,
      change24h: parseFiniteNumber(poolAttr?.price_change_percentage?.h24),
      change1h: parseFiniteNumber(poolAttr?.price_change_percentage?.h1),
      change6h: parseFiniteNumber(poolAttr?.price_change_percentage?.h6),
      volume24h:
        parseFiniteNumber(attr.volume_usd?.h24) ??
        parseFiniteNumber(poolAttr?.volume_usd?.h24),
      liquidityUsd:
        parseFiniteNumber(poolAttr?.reserve_in_usd) ??
        parseFiniteNumber(attr.total_reserve_in_usd),
      marketCapUsd:
        parseFiniteNumber(attr.market_cap_usd) ??
        parseFiniteNumber(attr.fdv_usd),
      fdvUsd: parseFiniteNumber(attr.fdv_usd),
      pairAddress,
      dexId,
      pairUrl: pairAddress
        ? `https://www.geckoterminal.com/ton/pools/${pairAddress}`
        : null,
      buys24h: parseFiniteNumber(poolAttr?.transactions?.h24?.buys),
      sells24h: parseFiniteNumber(poolAttr?.transactions?.h24?.sells),
      provider: 'geckoterminal',
      updatedAt: nowIso,
    });
  }

  return result;
}

/**
 * Fetches live market data for the 5 verified TON tokens with:
 * - 12-second server-side cache
 * - Request deduplication
 * - Automatic fallback from DEX Screener (primary) to GeckoTerminal (secondary)
 */
export async function getMarketSnapshot(
  forceRefresh = false
): Promise<MarketSnapshotResponse> {
  const now = Date.now();
  if (
    !forceRefresh &&
    snapshotCache &&
    now - snapshotCache.timestamp < MARKET_CACHE_TTL_MS
  ) {
    return {
      ...snapshotCache.data,
      cached: true,
    };
  }

  if (inFlightSnapshotPromise) {
    return inFlightSnapshotPromise;
  }

  inFlightSnapshotPromise = (async (): Promise<MarketSnapshotResponse> => {
    const mergedMap = new Map<string, LiveTokenMarketData>();
    let nativeTonFallback: LiveTokenMarketData | null = null;
    let usedDexScreener = false;
    let usedGeckoTerminal = false;
    const errors: string[] = [];

    // 1. Primary: DEX Screener
    try {
      const { primary: primaryMap, nativeTonDerivedFallback } =
        await fetchFromDexScreener(SUPPORTED_MARKET_TOKENS);
      nativeTonFallback = nativeTonDerivedFallback;
      for (const [address, data] of primaryMap.entries()) {
        mergedMap.set(address, data);
      }
      if (primaryMap.size > 0) {
        usedDexScreener = true;
      }
    } catch (err) {
      errors.push(
        err instanceof Error ? err.message : 'Primary DEX Screener error'
      );
    }

    // 2. Secondary fallback: GeckoTerminal for any missing tokens (including native TON / GRAM full metrics) or if primary failed
    const missingTokens = SUPPORTED_MARKET_TOKENS.filter(
      (token) => !mergedMap.has(token.contractAddress)
    );

    if (missingTokens.length > 0) {
      try {
        const fallbackMap = await fetchFromGeckoTerminal(missingTokens);
        for (const [address, data] of fallbackMap.entries()) {
          if (!mergedMap.has(address)) {
            mergedMap.set(address, data);
            usedGeckoTerminal = true;
          }
        }
      } catch (err) {
        errors.push(
          err instanceof Error ? err.message : 'Secondary GeckoTerminal error'
        );
      }
    }

    // If native TON (GRAM) was not populated by GeckoTerminal (e.g. rate limit), use the live DEX Screener USDT/GRAM derived price
    if (
      !mergedMap.has(NATIVE_TON_GRAM_ADDRESS) &&
      nativeTonFallback !== null
    ) {
      mergedMap.set(NATIVE_TON_GRAM_ADDRESS, nativeTonFallback);
      usedDexScreener = true;
    }

    // If both upstream requests failed completely and we have a recent cached snapshot (< 2 minutes old), serve stale cache with warning
    if (mergedMap.size === 0 && snapshotCache && now - snapshotCache.timestamp < 120_000) {
      return {
        ...snapshotCache.data,
        cached: true,
        error: errors.join(' | '),
      };
    }

    const nowIso = new Date().toISOString();
    const tokensList: LiveTokenMarketData[] = SUPPORTED_MARKET_TOKENS.map(
      (meta) => {
        const verified = mergedMap.get(meta.contractAddress);
        if (verified) return verified;

        // Honest unavailable state — never fake or hardcode prices
        return {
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
          provider: 'unavailable',
          updatedAt: nowIso,
        };
      }
    );

    const providerSummary: MarketSnapshotResponse['provider'] =
      usedDexScreener && usedGeckoTerminal
        ? 'hybrid'
        : usedGeckoTerminal
        ? 'geckoterminal'
        : 'dexscreener';

    const responsePayload: MarketSnapshotResponse = {
      ok: mergedMap.size > 0,
      network: 'TON',
      provider: providerSummary,
      transport: 'http-poll-15s',
      cached: false,
      cacheTtlSeconds: MARKET_CACHE_TTL_MS / 1000,
      updatedAt: nowIso,
      tokens: tokensList,
      ...(errors.length > 0 && mergedMap.size === 0
        ? { error: errors.join(' | ') }
        : {}),
    };

    if (mergedMap.size > 0) {
      snapshotCache = {
        timestamp: Date.now(),
        data: responsePayload,
      };
    }

    return responsePayload;
  })();

  try {
    return await inFlightSnapshotPromise;
  } finally {
    inFlightSnapshotPromise = null;
  }
}

/**
 * Fetches real historical OHLCV chart candles for a verified TON token contract address
 * from GeckoTerminal's pool OHLCV endpoint.
 */
export async function getTokenMarketChart(
  contractAddress: string,
  timeframe: ChartTimeframe = '24H'
): Promise<MarketChartResponse> {
  const trimmedAddress = (contractAddress || '').trim();

  if (!isVerifiedSupportedTonContract(trimmedAddress)) {
    return {
      ok: false,
      contractAddress: trimmedAddress,
      pairAddress: null,
      timeframe,
      provider: 'unavailable',
      cached: false,
      updatedAt: new Date().toISOString(),
      candles: [],
      error: 'Unverified or unsupported TON token contract address.',
    };
  }

  const validTimeframe: ChartTimeframe = ['1H', '24H', '7D'].includes(timeframe)
    ? timeframe
    : '24H';
  const cacheKey = `${trimmedAddress}:${validTimeframe}`;
  const now = Date.now();

  const cached = chartCache.get(cacheKey);
  if (cached && now - cached.timestamp < CHART_CACHE_TTL_MS) {
    return {
      ...cached.data,
      cached: true,
    };
  }

  const existingPromise = inFlightChartPromises.get(cacheKey);
  if (existingPromise) {
    return existingPromise;
  }

  const promise = (async (): Promise<MarketChartResponse> => {
    const tokenMeta = SUPPORTED_TON_CONTRACTS_MAP.get(trimmedAddress)!;

    // For quote role (native GRAM/TON in USD₮/TON pool), always use the verified defaultPoolAddress
    const liveEntry = snapshotCache?.data.tokens.find(
      (t) => t.contractAddress === trimmedAddress
    );
    const pairAddress =
      tokenMeta.ohlcvTokenRole === 'quote'
        ? tokenMeta.defaultPoolAddress
        : liveEntry?.pairAddress || tokenMeta.defaultPoolAddress;

    // Configure GeckoTerminal OHLCV resolution
    let period: 'minute' | 'hour' | 'day' = 'hour';
    let aggregate = 1;
    let limit = 24;

    if (validTimeframe === '1H') {
      period = 'minute';
      aggregate = 5;
      limit = 12;
    } else if (validTimeframe === '24H') {
      period = 'hour';
      aggregate = 1;
      limit = 24;
    } else if (validTimeframe === '7D') {
      period = 'hour';
      aggregate = 4;
      limit = 42;
    }

    const ohlcvUrl = `https://api.geckoterminal.com/api/v2/networks/ton/pools/${pairAddress}/ohlcv/${period}?aggregate=${aggregate}&limit=${limit}&token=${tokenMeta.ohlcvTokenRole}`;

    try {
      const res = await fetch(ohlcvUrl, {
        headers: {
          Accept: 'application/json;version=20230302',
          'User-Agent': 'BUILD-Wallet-TON-Market/1.0',
        },
      });

      if (!res.ok) {
        throw new Error(`GeckoTerminal OHLCV returned HTTP ${res.status}`);
      }

      const json = (await res.json()) as {
        data?: {
          attributes?: {
            ohlcv_list?: [number, number, number, number, number, number][];
          };
        };
      };

      const rawList = json.data?.attributes?.ohlcv_list;
      if (!Array.isArray(rawList) || rawList.length === 0) {
        throw new Error('No historical OHLCV candles returned by provider.');
      }

      const candles: MarketOhlcvCandle[] = rawList
        .map((row) => ({
          timestamp: Number(row[0]) * 1000,
          open: Number(row[1]),
          high: Number(row[2]),
          low: Number(row[3]),
          close: Number(row[4]),
          volume: Number(row[5]),
        }))
        .filter(
          (c) =>
            Number.isFinite(c.timestamp) &&
            Number.isFinite(c.open) &&
            Number.isFinite(c.high) &&
            Number.isFinite(c.low) &&
            Number.isFinite(c.close)
        )
        .sort((a, b) => a.timestamp - b.timestamp);

      const chartResponse: MarketChartResponse = {
        ok: candles.length > 0,
        contractAddress: trimmedAddress,
        pairAddress,
        timeframe: validTimeframe,
        provider: candles.length > 0 ? 'geckoterminal' : 'unavailable',
        cached: false,
        updatedAt: new Date().toISOString(),
        candles,
      };

      if (candles.length > 0) {
        chartCache.set(cacheKey, {
          timestamp: Date.now(),
          data: chartResponse,
        });
      }

      return chartResponse;
    } catch (err) {
      if (cached) {
        return {
          ...cached.data,
          cached: true,
        };
      }
      return {
        ok: false,
        contractAddress: trimmedAddress,
        pairAddress,
        timeframe: validTimeframe,
        provider: 'unavailable',
        cached: false,
        updatedAt: new Date().toISOString(),
        candles: [],
        error:
          err instanceof Error
            ? err.message
            : 'Historical chart data temporarily unavailable.',
      };
    }
  })();

  inFlightChartPromises.set(cacheKey, promise);
  try {
    return await promise;
  } finally {
    inFlightChartPromises.delete(cacheKey);
  }
}

/**
 * Universal Web Fetch API handler used by Cloudflare Workers (`worker.ts`)
 */
export async function handleMarketWorkerRequest(
  request: Request
): Promise<Response | null> {
  const url = new URL(request.url);

  if (request.method === 'OPTIONS' && url.pathname.startsWith('/api/market')) {
    return new Response(null, {
      status: 204,
      headers: {
        'Access-Control-Allow-Origin': '*',
        'Access-Control-Allow-Methods': 'GET, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
      },
    });
  }

  if (url.pathname === '/api/market' && request.method === 'GET') {
    const contractParam = url.searchParams.get('address');
    if (contractParam && !isVerifiedSupportedTonContract(contractParam)) {
      return Response.json(
        {
          ok: false,
          error:
            'Invalid or unsupported TON Jetton contract address. Only verified GRAM, DOGS, NOT, BUILD, and USDT contracts are permitted.',
        },
        { status: 400 }
      );
    }

    const snapshot = await getMarketSnapshot(false);
    const filteredSnapshot = contractParam
      ? {
          ...snapshot,
          tokens: snapshot.tokens.filter(
            (t) => t.contractAddress === contractParam.trim()
          ),
        }
      : snapshot;

    return Response.json(filteredSnapshot, {
      status: 200,
      headers: {
        'Cache-Control': 'public, max-age=12, s-maxage=12',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  if (url.pathname === '/api/market/chart' && request.method === 'GET') {
    const address = url.searchParams.get('address') || '';
    const tfParam = (url.searchParams.get('timeframe') || '24H').toUpperCase();
    const timeframe: ChartTimeframe =
      tfParam === '1H' || tfParam === '24H' || tfParam === '7D'
        ? tfParam
        : '24H';

    if (!isVerifiedSupportedTonContract(address)) {
      return Response.json(
        {
          ok: false,
          error: 'Invalid or unsupported TON token contract address.',
        },
        { status: 400 }
      );
    }

    const chartData = await getTokenMarketChart(address, timeframe);
    return Response.json(chartData, {
      status: 200,
      headers: {
        'Cache-Control': 'public, max-age=30, s-maxage=30',
        'Access-Control-Allow-Origin': '*',
      },
    });
  }

  return null;
}
