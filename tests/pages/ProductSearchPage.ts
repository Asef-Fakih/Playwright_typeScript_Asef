import { Page, Locator, expect } from '@playwright/test';
import { BasePage } from './BasePage';

/**
 * ProductSearchPage: Handles welcome popup, search, and product discovery
 * Manages: welcome dialog dismissal, search activation, and product search
 */
export class ProductSearchPage extends BasePage {
    // Welcome Popup Locators
    welcomePopup: Locator;
    dismissButton: Locator;

    // Search Locators
    searchIcon: Locator;
    searchInput: Locator;

    // Product Results Locators
    searchResults: Locator;

    constructor(page: Page) {
        super(page);
        // Initialize all page locators
        this.welcomePopup = this.page.locator('mat-dialog-container');
        this.dismissButton = this.page.getByRole('button', { name: 'Dismiss' });
        this.searchIcon = this.page.locator('#searchQuery mat-icon.mat-search_icon-search');
        this.searchInput = this.page.locator('input.mat-mdc-input-element');
        this.searchResults = this.page.locator('div.item-name');
    }

    async isWelcomePopupVisible() {
        try {
            // Wait for the dialog to be visible and interactable
            await this.page.waitForSelector('mat-dialog-container:not([aria-hidden])', { 
                state: 'visible', 
                timeout: 5000 
            });
            const welcomeText = await this.page.getByRole('heading', { name: /Welcome to OWASP Juice Shop/i }).isVisible();
            expect(welcomeText).toBeTruthy();
            return true;
        } catch (error) {
            throw new Error('Welcome popup is not visible');
        }
    }

    async dismissWelcomePopup() {
        try {
            // Wait for dialog/dismiss button to be present then send Escape to close the dialog
            await this.dismissButton.waitFor({ state: 'visible', timeout: 5000 });
            await this.page.keyboard.press('Escape');
            // Wait until the welcome popup is hidden
            await expect(this.welcomePopup).toBeHidden({ timeout: 5000 });
        } catch (error) {
            throw new Error('Failed to dismiss welcome popup with Escape: ' + error);
        }
    }

    async verifyWelcomePopupDismissed() {
        try {
            // Check dialog container is hidden
            await expect(this.welcomePopup).toBeHidden({ timeout: 5000 });
            // Double check welcome text is gone
            const welcomeVisible = await this.page.getByText('Welcome to OWASP Juice Shop!').isVisible();
            expect(welcomeVisible).toBeFalsy();
            return true;
        } catch (error) {
            throw new Error('Welcome popup is still visible');
        }
    }

    async clickSearchIcon() {
        // Ensure page settled
        await this.page.waitForLoadState('networkidle');
        // Try clicking the search icon with retries to accommodate animations
        await this.clickWithRetry(this.searchIcon, 4, 250);
        // Wait for the search input to become visible and interactive
        await this.searchInput.waitFor({ state: 'visible', timeout: 5000 });
        await this.page.waitForSelector('input.mat-mdc-input-element:not([disabled])', { timeout: 3000 });
        // Give a short pause for any activation animation
        await this.page.waitForTimeout(150);
    }

    async searchProduct(text: string) {
        // Make sure search input is visible and interactive
        await this.searchInput.waitFor({ state: 'visible' });
        // Click to ensure focus
        await this.searchInput.click();
        // Type the search text
        await this.searchInput.fill(text);
        await this.searchInput.press('Enter');
        // Wait for search results to load
        await this.page.waitForLoadState('networkidle');
    }

    async verifyProductResult(expectedText: string) {
        // Wait for results and verify
        await this.page.waitForTimeout(1000); // Allow for any animations
        const productLocator = this.page.getByText(expectedText, { exact: true });
        await expect(productLocator).toBeVisible({ timeout: 10000 });
    }
}