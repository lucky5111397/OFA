import { chromium } from 'playwright';
import assert from 'node:assert';

(async () => {
    let browser;
    try {
        console.log("Starting Session Persistence Test...");
        browser = await chromium.launch({ headless: true, channel: 'msedge' });
        const context = await browser.newContext();
        const page = await context.newPage();

        await page.goto('http://localhost:5173');
        await page.waitForSelector('text=Optimize For ATS');

        // Open input drawer
        await page.click('button:has-text("Job & Resume")');
        await page.click('button:has-text("Resume Source")');

        // Input text
        const sampleText = "John Doe\njohn@test.com\nSoftware Engineer";
        await page.locator('textarea[placeholder*="Paste plain text resume"]').fill(sampleText);
        
        await page.click('button:has-text("Parse & Check Structure")');
        await page.click('button:has-text("Confirm & Return to Workspace")');

        // Confirm state exists
        await page.waitForSelector('text=John Doe');
        let nameFound = await page.isVisible('text=John Doe');
        assert.ok(nameFound, "Resume not rendered before refresh");

        // Wait for session persistence debounce (1000ms)
        await page.waitForTimeout(1500);

        // Refresh the page
        console.log("Refreshing page...");
        await page.reload();

        // Check if the resume is still there
        await page.waitForSelector('text=John Doe', { timeout: 3000 });
        nameFound = await page.isVisible('text=John Doe');
        assert.ok(nameFound, "Resume state NOT restored after refresh");

        console.log("✓ Session restored successfully!");

        // Test clear
        console.log("Testing clear session...");
        await page.click('button:has-text("Job & Resume")');
        await page.click('button:has-text("Resume Source")');
        await page.click('text="Reset Default Sample"');
        
        await page.waitForTimeout(1000);
        
        // Refresh again
        console.log("Refreshing after clear...");
        await page.reload();

        await page.waitForTimeout(2000);
        let oldNameFound = await page.isVisible('text="John Doe"');
        assert.ok(!oldNameFound, "Old session data incorrectly restored after clear");

        console.log("✓ Old session successfully cleared and not restored.");
    } catch (error) {
        console.error("Test failed:", error);
        process.exit(1);
    } finally {
        if (browser) await browser.close();
    }
})();
