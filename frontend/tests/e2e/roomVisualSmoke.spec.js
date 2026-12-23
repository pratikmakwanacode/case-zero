import fs from 'node:fs';
import path from 'node:path';
import { expect, test } from '@playwright/test';

const ARTIFACT_DIR = path.resolve(process.cwd(), 'artifacts', 'visual-qa');

test.describe('CASE ZERO 3D Room Visual & Console Smoke', () => {
  test('Desktop (1440x900) renders 3D canvas, camera presets, mentor, and 2D toggle cleanly', async ({
    page,
  }) => {
    fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
    const errors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto('/demo');

    const canvas = page.locator('canvas').first();
    await expect(canvas).toBeVisible({ timeout: 15000 });
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    expect(box.width).toBeGreaterThan(300);
    expect(box.height).toBeGreaterThan(300);

    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'desktop-overview.png') });

    // Switch camera presets 1-4
    await page.keyboard.press('2');
    await page.waitForTimeout(450);
    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'desktop-desk.png') });

    await page.keyboard.press('3');
    await page.waitForTimeout(300);
    await page.keyboard.press('4');
    await page.waitForTimeout(300);
    await page.keyboard.press('1');

    // Open AI Mentor & toggle 2D Mode
    await page.getByRole('button', { name: /ai mentor/i }).first().click();
    await page.getByRole('button', { name: /2d mode|2d view/i }).first().click();
    await expect(page.getByText(/evidence/i).first()).toBeVisible();

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);
  });

  test('Mobile (390x844) renders 3D canvas with zero horizontal overflow', async ({ page }) => {
    fs.mkdirSync(ARTIFACT_DIR, { recursive: true });
    const errors = [];
    page.on('console', (msg) => {
      if (msg.type() === 'error') errors.push(msg.text());
    });
    page.on('pageerror', (err) => errors.push(err.message));

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto('/demo');

    const canvas = page.locator('canvas').first();
    await expect(canvas).toBeVisible({ timeout: 15000 });
    const box = await canvas.boundingBox();
    expect(box).not.toBeNull();
    expect(box.width).toBeGreaterThan(300);
    expect(box.height).toBeGreaterThan(300);

    await page.screenshot({ path: path.join(ARTIFACT_DIR, 'mobile-overview.png') });

    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth > document.documentElement.clientWidth,
    );
    expect(overflow).toBe(false);
    expect(errors).toEqual([]);
  });
});
