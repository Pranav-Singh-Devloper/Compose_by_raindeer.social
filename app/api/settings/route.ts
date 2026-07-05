import { NextResponse } from 'next/server';
import { auth } from '@/auth';
import { db } from '@/lib/db/client';
import { users } from '@/lib/db/schema';
import { eq } from 'drizzle-orm';
import { isRateLimited } from '@/lib/rateLimit';
import { z } from 'zod';

const tzSchema = z.object({
  tz: z.string().refine((val) => {
    try {
      Intl.DateTimeFormat(undefined, { timeZone: val });
      return true;
    } catch {
      return false;
    }
  }, { message: 'Invalid IANA timezone identifier' }),
});

export async function PUT(req: Request) {
  const session = await auth();
  if (!session?.user?.id) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
  }

  const userId = session.user.id;
  if (await isRateLimited(userId)) {
    return NextResponse.json({ error: 'Too Many Requests' }, { status: 429 });
  }

  try {
    const body = await req.json().catch(() => ({}));
    const parsed = tzSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: 'Bad Request', details: parsed.error.format() }, { status: 400 });
    }

    const { tz } = parsed.data;

    await db
      .update(users)
      .set({ tz })
      .where(eq(users.id, userId));

    return NextResponse.json({ success: true, tz });
  } catch (error) {
    return NextResponse.json({ error: 'Internal Server Error', details: String(error) }, { status: 500 });
  }
}
