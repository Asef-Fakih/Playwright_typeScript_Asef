import { test, expect } from '@playwright/test';
import { SearchPage } from './pages/SearchPage';

test('search and verify coaster label', async ({ page }) => {
  test.setTimeout(90000);
  const searchPage = new SearchPage(page);

  // 1. Navigate to the site
  await searchPage.goto();

  // 2. Dismiss the popup
  await searchPage.dismissPopup();

  // 3. Click on the search icon
  await searchPage.openSearch();

  // 4. Click on the search input
  await searchPage.focusSearch();

  // 5. Search for "coaster"
  await searchPage.search('Coaster');

  // 6. Verify the div with text 'OWASP Juice Shop Coaster (10pcs)'
  await searchPage.verifyExactResult('OWASP Juice Shop Coaster (10pcs)');
});
