import { useState, useMemo, useEffect, useCallback, useRef } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { AnimatePresence, motion } from 'motion/react';
import { Sparkles } from 'lucide-react';
import { WalletHeader } from './components/WalletHeader';
import { BalanceAndActions } from './components/BalanceAndActions';
import { PromoSlider } from './components/PromoSlider';
import { AssetList } from './components/AssetList';
import { BottomNav } from './components/BottomNav';
import { ActionSheet, SheetState } from './components/ActionSheet';
import {
  DAILY_CHECKIN_SLOTS,
  ReferralMilestoneId,
  TradeView,
  EarnView,
  RewardsView,
} from './components/SecondaryTabs';
import { PortfolioAnalyticsView } from './components/PortfolioAnalyticsView';
import { MarketView } from './components/MarketView';
import { WinterSeasonView } from './components/WinterSeasonView';
import { UsdApyView } from './components/UsdApyView';
import { GramStakingView } from './components/GramStakingView';
import { BuildPoolView } from './components/BuildPoolView';
import { ReferralView } from './components/ReferralView';
import { ProfileView } from './components/ProfileView';
import { AdminDashboardView } from './components/AdminDashboardView';
import { SpaceExplorerGameView } from './components/SpaceExplorerGameView';
import {
  CryptoAsset,
  ReferralRecord,
  SliderFrame,
  TelegramUserDirectoryRecord,
  TelegramUserInfo,
  WalletTab,
  WithdrawalRequestRecord,
} from './types/wallet';
import {
  extractReferralStartParam,
  initTelegramMiniApp,
  isAdminTelegramUser,
} from './utils/telegram';
import { useTonConnectWallet } from './utils/tonConnect';
import { useLiveMarket } from './hooks/useLiveMarket';
import {
  auth,
  db,
  fetchAdminUsersFromFirestore,
  fetchAdminWithdrawalsFromFirestore,
  fetchReferralsFromFirestore,
  fetchUserWithdrawalsFromFirestore,
  handleFirestoreError,
  initializeZeroWalletDocument,
  OperationType,
  recordReferralInFirestore,
  recordWithdrawalRequestInFirestore,
  signInWithGooglePopup,
  subscribeToAdminUsersInFirestore,
  subscribeToAdminWithdrawalsInFirestore,
  subscribeToReferralsInFirestore,
  subscribeToUserWithdrawalsInFirestore,
  syncTelegramUserDirectoryInFirestore,
  updateWalletBalancesInFirestore,
  updateWithdrawalStatusInFirestore,
  WalletBalancesPayload,
} from './firebase';

const REFERRED_WELCOME_BONUS_BUILD = 20;
const REFERRER_REWARD_BUILD = 10;

// Real Mini App initial state: all token balances start at 0, verified TON Jetton master contract addresses, no hardcoded fake prices
const INITIAL_ASSETS: CryptoAsset[] = [
  {
    id: 'usdt',
    symbol: 'USDT',
    nameAr: 'تيثر دولار',
    nameEn: 'Tether USD',
    balance: 0,
    priceUsd: 0,
    change24h: 0,
    isPriceAvailable: false,
    network: 'TON',
    address: 'EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs',
    contractAddress: 'EQCxE6mUtQJKFnGfaROTKOt1lZbDiiX1kCixRv7Nw2Id_sDs',
    iconUrl: '/images/token-usdt.webp',
  },
  {
    id: 'build',
    symbol: 'BUILD',
    nameAr: 'بيلد',
    nameEn: 'Build',
    balance: 0,
    priceUsd: 0,
    change24h: 0,
    isPriceAvailable: false,
    network: 'TON',
    address: 'EQBYnUrIlwBrWqp_rl-VxeSBvTR2VmTfC4ManQ657n_BUILD',
    contractAddress: 'EQBYnUrIlwBrWqp_rl-VxeSBvTR2VmTfC4ManQ657n_BUILD',
    iconUrl: '/images/token-build.webp',
  },
  {
    id: 'gram',
    symbol: 'GRAM',
    nameAr: 'جرام',
    nameEn: 'GRAM',
    balance: 0,
    priceUsd: 0,
    change24h: 0,
    isPriceAvailable: false,
    network: 'TON',
    address: 'EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c',
    contractAddress: 'EQAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAAM9c',
    iconUrl: '/images/token-gram.webp',
  },
  {
    id: 'dogs',
    symbol: 'DOGS',
    nameAr: 'دوجز',
    nameEn: 'Dogs',
    balance: 0,
    priceUsd: 0,
    change24h: 0,
    isPriceAvailable: false,
    network: 'TON',
    address: 'EQCvxJy4eG8hyHBFsZ7eePxrRsUQSFE_jpptRAYBmcG_DOGS',
    contractAddress: 'EQCvxJy4eG8hyHBFsZ7eePxrRsUQSFE_jpptRAYBmcG_DOGS',
    iconUrl: '/images/token-dogs.webp',
  },
  {
    id: 'not',
    symbol: 'NOT',
    nameAr: 'نوت كوين',
    nameEn: 'Notcoin',
    balance: 0,
    priceUsd: 0,
    change24h: 0,
    isPriceAvailable: false,
    network: 'TON',
    address: 'EQAvlWFDxGF2lXm67y4yzC17wYKD9A0guwPkMs1gOsM__NOT',
    contractAddress: 'EQAvlWFDxGF2lXm67y4yzC17wYKD9A0guwPkMs1gOsM__NOT',
    iconUrl: '/images/token-not.webp',
  },
];

const INITIAL_SLIDER_FRAMES: SliderFrame[] = [
  {
    id: 'slide-space-game',
    indexLabel: '01',
    title: 'Space Explorer: Galactic Adventure',
    subtitle: 'Play Now',
    accentHue: 'azure',
    variant: 'space-cosmic',
    hasStars: true,
    imageUrl: '/images/slider-space-game.webp',
  },
  {
    id: 'slide-1',
    indexLabel: '02',
    title: '$50,000 Awaits You in Winter Season',
    subtitle: 'Join Winter Season',
    accentHue: 'steel',
    variant: 'grass-green',
    hasStars: true,
    imageUrl: '/images/slider-winter-season.webp',
  },
  {
    id: 'slide-2',
    indexLabel: '03',
    title: 'Invite Friends & Earn $1,000',
    subtitle: 'Invite Friends',
    accentHue: 'midnight',
    variant: 'light-blue',
    hasStars: true,
    imageUrl: '/images/slider-referrals.webp',
  },
  {
    id: 'slide-3',
    indexLabel: '04',
    title: 'Say Hello to Build App',
    subtitle: 'Download App',
    accentHue: 'azure',
    variant: 'telegram-blue',
    hasStars: true,
    imageUrl: '/images/slider-google-play.webp',
  },
  {
    id: 'slide-4',
    indexLabel: '05',
    title: 'Earn Up to 9% APY on USD',
    subtitle: 'Start Earning',
    accentHue: 'azure',
    variant: 'green-blue-blend',
    hasStars: true,
    imageUrl: '/images/slider-usd-apy.webp',
  },
  {
    id: 'slide-5',
    indexLabel: '06',
    title: 'Get Build News First',
    subtitle: 'Subscribe',
    accentHue: 'steel',
    variant: 'light-purple',
    hasStars: true,
    imageUrl: '/images/slider-community.webp',
    href: 'https://t.me/builders',
  },
];

function extractBalancesPayload(assetList: CryptoAsset[]): WalletBalancesPayload {
  const byId = Object.fromEntries(assetList.map((a) => [a.id, a.balance]));
  return {
    usdtBalance: byId.usdt ?? 0,
    buildBalance: byId.build ?? 0,
    gramBalance: byId.gram ?? 0,
    dogsBalance: byId.dogs ?? 0,
    notBalance: byId.not ?? 0,
  };
}

function readLocalReferrals(referrerId: string): ReferralRecord[] {
  try {
    const raw = localStorage.getItem(`build_referrals_list_${referrerId}`);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ReferralRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLocalReferrals(referrerId: string, records: ReferralRecord[]) {
  try {
    localStorage.setItem(
      `build_referrals_list_${referrerId}`,
      JSON.stringify(records)
    );
  } catch {
    // Ignore storage quota errors
  }
}

function readLocalBuildBonus(telegramId: string | number): number {
  try {
    const raw = localStorage.getItem(`build_local_bonus_${telegramId}`);
    const num = raw ? Number(raw) : 0;
    return Number.isFinite(num) && num > 0 ? num : 0;
  } catch {
    return 0;
  }
}

function writeLocalBuildBonus(telegramId: string | number, amount: number) {
  try {
    localStorage.setItem(`build_local_bonus_${telegramId}`, String(amount));
  } catch {
    // Ignore storage errors
  }
}

function readSpaceGameTotalBuild(telegramId: string | number): number {
  try {
    const raw = localStorage.getItem(
      `build_space_game_total_earned_${telegramId}`
    );
    const num = raw ? Number(raw) : 0;
    return Number.isFinite(num) && num > 0 ? num : 0;
  } catch {
    return 0;
  }
}

function addSpaceGameEarnedBuild(
  telegramId: string | number,
  deltaBuild: number
): number {
  const current = readSpaceGameTotalBuild(telegramId);
  const next = Number((current + deltaBuild).toFixed(4));
  try {
    localStorage.setItem(
      `build_space_game_total_earned_${telegramId}`,
      String(next)
    );
  } catch {
    // Ignore storage errors
  }
  return next;
}

function readLocalWalletBalances(
  telegramId: string | number
): Record<string, number> {
  try {
    const raw = localStorage.getItem(`build_wallet_balances_${telegramId}`);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object'
      ? (parsed as Record<string, number>)
      : {};
  } catch {
    return {};
  }
}

function writeLocalWalletBalances(
  telegramId: string | number,
  assetList: CryptoAsset[]
) {
  try {
    const map: Record<string, number> = {};
    for (const a of assetList) {
      map[a.id] = a.balance;
    }
    localStorage.setItem(
      `build_wallet_balances_${telegramId}`,
      JSON.stringify(map)
    );
  } catch {
    // Ignore storage errors
  }
}

interface DailyCheckinStorageState {
  claimedDaysCount: number;
  lastClaimDate: string;
  totalEarnedBuild: number;
}

function getTodayDateKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function readDailyCheckinState(
  telegramId: string | number
): DailyCheckinStorageState {
  try {
    const raw = localStorage.getItem(`build_daily_checkin_${telegramId}`);
    if (!raw) {
      return { claimedDaysCount: 0, lastClaimDate: '', totalEarnedBuild: 0 };
    }
    const parsed = JSON.parse(raw) as Partial<DailyCheckinStorageState>;
    return {
      claimedDaysCount:
        typeof parsed.claimedDaysCount === 'number' &&
        Number.isFinite(parsed.claimedDaysCount)
          ? Math.max(0, Math.min(7, parsed.claimedDaysCount))
          : 0,
      lastClaimDate:
        typeof parsed.lastClaimDate === 'string' ? parsed.lastClaimDate : '',
      totalEarnedBuild:
        typeof parsed.totalEarnedBuild === 'number' &&
        Number.isFinite(parsed.totalEarnedBuild)
          ? Math.max(0, parsed.totalEarnedBuild)
          : 0,
    };
  } catch {
    return { claimedDaysCount: 0, lastClaimDate: '', totalEarnedBuild: 0 };
  }
}

function writeDailyCheckinState(
  telegramId: string | number,
  state: DailyCheckinStorageState
) {
  try {
    localStorage.setItem(
      `build_daily_checkin_${telegramId}`,
      JSON.stringify(state)
    );
  } catch {
    // Ignore storage errors
  }
}

interface StakedBalancesState {
  usdt: number;
  build: number;
  gram: number;
}

function readStakedBalances(telegramId: string | number): StakedBalancesState {
  try {
    const raw = localStorage.getItem(`build_staked_balances_${telegramId}`);
    if (!raw) return { usdt: 0, build: 0, gram: 0 };
    const parsed = JSON.parse(raw) as Partial<StakedBalancesState>;
    return {
      usdt:
        typeof parsed.usdt === 'number' && Number.isFinite(parsed.usdt)
          ? Math.max(0, parsed.usdt)
          : 0,
      build:
        typeof parsed.build === 'number' && Number.isFinite(parsed.build)
          ? Math.max(0, parsed.build)
          : 0,
      gram:
        typeof parsed.gram === 'number' && Number.isFinite(parsed.gram)
          ? Math.max(0, parsed.gram)
          : 0,
    };
  } catch {
    return { usdt: 0, build: 0, gram: 0 };
  }
}

function writeStakedBalances(
  telegramId: string | number,
  state: StakedBalancesState
) {
  try {
    localStorage.setItem(
      `build_staked_balances_${telegramId}`,
      JSON.stringify(state)
    );
  } catch {
    // Ignore storage errors
  }
}

function readLocalAdminUsers(): TelegramUserDirectoryRecord[] {
  try {
    const raw = localStorage.getItem('build_admin_users_directory');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed)
      ? (parsed as TelegramUserDirectoryRecord[])
      : [];
  } catch {
    return [];
  }
}

function writeLocalAdminUsers(records: TelegramUserDirectoryRecord[]) {
  try {
    localStorage.setItem(
      'build_admin_users_directory',
      JSON.stringify(records)
    );
  } catch {
    // Ignore storage errors
  }
}

function readLocalAdminWithdrawals(): WithdrawalRequestRecord[] {
  try {
    const raw = localStorage.getItem('build_admin_withdrawals_list');
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as WithdrawalRequestRecord[]) : [];
  } catch {
    return [];
  }
}

function writeLocalAdminWithdrawals(records: WithdrawalRequestRecord[]) {
  try {
    localStorage.setItem(
      'build_admin_withdrawals_list',
      JSON.stringify(records)
    );
  } catch {
    // Ignore storage errors
  }
}

export default function App() {
  const [telegramUser, setTelegramUser] = useState<TelegramUserInfo>(() =>
    initTelegramMiniApp()
  );
  const [isTelegramReady, setIsTelegramReady] = useState<boolean>(() =>
    initTelegramMiniApp().isTelegramEnv
  );
  const {
    isConnected: isTonWalletConnected,
    rawAddress: tonRawAddress,
    shortAddress: tonShortAddress,
    connectWallet: handleConnectTonWallet,
    disconnectWallet: handleDisconnectTonWallet,
  } = useTonConnectWallet();
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [assets, setAssets] = useState<CryptoAsset[]>(() => {
    const initialUser = initTelegramMiniApp();
    const savedBalances = readLocalWalletBalances(initialUser.id);
    const savedBuildBonus = readLocalBuildBonus(initialUser.id);
    return INITIAL_ASSETS.map((a) => {
      const saved =
        typeof savedBalances[a.id] === 'number' &&
        Number.isFinite(savedBalances[a.id])
          ? savedBalances[a.id]
          : 0;
      if (a.id === 'build') {
        return { ...a, balance: Math.max(saved, savedBuildBonus) };
      }
      return { ...a, balance: saved };
    });
  });
  const [hideBalance, setHideBalance] = useState(false);
  const [activeTab, setActiveTab] = useState<WalletTab>('walt');
  const [isSpaceGameOpen, setIsSpaceGameOpen] = useState(false);
  const [sheet, setSheet] = useState<SheetState>({ kind: 'closed' });
  const [referrals, setReferrals] = useState<ReferralRecord[]>(() =>
    readLocalReferrals(String(initTelegramMiniApp().id))
  );
  const [adminUsers, setAdminUsers] = useState<TelegramUserDirectoryRecord[]>(
    () => readLocalAdminUsers()
  );
  const [adminWithdrawals, setAdminWithdrawals] = useState<
    WithdrawalRequestRecord[]
  >(() => readLocalAdminWithdrawals());
  const [isAdminRefreshing, setIsAdminRefreshing] = useState<boolean>(false);
  const [isChannelRewardClaimed, setIsChannelRewardClaimed] = useState<boolean>(
    () => {
      try {
        return Boolean(
          localStorage.getItem(
            `build_airdrop_channel_claimed_${initTelegramMiniApp().id}`
          )
        );
      } catch {
        return false;
      }
    }
  );
  const [isAirdropNewsRewardClaimed, setIsAirdropNewsRewardClaimed] =
    useState<boolean>(() => {
      try {
        return Boolean(
          localStorage.getItem(
            `build_airdrop_news_claimed_${initTelegramMiniApp().id}`
          )
        );
      } catch {
        return false;
      }
    });
  const [isFirstGramDepositClaimed, setIsFirstGramDepositClaimed] =
    useState<boolean>(() => {
      try {
        return Boolean(
          localStorage.getItem(
            `build_airdrop_first_gram_deposit_claimed_${initTelegramMiniApp().id}`
          )
        );
      } catch {
        return false;
      }
    });
  const [claimedReferralMilestones, setClaimedReferralMilestones] = useState<
    Record<ReferralMilestoneId, boolean>
  >(() => {
    const initialId = initTelegramMiniApp().id;
    const readFlag = (id: ReferralMilestoneId) => {
      try {
        return Boolean(
          localStorage.getItem(
            `build_airdrop_ref_milestone_${id}_${initialId}`
          )
        );
      } catch {
        return false;
      }
    };
    return {
      ref_3: readFlag('ref_3'),
      ref_5: readFlag('ref_5'),
      ref_10: readFlag('ref_10'),
    };
  });
  const [totalDepositedGram, setTotalDepositedGram] = useState<number>(() => {
    try {
      const raw = localStorage.getItem(
        `build_gram_total_deposited_${initTelegramMiniApp().id}`
      );
      const num = raw ? Number(raw) : 0;
      return Number.isFinite(num) && num > 0 ? num : 0;
    } catch {
      return 0;
    }
  });
  const [dailyCheckin, setDailyCheckin] = useState<DailyCheckinStorageState>(
    () => readDailyCheckinState(initTelegramMiniApp().id)
  );
  const [stakedBalances, setStakedBalances] = useState<StakedBalancesState>(() =>
    readStakedBalances(initTelegramMiniApp().id)
  );
  const [welcomeBonusToast, setWelcomeBonusToast] = useState<{
    visible: boolean;
    amount: number;
    referrerId: string;
  } | null>(null);

  // Live 15-second TON market feed keyed strictly by official TON Jetton contract address
  const {
    tokens: liveMarketTokens,
    status: marketStatus,
    provider: marketProvider,
    lastUpdatedAt: marketLastUpdatedAt,
    isRefreshing: isMarketRefreshing,
    errorMessage: marketErrorMessage,
    secondsUntilNextPoll,
    refreshNow: refreshMarketNow,
  } = useLiveMarket();

  // Re-check Telegram WebApp context across early hydration ticks so async WebApp injection resolves the true account ID
  useEffect(() => {
    const checkUser = (markReady: boolean) => {
      const resolved = initTelegramMiniApp();
      setTelegramUser((prev) =>
        prev.id !== resolved.id ||
        prev.username !== resolved.username ||
        prev.firstName !== resolved.firstName ||
        prev.lastName !== resolved.lastName ||
        prev.photoUrl !== resolved.photoUrl ||
        prev.isTelegramEnv !== resolved.isTelegramEnv
          ? resolved
          : prev
      );
      if (resolved.isTelegramEnv || markReady) {
        setIsTelegramReady(true);
      }
    };

    checkUser(false);
    const t1 = window.setTimeout(() => checkUser(true), 120);
    const t2 = window.setTimeout(() => checkUser(true), 350);
    const t3 = window.setTimeout(() => checkUser(true), 800);

    return () => {
      window.clearTimeout(t1);
      window.clearTimeout(t2);
      window.clearTimeout(t3);
    };
  }, []);

  // When active Telegram user ID changes, synchronize their saved BUILD balance & local referrals
  useEffect(() => {
    const savedBuild = readLocalBuildBonus(telegramUser.id);
    setReferrals(readLocalReferrals(String(telegramUser.id)));
    try {
      setIsChannelRewardClaimed(
        Boolean(
          localStorage.getItem(
            `build_airdrop_channel_claimed_${telegramUser.id}`
          )
        )
      );
      setIsAirdropNewsRewardClaimed(
        Boolean(
          localStorage.getItem(
            `build_airdrop_news_claimed_${telegramUser.id}`
          )
        )
      );
      setIsFirstGramDepositClaimed(
        Boolean(
          localStorage.getItem(
            `build_airdrop_first_gram_deposit_claimed_${telegramUser.id}`
          )
        )
      );
      setClaimedReferralMilestones({
        ref_3: Boolean(
          localStorage.getItem(
            `build_airdrop_ref_milestone_ref_3_${telegramUser.id}`
          )
        ),
        ref_5: Boolean(
          localStorage.getItem(
            `build_airdrop_ref_milestone_ref_5_${telegramUser.id}`
          )
        ),
        ref_10: Boolean(
          localStorage.getItem(
            `build_airdrop_ref_milestone_ref_10_${telegramUser.id}`
          )
        ),
      });
      const rawGramDep = localStorage.getItem(
        `build_gram_total_deposited_${telegramUser.id}`
      );
      const parsedGramDep = rawGramDep ? Number(rawGramDep) : 0;
      setTotalDepositedGram(
        Number.isFinite(parsedGramDep) && parsedGramDep > 0 ? parsedGramDep : 0
      );
    } catch {
      setIsChannelRewardClaimed(false);
      setIsAirdropNewsRewardClaimed(false);
      setIsFirstGramDepositClaimed(false);
      setClaimedReferralMilestones({
        ref_3: false,
        ref_5: false,
        ref_10: false,
      });
      setTotalDepositedGram(0);
    }
    setDailyCheckin(readDailyCheckinState(telegramUser.id));
    setStakedBalances(readStakedBalances(telegramUser.id));
    if (savedBuild > 0) {
      setAssets((prev) =>
        prev.map((a) =>
          a.id === 'build' ? { ...a, balance: Math.max(a.balance, savedBuild) } : a
        )
      );
    }
  }, [telegramUser.id]);

  // Credit BUILD balance helper that persists both locally and to Firebase Firestore
  const creditBuildTokens = useCallback(
    (deltaBuild: number, minimumGuaranteedBuild = 0) => {
      if (deltaBuild <= 0 && minimumGuaranteedBuild <= 0) return;
      setAssets((prev) => {
        const savedLocal = readLocalBuildBonus(telegramUser.id);
        const next = prev.map((asset) => {
          if (asset.id !== 'build') return asset;
          const baseBalance = Math.max(asset.balance, savedLocal);
          const updatedBalance = Number(
            Math.max(
              baseBalance + deltaBuild,
              minimumGuaranteedBuild
            ).toFixed(4)
          );
          writeLocalBuildBonus(telegramUser.id, updatedBalance);
          return { ...asset, balance: updatedBalance };
        });

        writeLocalWalletBalances(telegramUser.id, next);
        if (firebaseUser) {
          void updateWalletBalancesInFirestore(
            firebaseUser.uid,
            extractBalancesPayload(next)
          );
        }
        return next;
      });
    },
    [firebaseUser, telegramUser.id]
  );

  const handleClaimChannelReward = useCallback(() => {
    const claimKey = `build_airdrop_channel_claimed_${telegramUser.id}`;
    try {
      if (localStorage.getItem(claimKey)) {
        setIsChannelRewardClaimed(true);
        return;
      }
      localStorage.setItem(claimKey, '1');
    } catch {
      // Ignore storage error
    }
    setIsChannelRewardClaimed(true);
    creditBuildTokens(20, 20);
  }, [creditBuildTokens, telegramUser.id]);

  const handleClaimAirdropNewsReward = useCallback(() => {
    const claimKey = `build_airdrop_news_claimed_${telegramUser.id}`;
    try {
      if (localStorage.getItem(claimKey)) {
        setIsAirdropNewsRewardClaimed(true);
        return;
      }
      localStorage.setItem(claimKey, '1');
    } catch {
      // Ignore storage error
    }
    setIsAirdropNewsRewardClaimed(true);
    creditBuildTokens(20, 20);
  }, [creditBuildTokens, telegramUser.id]);

  const handleClaimFirstGramDeposit = useCallback(() => {
    const claimKey = `build_airdrop_first_gram_deposit_claimed_${telegramUser.id}`;
    try {
      if (localStorage.getItem(claimKey)) {
        setIsFirstGramDepositClaimed(true);
        return;
      }
      localStorage.setItem(claimKey, '1');
    } catch {
      // Ignore storage error
    }
    setIsFirstGramDepositClaimed(true);
    creditBuildTokens(1000, 1000);
  }, [creditBuildTokens, telegramUser.id]);

  const handleClaimReferralMilestone = useCallback(
    (
      milestoneId: ReferralMilestoneId,
      rewardBuild: number,
      requiredReferrals: number
    ) => {
      if (referrals.length < requiredReferrals) return;
      const claimKey = `build_airdrop_ref_milestone_${milestoneId}_${telegramUser.id}`;
      try {
        if (localStorage.getItem(claimKey)) {
          setClaimedReferralMilestones((prev) => ({
            ...prev,
            [milestoneId]: true,
          }));
          return;
        }
        localStorage.setItem(claimKey, '1');
      } catch {
        // Ignore storage error
      }
      setClaimedReferralMilestones((prev) => ({
        ...prev,
        [milestoneId]: true,
      }));
      creditBuildTokens(rewardBuild, rewardBuild);
    },
    [creditBuildTokens, referrals.length, telegramUser.id]
  );

  const handleClaimDailyCheckin = useCallback(
    (rewardBuild: number, nextClaimedDaysCount: number) => {
      const todayKey = getTodayDateKey();
      const current = readDailyCheckinState(telegramUser.id);
      if (current.lastClaimDate === todayKey || current.claimedDaysCount >= 7) {
        setDailyCheckin(current);
        return;
      }

      const nextState: DailyCheckinStorageState = {
        claimedDaysCount: Math.min(7, nextClaimedDaysCount),
        lastClaimDate: todayKey,
        totalEarnedBuild: current.totalEarnedBuild + rewardBuild,
      };
      writeDailyCheckinState(telegramUser.id, nextState);
      setDailyCheckin(nextState);
      const stakedBuild = readStakedBalances(telegramUser.id).build;
      creditBuildTokens(
        rewardBuild,
        Math.max(0, nextState.totalEarnedBuild - stakedBuild)
      );
    },
    [creditBuildTokens, telegramUser.id]
  );

  // Detect referral entry (?startapp=tg_<referrerId> or Telegram initDataUnsafe.start_param)
  // Grants +20 BUILD welcome bonus to the referred user & records referral for the referrer (+10 BUILD)
  useEffect(() => {
    if (!isTelegramReady) return;

    const referrerId = extractReferralStartParam();
    const myTelegramId = String(telegramUser.id);
    if (!referrerId || referrerId === myTelegramId) return;

    const fallbackRecord: ReferralRecord = {
      id: `ref_${referrerId}_${myTelegramId}`,
      referrerTelegramId: referrerId,
      referredTelegramId: myTelegramId,
      referredFirstName: telegramUser.firstName,
      referredLastName: telegramUser.lastName || undefined,
      referredUsername: telegramUser.username || `user_${myTelegramId}`,
      referredInitials: telegramUser.initials,
      rewardBuild: REFERRER_REWARD_BUILD,
      createdAt: new Date().toISOString(),
    };

    // Always ensure the referral is present in local referrer list on this device
    const existingReferrerList = readLocalReferrals(referrerId);
    if (
      !existingReferrerList.some(
        (r) => r.referredTelegramId === myTelegramId
      )
    ) {
      writeLocalReferrals(referrerId, [fallbackRecord, ...existingReferrerList]);
    }

    // 1. Grant +20 BUILD welcome bonus once per referred Telegram user
    const claimStorageKey = `build_ref_welcome_claimed_${myTelegramId}`;
    let toastTimer: number | undefined;

    if (!localStorage.getItem(claimStorageKey)) {
      localStorage.setItem(claimStorageKey, referrerId);
      creditBuildTokens(
        REFERRED_WELCOME_BONUS_BUILD,
        REFERRED_WELCOME_BONUS_BUILD
      );

      setWelcomeBonusToast({
        visible: true,
        amount: REFERRED_WELCOME_BONUS_BUILD,
        referrerId,
      });

      toastTimer = window.setTimeout(() => {
        setWelcomeBonusToast(null);
      }, 4600);
    }

    // 2. Persist the referral record to Firebase Firestore & backend API (`/api/referrals/claim`)
    // Only mark cloud sync complete once Firestore or the API confirms receipt
    const cloudSyncKey = `build_ref_cloud_synced_${referrerId}_${myTelegramId}`;
    if (!localStorage.getItem(cloudSyncKey)) {
      void (async () => {
        const [firestoreRes, apiRes] = await Promise.allSettled([
          recordReferralInFirestore(fallbackRecord),
          fetch('/api/referrals/claim', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              referrerTelegramId: referrerId,
              referredTelegramId: myTelegramId,
              referredFirstName: telegramUser.firstName,
              referredLastName: telegramUser.lastName,
              referredUsername: telegramUser.username,
              referredInitials: telegramUser.initials,
            }),
          }),
        ]);

        const firestoreOk =
          firestoreRes.status === 'fulfilled' && firestoreRes.value.ok;
        const apiOk =
          apiRes.status === 'fulfilled' && apiRes.value.ok;

        if (firestoreOk || apiOk) {
          try {
            localStorage.setItem(cloudSyncKey, '1');
          } catch {
            // Ignore storage error
          }
        }
      })();
    }

    return () => {
      if (toastTimer !== undefined) {
        window.clearTimeout(toastTimer);
      }
    };
  }, [
    creditBuildTokens,
    isTelegramReady,
    telegramUser.firstName,
    telegramUser.id,
    telegramUser.initials,
    telegramUser.lastName,
    telegramUser.username,
  ]);

  // Fetch & synchronize referred users for this user's Telegram ID in real-time (Firestore + API + localStorage)
  // and credit +10 BUILD for every new referral
  useEffect(() => {
    const myTelegramId = String(telegramUser.id);
    let isCancelled = false;

    const applyMergedReferrals = (incomingLists: ReferralRecord[][]) => {
      if (isCancelled) return;
      const localList = readLocalReferrals(myTelegramId);
      const mergedMap = new Map<string, ReferralRecord>();

      for (const list of [...incomingLists, localList]) {
        for (const item of list) {
          if (
            item &&
            item.referredTelegramId &&
            item.referredTelegramId !== myTelegramId &&
            !mergedMap.has(item.referredTelegramId)
          ) {
            mergedMap.set(item.referredTelegramId, item);
          }
        }
      }

      const mergedList = Array.from(mergedMap.values()).sort((a, b) =>
        b.createdAt.localeCompare(a.createdAt)
      );
      writeLocalReferrals(myTelegramId, mergedList);
      setReferrals(mergedList);

      // Credit +10 BUILD for each uncredited referral and enforce minimum earned BUILD floor
      const creditedKey = `build_credited_referrals_${myTelegramId}`;
      let creditedIds: string[] = [];
      try {
        const raw = localStorage.getItem(creditedKey);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed)) creditedIds = parsed;
        }
      } catch {
        creditedIds = [];
      }

      const uncredited = mergedList.filter(
        (r) => !creditedIds.includes(r.referredTelegramId)
      );

      const nextCredited = [
        ...creditedIds,
        ...uncredited.map((r) => r.referredTelegramId),
      ];

      if (uncredited.length > 0) {
        try {
          localStorage.setItem(creditedKey, JSON.stringify(nextCredited));
        } catch {
          // Ignore storage error
        }
      }

      const hadWelcomeBonus = Boolean(
        localStorage.getItem(`build_ref_welcome_claimed_${myTelegramId}`)
      );
      const hadChannelAirdropBonus = Boolean(
        localStorage.getItem(`build_airdrop_channel_claimed_${myTelegramId}`)
      );
      const hadAirdropNewsBonus = Boolean(
        localStorage.getItem(`build_airdrop_news_claimed_${myTelegramId}`)
      );
      const hadFirstGramDepositBonus = Boolean(
        localStorage.getItem(
          `build_airdrop_first_gram_deposit_claimed_${myTelegramId}`
        )
      );
      const dailyEarnedBuild = readDailyCheckinState(myTelegramId).totalEarnedBuild;
      const spaceGameEarnedBuild = readSpaceGameTotalBuild(myTelegramId);
      const stakedBuild = readStakedBalances(myTelegramId).build;
      const minEarnedFromReferrals = Math.max(
        0,
        mergedList.length * REFERRER_REWARD_BUILD +
          (hadWelcomeBonus ? REFERRED_WELCOME_BONUS_BUILD : 0) +
          (hadChannelAirdropBonus ? 20 : 0) +
          (hadAirdropNewsBonus ? 20 : 0) +
          (hadFirstGramDepositBonus ? 1000 : 0) +
          dailyEarnedBuild +
          spaceGameEarnedBuild -
          stakedBuild
      );

      if (
        uncredited.length > 0 ||
        readLocalBuildBonus(myTelegramId) < minEarnedFromReferrals
      ) {
        creditBuildTokens(
          uncredited.length * REFERRER_REWARD_BUILD,
          minEarnedFromReferrals
        );
      }
    };

    const syncReferrals = async () => {
      let serverList: ReferralRecord[] = [];
      let firestoreList: ReferralRecord[] = [];

      const [apiRes, fsRes] = await Promise.allSettled([
        fetch(
          `/api/referrals?referrerId=${encodeURIComponent(myTelegramId)}`,
          { cache: 'no-store' }
        ),
        fetchReferralsFromFirestore(myTelegramId),
      ]);

      if (apiRes.status === 'fulfilled' && apiRes.value.ok) {
        try {
          const data = (await apiRes.value.json()) as {
            ok?: boolean;
            referrals?: ReferralRecord[];
          };
          if (Array.isArray(data.referrals)) {
            serverList = data.referrals;
          }
        } catch {
          // Ignore parse error
        }
      }

      if (fsRes.status === 'fulfilled' && Array.isArray(fsRes.value)) {
        firestoreList = fsRes.value;
      }

      applyMergedReferrals([firestoreList, serverList]);
    };

    // Real-time Firestore subscription so new referrals appear immediately without polling
    const unsubscribeFirestoreReferrals = subscribeToReferralsInFirestore(
      myTelegramId,
      (liveFirestoreReferrals) => {
        applyMergedReferrals([liveFirestoreReferrals]);
      }
    );

    let lastSyncAtMs = Date.now();
    void syncReferrals();

    const handleVisibilityChange = () => {
      if (
        document.visibilityState === 'visible' &&
        Date.now() - lastSyncAtMs >= 45_000
      ) {
        lastSyncAtMs = Date.now();
        void syncReferrals();
      }
    };

    document.addEventListener('visibilitychange', handleVisibilityChange);
    return () => {
      isCancelled = true;
      unsubscribeFirestoreReferrals();
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, [creditBuildTokens, telegramUser.id]);

  // Synchronize verified live market prices into wallet assets by contract address
  useEffect(() => {
    if (!liveMarketTokens || liveMarketTokens.length === 0) return;

    const byContract = new Map(
      liveMarketTokens.map((item) => [item.contractAddress, item])
    );

    setAssets((prev) =>
      prev.map((asset) => {
        const contractKey = asset.contractAddress || asset.address;
        const live = byContract.get(contractKey);
        if (!live) return asset;

        const hasVerifiedPrice =
          live.priceUsd !== null && Number.isFinite(live.priceUsd);

        return {
          ...asset,
          priceUsd: hasVerifiedPrice ? live.priceUsd! : 0,
          change24h:
            live.change24h !== null && Number.isFinite(live.change24h)
              ? live.change24h
              : 0,
          isPriceAvailable: hasVerifiedPrice,
        };
      })
    );
  }, [liveMarketTokens]);

  // Track Firebase authentication state
  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setIsAuthReady(true);
    });
    return () => unsubscribe();
  }, []);

  // Real-time Firestore listener for authenticated wallet document
  useEffect(() => {
    if (!isAuthReady || !firebaseUser) return;

    const walletPath = `wallets/${firebaseUser.uid}`;
    const walletRef = doc(db, 'wallets', firebaseUser.uid);

    const unsubscribe = onSnapshot(
      walletRef,
      (snapshot) => {
        if (!snapshot.exists()) {
          // Initialize brand-new user wallet in Firestore with 0 balances
          void initializeZeroWalletDocument(
            firebaseUser.uid,
            String(telegramUser.id),
            telegramUser.username || 'build_wallet'
          );
          return;
        }

        const data = snapshot.data();
        const localBonus = readLocalBuildBonus(telegramUser.id);

        setAssets((prev) =>
          prev.map((asset) => {
            if (asset.id === 'usdt' && typeof data.usdtBalance === 'number') {
              return { ...asset, balance: data.usdtBalance };
            }
            if (asset.id === 'build' && typeof data.buildBalance === 'number') {
              return {
                ...asset,
                balance: Math.max(data.buildBalance, localBonus),
              };
            }
            if (asset.id === 'gram' && typeof data.gramBalance === 'number') {
              return { ...asset, balance: data.gramBalance };
            }
            if (asset.id === 'dogs' && typeof data.dogsBalance === 'number') {
              return { ...asset, balance: data.dogsBalance };
            }
            if (asset.id === 'not' && typeof data.notBalance === 'number') {
              return { ...asset, balance: data.notBalance };
            }
            return asset;
          })
        );
      },
      (error) => {
        handleFirestoreError(error, OperationType.GET, walletPath);
      }
    );

    return () => unsubscribe();
  }, [isAuthReady, firebaseUser, telegramUser.id, telegramUser.username]);

  const totalUsdt = useMemo(
    () =>
      assets.reduce(
        (sum, asset) =>
          sum +
          (asset.isPriceAvailable !== false && asset.priceUsd > 0
            ? asset.balance * asset.priceUsd
            : 0),
        0
      ),
    [assets]
  );

  const syncUpdatedAssets = (nextAssets: CryptoAsset[]) => {
    setAssets(nextAssets);
    writeLocalWalletBalances(telegramUser.id, nextAssets);
    const buildAsset = nextAssets.find((a) => a.id === 'build');
    if (buildAsset) {
      writeLocalBuildBonus(telegramUser.id, buildAsset.balance);
    }
    if (firebaseUser) {
      void updateWalletBalancesInFirestore(
        firebaseUser.uid,
        extractBalancesPayload(nextAssets)
      );
    }
  };

  const handleConnectCloud = async () => {
    try {
      await signInWithGooglePopup();
    } catch (error) {
      console.error('Google Sign-In cancelled or failed:', error);
    }
  };

  const handleExecuteDeposit = (assetId: string, amount: number) => {
    let shouldGrantFirstGramBonus = false;
    if (assetId === 'gram' && amount > 0) {
      const nextTotalGram = totalDepositedGram + amount;
      setTotalDepositedGram(nextTotalGram);
      try {
        localStorage.setItem(
          `build_gram_total_deposited_${telegramUser.id}`,
          String(nextTotalGram)
        );
      } catch {
        // Ignore storage error
      }
      const claimKey = `build_airdrop_first_gram_deposit_claimed_${telegramUser.id}`;
      let alreadyClaimed = isFirstGramDepositClaimed;
      try {
        alreadyClaimed = alreadyClaimed || Boolean(localStorage.getItem(claimKey));
      } catch {
        // Ignore storage error
      }
      if (nextTotalGram >= 10 && !alreadyClaimed) {
        shouldGrantFirstGramBonus = true;
        setIsFirstGramDepositClaimed(true);
        try {
          localStorage.setItem(claimKey, '1');
        } catch {
          // Ignore storage error
        }
      }
    }

    const next = assets.map((a) => {
      if (a.id === assetId && a.id === 'build') {
        return {
          ...a,
          balance: a.balance + amount + (shouldGrantFirstGramBonus ? 1000 : 0),
        };
      }
      if (a.id === assetId) {
        return { ...a, balance: a.balance + amount };
      }
      if (a.id === 'build' && shouldGrantFirstGramBonus) {
        return { ...a, balance: a.balance + 1000 };
      }
      return a;
    });
    syncUpdatedAssets(next);
  };

  // Keep current Telegram user's coin holdings & referral count synchronized with the Admin Directory
  const lastUserDirectorySyncHashRef = useRef<string>('');
  useEffect(() => {
    const cleanId = String(telegramUser.id);
    const cleanUsername = (
      telegramUser.username || `tg_${telegramUser.id}`
    ).replace(/^@/, '');

    // Skip syncing the fallback desktop browser preview identity ('8429104' / 'build_wallet')
    const isDesktopPlaceholder =
      cleanId === '8429104' && cleanUsername.toLowerCase() === 'build_wallet';

    const usdtBal =
      (assets.find((a) => a.id === 'usdt')?.balance ?? 0) +
      (stakedBalances.usdt ?? 0);
    const buildBal =
      (assets.find((a) => a.id === 'build')?.balance ?? 0) +
      (stakedBalances.build ?? 0);
    const gramBal =
      (assets.find((a) => a.id === 'gram')?.balance ?? 0) +
      (stakedBalances.gram ?? 0);
    const dogsBal = assets.find((a) => a.id === 'dogs')?.balance ?? 0;
    const notBal = assets.find((a) => a.id === 'not')?.balance ?? 0;

    const record: TelegramUserDirectoryRecord = {
      telegramId: cleanId,
      username: cleanUsername,
      firstName: telegramUser.firstName || 'Telegram User',
      lastName: telegramUser.lastName || '',
      initials: telegramUser.initials || 'TG',
      usdtBalance: Number(usdtBal.toFixed(4)),
      buildBalance: Number(buildBal.toFixed(4)),
      gramBalance: Number(gramBal.toFixed(4)),
      dogsBalance: Number(dogsBal.toFixed(4)),
      notBalance: Number(notBal.toFixed(4)),
      referralsCount: referrals.length,
      updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };

    const syncSignature = JSON.stringify({
      id: record.telegramId,
      u: record.username,
      fn: record.firstName,
      ln: record.lastName,
      usdt: record.usdtBalance,
      build: record.buildBalance,
      gram: record.gramBalance,
      dogs: record.dogsBalance,
      not: record.notBalance,
      refs: record.referralsCount,
    });

    if (lastUserDirectorySyncHashRef.current === syncSignature) {
      return;
    }
    lastUserDirectorySyncHashRef.current = syncSignature;

    if (!isDesktopPlaceholder) {
      setAdminUsers((prev) => {
        const byId = new Map<string, TelegramUserDirectoryRecord>();
        for (const item of prev) {
          if (
            item?.telegramId &&
            !(
              String(item.telegramId) === '8429104' &&
              item.username?.toLowerCase() === 'build_wallet'
            )
          ) {
            byId.set(String(item.telegramId), item);
          }
        }
        byId.set(record.telegramId, record);
        const merged = Array.from(byId.values());
        writeLocalAdminUsers(merged);
        return merged;
      });
    }

    const timer = window.setTimeout(() => {
      if (!isDesktopPlaceholder) {
        void syncTelegramUserDirectoryInFirestore(record);
        void fetch('/api/admin/user-sync', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(record),
        }).catch(() => {
          // Ignore offline/network error
        });
      }

      // Also ensure every referred Telegram user from the current user's referrals list is registered in the Admin Directory
      for (const ref of referrals) {
        if (
          ref.referredTelegramId &&
          !(
            ref.referredTelegramId === '8429104' &&
            ref.referredUsername?.toLowerCase() === 'build_wallet'
          )
        ) {
          const refUserRecord: TelegramUserDirectoryRecord = {
            telegramId: String(ref.referredTelegramId),
            username: (
              ref.referredUsername || `tg_${ref.referredTelegramId}`
            ).replace(/^@/, ''),
            firstName: ref.referredFirstName || 'Telegram User',
            lastName: ref.referredLastName || '',
            initials: ref.referredInitials || 'TU',
            usdtBalance: 0,
            buildBalance: REFERRED_WELCOME_BONUS_BUILD,
            gramBalance: 0,
            dogsBalance: 0,
            notBalance: 0,
            referralsCount: 0,
            updatedAt: ref.createdAt.slice(0, 16).replace('T', ' '),
          };
          void fetch('/api/admin/user-sync', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(refUserRecord),
          }).catch(() => {
            // Ignore network error
          });
        }
      }
    }, 250);

    return () => {
      window.clearTimeout(timer);
    };
  }, [
    assets,
    referrals,
    stakedBalances.build,
    stakedBalances.gram,
    stakedBalances.usdt,
    telegramUser.firstName,
    telegramUser.id,
    telegramUser.initials,
    telegramUser.lastName,
    telegramUser.username,
  ]);

  const mergeAdminUsersList = useCallback(
    (incoming: TelegramUserDirectoryRecord[]) => {
      const isPlaceholder = (item?: TelegramUserDirectoryRecord) =>
        !item?.telegramId ||
        (String(item.telegramId) === '8429104' &&
          (!item.username || item.username.toLowerCase() === 'build_wallet'));

      setAdminUsers((prev) => {
        const byId = new Map<string, TelegramUserDirectoryRecord>();
        for (const item of readLocalAdminUsers()) {
          if (!isPlaceholder(item)) byId.set(String(item.telegramId), item);
        }
        for (const item of prev) {
          if (!isPlaceholder(item)) byId.set(String(item.telegramId), item);
        }
        for (const item of incoming) {
          if (!isPlaceholder(item)) byId.set(String(item.telegramId), item);
        }
        const merged = Array.from(byId.values()).sort((a, b) =>
          b.updatedAt.localeCompare(a.updatedAt)
        );
        writeLocalAdminUsers(merged);
        return merged;
      });
    },
    []
  );

  const mergeAdminWithdrawalsList = useCallback(
    (incoming: WithdrawalRequestRecord[]) => {
      setAdminWithdrawals((prev) => {
        const byId = new Map<string, WithdrawalRequestRecord>();
        for (const item of readLocalAdminWithdrawals()) {
          if (item?.id) byId.set(String(item.id), item);
        }
        for (const item of prev) {
          if (item?.id) byId.set(String(item.id), item);
        }
        for (const item of incoming) {
          if (item?.id) byId.set(String(item.id), item);
        }
        const merged = Array.from(byId.values()).sort((a, b) =>
          b.createdAt.localeCompare(a.createdAt)
        );
        writeLocalAdminWithdrawals(merged);
        return merged;
      });
    },
    []
  );

  const refreshAdminData = useCallback(async () => {
    if (!isAdminTelegramUser(telegramUser)) return;
    setIsAdminRefreshing(true);
    try {
      const [apiRes, fsUsersRes, fsWithdrawalsRes] = await Promise.allSettled([
        fetch(
          `/api/admin/overview?adminUsername=${encodeURIComponent(
            telegramUser.username || ''
          )}`,
          { cache: 'no-store' }
        ),
        fetchAdminUsersFromFirestore(),
        fetchAdminWithdrawalsFromFirestore(),
      ]);

      const collectedUsers: TelegramUserDirectoryRecord[] = [];
      const collectedWithdrawals: WithdrawalRequestRecord[] = [];

      if (apiRes.status === 'fulfilled' && apiRes.value.ok) {
        try {
          const data = (await apiRes.value.json()) as {
            ok?: boolean;
            users?: TelegramUserDirectoryRecord[];
            withdrawals?: WithdrawalRequestRecord[];
          };
          if (Array.isArray(data.users)) {
            collectedUsers.push(...data.users);
          }
          if (Array.isArray(data.withdrawals)) {
            collectedWithdrawals.push(...data.withdrawals);
          }
        } catch {
          // Ignore JSON parse error
        }
      }

      if (
        fsUsersRes.status === 'fulfilled' &&
        Array.isArray(fsUsersRes.value)
      ) {
        collectedUsers.push(...fsUsersRes.value);
      }

      if (
        fsWithdrawalsRes.status === 'fulfilled' &&
        Array.isArray(fsWithdrawalsRes.value)
      ) {
        collectedWithdrawals.push(...fsWithdrawalsRes.value);
      }

      if (collectedUsers.length > 0) {
        mergeAdminUsersList(collectedUsers);
      }
      if (collectedWithdrawals.length > 0) {
        mergeAdminWithdrawalsList(collectedWithdrawals);
      }
    } finally {
      setIsAdminRefreshing(false);
    }
  }, [mergeAdminUsersList, mergeAdminWithdrawalsList, telegramUser]);

  const refreshUserWithdrawals = useCallback(async () => {
    const myTelegramId = String(telegramUser.id);
    setIsAdminRefreshing(true);
    try {
      const [apiRes, fsRes] = await Promise.allSettled([
        fetch('/api/admin/overview', { cache: 'no-store' }),
        fetchUserWithdrawalsFromFirestore(myTelegramId),
      ]);

      const collected: WithdrawalRequestRecord[] = [];

      if (apiRes.status === 'fulfilled' && apiRes.value.ok) {
        try {
          const data = (await apiRes.value.json()) as {
            withdrawals?: WithdrawalRequestRecord[];
          };
          if (Array.isArray(data.withdrawals)) {
            collected.push(
              ...data.withdrawals.filter(
                (w) => String(w.telegramId) === myTelegramId
              )
            );
          }
        } catch {
          // Ignore JSON parse error
        }
      }

      if (fsRes.status === 'fulfilled' && Array.isArray(fsRes.value)) {
        collected.push(...fsRes.value);
      }

      if (collected.length > 0) {
        mergeAdminWithdrawalsList(collected);
      }
    } finally {
      setIsAdminRefreshing(false);
    }
  }, [mergeAdminWithdrawalsList, telegramUser.id]);

  // Real-time Firestore & API subscription for the current user's own withdrawal requests
  useEffect(() => {
    const myTelegramId = String(telegramUser.id);
    void refreshUserWithdrawals();

    const unsubMyWithdrawals = subscribeToUserWithdrawalsInFirestore(
      myTelegramId,
      (myCloudWithdrawals) => {
        if (myCloudWithdrawals.length > 0) {
          mergeAdminWithdrawalsList(myCloudWithdrawals);
        }
      }
    );

    return () => {
      unsubMyWithdrawals();
    };
  }, [mergeAdminWithdrawalsList, refreshUserWithdrawals, telegramUser.id]);

  // Real-time Firestore & API subscriptions for Admin (@sekanedr_is)
  useEffect(() => {
    if (!isAdminTelegramUser(telegramUser)) return;

    void refreshAdminData();

    const unsubUsers = subscribeToAdminUsersInFirestore((cloudUsers) => {
      mergeAdminUsersList(cloudUsers);
    });
    const unsubWithdrawals = subscribeToAdminWithdrawalsInFirestore(
      (cloudWithdrawals) => {
        mergeAdminWithdrawalsList(cloudWithdrawals);
      }
    );

    return () => {
      unsubUsers();
      unsubWithdrawals();
    };
  }, [
    mergeAdminUsersList,
    mergeAdminWithdrawalsList,
    refreshAdminData,
    telegramUser,
  ]);

  const handleExecuteWithdraw = (
    assetId: string,
    amount: number,
    walletAddress: string
  ) => {
    const targetAsset = assets.find((a) => a.id === assetId);
    if (!targetAsset || !Number.isFinite(amount) || amount <= 0) return;

    const cleanAddress = walletAddress.trim();
    if (!cleanAddress) return;

    const next = assets.map((a) =>
      a.id === assetId ? { ...a, balance: Math.max(0, a.balance - amount) } : a
    );
    syncUpdatedAssets(next);

    const nowLabel = new Date().toISOString().slice(0, 16).replace('T', ' ');
    const withdrawalRecord: WithdrawalRequestRecord = {
      id: `wd_${telegramUser.id}_${Date.now()}`,
      telegramId: String(telegramUser.id),
      telegramUsername: telegramUser.username || `user_${telegramUser.id}`,
      firstName: telegramUser.firstName || 'Telegram User',
      lastName: telegramUser.lastName || '',
      assetId: targetAsset.id,
      assetSymbol: targetAsset.symbol,
      amount: Number(amount.toFixed(4)),
      walletAddress: cleanAddress,
      status: 'pending',
      createdAt: nowLabel,
      updatedAt: nowLabel,
    };

    mergeAdminWithdrawalsList([withdrawalRecord]);

    void recordWithdrawalRequestInFirestore(withdrawalRecord);
    void fetch('/api/admin/withdrawals', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(withdrawalRecord),
    }).catch(() => {
      // Ignore network failure; stored in local & Firestore
    });
  };

  const handleUpdateWithdrawalStatus = (
    withdrawalId: string,
    status: 'approved' | 'rejected'
  ) => {
    if (!isAdminTelegramUser(telegramUser)) return;

    const existing = adminWithdrawals.find((w) => w.id === withdrawalId);
    if (!existing || existing.status === status) return;

    // If a pending withdrawal belonging to the current user is rejected, refund the balance
    if (
      status === 'rejected' &&
      existing.status === 'pending' &&
      String(existing.telegramId) === String(telegramUser.id)
    ) {
      const refundedAssets = assets.map((a) =>
        a.id === existing.assetId
          ? { ...a, balance: a.balance + existing.amount }
          : a
      );
      syncUpdatedAssets(refundedAssets);
    }

    const updatedRecord: WithdrawalRequestRecord = {
      ...existing,
      status,
      updatedAt: new Date().toISOString().slice(0, 16).replace('T', ' '),
    };

    mergeAdminWithdrawalsList([updatedRecord]);

    void updateWithdrawalStatusInFirestore(withdrawalId, status);
    void fetch('/api/admin/withdrawals/status', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        adminUsername: telegramUser.username,
        id: withdrawalId,
        status,
      }),
    }).catch(() => {
      // Ignore offline error
    });
  };

  const handleExecuteTransfer = (assetId: string, amount: number) => {
    const next = assets.map((a) =>
      a.id === assetId ? { ...a, balance: Math.max(0, a.balance - amount) } : a
    );
    syncUpdatedAssets(next);
  };

  const handleExecuteSwap = (fromId: string, toId: string, amount: number) => {
    const fromAsset = assets.find((a) => a.id === fromId);
    const toAsset = assets.find((a) => a.id === toId);
    if (
      !fromAsset ||
      !toAsset ||
      amount > fromAsset.balance ||
      fromAsset.priceUsd <= 0 ||
      toAsset.priceUsd <= 0
    ) {
      return;
    }

    const receivedAmount = (amount * fromAsset.priceUsd) / toAsset.priceUsd;
    const next = assets.map((a) => {
      if (a.id === fromId) return { ...a, balance: Math.max(0, a.balance - amount) };
      if (a.id === toId) return { ...a, balance: a.balance + receivedAmount };
      return a;
    });
    syncUpdatedAssets(next);
  };

  const handleStakeInPool = (
    assetId: 'usdt' | 'build' | 'gram',
    amount: number
  ) => {
    if (!Number.isFinite(amount) || amount <= 0) return;
    const targetAsset = assets.find((a) => a.id === assetId);
    if (!targetAsset || amount > targetAsset.balance) return;

    const nextAssets = assets.map((a) =>
      a.id === assetId ? { ...a, balance: Math.max(0, a.balance - amount) } : a
    );
    syncUpdatedAssets(nextAssets);

    const currentStaked = readStakedBalances(telegramUser.id);
    const nextStaked: StakedBalancesState = {
      ...currentStaked,
      [assetId]: (currentStaked[assetId] ?? 0) + amount,
    };
    writeStakedBalances(telegramUser.id, nextStaked);
    setStakedBalances(nextStaked);
  };

  const isAdminUser = isAdminTelegramUser(telegramUser);

  const isFullPageStandalone =
    activeTab === 'winter_season' ||
    activeTab === 'usd_apy' ||
    activeTab === 'gram_staking' ||
    activeTab === 'build_pool' ||
    activeTab === 'referrals' ||
    activeTab === 'profile' ||
    (activeTab === 'admin' && isAdminUser);

  return (
    <div
      className={`min-h-screen bg-[#131722] text-[#F8FAFC] ${
        isFullPageStandalone ? '' : 'pb-28'
      }`}
    >
      {/* Sleek Animated Welcome Bonus Toast (+20 BUILD) when entering via a Referral Link */}
      <AnimatePresence>
        {welcomeBonusToast?.visible && (
          <motion.div
            key="referral-welcome-toast"
            initial={{ opacity: 0, y: -48, scale: 0.92 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -36, scale: 0.94 }}
            transition={{ type: 'spring', stiffness: 380, damping: 28 }}
            className="fixed top-4 inset-x-4 z-50 max-w-md mx-auto pointer-events-auto"
          >
            <div className="rounded-2xl bg-gradient-to-r from-[#0B1D3A]/95 via-[#0F2952]/95 to-[#0B1D3A]/95 backdrop-blur-xl border border-[#38BDF8]/40 px-4 py-3.5 shadow-[0_16px_40px_rgba(14,165,233,0.32)] flex items-center gap-3.5">
              <div className="relative w-11 h-11 rounded-2xl bg-[#2AABEE]/20 border border-[#38BDF8]/40 flex items-center justify-center shrink-0">
                <img
                  src="/images/token-build.webp"
                  alt="BUILD"
                  referrerPolicy="no-referrer"
                  className="w-7 h-7 rounded-full object-cover"
                />
                <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-emerald-500 text-white flex items-center justify-center shadow">
                  <Sparkles className="w-2.5 h-2.5" />
                </span>
              </div>

              <div className="min-w-0 flex-1">
                <div className="flex items-center gap-2">
                  <span className="font-display text-sm font-bold text-white">
                    +{welcomeBonusToast.amount} BUILD Welcome Bonus!
                  </span>
                </div>
                <p className="text-xs text-sky-200/90 leading-snug mt-0.5">
                  You joined via a referral link and received{' '}
                  <span className="font-mono-num font-semibold text-emerald-300">
                    {welcomeBonusToast.amount} BUILD
                  </span>{' '}
                  in your wallet.
                </p>
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {!isFullPageStandalone &&
        activeTab !== 'rewards' &&
        activeTab !== 'market' &&
        activeTab !== 'trade' && (
          <WalletHeader
            user={telegramUser}
            showWalletControls={activeTab === 'walt'}
            isAnalyticsActive={activeTab === 'analytics'}
            isTonWalletConnected={isTonWalletConnected}
            tonShortAddress={tonShortAddress}
            onConnectTonWallet={() => void handleConnectTonWallet()}
            onDisconnectTonWallet={() => void handleDisconnectTonWallet()}
            onOpenProfile={() => setActiveTab('profile')}
            onOpenAdmin={isAdminUser ? () => setActiveTab('admin') : undefined}
            onOpenSlotOne={() => setActiveTab('referrals')}
            onOpenAnalytics={() =>
              setActiveTab((prev) => (prev === 'analytics' ? 'walt' : 'analytics'))
            }
          />
        )}

      {activeTab === 'admin' && isAdminUser ? (
        <AdminDashboardView
          currentUser={telegramUser}
          users={adminUsers}
          withdrawals={adminWithdrawals}
          isRefreshing={isAdminRefreshing}
          onRefresh={() => void refreshAdminData()}
          onUpdateWithdrawalStatus={handleUpdateWithdrawalStatus}
          onBack={() => setActiveTab('walt')}
        />
      ) : activeTab === 'winter_season' ? (
        <WinterSeasonView
          telegramId={telegramUser.id}
          stakedUsdt={stakedBalances.usdt}
          stakedBuild={stakedBalances.build}
          stakedGram={stakedBalances.gram}
          referralsCount={referrals.length}
          airdropDailyClaimedDaysCount={dailyCheckin.claimedDaysCount}
          isAirdropDailyClaimedToday={
            dailyCheckin.lastClaimDate === getTodayDateKey()
          }
          onClaimAirdropDaily={() => {
            if (
              dailyCheckin.lastClaimDate !== getTodayDateKey() &&
              dailyCheckin.claimedDaysCount < DAILY_CHECKIN_SLOTS.length
            ) {
              const nextSlot =
                DAILY_CHECKIN_SLOTS[dailyCheckin.claimedDaysCount];
              if (nextSlot) {
                handleClaimDailyCheckin(nextSlot.rewardBuild, nextSlot.day);
              }
            }
          }}
          onOpenUsdStaking={() => setActiveTab('usd_apy')}
          onOpenBuildStaking={() => setActiveTab('build_pool')}
          onOpenGramStaking={() => setActiveTab('gram_staking')}
          onOpenReferrals={() => setActiveTab('referrals')}
          onBack={() => setActiveTab('walt')}
        />
      ) : activeTab === 'usd_apy' ? (
        <UsdApyView
          availableBalance={assets.find((a) => a.id === 'usdt')?.balance ?? 0}
          stakedBalance={stakedBalances.usdt}
          onStakeAmount={(amount) => handleStakeInPool('usdt', amount)}
          onOpenDeposit={() =>
            setSheet({
              kind: 'action',
              action: 'deposit',
              preselectedAssetId: 'usdt',
            })
          }
          onBack={() => setActiveTab('walt')}
        />
      ) : activeTab === 'gram_staking' ? (
        <GramStakingView
          availableBalance={assets.find((a) => a.id === 'gram')?.balance ?? 0}
          stakedBalance={stakedBalances.gram}
          onStakeAmount={(amount) => handleStakeInPool('gram', amount)}
          onOpenDeposit={() =>
            setSheet({
              kind: 'action',
              action: 'deposit',
              preselectedAssetId: 'gram',
            })
          }
          onBack={() => setActiveTab('earn')}
        />
      ) : activeTab === 'build_pool' ? (
        <BuildPoolView
          availableBalance={assets.find((a) => a.id === 'build')?.balance ?? 0}
          stakedBalance={stakedBalances.build}
          onStakeAmount={(amount) => handleStakeInPool('build', amount)}
          onOpenDeposit={() =>
            setSheet({
              kind: 'action',
              action: 'deposit',
              preselectedAssetId: 'build',
            })
          }
          onBack={() => setActiveTab('earn')}
        />
      ) : activeTab === 'referrals' ? (
        <ReferralView
          user={telegramUser}
          referrals={referrals}
          onBack={() => setActiveTab('walt')}
        />
      ) : activeTab === 'profile' ? (
        <ProfileView
          user={telegramUser}
          withdrawals={adminWithdrawals}
          isRefreshingWithdrawals={isAdminRefreshing}
          onRefreshWithdrawals={() =>
            void (isAdminUser ? refreshAdminData() : refreshUserWithdrawals())
          }
          onOpenAdmin={isAdminUser ? () => setActiveTab('admin') : undefined}
          onBack={() => setActiveTab('walt')}
        />
      ) : activeTab === 'market' ? (
        <MarketView
          tokens={liveMarketTokens}
          status={marketStatus}
          provider={marketProvider}
          lastUpdatedAt={marketLastUpdatedAt}
          isRefreshing={isMarketRefreshing}
          errorMessage={marketErrorMessage}
          secondsUntilNextPoll={secondsUntilNextPoll}
          onRefresh={refreshMarketNow}
          onOpenSwapForToken={(tokenId) =>
            setSheet({
              kind: 'action',
              action: 'swap',
              preselectedAssetId: tokenId,
            })
          }
        />
      ) : activeTab === 'trade' ? (
        <TradeView
          assets={assets}
          onQuickSwap={(assetId) =>
            setSheet({ kind: 'action', action: 'swap', preselectedAssetId: assetId })
          }
        />
      ) : activeTab === 'rewards' ? (
        <RewardsView
          telegramId={telegramUser.id}
          referralsCount={referrals.length}
          dailyClaimedDaysCount={dailyCheckin.claimedDaysCount}
          isDailyClaimedToday={dailyCheckin.lastClaimDate === getTodayDateKey()}
          isChannelRewardClaimed={isChannelRewardClaimed}
          isAirdropNewsRewardClaimed={isAirdropNewsRewardClaimed}
          isFirstGramDepositClaimed={isFirstGramDepositClaimed}
          canClaimFirstGramDeposit={
            Math.max(
              totalDepositedGram,
              (assets.find((a) => a.id === 'gram')?.balance ?? 0) +
                stakedBalances.gram
            ) >= 10
          }
          claimedReferralMilestones={claimedReferralMilestones}
          onOpenSpaceGame={() => setIsSpaceGameOpen(true)}
          onOpenReferrals={() => setActiveTab('referrals')}
          onOpenDepositGram={() =>
            setSheet({
              kind: 'action',
              action: 'deposit',
              preselectedAssetId: 'gram',
            })
          }
          onClaimFirstGramDeposit={handleClaimFirstGramDeposit}
          onClaimReferralMilestone={handleClaimReferralMilestone}
          onClaimDailyCheckin={handleClaimDailyCheckin}
          onClaimChannelReward={handleClaimChannelReward}
          onClaimAirdropNewsReward={handleClaimAirdropNewsReward}
        />
      ) : (
        <main className="relative z-0 max-w-5xl mx-auto px-4 pt-3">
          {activeTab === 'walt' && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
              <div className="lg:col-span-7 space-y-1">
                <BalanceAndActions
                  totalUsdt={totalUsdt}
                  hideBalance={hideBalance}
                  onToggleHide={() => setHideBalance((prev) => !prev)}
                  onAction={(action) => setSheet({ kind: 'action', action })}
                />

                <PromoSlider
                  frames={INITIAL_SLIDER_FRAMES}
                  onOpenSpaceGame={() => setIsSpaceGameOpen(true)}
                  onClickFirstSlide={() => setActiveTab('winter_season')}
                  onClickSecondSlide={() => setActiveTab('referrals')}
                  onClickThirdSlide={() => setSheet({ kind: 'play_store' })}
                  onClickFourthSlide={() => setActiveTab('usd_apy')}
                />
              </div>

              <div className="lg:col-span-5">
                <AssetList
                  assets={assets}
                  hideBalance={hideBalance}
                  onSelectAsset={(asset) => setSheet({ kind: 'asset', asset })}
                />
              </div>
            </div>
          )}

          {activeTab === 'earn' && (
            <EarnView
              onOpenUsdApy={() => setActiveTab('usd_apy')}
              onOpenBuildPool={() => setActiveTab('build_pool')}
              onOpenGramStaking={() => setActiveTab('gram_staking')}
              onComingSoon={(label) => setSheet({ kind: 'coming_soon', label })}
            />
          )}

          {activeTab === 'analytics' && (
            <PortfolioAnalyticsView
              assets={assets}
              totalUsdt={totalUsdt}
              onBack={() => setActiveTab('walt')}
            />
          )}
        </main>
      )}

      {!isFullPageStandalone && (
        <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />
      )}

      <AnimatePresence>
        {(isSpaceGameOpen || activeTab === 'space_game') && (
          <SpaceExplorerGameView
            key="build-coin-drop-sheet"
            telegramId={telegramUser.id}
            currentBuildBalance={
              assets.find((a) => a.id === 'build')?.balance ?? 0
            }
            onEarnBuildReward={(earnedBuild) => {
              if (earnedBuild <= 0) return;
              const capped = Math.min(5, earnedBuild);
              addSpaceGameEarnedBuild(telegramUser.id, capped);
              creditBuildTokens(capped);
            }}
            onBack={() => {
              setIsSpaceGameOpen(false);
              if (activeTab === 'space_game') {
                setActiveTab('walt');
              }
            }}
          />
        )}
      </AnimatePresence>

      <ActionSheet
        sheet={sheet}
        assets={assets}
        referralsCount={referrals.length}
        isCloudSynced={Boolean(firebaseUser)}
        isTonWalletConnected={isTonWalletConnected}
        tonRawAddress={tonRawAddress}
        tonShortAddress={tonShortAddress}
        onConnectTonWallet={handleConnectTonWallet}
        onConnectCloud={handleConnectCloud}
        onOpenReferrals={() => setActiveTab('referrals')}
        onClose={() => setSheet({ kind: 'closed' })}
        onExecuteSwap={handleExecuteSwap}
        onExecuteDeposit={handleExecuteDeposit}
        onExecuteWithdraw={(id, amt, addr) => handleExecuteWithdraw(id, amt, addr)}
        onExecuteTransfer={(id, amt) => handleExecuteTransfer(id, amt)}
      />
    </div>
  );
}

