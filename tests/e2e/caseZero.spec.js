// Run with: cd frontend && npm run test:e2e
// Or from repo root (once @playwright/test is installed): npx playwright test

import { expect, test } from '../../frontend/node_modules/@playwright/test/index.mjs';

test.describe('CASE ZERO E2E Smoke Suite', () => {
  test('1. Landing page loads cleanly with value proposition and zero console errors', async ({ page }) => {
    const consoleErrors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') consoleErrors.push(msg.text());
    });

    await page.goto('/');
    await expect(page.getByRole('heading', { name: /solve mysteries/i })).toBeVisible();
    await expect(page.getByText(/practice thinking/i)).toBeVisible();
    await expect(page.getByRole('link', { name: /try live demo/i })).toBeVisible();

    expect(consoleErrors).toEqual([]);
  });

  test('2. Demo Sandbox entry opens The Missing Exhibition Artifact without auth errors', async ({ page }) => {
    await page.goto('/');
    await page.getByRole('link', { name: /try live demo/i }).click();

    await expect(page).toHaveURL(/\/demo/);
    await expect(
      page.getByRole('heading', { name: /the missing exhibition artifact/i }),
    ).toBeVisible({ timeout: 15_000 });
    await expect(page.getByRole('button', { name: /preview 4-dimension evaluation/i })).toBeVisible();
  });

  test('3. 2D / 3D toggle and Evidence Inspection with Mark as Relevant', async ({ page }) => {
    await page.goto('/demo');
    await expect(
      page.getByRole('heading', { name: /the missing exhibition artifact/i }),
    ).toBeVisible({ timeout: 15_000 });

    // Switch to 2D Room for deterministic card inspection
    await page.getByRole('button', { name: /2d room/i }).click();

    const firstCard = page.getByRole('button', { name: /EV-01/i }).first();
    await expect(firstCard).toBeVisible();
    await firstCard.click();

    const dialog = page.getByRole('dialog');
    await expect(dialog).toBeVisible();

    const relevantBtn = dialog.getByRole('button', { name: /mark as relevant/i });
    await relevantBtn.click();
    await expect(dialog.getByRole('button', { name: /marked as relevant/i })).toBeVisible();

    await dialog.getByRole('button', { name: /close inspector/i }).click();
    await expect(dialog).toBeHidden();

    // Switch back to 3D Room and confirm state remains intact
    await page.getByRole('button', { name: /3d room/i }).click();
    await expect(page.getByText(/relevant/i).first()).toBeVisible();
  });

  test('4. Command Palette (Ctrl+K) opens, filters results, and closes on Escape', async ({ page }) => {
    await page.goto('/');
    await page.keyboard.press('Control+k');

    const palette = page.getByRole('dialog', { name: /global command palette/i });
    await expect(palette).toBeVisible();

    const searchInput = palette.getByLabel(/command palette search/i);
    await searchInput.fill('Architecture');
    await expect(palette.getByText('System Architecture')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(palette).toBeHidden();
  });

  test('5. Architecture Showcase renders cleanly on desktop (1440x900) and mobile (390x844)', async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/architecture');
    await expect(page.getByRole('heading', { name: /how case zero works/i })).toBeVisible();
    await expect(page.getByText('Conclusion Quality')).toBeVisible();
    await expect(page.getByText('30%').first()).toBeVisible();

    await page.setViewportSize({ width: 390, height: 844 });
    await expect(page.getByRole('heading', { name: /how case zero works/i })).toBeVisible();
    await expect(page.getByText('4-Dimension Rubric Weighting')).toBeVisible();
  });
});
