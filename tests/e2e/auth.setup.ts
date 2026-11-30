import { test as setup, expect } from '@playwright/test';

const authFile = 'tests/e2e/.auth/user.json';

setup('authenticate as demo user', async ({ page }) => {
  await page.goto('/login');
  await page.fill('input[type="email"]', 'demo@bizflow.com');
  await page.fill('input[type="password"]', 'password123');
  await page.click('button[type="submit"]');
  await expect(page).toHaveURL(/.*dashboard/);
  await page.context().storageState({ path: authFile });
});