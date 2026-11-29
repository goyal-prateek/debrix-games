import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { writeFile } from 'node:fs/promises';

test.beforeEach(async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route('**/play/ridge-run/', async route => {
    const response = await route.fetch();
    await route.fulfill({ response, headers: { ...response.headers(), 'content-security-policy': "img-src 'self' data:;" } });
  });
  await page.addInitScript(() => {
    (window as any).__shares = [];
    (window as any).__shareError = '';
    Object.defineProperty(navigator, 'canShare', { configurable: true, value: () => true });
    Object.defineProperty(navigator, 'share', { value: async (data: ShareData) => {
      (window as any).__shares.push({ ...data, active: navigator.userActivation.isActive });
      if ((window as any).__shareError) throw new DOMException('Share result', (window as any).__shareError);
    } });
  });
  await page.goto('/play/ridge-run/');
  await page.getByRole('button', { name: 'Start driving', exact: true }).click();
});

test('one tap shares a PNG, current score, message and playable URL with user activation', async ({ page }, testInfo) => {
  await page.keyboard.down('ArrowRight');
  await expect.poll(async () => parseInt(await page.getByTestId('ridge-distance').innerText())).toBeGreaterThan(2);
  await page.keyboard.up('ArrowRight');
  await page.getByRole('button', { name: 'Share score', exact: true }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__shares.length)).toBe(1);
  await expect(page.getByRole('dialog', { name: 'Share your run' })).not.toBeVisible();
  await expect(page.locator('.ridge-player')).toHaveAttribute('data-mode', 'paused');
  const score = await page.getByTestId('ridge-score').innerText();
  const shared = await page.evaluate(async () => {
    const data = (window as any).__shares[0];
    const file = data.files[0] as File;
    const bitmap = await createImageBitmap(file);
    const result = { text: data.text, url: data.url, active: data.active, name: file.name, type: file.type,
      width: bitmap.width, height: bitmap.height, bytes: [...new Uint8Array(await file.arrayBuffer())] };
    bitmap.close(); return result;
  });
  expect(shared.active).toBe(true);
  expect(shared.text).toContain(`I scored ${score} points`);
  expect(shared.url).toMatch(/\/play\/ridge-run\/$/);
  expect(shared.name).toBe('ridge-run-score.png'); expect(shared.type).toBe('image/png');
  expect([shared.width, shared.height]).toEqual([1080, 1350]);
  const imagePath = testInfo.outputPath('shared-score-card.png');
  await writeFile(imagePath, Buffer.from(shared.bytes));
  await testInfo.attach('shared-score-card', { path: imagePath, contentType: 'image/png' });
});

test('cancelling stays paused; denied sharing offers image preview, retry and copy without losing the run', async ({ page }) => {
  await page.evaluate(() => { (window as any).__shareError = 'AbortError'; });
  await page.getByRole('button', { name: 'Share score', exact: true }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__shares.length)).toBe(1);
  const dialog = page.getByRole('dialog', { name: 'Share your run' });
  await expect(dialog).not.toBeVisible();
  await expect(page.getByRole('button', { name: 'Resume driving', exact: true })).toBeVisible();
  await page.evaluate(() => { (window as any).__shareError = 'NotAllowedError'; });
  await page.getByRole('button', { name: 'Share score', exact: true }).click();
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole('status')).toContainText('Sharing unavailable');
  await expect(dialog.getByRole('img', { name: 'Your Ridge Run score card' })).toBeVisible();
  await expect.poll(() => dialog.getByRole('img', { name: 'Your Ridge Run score card' }).evaluate((img: HTMLImageElement) => img.naturalWidth)).toBe(1080);
  await expect(dialog.getByRole('button', { name: 'Save image', exact: true })).toBeEnabled();
  const accessibility = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(accessibility.violations).toEqual([]);
  await page.evaluate(() => { (window as any).__shareError = ''; });
  await dialog.getByRole('button', { name: 'Share…', exact: true }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__shares.length)).toBe(3);
  await expect(dialog).not.toBeVisible();
});

test('text-only native sharing still opens on the first tap with score and link', async ({ page }) => {
  await page.evaluate(() => Object.defineProperty(navigator, 'canShare', { value: () => false }));
  await page.getByRole('button', { name: 'Share score', exact: true }).click();
  const data = await page.evaluate(() => (window as any).__shares[0]);
  expect(data.text).toContain('I scored 0 points'); expect(data.url).toMatch(/\/play\/ridge-run\/$/);
  expect(data.files).toBeUndefined(); expect(data.active).toBe(true);
  await expect(page.getByRole('dialog', { name: 'Share your run' })).not.toBeVisible();
});


test('the finished-run Share button opens native sharing directly beside retry', async ({ page }) => {
  await page.clock.install();
  // Start a fresh document so every animation frame uses the installed clock.
  await page.reload();
  await page.getByRole('button', { name: 'Start driving', exact: true }).click();
  await page.getByRole('button', { name: 'Mute music' }).click();
  await page.clock.runFor(80000);
  const result = page.locator('.ridge-overlay-panel');
  await expect(result.getByRole('button', { name: 'Try again', exact: true })).toBeVisible();
  await result.getByRole('button', { name: 'Share score', exact: true }).click();
  await expect.poll(() => page.evaluate(() => (window as any).__shares.length)).toBe(1);
  expect(await page.evaluate(() => (window as any).__shares[0].files[0].type)).toBe('image/png');
  await expect(result.getByRole('button', { name: 'Try again', exact: true })).toBeVisible();
});

test('an image export failure still shares the score and link on the original tap', async ({ page }) => {
  await page.evaluate(() => { HTMLCanvasElement.prototype.toDataURL = () => { throw new Error('Export unavailable'); }; });
  await page.getByRole('button', { name: 'Share score', exact: true }).click();
  const data = await page.evaluate(() => (window as any).__shares[0]);
  expect(data.files).toBeUndefined(); expect(data.text).toContain('I scored 0 points');
  expect(data.url).toMatch(/\/play\/ridge-run\/$/); expect(data.active).toBe(true);
});
