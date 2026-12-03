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
