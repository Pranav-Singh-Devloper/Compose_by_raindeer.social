import nodemailer from 'nodemailer';
import { db } from '@/lib/db/client';
import { auditLog } from '@/lib/db/schema';
import { renderPostFailed } from './templates/postFailed';
import { renderReauthNudge } from './templates/reauthNudge';

export interface SendMailOptions {
  userId: string;
  to: string;
  template: 'post-failed' | 'reauth-nudge';
  data: {
    postBody?: string;
    reason?: string;
    postId?: string;
    daysRemaining?: number;
    atRiskCount?: number;
  };
}

/**
 * Transports emails over SMTP (Amazon SES) using Nodemailer.
 * Encapsulated entirely in this module. SMTP errors log to auditLog and never throw.
 */
export async function sendMail({ userId, to, template, data }: SendMailOptions): Promise<void> {
  const host = process.env.SMTP_HOST;
  const port = parseInt(process.env.SMTP_PORT || '587', 10);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;
  const from = process.env.MAIL_FROM || 'notify@mail.raindeer.social';

  try {
    if (!host || !user || !pass) {
      console.warn('SMTP configuration is missing. Skipping mail dispatch.');
      await db.insert(auditLog).values({
        userId,
        action: 'mail_failed',
        meta: { to, template, reason: 'SMTP configuration is missing' }
      });
      return;
    }

    const transporter = nodemailer.createTransport({
      host,
      port,
      secure: port === 465,
      auth: {
        user,
        pass,
      },
    });

    let subject = '';
    let text = '';
    let html = '';

    if (template === 'post-failed') {
      const rendered = renderPostFailed(data as { postBody: string; reason: string; postId: string });
      subject = rendered.subject;
      text = rendered.text;
      html = rendered.html;
    } else if (template === 'reauth-nudge') {
      const rendered = renderReauthNudge(data as { daysRemaining: number; atRiskCount: number });
      subject = rendered.subject;
      text = rendered.text;
      html = rendered.html;
    } else {
      throw new Error(`Unknown email template: ${template}`);
    }

    const info = await transporter.sendMail({
      from,
      to,
      subject,
      text,
      html,
    });

    await db.insert(auditLog).values({
      userId,
      action: 'mail_sent',
      meta: { to, template, messageId: info.messageId }
    });
  } catch (err: unknown) {
    console.error('SMTP Mailer Error:', err);
    const msg = err instanceof Error ? err.message : String(err);
    try {
      await db.insert(auditLog).values({
        userId,
        action: 'mail_failed',
        meta: { to, template, reason: msg }
      });
    } catch (auditErr) {
      console.error('Failed to log mail failure to auditLog:', auditErr);
    }
  }
}
