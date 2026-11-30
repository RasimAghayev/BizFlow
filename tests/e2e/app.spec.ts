import { test, expect } from '@playwright/test';

test.describe('Landing Page', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/');
  });

  test('should load successfully', async ({ page }) => {
    await expect(page).toHaveTitle(/BizFlow/);
  });

  test('should display hero section', async ({ page }) => {
    await expect(page.locator('h1')).toContainText(/BizFlow|Business|Flow/);
  });

  test('should have navigation to login', async ({ page }) => {
    await expect(page.locator('a[href="/login"]')).toBeVisible();
  });

  test('should have navigation to register', async ({ page }) => {
    await expect(page.locator('a[href="/register"]')).toBeVisible();
  });
});

test.describe('Authentication', () => {
  test('should redirect to login when accessing dashboard', async ({ page }) => {
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/.*login/);
  });

  test('should login with demo credentials', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'demo@bizflow.com');
    await page.fill('input[type="password"]', 'password123');
    await page.click('button[type="submit"]');
    await expect(page).toHaveURL(/.*dashboard/);
  });

  test('should show error for invalid credentials', async ({ page }) => {
    await page.goto('/login');
    await page.fill('input[type="email"]', 'wrong@email.com');
    await page.fill('input[type="password"]', 'wrongpassword');
    await page.click('button[type="submit"]');
    await expect(page.locator('text=Invalid email or password')).toBeVisible();
  });
});

test.describe('Dashboard', () => {
  test.use({ storageState: 'tests/e2e/.auth/user.json' });

  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard');
  });

  test('should display dashboard with stats', async ({ page }) => {
    await expect(page.locator('text=Total Revenue')).toBeVisible();
    await expect(page.locator('text=Total Expenses')).toBeVisible();
    await expect(page.locator('text=Net Profit')).toBeVisible();
  });

  test('should display revenue chart', async ({ page }) => {
    await expect(page.locator('text=Revenue Overview')).toBeVisible();
  });

  test('should have transaction forms', async ({ page }) => {
    await expect(page.locator('text=Log Revenue')).toBeVisible();
    await expect(page.locator('text=Log Expense')).toBeVisible();
  });
});

test.describe('Revenue Page', () => {
  test.use({ storageState: 'tests/e2e/.auth/user.json' });

  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard/revenue');
  });

  test('should display revenue page', async ({ page }) => {
    await expect(page.locator('h1:has-text("Revenue")')).toBeVisible();
  });

  test('should log new revenue transaction', async ({ page }) => {
    await page.fill('input[id="date"]', '2026-01-15');
    await page.fill('input[id="amount"]', '1000');
    await page.fill('textarea[id="description"]', 'Test revenue');
    await page.selectOption('select[id="category"]', 'salary');
    await page.click('button:has-text("Log Revenue")');
    await expect(page.locator('text=Revenue logged successfully')).toBeVisible();
  });
});

test.describe('Expenses Page', () => {
  test.use({ storageState: 'tests/e2e/.auth/user.json' });

  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard/expenses');
  });

  test('should display expenses page', async ({ page }) => {
    await expect(page.locator('h1:has-text("Expenses")')).toBeVisible();
  });

  test('should log new expense transaction', async ({ page }) => {
    await page.fill('input[id="date"]', '2026-01-15');
    await page.fill('input[id="amount"]', '500');
    await page.fill('textarea[id="description"]', 'Test expense');
    await page.selectOption('select[id="category"]', 'food');
    await page.click('button:has-text("Log Expense")');
    await expect(page.locator('text=Expense logged successfully')).toBeVisible();
  });
});

test.describe('Calendar Page', () => {
  test.use({ storageState: 'tests/e2e/.auth/user.json' });

  test.beforeEach(async ({ page }) => {
    await page.goto('/dashboard/calendar');
  });

  test('should display calendar page', async ({ page }) => {
    await expect(page.locator('h1:has-text("Calendar")')).toBeVisible();
  });

  test('should create new appointment', async ({ page }) => {
    await page.click('button:has-text("New Appointment")');
    await page.fill('input[id="title"]', 'Test Meeting');
    await page.fill('textarea[id="description"]', 'Test description');
    const tomorrow = new Date();
    tomorrow.setDate(tomorrow.getDate() + 1);
    const startTime = tomorrow.toISOString().slice(0, 16);
    const endTime = new Date(tomorrow.getTime() + 3600000).toISOString().slice(0, 16);
    await page.fill('input[id="startTime"]', startTime);
    await page.fill('input[id="endTime"]', endTime);
    await page.click('button:has-text("Create Appointment")');
    await expect(page.locator('text=Appointment created')).toBeVisible();
  });
});