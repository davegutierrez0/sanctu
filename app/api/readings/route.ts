import { NextRequest, NextResponse } from 'next/server';
import { createClient } from 'redis';
import { gzipSync, gunzipSync } from 'zlib';
import { fromLocalISODate, toLocalISODate } from '@/lib/date';
import {
  fetchUSCCBFeed,
  isWithinFeedWindow,
  usccbToday,
  type Reading,
  type ReadingLanguage,
} from '@/lib/usccb-readings';
import { fetchReadingsPreview } from '@/lib/readings-preview';

/**
 * API Route: /api/readings
 * Fetches daily Mass readings from the USCCB RSS feeds with server-side caching
 *
 * Query params:
 * - date: YYYY-MM-DD (defaults to today)
 * - lang: 'en' | 'es' (defaults to 'en')
 *
 * Cache Strategy (USCCB-friendly):
 * - Cache miss for a date in the feed window: fetch the feed once and store every day it holds in Redis
 * - All subsequent requests: served from Redis cache
 * - TTL: 30 days (readings for a date never change)
 * - Dates outside the feed window (future days, or older than 10 days) and not cached return 404
 */

const CACHE_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const CACHE_VERSION = 'v5';
const NON_CACHED_LIMIT_PER_USER = 7;
const NON_CACHED_WINDOW_SECONDS = 60 * 60 * 24; // per-day limit

// Note: Using Node.js runtime (not Edge) because redis client uses TCP
export const runtime = 'nodejs';

// Lazy-initialize Redis client
let redisClient: ReturnType<typeof createClient> | null = null;
const inMemoryMissTracker = new Map<string, { count: number; resetAt: number }>();

function getClientIdentifier(request: NextRequest): string {
  const forwardedFor = request.headers.get('x-forwarded-for');
  if (forwardedFor) {
    const ip = forwardedFor.split(',')[0]?.trim();
    if (ip) return ip;
  }

  const realIp = request.headers.get('x-real-ip');
  if (realIp) return realIp.trim();

  // Next.js exposes request.ip when available (may be undefined in dev)
  if ((request as { ip?: string }).ip) {
    return (request as { ip?: string }).ip as string;
  }

  return 'anonymous';
}

async function trackNonCachedMiss(
  request: NextRequest,
  lang: 'en' | 'es',
  redis: ReturnType<typeof createClient> | null
): Promise<{ count: number }> {
  const clientId = getClientIdentifier(request);
  const windowKey = `readings:misses:${clientId}:${lang}:${toLocalISODate()}`;

  if (redis) {
    const count = await redis.incr(windowKey);
    if (count === 1) {
      await redis.expire(windowKey, NON_CACHED_WINDOW_SECONDS);
    }
    return { count };
  }

  const now = Date.now();
  const existing = inMemoryMissTracker.get(windowKey);

  if (!existing || existing.resetAt <= now) {
    inMemoryMissTracker.set(windowKey, { count: 1, resetAt: now + NON_CACHED_WINDOW_SECONDS * 1000 });
    return { count: 1 };
  }

  const updatedCount = existing.count + 1;
  inMemoryMissTracker.set(windowKey, { count: updatedCount, resetAt: existing.resetAt });
  return { count: updatedCount };
}

async function getRedis() {
  if (!process.env.REDIS_URL) return null;

  if (!redisClient) {
    try {
      redisClient = createClient({ url: process.env.REDIS_URL });
      redisClient.on('error', (err: Error) => console.error('Redis Client Error', err));
      await redisClient.connect();
    } catch (err) {
      console.error('Redis connection failed, continuing without cache:', err);
      redisClient = null;
    }
  }
  return redisClient;
}

interface CachedReadings {
  readings: Reading[];
  liturgicalColor: string;
  season: string;
  cachedAt: number;
  language: string;
}

function compressPayload(payload: CachedReadings): string {
  try {
    return gzipSync(JSON.stringify(payload)).toString('base64');
  } catch (err) {
    console.error('Failed to compress payload; storing uncompressed', err);
    return JSON.stringify(payload);
  }
}

function decompressPayload(serialized: string): CachedReadings {
  try {
    const buffer = Buffer.from(serialized, 'base64');
    const json = gunzipSync(buffer).toString();
    return JSON.parse(json) as CachedReadings;
  } catch {
    // Fallback for legacy uncompressed entries
    return JSON.parse(serialized) as CachedReadings;
  }
}

const ERROR_TEXT: Record<ReadingLanguage, { notPublished: string; noLongerAvailable: string; unavailable: string }> = {
  en: {
    notPublished: 'USCCB has not published the readings for this day yet.',
    noLongerAvailable: 'Readings for this day are no longer available.',
    unavailable: 'Unable to load readings for this day. Please try again later.',
  },
  es: {
    notPublished: 'USCCB aún no ha publicado las lecturas de este día.',
    noLongerAvailable: 'Las lecturas de este día ya no están disponibles.',
    unavailable: 'No se pudieron cargar las lecturas de este día. Inténtalo de nuevo más tarde.',
  },
};

function readingsNotFound(message: string) {
  return NextResponse.json(
    { error: message },
    {
      status: 404,
      headers: {
        'Cache-Control': 'public, s-maxage=300',
        'X-Cache': 'MISS',
      },
    }
  );
}

/** Citations for a day USCCB has not published yet, or 404 when the preview source lacks it. */
async function previewOrNotFound(isoDate: string, lang: ReadingLanguage, message: string) {
  const preview = await fetchReadingsPreview(isoDate, lang);
  if (!preview) return readingsNotFound(message);

  console.log(`[analytics] ${JSON.stringify({ event: 'readings_fetch', cache: 'PREVIEW', date: isoDate, lang })}`);
  return NextResponse.json(
    { ...preview, language: lang, preview: true },
    {
      headers: {
        'Cache-Control': 'public, s-maxage=900',
        'X-Cache': 'PREVIEW',
      },
    }
  );
}

export async function GET(request: NextRequest) {
  const searchParams = request.nextUrl.searchParams;
  const dateParam = searchParams.get('date');
  const lang: ReadingLanguage = searchParams.get('lang') === 'es' ? 'es' : 'en';
  const text = ERROR_TEXT[lang];

  const date = fromLocalISODate(dateParam);
  const isoDate = toLocalISODate(date);
  const cacheKey = `readings:${CACHE_VERSION}:${lang}:${isoDate}`;

  try {
    const redis = await getRedis();

    // 1. Check cache first (if redis available)
    if (redis) {
      const cachedStr = await redis.get(cacheKey);

      if (cachedStr) {
        const cached: CachedReadings = decompressPayload(cachedStr);
        console.log(`[analytics] ${JSON.stringify({ event: 'readings_fetch', cache: 'HIT', date: isoDate, lang })}`);
        return NextResponse.json(cached, {
          headers: {
            'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=172800',
            'X-Cache': 'HIT',
          },
        });
      }
    }

    // 2. The feed only holds today and the nine days before; skip USCCB for other dates.
    const today = usccbToday();
    if (!isWithinFeedWindow(isoDate, today)) {
      return isoDate > today
        ? await previewOrNotFound(isoDate, lang, text.notPublished)
        : readingsNotFound(text.noLongerAvailable);
    }

    // 3. Cache miss - fetch the USCCB feed
    const { count } = await trackNonCachedMiss(request, lang, redis);
    if (count > NON_CACHED_LIMIT_PER_USER) {
      return NextResponse.json(
        {
          error: 'Rate limit reached for uncached readings. Please try a cached day or come back tomorrow.',
        },
        {
          status: 429,
          headers: {
            'Cache-Control': 'no-store',
            'X-Cache': 'RATE_LIMIT',
          },
        }
      );
    }

    const byDate = await fetchUSCCBFeed(lang);
    const cachedAt = Date.now();

    // 4. Store every day in the feed, so neighboring days are cache hits
    if (redis) {
      await Promise.all(
        Array.from(byDate, ([day, parsed]) =>
          redis.setEx(
            `readings:${CACHE_VERSION}:${lang}:${day}`,
            CACHE_TTL_SECONDS,
            compressPayload({ ...parsed, cachedAt, language: lang })
          )
        )
      );
    }

    const parsed = byDate.get(isoDate);
    if (!parsed) {
      // Today's readings appear in the feed at 04:30 US Eastern.
      return await previewOrNotFound(isoDate, lang, text.notPublished);
    }

    const dataToCache: CachedReadings = { ...parsed, cachedAt, language: lang };

    console.log(`[analytics] ${JSON.stringify({ event: 'readings_fetch', cache: 'MISS', date: isoDate, lang, readings: parsed.readings.length })}`);

    return NextResponse.json(dataToCache, {
      headers: {
        'Cache-Control': 'public, s-maxage=86400, stale-while-revalidate=172800',
        'X-Cache': 'MISS',
      },
    });
  } catch (error) {
    console.log(`[analytics] ${JSON.stringify({ event: 'readings_fetch', cache: 'ERROR', date: isoDate, lang, error: String(error) })}`);
    console.error('Error fetching readings:', error);

    return NextResponse.json(
      { error: text.unavailable },
      {
        status: 503,
        headers: {
          'Cache-Control': 'no-store',
          'X-Cache': 'ERROR',
        },
      }
    );
  }
}
