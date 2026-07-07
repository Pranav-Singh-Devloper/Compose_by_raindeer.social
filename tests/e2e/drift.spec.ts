import { test, expect } from '@playwright/test';

// 5 fixture posts as specified: short, exactly-at-fold, long, emoji-heavy, line-break-heavy
const FIXTURES = [
  {
    name: 'short',
    text: 'Short post.',
    expectTruncatedDesktop: false,
    expectTruncatedMobile: false,
  },
  {
    name: 'exactly-at-fold',
    // Desktop threshold is 210 chars. 209 chars here.
    text: 'This is a calibration test post exactly on the edge of the desktop truncation threshold. It has exactly enough characters to fit within the three-line limit without triggering the see more collapse button.',
    expectTruncatedDesktop: false,
    expectTruncatedMobile: true, // Mobile threshold is 140 chars, so this will truncate on mobile
  },
  {
    name: 'long',
    text: 'This is a very long post. '.repeat(15),
    expectTruncatedDesktop: true,
    expectTruncatedMobile: true,
  },
  {
    name: 'emoji-heavy',
    text: '🚀🔥💡👏👇 This post contains lots of emojis to verify if they are handled correctly. 🚀🔥💡👏👇 🚀🔥💡👏👇 🚀🔥💡👏👇 🚀🔥💡👏👇 🚀🔥💡👏👇 🚀🔥💡👏👇 🚀🔥💡👏👇 🚀🔥💡👏👇 🚀🔥💡👏👇 This post contains lots of emojis to verify if they are handled correctly. 🚀🔥💡👏👇 🚀🔥💡👏👇 🚀🔥💡👏👇 🚀🔥💡👏👇 🚀🔥💡👏👇 🚀🔥💡👏👇 🚀🔥💡👏👇 🚀🔥💡👏👇',
    expectTruncatedDesktop: true,
    expectTruncatedMobile: true,
  },
  {
    name: 'line-breaks',
    text: 'Line 1\nLine 2\nLine 3\nLine 4\nLine 5',
    expectTruncatedDesktop: true, // Desktop maxLinesLimit = 3
    expectTruncatedMobile: true, // Mobile maxLinesLimit = 2
  },
];

test.describe('LinkedIn Preview Truncation Drift Tests', () => {
  for (const fixture of FIXTURES) {
    test(`should correctly render fold button for ${fixture.name} post on desktop`, async ({ page }) => {
      // Navigate to test preview page with query parameter
      await page.goto(`/test-preview?text=${encodeURIComponent(fixture.text)}`);

      // Set to desktop view
      await page.click('button[title="Desktop preview"]');
      
      const seeMoreBtn = page.locator('button:has-text("...see more")');
      if (fixture.expectTruncatedDesktop) {
        await expect(seeMoreBtn).toBeVisible();
      } else {
        await expect(seeMoreBtn).not.toBeVisible();
      }
    });

    test(`should correctly render fold button for ${fixture.name} post on mobile`, async ({ page }) => {
      await page.goto(`/test-preview?text=${encodeURIComponent(fixture.text)}`);

      // Set to mobile view
      await page.click('button[title="Mobile preview"]');
      
      const seeMoreBtn = page.locator('button:has-text("...see more")');
      if (fixture.expectTruncatedMobile) {
        await expect(seeMoreBtn).toBeVisible();
      } else {
        await expect(seeMoreBtn).not.toBeVisible();
      }
    });
  }
});
