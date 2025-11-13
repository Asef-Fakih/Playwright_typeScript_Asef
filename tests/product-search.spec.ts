import { test } from '@playwright/test';
import { ProductSearchPage } from './pages/ProductSearchPage';

// Configurable test data: allow overriding via environment variables for flexibility.
// Defaults keep existing behavior if env vars are not provided.
const SEARCH_QUERY = process.env.SEARCH_QUERY || 'Permafrost';
const EXPECTED_PRODUCT = process.env.EXPECTED_PRODUCT || 'Juice Shop "Permafrost" 2020 Edition';
const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';

test('product search flow with welcome popup verification', async ({ page }) => {
    const productSearchPage = new ProductSearchPage(page);

    // 1. Navigate to the site
    await productSearchPage.goto(BASE_URL);

    // 2. Switch to fullscreen
    await productSearchPage.setFullScreen();

    // 3. Verify welcome popup is present
    await productSearchPage.isWelcomePopupVisible();

    // 4. Dismiss the popup
    await productSearchPage.dismissWelcomePopup();

    // 5. Verify popup is dismissed
    await productSearchPage.verifyWelcomePopupDismissed();

    // 6. Click on search icon
    await productSearchPage.clickSearchIcon();

    // 7. Enter search text (from config)
    await productSearchPage.searchProduct(SEARCH_QUERY);

    // 8. Verify search result (from config)
    await productSearchPage.verifyProductResult(EXPECTED_PRODUCT);
});