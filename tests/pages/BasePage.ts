import { Page, Locator, expect } from '@playwright/test';

/**
 * BasePage: Base class for all Page Object Models
 * Provides common utilities, retry logic, and initialization
 */
export class BasePage {
    readonly page: Page;

    constructor(page: Page) {
        this.page = page;
    }

    /**
     * Navigate to a URL
     */
    async goto(url: string) {
        await this.page.goto(url);
        await this.page.waitForLoadState('networkidle');
    }

    /**
     * Set viewport to fullscreen dimensions
     */
    async setFullScreen() {
        await this.page.setViewportSize({ width: 1920, height: 1080 });
    }

    /**
     * Helper: Click a locator with automatic retries to handle animations and transient failures
     * On final attempt, uses force click to bypass overlays
     */
    protected async clickWithRetry(locator: Locator, attempts = 3, intervalMs = 300) {
        let lastError: any = null;
        for (let i = 0; i < attempts; i++) {
            try {
                await locator.waitFor({ state: 'visible', timeout: 2000 });
                // On the last attempt, allow force click to bypass transient overlay/backdrop intercepts
                if (i === attempts - 1) {
                    await locator.click({ timeout: 2000, force: true });
                } else {
                    await locator.click({ timeout: 2000 });
                }
                return;
            } catch (err) {
                lastError = err;
                await this.page.waitForTimeout(intervalMs);
            }
        }
        throw lastError;
    }

    /**
     * Wait for element and take screenshot for debugging
     */
    protected async debugScreenshot(label: string) {
        // eslint-disable-next-line no-console
        console.log(`[DEBUG] ${label}`);
        await this.page.screenshot({ path: `test-results/debug-${label}-${Date.now()}.png` });
    }
}
