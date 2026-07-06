export function renderReauthNudge(data: {
  daysRemaining: number;
  atRiskCount: number;
}) {
  const appUrl = process.env.APP_URL || 'http://localhost:3000';
  const reconnectLink = `${appUrl}/app`;

  const subject = 'Action Required: Reconnect your LinkedIn account';
  
  const text = `Your LinkedIn connection is expiring soon in ${data.daysRemaining} days.
You have ${data.atRiskCount} scheduled post(s) at risk of failing to publish.

Please reconnect your LinkedIn account immediately to avoid disruption:
${reconnectLink}`;

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #1e293b; border-radius: 8px; background-color: #070b14; color: #e8edf7;">
      <h2 style="color: #fbbf24;">LinkedIn Connection Expiring</h2>
      <p>Your LinkedIn connection is expiring in <strong>${data.daysRemaining} days</strong>.</p>
      <p>You have <strong style="color: #f87171;">${data.atRiskCount} scheduled post(s)</strong> that will fail to publish if the connection expires.</p>
      <div style="margin: 25px 0;">
        <a href="${reconnectLink}" style="display: inline-block; background: #2563eb; color: #ffffff; padding: 10px 20px; text-decoration: none; border-radius: 6px; font-weight: bold;">Reconnect LinkedIn</a>
      </div>
      <p style="font-size: 12px; color: #93a5c4;">Compose — by raindeer.social</p>
    </div>
  `;

  return { subject, text, html };
}
