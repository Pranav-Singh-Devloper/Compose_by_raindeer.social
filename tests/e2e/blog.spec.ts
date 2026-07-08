import { test, expect } from '@playwright/test';

test.describe('Blog & Research Hub E2E Tests', () => {
  test('should load blog index page with SplitText title', async ({ page }) => {
    await page.goto('/blog');
    await expect(page.locator('h1')).toContainText('Research & Strategy Hub');
    
    // Ensure both launch articles are displayed
    const articles = page.locator('a[href^="/blog/"]');
    await expect(articles).toHaveCount(2);
  });

  test('should load blog post detail page with JSON-LD schema and progress bar', async ({ page }) => {
    await page.goto('/blog/how-linkedin-works-2026');

    // Title validation
    const title = await page.title();
    expect(title).toContain('How LinkedIn Actually Works in 2026');

    // Canonical link validation
    const canonical = page.locator('link[rel="canonical"]');
    await expect(canonical).toHaveAttribute('href', 'https://compose.raindeer.social/blog/how-linkedin-works-2026');

    // OpenGraph title validation
    const ogTitle = page.locator('meta[property="og:title"]');
    await expect(ogTitle).toHaveAttribute('content', 'How LinkedIn Actually Works in 2026 (and What That Means for Your Posts) | Compose');

    // Structured JSON-LD Article validation
    const articleScript = page.locator('script[type="application/ld+json"]').first();
    const articleJson = JSON.parse((await articleScript.textContent()) || '{}');
    expect(articleJson['@type']).toBe('Article');
    expect(articleJson['headline']).toContain('How LinkedIn Actually Works in 2026');
    expect(articleJson['author']['name']).toBe('Pranav Singh');
    expect(articleJson['author']['sameAs']).toBe('https://www.linkedin.com/in/pranav-singh-6126639b/');

    // FAQ schema validation
    const faqScript = page.locator('script[type="application/ld+json"]').nth(1);
    const faqJson = JSON.parse((await faqScript.textContent()) || '{}');
    expect(faqJson['@type']).toBe('FAQPage');
    expect(faqJson['mainEntity'].length).toBe(3);
    expect(faqJson['mainEntity'][0]['name']).toBe('Does posting time actually matter?');

    // Core interactive components validation
    const kpi = page.locator('div:has-text("Organic feed reach reduction year-over-year in 2026")').first();
    await expect(kpi).toBeVisible();
  });

  test('should load llms.txt and robots.txt correctly', async ({ page }) => {
    // Robots.txt
    const robotsRes = await page.goto('/robots.txt');
    expect(robotsRes?.status()).toBe(200);
    const robotsText = await robotsRes?.text();
    expect(robotsText).toContain('Allow: /blog');
    expect(robotsText).toContain('User-agent: GPTBot');

    // LLMs.txt
    const llmsRes = await page.goto('/llms.txt');
    expect(llmsRes?.status()).toBe(200);
    const llmsText = await llmsRes?.text();
    expect(llmsText).toContain('How LinkedIn Actually Works in 2026');
  });

  test('should generate valid sitemap.xml', async ({ page }) => {
    const sitemapRes = await page.goto('/sitemap.xml');
    expect(sitemapRes?.status()).toBe(200);
    const sitemapText = await sitemapRes?.text();
    expect(sitemapText).toContain('https://compose.raindeer.social/blog/how-linkedin-works-2026');
    expect(sitemapText).toContain('https://compose.raindeer.social/blog/why-company-pages-dont-grow-2026');
  });

  test('should generate valid RSS feed', async ({ page }) => {
    const rssRes = await page.goto('/blog/rss.xml');
    expect(rssRes?.status()).toBe(200);
    const rssText = await rssRes?.text();
    expect(rssText).toContain('<rss version="2.0"');
    expect(rssText).toContain('How LinkedIn Actually Works in 2026');
  });
});
