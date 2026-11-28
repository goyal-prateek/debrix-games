import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import { games, categories, gamesInCategory } from '../../src/data/games';

for (const width of [320, 390, 768, 1440]) {
  test(`browsing and all player pages fit ${width}px without horizontal overflow`, async ({ page }) => {
    await page.setViewportSize({ width, height: 844 });
    const errors: string[] = [];
    page.on('pageerror', error => errors.push(error.message));
    for (const path of ['/', '/games/', ...categories.map(c => `/category/${c.slug}/`), ...games.map(g => `/play/${g.slug}/`)]) {
      await page.goto(path);
      await expect(page).toHaveTitle(/Debrix Games/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth), path).toBeTruthy();
      await expect(page.locator('iframe')).toHaveCount(0);
    }
    expect(errors).toEqual([]);
  });
}

test('categories have matching cards and a card reaches its game', async ({ page }) => {
  for (const category of categories) {
    await page.goto(`/category/${category.slug}/`);
    await expect(page.locator('.game-grid .game-card')).toHaveCount(gamesInCategory(category.slug).length);
    await expect(page.locator('.category-links [aria-current]')).toHaveText(category.title);
  }
  await page.goto('/games/');
  await page.locator('.game-card').filter({ hasText: 'Merge 2048' }).click();
  await expect(page).toHaveURL(/\/play\/merge-2048\/$/);
  await expect(page.locator('h1')).toHaveText('Merge 2048');
});

test('mobile menu, search, empty state and unknown routes work', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/');
  await page.locator('.mobile-menu summary').click();
  await page.locator('.mobile-menu').getByRole('link', { name: 'Puzzle', exact: true }).click();
  await expect(page).toHaveURL(/\/category\/puzzle\/$/);
  await page.getByRole('searchbox').fill('MERGE 2048');
  await page.getByRole('searchbox').press('Enter');
  await expect(page.locator('#search-results .game-card:visible')).toHaveCount(1);
  await page.getByRole('searchbox').fill('no such game <script>');
  await expect(page.locator('#search-empty')).toBeVisible();
  await expect(page.locator('#search-results .game-card:visible')).toHaveCount(0);
  await page.reload();
  await expect(page.locator('#search-empty')).toBeVisible();
  const response = await page.goto('/play/nonexistent-game/');
  expect(response?.status()).toBe(404);
});

test('player is click-to-load, preserves frame on expand, confirms restart and stops', async ({ page }) => {
  let requests = 0;
  await page.addInitScript(() => { Math.random = () => 0; });
  page.on('request', request => { if (new URL(request.url()).pathname === '/originals/merge-2048/') requests++; });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/play/merge-2048/');
  await expect(page.getByRole('button', { name: 'Play now' })).toBeVisible();
  expect(requests).toBe(0);
  await page.getByRole('button', { name: 'Play now' }).click();
  await expect(page.locator('iframe')).toHaveCount(1);
  await expect.poll(() => requests).toBe(1);
  const src = await page.locator('iframe').getAttribute('src');
  expect(new URL(src!).origin).toBe(new URL(page.url()).origin);
  const inner = page.frameLocator('iframe');
  await inner.getByRole('button', {name:'Move left',exact:true}).click();
  await expect(inner.getByTestId('score')).toHaveText('4');
  const frame = await page.locator('iframe').elementHandle();
  await page.getByRole('button', { name: 'Expand', exact: true }).click();
  await expect(page.locator('.player-expanded')).toBeVisible();
  expect(await frame?.evaluate(node => node.isConnected)).toBe(true);
  expect(requests).toBe(1);
  await page.getByRole('button', { name: 'Close expanded view' }).click();
  await page.getByRole('button', { name: 'Restart', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await expect(inner.getByRole('button', {name:'Move left',exact:true})).toBeDisabled();
  await page.getByRole('button', { name: 'Keep playing' }).click();
  await expect(inner.getByRole('button', {name:'Move left',exact:true})).toBeEnabled();
  expect(requests).toBe(1);
  await page.getByRole('button', { name: 'Restart', exact: true }).click();
  await page.getByRole('button', { name: 'Restart game', exact: true }).click();
  await expect(inner.getByTestId('score')).toHaveText('0');
  expect(requests).toBe(1);
  await page.getByRole('button', { name: 'Stop game', exact: true }).click();
  await expect(page.locator('iframe')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Play now' })).toBeVisible();
});

test('unavailable games keep recovery controls reachable', async ({ page }) => {
  await page.route('**/originals/merge-2048/', route => route.abort('failed'));
  await page.goto('/play/merge-2048/');
  await page.getByRole('button', { name: 'Play now' }).click();
  await page.getByText('Nothing happening?', { exact: true }).click();
  await expect(page.getByRole('button', { name: 'Try again' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Stop game', exact: true })).toBeVisible();
});

test('portal pages pass automated accessibility checks', async ({ page }) => {
  for (const path of ['/', '/category/puzzle/', '/search/?q=xyz', '/play/merge-2048/']) {
    await page.goto(path);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    expect(results.violations, path).toEqual([]);
  }
});

test('search waits for its filtering script before accepting input', async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto(`${baseURL}/search/?q=snake`);
  await expect(page.getByRole('searchbox')).toBeDisabled();
  await page.goto(`${baseURL}/`);
  await expect(page.getByRole('searchbox')).toBeEnabled();
  await context.close();
});

test('all original players show controls without an inner scroll and keep scene sizes stable', async ({ page }) => {
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 844 });
    for (const slug of ['merge-2048', 'perfect-stack', 'pocket-snake', 'pair-garden']) {
      await page.goto(`/play/${slug}/`);
      expect((await page.locator('.game-stage').boundingBox())!.y).toBeLessThan(165);
      await page.getByRole('button', { name: 'Play now' }).click();
      const inner = page.frameLocator('iframe');
      await expect(inner.locator('.original-controls')).toBeEnabled();
      await expect(inner.locator('.original-game')).toHaveAttribute('data-embedded', 'true');
      await expect.poll(() => inner.locator('body').evaluate(el => el.scrollHeight <= innerHeight)).toBe(true);
      const scene = inner.locator('.merge-board, .stack-scene, .snake-board, .pairs-board');
      const before = await scene.boundingBox();
      if (slug === 'merge-2048') await inner.getByRole('button', { name: 'Move left', exact: true }).click();
      if (slug === 'perfect-stack') { await inner.getByRole('button', { name: 'Start stacking' }).click(); await inner.getByRole('button', { name: 'Drop block', exact: true }).click(); }
      if (slug === 'pocket-snake') { await inner.getByRole('button', { name: 'Start game', exact: true }).click(); await expect(inner.getByTestId('score')).toHaveText('1'); }
      if (slug === 'pair-garden') { await inner.getByRole('button', { name: 'Reveal card 1', exact: true }).click(); await inner.getByRole('button', { name: 'Reveal card 2', exact: true }).click(); }
      if (slug === 'merge-2048') {
        const cells = await inner.locator('.merge-board > .merge-tile').evaluateAll(tiles => tiles.map(t => ({ width: (t as HTMLElement).offsetWidth, height: (t as HTMLElement).offsetHeight })));
        expect(cells).toHaveLength(16);
        expect(cells.every(c => c.width >= 44 && Math.abs(c.width - c.height) <= 1)).toBe(true);
        expect(new Set(cells.map(c => c.height)).size).toBeLessThanOrEqual(2);
      }
      const after = await scene.boundingBox();
      expect(after!.width).toBe(before!.width);
      expect(after!.height).toBe(before!.height);
      if (slug === 'pair-garden') {
        const sizes = await inner.locator('.garden-card').evaluateAll(cards => cards.map(c => ({ width: (c as HTMLElement).offsetWidth, height: (c as HTMLElement).offsetHeight })));
        expect(sizes.every(c => Math.abs(c.width - c.height) <= 1)).toBe(true);
        expect(new Set(sizes.map(c => c.height)).size).toBeLessThanOrEqual(2);
      }
      await expect(inner.getByRole('button', { name: 'New game', exact: true })).toBeInViewport();
    }
  }
});
