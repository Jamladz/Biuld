import { useState, useMemo, useEffect } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { doc, onSnapshot } from 'firebase/firestore';
import { WalletHeader } from './components/WalletHeader';
import { BalanceAndActions } from './components/BalanceAndActions';
import { PromoSlider } from './components/PromoSlider';
import { AssetList } from './components/AssetList';
import { BottomNav } from './components/BottomNav';
import { ActionSheet, SheetState } from './components/ActionSheet';
import { TradeView, EarnView, RewardsView } from './components/SecondaryTabs';
import { PortfolioAnalyticsView } from './components/PortfolioAnalyticsView';
import { CryptoAsset, SliderFrame, TelegramUserInfo, WalletTab } from './types/wallet';
import { initTelegramMiniApp } from './utils/telegram';
import {
  auth,
  db,
  handleFirestoreError,
  initializeZeroWalletDocument,
  OperationType,
  signInWithGooglePopup,
  updateWalletBalancesInFirestore,
  WalletBalancesPayload,
} from './firebase';

// Real Mini App initial state: all token balances start at 0
const INITIAL_ASSETS: CryptoAsset[] = [
  {
    id: 'usdt',
    symbol: 'USDT',
    nameAr: 'تيثر دولار',
    nameEn: 'Tether USD',
    balance: 0,
    priceUsd: 1.0,
    change24h: 0.02,
    network: 'Gram',
    address: 'UQBuildWalletUSDT94kP2mX7vL8nQzR3tY',
    iconUrl: 'https://i.ibb.co/WWNT2PZt/file-00000000104c81f49d16e88dea54836c.png',
  },
  {
    id: 'build',
    symbol: 'BUILD',
    nameAr: 'بيلد',
    nameEn: 'Build',
    balance: 0,
    priceUsd: 1.25,
    change24h: 6.84,
    network: 'Gram',
    address: 'UQBuildWalletBUILD55aK8xR2vL9nQzT4mP',
    iconUrl: 'https://i.ibb.co/TD22kfBv/image.png',
  },
  {
    id: 'gram',
    symbol: 'GRAM',
    nameAr: 'جرام',
    nameEn: 'GRAM',
    balance: 0,
    priceUsd: 0.0048,
    change24h: 5.64,
    network: 'Gram',
    address: 'UQBuildWalletGRAM71mK9xQ2pL4vR8zN5cW',
    iconUrl: 'https://i.ibb.co/3HX9tHM/IMG-20261203-133230-052.jpg',
  },
  {
    id: 'dogs',
    symbol: 'DOGS',
    nameAr: 'دوجز',
    nameEn: 'Dogs',
    balance: 0,
    priceUsd: 0.00062,
    change24h: 3.41,
    network: 'Gram',
    address: 'UQBuildWalletDOGS8x9k2m7v4n0p5r6t3y2w',
    iconUrl: 'https://i.ibb.co/6R1kdKy4/IMG-20261203-133247-554.jpg',
  },
  {
    id: 'not',
    symbol: 'NOT',
    nameAr: 'نوت كوين',
    nameEn: 'Notcoin',
    balance: 0,
    priceUsd: 0.0079,
    change24h: -1.28,
    network: 'Gram',
    address: 'UQBuildWalletNOT90a8E4c2F1b3D6e8A1',
    iconUrl: 'https://i.ibb.co/b5x31Tq5/IMG-20261203-133304-317.jpg',
  },
];

const INITIAL_SLIDER_FRAMES: SliderFrame[] = [
  {
    id: 'slide-1',
    indexLabel: '01',
    title: 'Say Hello to Build App',
    subtitle: 'Download App',
    accentHue: 'azure',
    variant: 'telegram-blue',
    hasStars: true,
    imageUrl: 'https://i.ibb.co/QjPfZMxb/file-00000000774c820a985aabe5bcab5281.png',
  },
  {
    id: 'slide-2',
    indexLabel: '02',
    title: '$500 Awaits You in Winter Season',
    subtitle: 'Join Winter Season',
    accentHue: 'steel',
    variant: 'grass-green',
    hasStars: true,
    imageUrl: 'https://i.ibb.co/mC5fb3mp/file-000000001ee081f49c731a6090727940.png',
  },
  {
    id: 'slide-3',
    indexLabel: '03',
    title: 'Invite Friends & Earn $1,000',
    subtitle: 'Invite Friends',
    accentHue: 'midnight',
    variant: 'light-blue',
    hasStars: true,
    imageUrl: 'https://i.ibb.co/bgQ7wGDB/file-00000000c5c882108522c9b1fb1b79fd.png',
  },
  {
    id: 'slide-4',
    indexLabel: '04',
    title: 'Earn Up to 9% APY on USD',
    subtitle: 'Start Earning',
    accentHue: 'azure',
    variant: 'green-blue-blend',
    hasStars: true,
    imageUrl: 'https://i.ibb.co/RkDrvWVh/file-000000006c6082439067489ee6980e71.png',
  },
  {
    id: 'slide-5',
    indexLabel: '05',
    title: 'Get Build News First',
    subtitle: 'Subscribe',
    accentHue: 'steel',
    variant: 'light-purple',
    hasStars: true,
    imageUrl: 'https://i.ibb.co/LX3bB3yF/file-00000000449c81f48a1090fb312a97d1.png',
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

export default function App() {
  const [telegramUser, setTelegramUser] = useState<TelegramUserInfo>(() =>
    initTelegramMiniApp()
  );
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [isAuthReady, setIsAuthReady] = useState(false);
  const [assets, setAssets] = useState<CryptoAsset[]>(INITIAL_ASSETS);
  const [hideBalance, setHideBalance] = useState(false);
  const [activeTab, setActiveTab] = useState<WalletTab>('walt');
  const [sheet, setSheet] = useState<SheetState>({ kind: 'closed' });

  useEffect(() => {
    setTelegramUser(initTelegramMiniApp());
  }, []);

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
        setAssets((prev) =>
          prev.map((asset) => {
            if (asset.id === 'usdt' && typeof data.usdtBalance === 'number') {
              return { ...asset, balance: data.usdtBalance };
            }
            if (asset.id === 'build' && typeof data.buildBalance === 'number') {
              return { ...asset, balance: data.buildBalance };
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
    () => assets.reduce((sum, asset) => sum + asset.balance * asset.priceUsd, 0),
    [assets]
  );

  const syncUpdatedAssets = (nextAssets: CryptoAsset[]) => {
    setAssets(nextAssets);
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
    const next = assets.map((a) =>
      a.id === assetId ? { ...a, balance: a.balance + amount } : a
    );
    syncUpdatedAssets(next);
  };

  const handleExecuteWithdraw = (assetId: string, amount: number) => {
    const next = assets.map((a) =>
      a.id === assetId ? { ...a, balance: Math.max(0, a.balance - amount) } : a
    );
    syncUpdatedAssets(next);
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
    if (!fromAsset || !toAsset || amount > fromAsset.balance) return;

    const receivedAmount = (amount * fromAsset.priceUsd) / toAsset.priceUsd;
    const next = assets.map((a) => {
      if (a.id === fromId) return { ...a, balance: Math.max(0, a.balance - amount) };
      if (a.id === toId) return { ...a, balance: a.balance + receivedAmount };
      return a;
    });
    syncUpdatedAssets(next);
  };

  return (
    <div className="min-h-screen bg-[#06080D] text-[#F8FAFC] pb-28">
      <WalletHeader
        user={telegramUser}
        showWalletControls={activeTab === 'walt'}
        isAnalyticsActive={activeTab === 'analytics'}
        onOpenAnalytics={() =>
          setActiveTab((prev) => (prev === 'analytics' ? 'walt' : 'analytics'))
        }
      />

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

              <PromoSlider frames={INITIAL_SLIDER_FRAMES} />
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

        {activeTab === 'trade' && (
          <TradeView
            assets={assets}
            onQuickSwap={(assetId) =>
              setSheet({ kind: 'action', action: 'swap', preselectedAssetId: assetId })
            }
          />
        )}

        {activeTab === 'earn' && <EarnView />}

        {activeTab === 'rewards' && <RewardsView />}

        {activeTab === 'analytics' && (
          <PortfolioAnalyticsView
            assets={assets}
            totalUsdt={totalUsdt}
            onBack={() => setActiveTab('walt')}
          />
        )}
      </main>

      <BottomNav activeTab={activeTab} onSelectTab={setActiveTab} />

      <ActionSheet
        sheet={sheet}
        assets={assets}
        isCloudSynced={Boolean(firebaseUser)}
        onConnectCloud={handleConnectCloud}
        onClose={() => setSheet({ kind: 'closed' })}
        onExecuteSwap={handleExecuteSwap}
        onExecuteDeposit={handleExecuteDeposit}
        onExecuteWithdraw={(id, amt) => handleExecuteWithdraw(id, amt)}
        onExecuteTransfer={(id, amt) => handleExecuteTransfer(id, amt)}
      />
    </div>
  );
}
