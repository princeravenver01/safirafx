/**
 * Live USD -> PHP Exchange Rate Service with 5-Minute Rate Lock
 */
const LOCK_MS = 5 * 60 * 1000; // 5 minutes

let cached = {
  rate: 58.0,
  fetchedAt: 0,
  expiresAt: 0,
  source: 'fallback',
};

async function getLiveUsdPhpRate() {
  const now = Date.now();
  if (cached.fetchedAt > 0 && now < cached.expiresAt) {
    return {
      ...cached,
      secondsRemaining: Math.max(0, Math.ceil((cached.expiresAt - now) / 1000)),
    };
  }

  try {
    const res = await fetch('https://open.er-api.com/v6/latest/USD', {
      signal: AbortSignal.timeout(5000),
    });
    if (res.ok) {
      const data = await res.json();
      const livePhp = Number(data?.rates?.PHP);
      if (livePhp && livePhp > 20 && livePhp < 200) {
        cached = {
          rate: Number(livePhp.toFixed(4)),
          fetchedAt: now,
          expiresAt: now + LOCK_MS,
          source: 'live-api',
        };
        return { ...cached, secondsRemaining: Math.ceil(LOCK_MS / 1000) };
      }
    }
  } catch {
    // fallback to last known rate
  }

  cached = {
    rate: cached.rate || 58.0,
    fetchedAt: now,
    expiresAt: now + LOCK_MS,
    source: 'fallback',
  };
  return { ...cached, secondsRemaining: Math.ceil(LOCK_MS / 1000) };
}

module.exports = { getLiveUsdPhpRate };
