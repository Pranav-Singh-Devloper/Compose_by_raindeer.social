import { NextResponse } from 'next/server';
import { db } from '@/lib/db/client';
import { remoteConfig } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { LINKEDIN_DEVICE_CONFIGS, LINKEDIN_PREVIEW_THEMES } from '@/lib/preview/constants';

export async function GET() {
  try {
    const configKey = 'linkedin_preview_config';

    // 1. Attempt to fetch config
    let [record] = await db
      .select()
      .from(remoteConfig)
      .where(eq(remoteConfig.key, configKey))
      .limit(1);

    // 2. Concurrency-safe initialization if missing (upsert/do nothing on conflict)
    if (!record) {
      const defaultConfig = {
        deviceConfigs: LINKEDIN_DEVICE_CONFIGS,
        themes: LINKEDIN_PREVIEW_THEMES,
      };

      try {
        await db
          .insert(remoteConfig)
          .values({
            key: configKey,
            value: defaultConfig,
            updatedAt: new Date(),
          })
          .onConflictDoNothing();
      } catch (err) {
        // Safe check in case another concurrent request successfully wrote it in the interim
        console.error('Concurrent initialization safe warning:', err);
      }

      // Re-query to guarantee we get the correct record
      [record] = await db
        .select()
        .from(remoteConfig)
        .where(eq(remoteConfig.key, configKey))
        .limit(1);
    }

    return NextResponse.json(record ? record.value : {
      deviceConfigs: LINKEDIN_DEVICE_CONFIGS,
      themes: LINKEDIN_PREVIEW_THEMES,
    });
  } catch (error: unknown) {
    console.error('Error fetching remote config:', error);
    // Graceful fallback to default constants if database is unreachable
    return NextResponse.json({
      deviceConfigs: LINKEDIN_DEVICE_CONFIGS,
      themes: LINKEDIN_PREVIEW_THEMES,
    });
  }
}
