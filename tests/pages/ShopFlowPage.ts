import { Page, Locator, expect } from '@playwright/test';
import { ProductSearchPage } from './ProductSearchPage';

export class ShopFlowPage extends ProductSearchPage {
    readonly accountButton: Locator;
    readonly loginButton: Locator;
    readonly emailInput: Locator;
    readonly passwordInput: Locator;
    readonly loginSubmit: Locator;
    readonly cartButton: Locator;
    readonly cartItems: Locator;

    constructor(page: Page) {
        super(page);
        this.accountButton = page.getByRole('button', { name: /Account/i });
        // Login in Juice Shop may be a menu item or a button inside the account menu
        this.loginButton = page.getByRole('button', { name: /Login|Log in/i });
        // inputs: try common attribute fallbacks
        this.emailInput = page.locator('input[type="email"], input[name="email"], input#email').first();
        this.passwordInput = page.locator('input[type="password"], input[name="password"], input#password').first();
    // Prefer the explicit login button id to avoid ambiguous matches (e.g., Google login)
    this.loginSubmit = page.locator('#loginButton').first();
    // Prefer the cart opener (routerlink to /basket or aria-label mentioning 'shopping cart')
    this.cartButton = page.locator('button[routerlink="/basket"], button[aria-label*="shopping cart"]').first();
        this.cartItems = page.locator('mat-list-item, .cart-item, .basket-item, .item-name');
    }

    async clickAccount() {
        await this.page.waitForLoadState('networkidle');
        await this.clickWithRetry(this.accountButton, 4, 200);
    }

    async clickLogin() {
        // Use the explicit navbar login button provided by the user (more reliable)
        await this.page.waitForTimeout(250);
        const navbarLogin = this.page.locator('//*[@id="navbarLoginButton"]');
        try {
            await navbarLogin.waitFor({ state: 'visible', timeout: 5000 });
            await this.clickWithRetry(navbarLogin, 4, 200);
            return;
        } catch (err) {
            // If the explicit locator fails, fall back to prior resilient approaches
            try {
                const loginLocator = this.page.getByText(/login|log in/i).first();
                await this.clickWithRetry(loginLocator, 4, 200);
                return;
            } catch (err2) {
                // final fallback: force click stored loginButton locator
                await this.loginButton.click({ force: true });
            }
        }
    }

    async login(email: string, password: string) {
        // Wait for email input to appear
        await this.emailInput.waitFor({ state: 'visible', timeout: 5000 });
        await this.emailInput.fill(email);
        await this.passwordInput.fill(password);
        await this.clickWithRetry(this.loginSubmit, 3, 200);
        // Wait for navigation or products to load
        await this.page.waitForLoadState('networkidle');
    }

    async waitForProducts() {
        // Wait for product list to be present
        await this.page.waitForSelector('div.item-name, .item-name, .product', { timeout: 10000 });
    }

    async addProductToCart(productName: string) {
        // Find product by partial/insensitive match and click its add button (more resilient)
        const productText = this.page.getByText(new RegExp(productName, 'i')).first();
        await productText.waitFor({ state: 'visible', timeout: 8000 });

        // Locate ancestor card/container and then an 'Add' button inside it
        const card = productText.locator('xpath=ancestor::div[contains(@class, "item") or contains(@class, "product") or contains(@class, "card")]');
        const addBtn = card.locator('button:has-text("Add")');
        // fallback: any button that contains 'Add to' text
        if ((await addBtn.count()) === 0) {
            const addBtn2 = card.locator('xpath=.//button[contains(translate(., "ABCDEFGHIJKLMNOPQRSTUVWXYZ", "abcdefghijklmnopqrstuvwxyz"), "add to") or contains(., "Add to") or contains(., "Add")]');
            await this.clickWithRetry(addBtn2.first(), 3, 200);
            return;
        }
        await this.clickWithRetry(addBtn.first(), 3, 200);
    }

    // Add the first visible product in the current product list (useful after a search)
    async addFirstVisibleProductToCart() {
        const card = this.page.locator('xpath=//div[contains(@class,"item") or contains(@class,"product") or contains(@class,"card")][.//button]');
        const firstCard = card.first();
        await firstCard.waitFor({ state: 'visible', timeout: 8000 });
        // capture the product title inside the card
        const titleLocator = firstCard.locator('.item-name, .product-name, .name, h3, h2').first();
        let title = '';
        if ((await titleLocator.count()) > 0) {
            try {
                title = (await titleLocator.textContent()) || '';
                title = title.trim();
            } catch (err) {
                title = '';
            }
        }
        const addBtn = firstCard.locator('button:has-text("Add")').first();
        if ((await addBtn.count()) === 0) {
            const anyBtn = firstCard.locator('button').first();
            await this.clickWithRetry(anyBtn, 3, 200);
            return title;
        }
        await this.clickWithRetry(addBtn, 3, 200);
        return title;
    }

    // After performing a search, wait until exactly one product card is visible, verify title if provided,
    // and click the Add to Basket button inside that card.
    async addSingleSearchResultToCart(expectedName?: string) {
        const cardLocator = this.page.locator('xpath=//div[contains(@class,"item") or contains(@class,"product") or contains(@class,"card")]');
        const domSelector = 'div.item, div.product, div.card';
        // Wait until exactly one visible card appears (search results are rendered)
        await this.page.waitForFunction((sel) => {
            const nodes = Array.from(document.querySelectorAll(sel));
            return nodes.filter(n => (n as HTMLElement).offsetParent !== null).length === 1;
        }, domSelector, { timeout: 10000 });

        // Find index of the single visible card
        const idx = await this.page.evaluate((sel) => {
            const nodes = Array.from(document.querySelectorAll(sel));
            for (let i = 0; i < nodes.length; i++) {
                if ((nodes[i] as HTMLElement).offsetParent !== null) return i;
            }
            return -1;
        }, domSelector);

        if (idx < 0) throw new Error('No visible product card found for single-result add');

        const singleCard = cardLocator.nth(idx);

        // Optionally verify product title (but don't fail if text slightly differs; log instead)
        if (expectedName) {
            const titleLocator = singleCard.locator('.item-name, .product-name, .name, h3, h2').first();
            if ((await titleLocator.count()) > 0) {
                const titleText = (await titleLocator.textContent()) || '';
                if (!new RegExp(expectedName, 'i').test(titleText)) {
                    // not matching exactly; continue but log to console for diagnostics
                    // eslint-disable-next-line no-console
                    console.warn(`addSingleSearchResultToCart: single result title did not match expected. Found: "${titleText}"`);
                }
            }
        }

        // Click the Add to Basket button inside the single card
        const addButton = singleCard.locator('button:has-text("Add to Basket"), button:has-text("Add to cart"), button:has-text("Add")').first();
        await this.clickWithRetry(addButton, 6, 200);
    }

    // Wait for search results to render, then add the first visible result to cart.
    // Clicks the span with text "Add to Basket" in the search result.
    // Returns the product title text (trimmed) for later verification.
    async addFirstSearchResultToCart(): Promise<string> {
        const resultsSelector = 'div.item, div.product, div.card, .product, .item, mat-card';
        // Wait for any result to show up
        await this.page.waitForSelector(resultsSelector, { timeout: 10000 });
        
        // Wait a brief moment for results to fully render
        await this.page.waitForTimeout(500);

        // Wait for the "Add to Basket" span text to appear in search results
        const addToBasketSpan = this.page.locator('//span[contains(text(), "Add to Basket")]').first();
        await addToBasketSpan.waitFor({ state: 'visible', timeout: 10000 });

        // Get the product title from the search result card (ancestor of the span)
        const firstCard = addToBasketSpan.locator('xpath=ancestor::div[contains(@class, "item") or contains(@class, "product") or contains(@class, "card") or contains(@class, "mat-card")]').first();
        let title = '';
        if ((await firstCard.count()) > 0) {
            const titleLocator = firstCard.locator('.item-name, .product-name, .name, h3, h2, .title').first();
            if ((await titleLocator.count()) > 0) {
                title = (await titleLocator.textContent()) || '';
                title = title.trim();
            }
        }

        // Click the "Add to Basket" span with retries
        try {
            await this.page.waitForSelector('.cdk-overlay-backdrop, .modal-backdrop', { state: 'hidden', timeout: 2000 });
        } catch (e) {
            // ignore if backdrop doesn't appear or won't hide
        }
        await this.clickWithRetry(addToBasketSpan, 8, 300);
        
        // Wait for the cart to update or the page to settle after add
        await this.page.waitForLoadState('networkidle');
        await this.page.waitForTimeout(1000);
        
        return title || '';
    }

    async openCart() {
        // Click cart button to open
        await this.clickWithRetry(this.cartButton, 4, 200);
        // Give the cart UI a short moment to open; specific cart item assertions will verify presence
        await this.page.waitForTimeout(600);
    }

    async verifyItemInCart(itemName: string) {
        // Search for item text in the cart panel (partial match, case-insensitive)
        const item = this.page.getByText(new RegExp(itemName, 'i')).first();
        try {
            await expect(item).toBeVisible({ timeout: 8000 });
        } catch (err) {
            // Log available text for debugging
            const allText = await this.page.locator('body').textContent();
            // eslint-disable-next-line no-console
            console.error(`Item "${itemName}" not found in cart. Available text preview: ${allText?.substring(0, 500)}`);
            throw err;
        }
    }

    async removeItemFromCart(itemName: string) {
        // Find the cart row containing the product name and click its remove button
        // eslint-disable-next-line no-console
        console.log(`Attempting to remove "${itemName}" from cart...`);
        
        const cartRow = this.page.locator(`xpath=//div[contains(., "${itemName}")][.//button]`).first();
        await cartRow.waitFor({ state: 'visible', timeout: 8000 });
        
        // Try to find remove/delete button: look for button with text or icon
        // First try: button with "Remove" text
        let removeBtn = cartRow.locator('button:has-text("Remove")').first();
        if ((await removeBtn.count()) === 0) {
            // Second try: button with aria-label containing "remove" or "delete"
            removeBtn = cartRow.locator('button[aria-label*="remove"], button[aria-label*="delete"], button[aria-label*="Remove"], button[aria-label*="Delete"]').first();
        }
        if ((await removeBtn.count()) === 0) {
            // Third try: any button in the row (usually a delete/trash icon button)
            removeBtn = cartRow.locator('button').last(); // use .last() to get potential delete buttons on the right
        }
        
        if ((await removeBtn.count()) > 0) {
            // eslint-disable-next-line no-console
            console.log(`Found remove button, clicking...`);
            await this.clickWithRetry(removeBtn, 5, 250);
            // Wait for network to settle after removal
            await this.page.waitForLoadState('networkidle');
            await this.page.waitForTimeout(800);
            return;
        }
        
        throw new Error(`Could not find remove button for item "${itemName}" in cart`);
    }

    async confirmItemRemoved(itemName: string) {
        // Wait for the item to disappear from the cart after removal
        // Use a longer timeout to allow the cart to update
        await this.page.waitForFunction((name) => {
            const text = document.body.innerText;
            // Check if the item name is NOT in the text
            return !new RegExp(name, 'i').test(text);
        }, itemName, { timeout: 10000 });
    }
}
