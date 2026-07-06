import './loadEnv';
import { db } from '../lib/db/client';
import { auditLog } from '../lib/db/schema';
import { eq, and, gt } from 'drizzle-orm';

async function main() {
  const logs = await db.select().from(auditLog).limit(10);
  console.log('ALL LOGS:', logs);

  const query = db
    .select()
    .from(auditLog)
    .where(
      and(
        eq(auditLog.action, 'mail_sent_reauth_nudge'),
        gt(auditLog.createdAt, new Date(Date.now() - 7 * 24 * 60 * 60 * 1000))
      )
    );
  
  console.log('SQL:', query.toSQL());
  const results = await query;
  console.log('QUERY RESULTS:', results);
}

main().catch(console.error);
