import { chromium, type Response } from '@playwright/test';
import zlib from 'zlib';

async function main() {
  const browser = await chromium.launch();
  const context = await browser.newContext();
  const page = await context.newPage();

  let totalJsSizeUncompressed = 0;
  let totalJsSizeCompressed = 0;
  const jsRequests: Array<{ url: string; sizeKb: number; encodedSizeKb: number }> = [];

  page.on('response', async (response: Response) => {
    const url = response.url();
    const contentType = response.headers()['content-type'] || '';
    
    if (url.endsWith('.js') || contentType.includes('javascript')) {
      try {
        const body = await response.body();
        const bodySize = body.length;

        // Determine gzipped transfer size
        let encodedSize = bodySize;
        const contentLength = response.headers()['content-length'];
        const contentEncoding = response.headers()['content-encoding'] || '';

        if (contentEncoding.includes('gzip') && contentLength) {
          encodedSize = parseInt(contentLength, 10);
        } else {
          // If no gzip header (e.g. locally running dev server), estimate gzipped size by compressing it
          encodedSize = zlib.gzipSync(body).length;
        }

        totalJsSizeUncompressed += bodySize;
        totalJsSizeCompressed += encodedSize;

        jsRequests.push({
          url: url.split('/').pop() || url,
          sizeKb: bodySize / 1024,
          encodedSizeKb: encodedSize / 1024,
        });
      } catch (err) {
        console.error('Error fetching size for URL:', url, err);
      }
    }
  });

  console.log('Navigating to http://localhost:3009/ ...');
  await page.goto('http://localhost:3009/', { waitUntil: 'load' });
  await page.waitForTimeout(2000); // Wait 2s for all JS chunks to load and evaluate

  console.log('\n--- JS Bundle Analysis for Marketing Route (/) ---');
  console.log('Individual JS Chunk Transfer Sizes:');
  jsRequests.forEach((req) => {
    console.log(` - ${req.url}: ${req.encodedSizeKb.toFixed(2)} KB (gzipped/encoded) [Uncompressed: ${req.sizeKb.toFixed(2)} KB]`);
  });

  console.log('\n-----------------------------------------------');
  console.log(`TOTAL First-Load JS (Uncompressed): ${(totalJsSizeUncompressed / 1024).toFixed(2)} KB`);
  console.log(`TOTAL First-Load JS (Gzipped/Encoded): ${(totalJsSizeCompressed / 1024).toFixed(2)} KB`);
  console.log('-----------------------------------------------');

  await browser.close();
}

main().catch((err) => {
  console.error('Failed to analyze bundles:', err);
  process.exit(1);
});
