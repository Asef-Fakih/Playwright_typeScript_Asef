import { test, expect } from '@playwright/test';

test('verify Apple labels are present', async ({ page }) => {
  // 1. Navigate to the site
  await page.goto('http://localhost:3000/');

  // 2. Verify text label "Apple Juice"
  await expect(page.getByText('Apple Juice')).toBeVisible();

  // 3. Verify text label "Apple Pomace"
  await expect(page.getByText('Apple Pomace')).toBeVisible();
});
