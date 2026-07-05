import { test, expect } from '@playwright/test';

test('has title or redirects to login', async ({ page }) => {
  await page.goto('/app');
  // It should redirect to sign-in page since we protect it with middleware
  await expect(page).toHaveURL(/.*signin.*/);
});
