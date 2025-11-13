import { test, expect } from '@playwright/test';

test('has title', async ({ page }) => {
  // Navigate to the target URL
  await page.goto('https://playwright.dev/');

  // Expect a title "to contain" a substring.
  await expect(page).toHaveTitle(/Playwright/);
});

test('get started link functionality', async ({ page }) => {
  // Navigate to the target URL
  await page.goto('https://playwright.dev/');

  // Click the 'Get started' link using its role and name
  await page.getByRole('link', { name: 'Get started' }).click();

  // Expects the page to have a heading with the text 'Installation' visible.
  await expect(page.getByRole('heading', { name: 'Installation' })).toBeVisible();
});