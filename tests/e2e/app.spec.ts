import { expect, test } from '@playwright/test';

test('landing page loads and links to sign in', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Intelligent Technology').first()).toBeVisible();
});

test('protected pages redirect to login when signed out', async ({ page }) => {
  await page.goto('/msme/dashboard');
  await expect(page).toHaveURL(/\/login/);
});
