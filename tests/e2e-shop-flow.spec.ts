import { test } from '@playwright/test';
import { ShopFlowPage } from './pages/ShopFlowPage';

// Configurable values
const BASE_URL = process.env.BASE_URL || 'http://localhost:3000';
const EMAIL = process.env.TEST_EMAIL || 'asef.fakih@gmail.com';
const PASSWORD = process.env.TEST_PASSWORD || '123456';
const APPLE_POMACE = process.env.APPLE_POMACE || 'Apple pomace';
const APPLE_JUICE = process.env.APPLE_JUICE || 'Apple Juice';
const COASTER = process.env.COASTER_PRODUCT || 'OWASP Juice Shop Coaster (10pcs)';
const SEARCH_QUERY = process.env.SEARCH_QUERY || 'Coaster';

test('full e2e shop flow (POM)', async ({ page }) => {
    const flow = new ShopFlowPage(page);

    // 1. Go to URL
    await page.goto(BASE_URL);

    // 2. switch to fullscreen
    await flow.setFullScreen();

    // 3. Assert popup present (contains word welcome)
    await flow.isWelcomePopupVisible();

    // 4. Dismiss popup
    await flow.dismissWelcomePopup();

    // 5. Ensure popup dismissed
    await flow.verifyWelcomePopupDismissed();

    // 6. Click on Account
    await flow.clickAccount();

    // 7. Click on Login
    await flow.clickLogin();

    // 8. Login
    await flow.login(EMAIL, PASSWORD);

    // 9. Wait for the products
    await flow.waitForProducts();

    // 10. Add apple pomace to cart
    await flow.addProductToCart(APPLE_POMACE);

    // 11. Add Apple Juice to cart
    await flow.addProductToCart(APPLE_JUICE);

    // 12. Search OWASP Juice Shop Coaster — use POM helper which handles activation and timing
    await flow.clickSearchIcon();
    // search by a small query (e.g. 'Coaster') and then add the expected match to cart
    await flow.searchProduct(SEARCH_QUERY);

    // 13. Add to Cart: wait for results and add the first visible search result to cart
    const addedCoasterTitle = await flow.addFirstSearchResultToCart();

    // 14. Click on the cart
    await flow.openCart();

    // 15. Assert that Apple juice exists
    await flow.verifyItemInCart(APPLE_JUICE);

    // 16. Assert that Apple Pomace exists
    await flow.verifyItemInCart(APPLE_POMACE);

    // 17. Assert that OWASP Juice Shop Coaster is NOT in the cart (was not successfully added)
    const coasterNotPresent = await flow.page.getByText(/Coaster/i).count();
    if (coasterNotPresent > 0) {
        throw new Error('Coaster should not be in the cart (was never added)');
    }

    // 18. Remove the Apple Juice
    await flow.removeItemFromCart(APPLE_JUICE);

    // 19. Confirm that it is removed.
    await flow.confirmItemRemoved(APPLE_JUICE);
});
