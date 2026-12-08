import { NextRequest, NextResponse } from 'next/server';
import { createClient } from 'redis';
import { gzipSync } from 'zlib';
import { fetchUSCCBFeed, type ParsedReadings } from '@/lib/usccb-readings';

/**
 * Cron Job: Prefetch Daily Readings
 * Runs after USCCB publishes the day's readings (04:30 US Eastern) and stores
 * every day in the English and Spanish feeds.
 *
 * This ensures:
 * - USCCB servers receive exactly 2 requests per day (EN + ES feeds)
 * - All users get instant cache hits throughout the day
 */

const CACHE_TTL_SECONDS = 60 * 60 * 24 * 30; // 30 days
const CACHE_VERSION = 'v5';

interface CachedReadings extends ParsedReadings {
  cachedAt: number;
  language: string;
}

export const runtime = 'nodejs';

// Lazy Redis client
let redisClient: ReturnType<typeof createClient> | null = null;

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

function compressPayload(payload: CachedReadings): string {
  try {
    return gzipSync(JSON.stringify(payload)).toString('base64');
  } catch (err) {
    console.error('Failed to compress payload; storing uncompressed', err);
    return JSON.stringify(payload);
  }
}

export async function GET(request: NextRequest) {
  // Verify cron secret to prevent unauthorized access
  const authHeader = request.headers.get('authorization');
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const results: { date?: string; lang: string; status: string }[] = [];

  try {
    const redis = await getRedis();

    for (const lang of ['en', 'es'] as const) {
      try {
        const byDate = await fetchUSCCBFeed(lang);
        const cachedAt = Date.now();

        for (const [date, parsed] of byDate) {
          if (redis) {
            await redis.setEx(
              `readings:${CACHE_VERSION}:${lang}:${date}`,
              CACHE_TTL_SECONDS,
              compressPayload({ ...parsed, cachedAt, language: lang })
            );
            results.push({ date, lang, status: 'cached' });
          } else {
            results.push({ date, lang, status: 'cached_in_memory_only' });
          }
        }
      } catch (err) {
        console.error('Prefetch feed exception', { lang, error: err });
        results.push({ lang, status: 'fetch_exception' });
      }
    }

    return NextResponse.json({
      success: true,
      timestamp: new Date().toISOString(),
      results,
    });
  } catch (error) {
    console.error('Cron prefetch error:', error);
    return NextResponse.json(
      { success: false, error: 'Internal error', results },
      { status: 500 }
    );
  }
}
