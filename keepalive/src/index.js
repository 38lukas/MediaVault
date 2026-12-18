// Pings the backend health URL. A sleeping backend can need a while to wake up,
// so a failed or slow first attempt is retried once before the run counts as failed.
const ATTEMPTS = 2;
const TIMEOUT_MS = 30_000;

async function ping(url) {
  let lastError = "";
  for (let attempt = 1; attempt <= ATTEMPTS; attempt++) {
    const started = Date.now();
    try {
      const response = await fetch(url, { signal: AbortSignal.timeout(TIMEOUT_MS) });
      if (response.ok) {
        return { ok: true, attempt, ms: Date.now() - started };
      }
      lastError = `HTTP ${response.status}`;
    } catch (error) {
      lastError = String(error);
    }
    console.warn(`Attempt ${attempt} failed: ${lastError}`);
  }
  return { ok: false, error: lastError };
}

export default {
  // Runs on the cron schedule from wrangler.toml.
  async scheduled(event, env) {
    const result = await ping(env.HEALTH_URL);
    console.log(JSON.stringify(result));
    if (!result.ok) {
      throw new Error(`Backend not reachable: ${result.error}`);
    }
  },

  // Open the worker URL in a browser to run one ping by hand and see the result.
  async fetch(request, env) {
    const result = await ping(env.HEALTH_URL);
    return Response.json(result, { status: result.ok ? 200 : 502 });
  },
};
