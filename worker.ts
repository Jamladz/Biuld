import { handleMarketWorkerRequest } from './src/server/marketService';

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
      const apiResponse = await handleMarketWorkerRequest(request);
      if (apiResponse) {
        return apiResponse;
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
