const { test, expect } = require('@playwright/test');

test.describe('Traffic Control', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('http://localhost:5173');
  });

  test('should display dashboard', async ({ page }) => {
    await expect(page.locator('h1')).toContainText('Interactive Distributed Backend Visualizer');
  });

  test('should show connection status', async ({ page }) => {
    const connectionStatus = page.locator('.connection-status');
    await expect(connectionStatus).toBeVisible();
  });

  test('should start and stop load generation', async ({ page }) => {
    // Set RPS
    const rpsInput = page.locator('input[type="number"]').first();
    await rpsInput.fill('10');

    // Start load
    const startButton = page.locator('button:has-text("Start Load")');
    await startButton.click();

    // Wait for status message
    await expect(page.locator('.status-message')).toBeVisible();

    // Stop load
    const stopButton = page.locator('button:has-text("Stop Load")');
    await stopButton.click();

    // Verify stopped
    await expect(page.locator('.status-message')).toContainText('stopped');
  });

  test('should display metrics', async ({ page }) => {
    // Wait for metrics to load
    await page.waitForSelector('.metrics-display', { timeout: 5000 });

    // Check that metric cards are visible
    const metricCards = page.locator('.metric-card');
    const count = await metricCards.count();
    expect(count).toBeGreaterThan(0);
  });

  test('should show system configuration', async ({ page }) => {
    // Check system status panel
    const systemStatus = page.locator('.system-status');
    await expect(systemStatus).toBeVisible();

    // Check config badges
    const badges = page.locator('.config-badge');
    const count = await badges.count();
    expect(count).toBeGreaterThanOrEqual(4); // Cache, Queue, Sharding, Replication
  });
});
