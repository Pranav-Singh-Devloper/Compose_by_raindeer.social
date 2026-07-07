import { test, expect } from '@playwright/test';
import fs from 'fs';
import path from 'path';

test.describe('CSP and Security Headers', () => {
  test('should serve strict CSP headers and make zero third-party requests on app routes', async ({ browser }) => {
    // 1. Verify headers without following redirects using APIRequestContext
    const context = await browser.newContext();
    const requestContext = context.request;
    const response = await requestContext.get('/app', { maxRedirects: 0 });
    
    const headers = response.headers();
    const csp = headers['content-security-policy'];
    expect(csp).toBeDefined();
    
    // Strict default-src 'self' and no analytics under /app/**
    expect(csp).toContain("default-src 'self'");
    expect(csp).not.toContain("https://plausible.io");

    // Standard security headers
    expect(headers['x-frame-options']).toBe('DENY');
    expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
    expect(headers['permissions-policy']).toBe('camera=(), microphone=(), geolocation=()');

    // 2. Enable HAR recording and follow redirects to ensure page load is clean
    const harPath = path.join(__dirname, '../../test-results/csp-trace.har');
    const pageContext = await browser.newContext({
      recordHar: { path: harPath },
    });
    const page = await pageContext.newPage();
    await page.goto('/app'); // Will follow redirects to login page

    await pageContext.close();

    // 3. Parse the generated HAR file to verify no third-party network requests occurred
    expect(fs.existsSync(harPath)).toBe(true);
    const harContent = JSON.parse(fs.readFileSync(harPath, 'utf8'));
    const entries = harContent.log.entries || [];

    const allowedHosts = ['localhost:', '127.0.0.1:', 'localhost', '127.0.0.1'];
    
    for (const entry of entries) {
      const reqUrl = entry.request.url;
      if (reqUrl.startsWith('data:')) continue;
      
      const parsedUrl = new URL(reqUrl);
      const isAllowed = allowedHosts.some(host => parsedUrl.host.startsWith(host));
      
      if (!isAllowed) {
        throw new Error(`Forbidden third-party request detected: ${reqUrl}`);
      }
    }
  });

  test('should allow Plausible analytics on marketing pages only', async ({ browser }) => {
    const context = await browser.newContext();
    const requestContext = context.request;
    const response = await requestContext.get('/', { maxRedirects: 0 });
    
    const headers = response.headers();
    const csp = headers['content-security-policy'];
    expect(csp).toBeDefined();
    expect(csp).toContain('https://plausible.io');
  });
});
