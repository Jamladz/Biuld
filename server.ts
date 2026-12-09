import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { createServer as createViteServer } from 'vite';
import {
  ChartTimeframe,
  isVerifiedSupportedTonContract,
} from './src/constants/marketTokens';
import {
  getMarketSnapshot,
  getTokenMarketChart,
} from './src/server/marketService';
import {
  AdminLedgerSnapshot,
  ClaimReferralInput,
  createAdminWithdrawalRecord,
  getAdminOverviewSnapshot,
  getReferralsForReferrer,
  hydrateAdminLedgerFromDisk,
  processReferralClaim,
  resolveTelegramAvatarBinary,
  updateAdminWithdrawalStatus,
  upsertAdminUserDirectoryRecord,
  VerifyChannelJoinInput,
  verifyTelegramChannelJoin,
} from './src/server/referralService';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const LEDGER_DATA_DIR = path.join(__dirname, '.data');
const LEDGER_FILE_PATH = path.join(LEDGER_DATA_DIR, 'admin-ledger.json');

function initPersistentAdminLedger() {
  let initialSnapshot: Partial<AdminLedgerSnapshot> = {};
  try {
    if (fs.existsSync(LEDGER_FILE_PATH)) {
      const raw = fs.readFileSync(LEDGER_FILE_PATH, 'utf-8');
      initialSnapshot = JSON.parse(raw) as Partial<AdminLedgerSnapshot>;
    }
  } catch {
    initialSnapshot = {};
  }

  hydrateAdminLedgerFromDisk(initialSnapshot, (nextSnapshot) => {
    try {
      if (!fs.existsSync(LEDGER_DATA_DIR)) {
        fs.mkdirSync(LEDGER_DATA_DIR, { recursive: true });
      }
      fs.writeFileSync(
        LEDGER_FILE_PATH,
        JSON.stringify(nextSnapshot, null, 2),
        'utf-8'
      );
    } catch {
      // Non-fatal if read-only filesystem
    }
  });
}

async function startServer() {
  initPersistentAdminLedger();
  const app = express();
  const PORT = 3000;

  app.disable('x-powered-by');
  app.use(express.json());

  // GET /api/tonconnect-manifest.json — Dynamic TON Connect manifest matching current deployment origin
  app.get(
    ['/api/tonconnect-manifest.json', '/tonconnect-manifest.json'],
    (req, res) => {
      const host = req.headers.host || 't.me/BUILDWALLET_APP';
      res.setHeader('Access-Control-Allow-Origin', '*');
      res.setHeader('Access-Control-Allow-Methods', 'GET, OPTIONS');
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.status(200).json({
        url: `https://${host}`,
        name: 'BUILD Wallet',
        iconUrl: 'https://i.ibb.co/sJcj1cHH/IMG-20261201-215544-224.jpg',
      });
    }
  );

  // GET /api/telegram/avatar — Resolve Telegram user profile photo via Bot API or public username userpic
  app.get('/api/telegram/avatar', async (req, res) => {
    const userId =
      typeof req.query.userId === 'string' ? req.query.userId.trim() : '';
    const username =
      typeof req.query.username === 'string' ? req.query.username.trim() : '';
    const resolved = await resolveTelegramAvatarBinary({ userId, username });
    res.setHeader('Access-Control-Allow-Origin', '*');
    if (!resolved) {
      res.setHeader('Cache-Control', 'public, max-age=300');
      res.status(404).send('Avatar not found');
      return;
    }
    res.setHeader('Content-Type', resolved.contentType);
    res.setHeader('Cache-Control', 'public, max-age=1800');
    res.status(200).send(Buffer.from(resolved.buffer));
  });

  // GET /api/referrals — Fetch referred Telegram users for a given referrer Telegram ID
  app.get('/api/referrals', async (req, res) => {
    const referrerId =
      typeof req.query.referrerId === 'string'
        ? req.query.referrerId.trim()
        : '';
    const result = await getReferralsForReferrer(referrerId);
    res.setHeader('Cache-Control', 'no-store');
    res.status(result.ok ? 200 : 400).json(result);
  });

  // POST /api/referrals/claim — Process a referral claim (+20 BUILD welcome bonus for referred user, +10 BUILD for referrer)
  app.post('/api/referrals/claim', async (req, res) => {
    const body = (req.body ?? {}) as Partial<ClaimReferralInput>;
    const result = await processReferralClaim({
      referrerTelegramId: String(body.referrerTelegramId ?? ''),
      referredTelegramId: String(body.referredTelegramId ?? ''),
      referredFirstName: String(body.referredFirstName ?? 'Telegram User'),
      referredLastName: body.referredLastName
        ? String(body.referredLastName)
        : undefined,
      referredUsername: body.referredUsername
        ? String(body.referredUsername)
        : undefined,
      referredInitials: body.referredInitials
        ? String(body.referredInitials)
        : undefined,
    });
    res.setHeader('Cache-Control', 'no-store');
    res.status(result.ok ? 200 : 400).json(result);
  });

  // POST /api/airdrop/verify-channel — Verify Telegram channel membership for +20 BUILD airdrop reward
  app.post('/api/airdrop/verify-channel', async (req, res) => {
    const body = (req.body ?? {}) as Partial<VerifyChannelJoinInput>;
    const result = await verifyTelegramChannelJoin({
      telegramId: String(body.telegramId ?? ''),
      visitedAtMs: Number(body.visitedAtMs ?? 0),
      channelUsername: body.channelUsername
        ? String(body.channelUsername)
        : undefined,
    });
    res.setHeader('Cache-Control', 'no-store');
    res.status(result.ok ? 200 : 400).json(result);
  });

  // GET /api/admin/overview — Fetch all registered Telegram users and TON withdrawal requests
  app.get('/api/admin/overview', async (_req, res) => {
    const snapshot = await getAdminOverviewSnapshot();
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json(snapshot);
  });

  // POST /api/admin/user-sync — Synchronize a Telegram user's directory profile, token balances & referral count
  app.post('/api/admin/user-sync', (req, res) => {
    const record = upsertAdminUserDirectoryRecord(req.body ?? {});
    res.setHeader('Cache-Control', 'no-store');
    if (!record) {
      res.status(200).json({ ok: true, skipped: true });
      return;
    }
    res.status(200).json({ ok: true, user: record });
  });

  // POST /api/admin/withdrawals — Record a new TON network withdrawal request
  app.post('/api/admin/withdrawals', (req, res) => {
    const record = createAdminWithdrawalRecord(req.body ?? {});
    res.setHeader('Cache-Control', 'no-store');
    if (!record) {
      res
        .status(400)
        .json({ ok: false, error: 'Invalid withdrawal request payload.' });
      return;
    }
    res.status(200).json({ ok: true, withdrawal: record });
  });

  // POST /api/admin/withdrawals/status — Approve or reject a TON withdrawal request
  app.post('/api/admin/withdrawals/status', (req, res) => {
    const body = (req.body ?? {}) as { id?: string; status?: string };
    const updated = updateAdminWithdrawalStatus(
      String(body.id ?? ''),
      body.status === 'rejected' ? 'rejected' : 'approved'
    );
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({ ok: Boolean(updated), withdrawal: updated });
  });

  // GET /api/market — Live TON cryptocurrency market data (cached 12s, DEX Screener -> GeckoTerminal fallback)
  app.get('/api/market', async (req, res) => {
    try {
      const address =
        typeof req.query.address === 'string' ? req.query.address.trim() : '';

      if (address && !isVerifiedSupportedTonContract(address)) {
        res.status(400).json({
          ok: false,
          error:
            'Invalid or unsupported TON Jetton contract address. Only verified GRAM, DOGS, NOT, BUILD, and USDT contracts are permitted.',
        });
        return;
      }

      const snapshot = await getMarketSnapshot(false);
      const filtered = address
        ? {
            ...snapshot,
            tokens: snapshot.tokens.filter(
              (t) => t.contractAddress === address
            ),
          }
        : snapshot;

      res.setHeader('Cache-Control', 'public, max-age=12, s-maxage=12');
      res.status(200).json(filtered);
    } catch (err) {
      res.status(500).json({
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Failed to fetch live TON market data.',
      });
    }
  });

  // GET /api/market/chart — Real historical OHLCV candles from verified TON DEX pools
  app.get('/api/market/chart', async (req, res) => {
    try {
      const address =
        typeof req.query.address === 'string' ? req.query.address.trim() : '';
      const rawTf =
        typeof req.query.timeframe === 'string'
          ? req.query.timeframe.toUpperCase()
          : '24H';
      const timeframe: ChartTimeframe =
        rawTf === '1H' || rawTf === '24H' || rawTf === '7D' ? rawTf : '24H';

      if (!isVerifiedSupportedTonContract(address)) {
        res.status(400).json({
          ok: false,
          error: 'Invalid or unsupported TON token contract address.',
        });
        return;
      }

      const chart = await getTokenMarketChart(address, timeframe);
      res.setHeader('Cache-Control', 'public, max-age=30, s-maxage=30');
      res.status(200).json(chart);
    } catch (err) {
      res.status(500).json({
        ok: false,
        error:
          err instanceof Error
            ? err.message
            : 'Failed to fetch historical chart data.',
      });
    }
  });

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`BUILD Wallet server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
