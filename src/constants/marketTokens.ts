export interface SupportedMarketToken {
  id: 'gram' | 'dogs' | 'not' | 'build' | 'usdt';
  symbol: 'GRAM' | 'DOGS' | 'NOT' | 'BUILD' | 'USDT';
  name: string;
  nameAr: string;
  /** Official verified TON contract address (Base64URL bounceable format) */
  contractAddress: string;
  /** Primary verified TON DEX pool address used for historical OHLCV chart lookups */
  defaultPoolAddress: string;
  /** Role of this token in its defaultPoolAddress for OHLCV queries ('base' or 'quote') */
  ohlcvTokenRole: 'base' | 'quote';
  decimals: number;
  iconUrl: string;
  description: string;
  explorerUrl: string;
}

/**
 * Strictly verified official TON token contract addresses.
 * Note: GRAM is the native coin of the TON (Gram) blockchain (`EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c`).
 */
export const SUPPORTED_MARKET_TOKENS: readonly SupportedMarketToken[] = [
  {
    id: 'gram',
    symbol: 'GRAM',
    name: 'GRAM',
    nameAr: 'جرام',
    contractAddress: 'EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c',
    defaultPoolAddress: 'EQCGScrZe1xbyWqWDvdI6mzP-GAcAWFv6ZXuaJOuSqemxku4',
    ohlcvTokenRole: 'quote',
    decimals: 9,
    iconUrl: 'https://i.ibb.co/3HX9tHM/IMG-20261203-133230-052.jpg',
    description:
      'Native layer-1 coin of the TON (Gram) blockchain powering network transactions, validator staking, smart contracts, and on-chain liquidity.',
    explorerUrl:
      'https://tonviewer.com/EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c',
  },
  {
    id: 'dogs',
    symbol: 'DOGS',
    name: 'Dogs',
    nameAr: 'دوجز',
    contractAddress: 'EQCvxJy4eG8hyHBFsZ7eePxrRsUQSFE_jpptRAYBmcG_DOGS',
    defaultPoolAddress: 'EQD7AY9ov7urTou069yON36pH0Okd-bpd1hxYxA5-Sp54Cza',
    ohlcvTokenRole: 'base',
    decimals: 9,
    iconUrl: 'https://i.ibb.co/6R1kdKy4/IMG-20261203-133247-554.jpg',
    description:
      'Telegram-native community meme token inspired by Spotty, built natively on the TON Jetton standard.',
    explorerUrl:
      'https://tonviewer.com/EQCvxJy4eG8hyHBFsZ7eePxrRsUQSFE_jpptRAYBmcG_DOGS',
  },
  {
    id: 'not',
    symbol: 'NOT',
    name: 'Notcoin',
    nameAr: 'نوت كوين',
    contractAddress: 'EQAvlWFDxGF2lXm67y4yzC17wYKD9A0guwPkMs1gOsM__NOT',
    defaultPoolAddress: 'EQCaY8Ifl2S6lRBMBJeY35LIuMXPc8JfItWG4tl7lBGrSoR2',
    ohlcvTokenRole: 'base',
    decimals: 9,
    iconUrl: 'https://i.ibb.co/b5x31Tq5/IMG-20261203-133304-317.jpg',
    description:
      'Flagship Web3 gaming and community token in the Telegram Mini App ecosystem on the TON blockchain.',
    explorerUrl:
      'https://tonviewer.com/EQAvlWFDxGF2lXm67y4yzC17wYKD9A0guwPkMs1gOsM__NOT',
  },
  {
    id: 'build',
    symbol: 'BUILD',
    name: 'BUILD',
    nameAr: 'بيلد',
    contractAddress: 'EQBYnUrIlwBrWqp_rl-VxeSBvTR2VmTfC4ManQ657n_BUILD',
    defaultPoolAddress: 'EQBka2QNtPb0sTQexdn9c6eMFK6ueZtzqEMcYLanm5LRpHyd',
    ohlcvTokenRole: 'base',
    decimals: 9,
    iconUrl: 'https://i.ibb.co/TD22kfBv/image.png',
    description:
      'Official ecosystem utility token on TON powering community builders, rewards, and mini-app integrations.',
    explorerUrl:
      'https://tonviewer.com/EQBYnUrIlwBrWqp_rl-VxeSBvTR2VmTfC4ManQ657n_BUILD',
  },
  {
    id: 'usdt',
    symbol: 'USDT',
    name: 'Tether USD',
    nameAr: 'تيثر دولار',
    contractAddress: 'EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs',
    defaultPoolAddress: 'EQCGScrZe1xbyWqWDvdI6mzP-GAcAWFv6ZXuaJOuSqemxku4',
    ohlcvTokenRole: 'base',
    decimals: 6,
    iconUrl: 'https://i.ibb.co/WWNT2PZt/file-00000000104c81f49d16e88dea54836c.png',
    description:
      'Official USD-pegged Tether stablecoin issued natively on the TON blockchain (Jetton Master).',
    explorerUrl:
      'https://tonviewer.com/EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs',
  },
] as const;

export const SUPPORTED_TON_CONTRACTS_MAP = new Map<string, SupportedMarketToken>(
  SUPPORTED_MARKET_TOKENS.map((token) => [token.contractAddress, token])
);

const TON_FRIENDLY_ADDRESS_REGEX = /^(EQ|UQ)[A-Za-z0-9_-]{46}$/;

/**
 * Validates that an address matches standard TON 48-character Base64URL format
 * AND is one of the 5 verified official TON Jetton master contracts.
 */
export function isVerifiedSupportedTonContract(address: string): boolean {
  if (!address || typeof address !== 'string') return false;
  const trimmed = address.trim();
  return (
    TON_FRIENDLY_ADDRESS_REGEX.test(trimmed) &&
    SUPPORTED_TON_CONTRACTS_MAP.has(trimmed)
  );
}

export interface LiveTokenMarketData {
  id: SupportedMarketToken['id'];
  symbol: SupportedMarketToken['symbol'];
  name: string;
  contractAddress: string;
  iconUrl: string;
  priceUsd: number | null;
  change24h: number | null;
  change1h: number | null;
  change6h: number | null;
  volume24h: number | null;
  liquidityUsd: number | null;
  marketCapUsd: number | null;
  fdvUsd: number | null;
  pairAddress: string | null;
  dexId: string | null;
  pairUrl: string | null;
  buys24h: number | null;
  sells24h: number | null;
  provider: 'dexscreener' | 'geckoterminal' | 'unavailable';
  updatedAt: string;
}

export interface MarketSnapshotResponse {
  ok: boolean;
  network: 'TON';
  provider: 'dexscreener' | 'geckoterminal' | 'hybrid';
  transport: 'http-poll-15s';
  cached: boolean;
  cacheTtlSeconds: number;
  updatedAt: string;
  tokens: LiveTokenMarketData[];
  error?: string;
}

export type ChartTimeframe = '1H' | '24H' | '7D';

export interface MarketOhlcvCandle {
  timestamp: number;
  open: number;
  high: number;
  low: number;
  close: number;
  volume: number;
}

export interface MarketChartResponse {
  ok: boolean;
  contractAddress: string;
  pairAddress: string | null;
  timeframe: ChartTimeframe;
  provider: 'geckoterminal' | 'unavailable';
  cached: boolean;
  updatedAt: string;
  candles: MarketOhlcvCandle[];
  error?: string;
}
