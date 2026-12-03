import express from 'express';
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

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.disable('x-powered-by');
  app.use(express.json());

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
