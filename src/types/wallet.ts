export type WalletTab =
  | 'walt'
  | 'market'
  | 'trade'
  | 'earn'
  | 'rewards'
  | 'analytics'
  | 'space_game'
  | 'winter_season'
  | 'usd_apy'
  | 'gram_staking'
  | 'build_pool'
  | 'referrals'
  | 'profile'
  | 'admin';

export type WalletAction = 'swap' | 'withdraw' | 'deposit' | 'transfer';

export interface TelegramUserInfo {
  id: number;
  firstName: string;
  lastName?: string;
  username?: string;
  photoUrl?: string;
  initials: string;
  gradientClass: string;
  isTelegramEnv: boolean;
}

export interface CryptoAsset {
  id: string;
  symbol: string;
  nameAr: string;
  nameEn: string;
  balance: number;
  priceUsd: number;
  change24h: number;
  network: string;
  address: string;
  contractAddress?: string;
  isPriceAvailable?: boolean;
  iconUrl?: string;
}

export interface SliderFrame {
  id: string;
  indexLabel: string;
  title: string;
  subtitle: string;
  accentHue: 'azure' | 'steel' | 'midnight';
  imageUrl?: string;
  variant?:
    | 'space-cosmic'
    | 'telegram-blue'
    | 'grass-green'
    | 'light-blue'
    | 'green-blue-blend'
    | 'light-purple'
    | 'default';
  hasStars?: boolean;
  href?: string;
}

export interface WalletTransaction {
  id: string;
  type: WalletAction;
  assetSymbol: string;
  amount: number;
  targetLabel: string;
  timestamp: string;
}

export interface ReferralRecord {
  id: string;
  referrerTelegramId: string;
  referredTelegramId: string;
  referredFirstName: string;
  referredLastName?: string;
  referredUsername: string;
  referredInitials: string;
  referredPhotoUrl?: string;
  rewardBuild: number;
  createdAt: string;
}

export type WithdrawalStatus = 'pending' | 'approved' | 'rejected';

export interface WithdrawalRequestRecord {
  id: string;
  telegramId: string;
  telegramUsername: string;
  firstName: string;
  lastName?: string;
  assetId: string;
  assetSymbol: string;
  amount: number;
  walletAddress: string;
  status: WithdrawalStatus;
  createdAt: string;
  updatedAt: string;
}

export interface TelegramUserDirectoryRecord {
  telegramId: string;
  username: string;
  firstName: string;
  lastName?: string;
  initials: string;
  usdtBalance: number;
  buildBalance: number;
  gramBalance: number;
  dogsBalance: number;
  notBalance: number;
  referralsCount: number;
  updatedAt: string;
}
