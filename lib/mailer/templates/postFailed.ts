export function renderPostFailed(data: {
  postBody: string;
  reason: string;
  postId: string;
}) {
  const appUrl = process.env.APP_URL || 'http://localhost:3000';
  const retryLink = `${appUrl}/app/editor?id=${data.postId}`;
  const truncatedBody = data.postBody.length > 100
    ? data.postBody.slice(0, 100) + '...'
    : data.postBody;

  const subject = 'Action Required: Your LinkedIn post failed to publish';
  
  const text = `Your scheduled LinkedIn post failed to publish.

Post Snippet:
"${truncatedBody}"

Failure Reason:
${data.reason}

To fix and retry publishing, click the link below:
${retryLink}`;

  const html = `
    <div style="font-family: sans-serif; max-width: 600px; margin: 0 auto; padding: 20px; border: 1px solid #1e293b; border-radius: 8px; background-color: #070b14; color: #e8edf7;">
      <h2 style="color: #f87171;">Publishing Failed</h2>
      <p>Your scheduled LinkedIn post could not be published.</p>
      <div style="background-color: #0d1524; border: 1px solid rgba(148,171,255,0.1); padding: 15px; border-radius: 6px; margin-bottom: 20px;">
        <strong style="color: #93a5c4; font-size: 12px; text-transform: uppercase;">Post Snippet:</strong>
        <p style="font-style: italic; margin-top: 5px; color: #e8edf7;">"${truncatedBody}"</p>
        <strong style="color: #93a5c4; font-size: 12px; text-transform: uppercase;">Reason:</strong>
        <p style="color: #f87171; font-family: monospace; margin-top: 5px;">${data.reason}</p>
      </div>
      <a href="${retryLink}" style="display: inline-block; background: linear-gradient(135deg, #1e40af 0%, #3b82f6 100%); color: #ffffff; padding: 10px 20px; text-decoration: none; border-radius: 6px; font-weight: bold;">Fix & Retry</a>
      <p style="font-size: 12px; color: #93a5c4; margin-top: 20px;">Compose — by raindeer.social</p>
    </div>
  `;

  return { subject, text, html };
}
