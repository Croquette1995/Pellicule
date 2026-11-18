import { DurableObject } from 'cloudflare:workers';

export interface Env {
  TMDB_READ_ACCESS_TOKEN: string;
  ALLOWED_ORIGINS: string;
  REQUIRE_ORIGIN?: string;
  IP_GUARD: DurableObjectNamespace;
  TMDB_GLOBAL_LIMITER: RateLimit;
}

interface IpStateRow {
  burst_count: number;
  burst_reset_at: number;
  sustained_count: number;
  sustained_reset_at: number;
  strikes: number;
  strike_reset_at: number;
  banned_until: number;
}

interface GuardDecision {
  allowed: boolean;
  status: number;
  banned: boolean;
  strikes: number;
  retryAfterSec: number;
  reason?: string;
}

const TMDB_ORIGIN = 'https://api.themoviedb.org';

const BURST_WINDOW_MS = 10_000;
const BURST_LIMIT = 45;
const SUSTAINED_WINDOW_MS = 60_000;
const SUSTAINED_LIMIT = 180;
const STRIKE_MEMORY_MS = 3_600_000; // 1 heure
const BAN_DURATIONS_MS = [60_000, 15 * 60_000, 24 * 60 * 60_000] as const;

const ALLOWED_TMDB_PATH_PATTERNS: readonly RegExp[] = [
  /^\/3\/movie\/popular$/,
  /^\/3\/movie\/now_playing$/,
  /^\/3\/movie\/\d+(?:\/(?:recommendations|credits|videos|watch\/providers))?$/,
  /^\/3\/tv\/popular$/,
  /^\/3\/tv\/\d+(?:\/(?:credits|videos|recommendations|watch\/providers|season\/\d+))?$/,
  /^\/3\/search\/(?:movie|tv|person)$/,
  /^\/3\/person\/\d+(?:\/(?:movie_credits|tv_credits))?$/,
  /^\/3\/genre\/(?:movie|tv)\/list$/,
];

/**
 * Durable Object SQLite par adresse IP : applique un rate limiting à deux paliers
 * (rafale 10s + soutenu 60s) et un bannissement progressif (1 min -> 15 min -> 24 h).
 */
export class IpGuard extends DurableObject<Env> {
  private schemaReady = false;

  private ensureSchema(): void {
    if (this.schemaReady) {
      return;
    }
    this.ctx.storage.sql.exec(`
      CREATE TABLE IF NOT EXISTS ip_state (
        id INTEGER PRIMARY KEY CHECK (id = 1),
        burst_count INTEGER NOT NULL,
        burst_reset_at INTEGER NOT NULL,
        sustained_count INTEGER NOT NULL,
        sustained_reset_at INTEGER NOT NULL,
        strikes INTEGER NOT NULL,
        strike_reset_at INTEGER NOT NULL,
        banned_until INTEGER NOT NULL
      );
    `);
    this.schemaReady = true;
  }

  async fetch(request: Request): Promise<Response> {
    if (request.method !== 'POST') {
      return new Response('Method Not Allowed', { status: 405 });
    }

    this.ensureSchema();
    const now = Date.now();
    const rows = this.ctx.storage.sql
      .exec<IpStateRow>('SELECT * FROM ip_state WHERE id = 1')
      .toArray();
    const current = rows[0];

    if (current && now < current.banned_until) {
      const retryAfterSec = Math.max(1, Math.ceil((current.banned_until - now) / 1000));
      return Response.json({
        allowed: false,
        status: current.strikes > 1 ? 403 : 429,
        banned: current.strikes > 1,
        strikes: current.strikes,
        retryAfterSec,
        reason: current.strikes > 1 ? 'IP temporarily banned' : 'Rate limit cooldown active',
      } satisfies GuardDecision);
    }

    let burstCount = current && now < current.burst_reset_at ? current.burst_count + 1 : 1;
    let burstResetAt =
      current && now < current.burst_reset_at ? current.burst_reset_at : now + BURST_WINDOW_MS;

    let sustainedCount =
      current && now < current.sustained_reset_at ? current.sustained_count + 1 : 1;
    let sustainedResetAt =
      current && now < current.sustained_reset_at
        ? current.sustained_reset_at
        : now + SUSTAINED_WINDOW_MS;

    let strikes = current && now < current.strike_reset_at ? current.strikes : 0;
    let strikeResetAt =
      current && now < current.strike_reset_at ? current.strike_reset_at : now + STRIKE_MEMORY_MS;
    let bannedUntil = 0;

    if (burstCount > BURST_LIMIT || sustainedCount > SUSTAINED_LIMIT) {
      strikes += 1;
      strikeResetAt = now + STRIKE_MEMORY_MS;
      const banMs = BAN_DURATIONS_MS[Math.min(strikes - 1, BAN_DURATIONS_MS.length - 1)];
      bannedUntil = now + banMs;
      burstCount = 0;
      burstResetAt = now + BURST_WINDOW_MS;
      sustainedCount = 0;
      sustainedResetAt = now + SUSTAINED_WINDOW_MS;

      this.upsertState({
        burst_count: burstCount,
        burst_reset_at: burstResetAt,
        sustained_count: sustainedCount,
        sustained_reset_at: sustainedResetAt,
        strikes,
        strike_reset_at: strikeResetAt,
        banned_until: bannedUntil,
      });

      const retryAfterSec = Math.ceil(banMs / 1000);
      return Response.json({
        allowed: false,
        status: strikes > 1 ? 403 : 429,
        banned: strikes > 1,
        strikes,
        retryAfterSec,
        reason: strikes > 1 ? 'Abuse detected: IP banned' : 'Rate limit exceeded',
      } satisfies GuardDecision);
    }

    this.upsertState({
      burst_count: burstCount,
      burst_reset_at: burstResetAt,
      sustained_count: sustainedCount,
      sustained_reset_at: sustainedResetAt,
      strikes,
      strike_reset_at: strikeResetAt,
      banned_until: 0,
    });

    return Response.json({
      allowed: true,
      status: 200,
      banned: false,
      strikes,
      retryAfterSec: 0,
    } satisfies GuardDecision);
  }

  private upsertState(state: IpStateRow): void {
    this.ctx.storage.sql.exec(
      `INSERT INTO ip_state (
        id, burst_count, burst_reset_at, sustained_count, sustained_reset_at,
        strikes, strike_reset_at, banned_until
      ) VALUES (1, ?, ?, ?, ?, ?, ?, ?)
      ON CONFLICT(id) DO UPDATE SET
        burst_count = excluded.burst_count,
        burst_reset_at = excluded.burst_reset_at,
        sustained_count = excluded.sustained_count,
        sustained_reset_at = excluded.sustained_reset_at,
        strikes = excluded.strikes,
        strike_reset_at = excluded.strike_reset_at,
        banned_until = excluded.banned_until;`,
      state.burst_count,
      state.burst_reset_at,
      state.sustained_count,
      state.sustained_reset_at,
      state.strikes,
      state.strike_reset_at,
      state.banned_until
    );
  }
}

export default {
  async fetch(request: Request, env: Env, ctx: ExecutionContext): Promise<Response> {
    const url = new URL(request.url);
    const origin = request.headers.get('Origin');
    const allowedOrigins = parseAllowedOrigins(env.ALLOWED_ORIGINS);
    const originAllowed = origin ? allowedOrigins.has(origin) : false;

    if (request.method === 'OPTIONS') {
      if (!origin || !originAllowed) {
        return new Response('Forbidden origin', { status: 403 });
      }
      return new Response(null, {
        status: 204,
        headers: buildCorsHeaders(origin),
      });
    }

    if (request.method !== 'GET') {
      return jsonError('Method Not Allowed', 405, originAllowed ? origin : null);
    }

    if (url.pathname === '/health') {
      return Response.json(
        { status: 'ok', service: 'pellicule-tmdb-proxy' },
        { status: 200, headers: originAllowed && origin ? buildCorsHeaders(origin) : {} }
      );
    }

    const requireOrigin = (env.REQUIRE_ORIGIN ?? 'true').toLowerCase() !== 'false';
    if (origin && !originAllowed) {
      return jsonError('Origin not allowed', 403, null);
    }
    if (!origin && requireOrigin) {
      return jsonError('Missing Origin header', 403, null);
    }

    if (!isAllowedTmdbPath(url.pathname)) {
      return jsonError('TMDB endpoint not allowed', 403, originAllowed ? origin : null);
    }

    const token = sanitizeToken(env.TMDB_READ_ACCESS_TOKEN);
    if (!token) {
      return jsonError('Proxy misconfigured: missing TMDB token', 500, originAllowed ? origin : null);
    }

    const globalLimit = await env.TMDB_GLOBAL_LIMITER.limit({ key: 'global' });
    if (!globalLimit.success) {
      return jsonError(
        'Global rate limit exceeded',
        429,
        originAllowed ? origin : null,
        { 'Retry-After': '60' }
      );
    }

    const clientIp = request.headers.get('CF-Connecting-IP') ?? 'unknown';
    const guardStub = env.IP_GUARD.get(env.IP_GUARD.idFromName(clientIp));
    const guardResponse = await guardStub.fetch('https://ip-guard.internal/check', {
      method: 'POST',
    });
    const decision = (await guardResponse.json()) as GuardDecision;

    if (!decision.allowed) {
      return jsonError(
        decision.reason ?? 'Too many requests',
        decision.status,
        originAllowed ? origin : null,
        { 'Retry-After': String(decision.retryAfterSec) }
      );
    }

    const upstreamUrl = new URL(`${TMDB_ORIGIN}${url.pathname}`);
    for (const [key, value] of url.searchParams.entries()) {
      if (key.toLowerCase() === 'api_key') {
        continue;
      }
      upstreamUrl.searchParams.append(key, value);
    }

    const ttlSeconds = resolveCacheTtl(url.pathname);
    const cache = caches.default;
    const cacheKey = new Request(upstreamUrl.toString(), { method: 'GET' });
    const cached = await cache.match(cacheKey);
    if (cached) {
      return withCorsAndCacheHeaders(cached, originAllowed ? origin : null, ttlSeconds, 'HIT');
    }

    const upstreamResponse = await fetch(upstreamUrl.toString(), {
      method: 'GET',
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: 'application/json',
        'User-Agent': 'Pellicule-TMDB-Proxy/1.0',
      },
    });

    if (upstreamResponse.ok) {
      const responseToCache = new Response(upstreamResponse.body, {
        status: upstreamResponse.status,
        statusText: upstreamResponse.statusText,
        headers: {
          'Content-Type': upstreamResponse.headers.get('Content-Type') ?? 'application/json;charset=utf-8',
          'Cache-Control': `public, max-age=${ttlSeconds}`,
        },
      });
      ctx.waitUntil(cache.put(cacheKey, responseToCache.clone()));
      return withCorsAndCacheHeaders(responseToCache, originAllowed ? origin : null, ttlSeconds, 'MISS');
    }

    return withCorsAndCacheHeaders(upstreamResponse, originAllowed ? origin : null, 0, 'BYPASS');
  },
} satisfies ExportedHandler<Env>;

function sanitizeToken(raw: string | undefined): string {
  return (raw ?? '')
    .trim()
    .replace(/^['"]|['"]$/g, '')
    .replace(/^Bearer\s+/i, '')
    .trim();
}

function parseAllowedOrigins(raw: string | undefined): Set<string> {
  return new Set(
    (raw ?? '')
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean)
  );
}

function isAllowedTmdbPath(pathname: string): boolean {
  return ALLOWED_TMDB_PATH_PATTERNS.some((pattern) => pattern.test(pathname));
}

function resolveCacheTtl(pathname: string): number {
  if (pathname.startsWith('/3/genre/')) {
    return 86_400; // 24 h
  }
  if (pathname.startsWith('/3/search/')) {
    return 300; // 5 min
  }
  if (pathname === '/3/movie/popular' || pathname === '/3/movie/now_playing' || pathname === '/3/tv/popular') {
    return 1_800; // 30 min
  }
  return 3_600; // 1 h pour détails, crédits, vidéos, recommandations
}

function buildCorsHeaders(origin: string): Record<string, string> {
  return {
    'Access-Control-Allow-Origin': origin,
    'Access-Control-Allow-Methods': 'GET, OPTIONS',
    'Access-Control-Allow-Headers': 'accept, content-type',
    'Access-Control-Max-Age': '86400',
    Vary: 'Origin',
  };
}

function withCorsAndCacheHeaders(
  response: Response,
  origin: string | null,
  ttlSeconds: number,
  cacheStatus: 'HIT' | 'MISS' | 'BYPASS'
): Response {
  const headers = new Headers(response.headers);
  if (origin) {
    for (const [k, v] of Object.entries(buildCorsHeaders(origin))) {
      headers.set(k, v);
    }
  }
  if (ttlSeconds > 0) {
    headers.set('Cache-Control', `public, max-age=${ttlSeconds}`);
  } else {
    headers.set('Cache-Control', 'no-store');
  }
  headers.set('X-Cache', cacheStatus);

  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

function jsonError(
  message: string,
  status: number,
  origin: string | null,
  extraHeaders?: Record<string, string>
): Response {
  const headers: Record<string, string> = {
    'Content-Type': 'application/json;charset=utf-8',
    'Cache-Control': 'no-store',
    ...(origin ? buildCorsHeaders(origin) : {}),
    ...(extraHeaders ?? {}),
  };
  return new Response(JSON.stringify({ error: message }), { status, headers });
}
