import { handleMarketWorkerRequest } from './src/server/marketService';
import { handleReferralWorkerRequest } from './src/server/referralService';

export interface CloudflareWorkerEnv {
  ASSETS?: {
    fetch: (request: Request) => Promise<Response>;
  };
}

export default {
  async fetch(
    request: Request,
    env: CloudflareWorkerEnv
  ): Promise<Response> {
    try {
      const url = new URL(request.url);
      if (
        url.pathname === '/api/tonconnect-manifest.json' ||
        url.pathname === '/tonconnect-manifest.json'
      ) {
        const originHeader = request.headers.get('origin');
        const appOrigin =
          originHeader && originHeader.startsWith('http')
            ? originHeader
            : url.origin;

        return Response.json(
          {
            url: appOrigin,
            name: 'BUILD Wallet',
            iconUrl: 'https://i.ibb.co/sJcj1cHH/IMG-20261201-215544-224.jpg',
          },
          {
            status: 200,
            headers: {
              'Access-Control-Allow-Origin': '*',
              'Access-Control-Allow-Methods': 'GET, OPTIONS',
              'Cache-Control': 'no-store',
            },
          }
        );
      }

      const marketResponse = await handleMarketWorkerRequest(request);
      if (marketResponse) {
        return marketResponse;
      }

      const referralResponse = await handleReferralWorkerRequest(request);
      if (referralResponse) {
        return referralResponse;
      }

      if (env.ASSETS) {
        return await env.ASSETS.fetch(request);
      }

      return new Response('Not Found', { status: 404 });
    } catch (err) {
      return Response.json(
        {
          ok: false,
          error:
            err instanceof Error
              ? err.message
              : 'Internal Cloudflare Worker Error',
        },
        { status: 500 }
      );
    }
  },
};
