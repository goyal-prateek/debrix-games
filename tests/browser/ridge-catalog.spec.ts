import { test, expect } from '@playwright/test';

test('Ridge Run appears on home and all games with a loaded actual-game cover', async ({ page }) => {
  for (const path of ['/', '/games/', '/category/racing/']) {
    await page.goto(path);
    const cards = page.locator('.game-card[href="/play/ridge-run/"]');
    await expect(cards.first()).toBeVisible();
    await expect(cards.first()).toContainText('Ridge Run');
    const image = cards.first().locator('img');
    await expect(image).toHaveAttribute('src', '/images/games/ridge-run.webp');
    await expect.poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth)).toBeGreaterThan(0);
  }
  await page.goto('/search/?q=ridge');
  await expect(page.locator('#search-results .game-card:visible')).toHaveCount(1);
  await page.locator('.game-card:visible').click();
  await expect(page).toHaveURL(/\/play\/ridge-run\/$/);
  await expect(page.getByRole('region', { name: 'Get ready to drive' })).toBeVisible();
  await expect(page.locator('iframe')).toHaveCount(0);
});

test('catalog play page keeps mobile setup, driving, sharing and fresh runs', async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, 'share', { value: undefined }));
  await page.setViewportSize({ width: 320, height: 568 });
  const errors: string[] = []; page.on('pageerror', error => errors.push(error.message));
  await page.goto('/games/');
  await page.locator('.game-card[href="/play/ridge-run/"]').click();
  await expect(page.getByRole('button', { name: 'Expand game', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Start driving', exact: true }).click();
  await page.keyboard.down('ArrowRight');
  await expect.poll(async () => parseInt(await page.getByTestId('ridge-distance').innerText())).toBeGreaterThan(2);
  await page.keyboard.up('ArrowRight');
  const box = (await page.locator('[data-pedal="gas"]').boundingBox())!;
  expect(box.y).toBeGreaterThanOrEqual(0); expect(box.y + box.height).toBeLessThanOrEqual(568);
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await page.getByRole('button', { name: 'Share score', exact: true }).click();
  expect(await page.getByRole('textbox', { name: 'Score and game link' }).inputValue()).toContain('/play/ridge-run/');
  await page.getByRole('button', { name: 'Close', exact: true }).click();
  await page.reload();
  await expect(page.getByRole('button', { name: 'Start driving', exact: true })).toBeVisible();
  await expect(page.getByTestId('ridge-score')).toHaveText('0');
  expect(errors).toEqual([]);
});
