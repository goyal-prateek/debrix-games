import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import sharp from 'sharp';

test('drives with keyboard, pauses deliberately, confirms restart and loses progress on reload', async ({ page }) => {
  const errors: string[] = [];
  page.on('pageerror', error => errors.push(error.message));
  await page.addInitScript(() => {
    const trace: unknown[] = []; (window as any).__ridgeStartTrace = trace;
    const record = (event: string, detail?: unknown) => trace.push({ event, detail, at: performance.now(),
      mode: document.querySelector('.ridge-player')?.getAttribute('data-mode'), focused: document.hasFocus(), visibility: document.visibilityState });
    for (const event of ['focus', 'blur', 'resize']) window.addEventListener(event, () => record(event));
    document.addEventListener('visibilitychange', () => record('visibility'));
    window.addEventListener('keydown', event => record('key', event.code));
    const orientation = matchMedia('(orientation: portrait)');
    orientation.addEventListener('change', () => record('orientation', orientation.matches));
    const raf = requestAnimationFrame; let last = 0; let mode: string | null | undefined;
    window.requestAnimationFrame = callback => raf(time => {
      const next = document.querySelector('.ridge-player')?.getAttribute('data-mode');
      if ((last && time - last > 250) || next !== mode) record('frame', { gap: time - last, next });
      last = time; mode = next; callback(time);
    });
  });
  await page.goto('/originals/ridge-run/');
  await page.getByRole('button', { name: 'Start driving', exact: true }).click();
  await page.keyboard.down('ArrowRight');
  try { await expect.poll(async () => ({
    mode: await page.locator('.ridge-player').getAttribute('data-mode'),
    moving: parseInt(await page.getByTestId('ridge-distance').innerText()) > 5,
  })).toEqual({ mode: 'driving', moving: true }); } catch (error) {
    console.log('Ridge startup trace:', JSON.stringify(await page.evaluate(() => (window as any).__ridgeStartTrace)));
    throw error;
  }
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await page.keyboard.up('ArrowRight');
  const stopped = await page.getByTestId('ridge-distance').innerText();
  const fuelAtPause = await page.getByTestId('ridge-fuel').innerText();
  await page.waitForTimeout(250);
  await expect(page.getByTestId('ridge-distance')).toHaveText(stopped);
  await expect(page.getByTestId('ridge-fuel')).toHaveText(fuelAtPause);
  await expect(page.locator('[data-pedal="gas"]')).toHaveAttribute('aria-pressed', 'false');
  await page.getByRole('button', { name: 'Resume driving', exact: true }).click();
  await page.getByRole('button', { name: 'Restart run' }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  const beforeCancel = await page.getByTestId('ridge-distance').innerText();
  await page.getByRole('button', { name: 'Keep paused' }).click();
  await expect(page.getByTestId('ridge-distance')).toHaveText(beforeCancel);
  await page.getByRole('button', { name: 'Restart run' }).click();
  await page.getByRole('button', { name: 'Start fresh' }).click();
  await expect(page.getByTestId('ridge-distance')).toHaveText('0 m');
  await page.getByRole('button', { name: 'Start driving', exact: true }).click();
  await page.keyboard.down('KeyD');
  await expect.poll(async () => parseInt(await page.getByTestId('ridge-distance').innerText())).toBeGreaterThan(2);
  await page.keyboard.up('KeyD');
  await page.reload();
  await expect(page.getByRole('button', { name: 'Start driving', exact: true })).toBeVisible();
  await expect(page.getByTestId('ridge-distance')).toHaveText('0 m');
  const storage = await page.context().storageState();
  expect(storage.cookies).toEqual([]);
  expect(storage.origins.every(origin => origin.localStorage.length === 0)).toBe(true);
  expect(errors).toEqual([]);
});

test('two touch pedals can be held and cancelled independently', async ({ browser, browserName, baseURL }) => {
  test.skip(browserName !== 'chromium', 'Native multi-touch injection uses Chromium CDP; WebKit pointer handling is covered separately.');
  const context = await browser.newContext({ viewport: { width: 320, height: 568 }, hasTouch: true, isMobile: true });
  const page = await context.newPage();
  await page.goto(`${baseURL}/originals/ridge-run/`);
  await page.getByRole('button', { name: 'Expand game', exact: true }).click();
  await page.getByRole('button', { name: 'Start driving', exact: true }).click();
  const gas = page.locator('[data-pedal="gas"]');
  const brake = page.locator('[data-pedal="brake"]');
  const g = (await gas.boundingBox())!;
  const b = (await brake.boundingBox())!;
  const gasPoint = { x: g.x + g.width / 2, y: g.y + g.height / 2, id: 1 };
  const brakePoint = { x: b.x + b.width / 2, y: b.y + b.height / 2, id: 2 };
  const cdp = await context.newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [gasPoint] });
  await expect.poll(async () => parseInt(await page.getByTestId('ridge-distance').innerText())).toBeGreaterThan(3);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [gasPoint, brakePoint] });
  await expect(gas).toHaveAttribute('aria-pressed', 'true');
  await expect(brake).toHaveAttribute('aria-pressed', 'true');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [gasPoint] });
  await expect(gas).toHaveAttribute('aria-pressed', 'false');
  await expect(brake).toHaveAttribute('aria-pressed', 'true');
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchCancel', touchPoints: [] });
  await expect(brake).toHaveAttribute('aria-pressed', 'false');
  await context.close();
});

test('constant throttle now crashes on the early jumps and retry starts fresh', async ({ page }) => {
  await page.goto('/originals/ridge-run/');
  await page.getByRole('button', { name: 'Start driving', exact: true }).click();
  await page.keyboard.down('ArrowRight');
  await expect(page.getByText('+24 fuel. Keep rolling.', { exact: true })).toBeVisible({ timeout: 12000 });
  await expect(page.getByRole('heading', { name: 'A rough landing.' })).toBeVisible({ timeout: 15000 });
  await page.keyboard.up('ArrowRight');
  const distance = parseInt(await page.getByTestId('ridge-distance').innerText());
  expect(distance).toBeGreaterThan(20); expect(distance).toBeLessThan(200);
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.getByTestId('ridge-distance')).toHaveText('0 m');
  await expect(page.getByTestId('ridge-fuel')).toHaveText('100%');
});

test('countersteering clears the jumps and crosses a suspended bridge; pause freezes its deck', async ({ page }) => {
  // Replay recorded pedal durations with a controlled clock; HUD polling adds input latency.
  await page.clock.install({ time: new Date('2026-11-29T00:00:00Z') });
  await page.addInitScript(() => { Math.random = () => 7 / 0x100000000; });
  await page.goto('/originals/ridge-run/');
  await expect(page.getByRole('button', { name: 'Start driving', exact: true })).toBeEnabled();
  await page.clock.pauseAt(new Date('2026-11-29T00:00:10Z'));
  await page.getByRole('button', { name: 'Start driving', exact: true }).click();
  const replay: [string | null, number][] = [
    ['ArrowRight', 4704], [null, 1072], ['ArrowLeft', 304], [null, 2400],
    ['ArrowRight', 448], [null, 2992], ['ArrowRight', 336], ['ArrowLeft', 1216], [null, 1392],
  ];
  let held: string | null = null;
  for (const [key, duration] of replay) {
    if (held) await page.keyboard.up(held);
    if (key) await page.keyboard.down(key);
    held = key; await page.clock.runFor(duration);
  }
  expect(parseInt(await page.getByTestId('ridge-distance').innerText())).toBeGreaterThanOrEqual(155);
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await page.clock.runFor(32);
  const canvas = page.locator('canvas'); const paused = await canvas.screenshot();
  await page.clock.runFor(1000);
  expect((await canvas.screenshot()).equals(paused)).toBe(true);
  await page.getByRole('button', { name: 'Resume driving', exact: true }).click();
  await page.clock.runFor(8150);
  expect(parseInt(await page.getByTestId('ridge-distance').innerText())).toBeGreaterThanOrEqual(185);
  await expect(page.locator('.ridge-player')).toHaveAttribute('data-mode', 'driving');
  await expect(page.locator('.ridge-contact')).toHaveText('Tires on ground');
});

test('pointer pedals drive at 320px, cancel independently and pause on focus loss', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/originals/ridge-run/');
  await page.getByRole('button', { name: 'Start driving', exact: true }).click();
  const gas = page.locator('[data-pedal="gas"]');
  const brake = page.locator('[data-pedal="brake"]');
  const rect = (await gas.boundingBox())!;
  await page.mouse.move(rect.x + rect.width / 2, rect.y + rect.height / 2);
  await page.mouse.down();
  await expect(gas).toHaveAttribute('aria-pressed', 'true');
  await expect.poll(async () => parseInt(await page.getByTestId('ridge-distance').innerText())).toBeGreaterThan(3);
  await page.keyboard.down('KeyA');
  await expect(brake).toHaveAttribute('aria-pressed', 'true');
  await page.mouse.up();
  await expect(gas).toHaveAttribute('aria-pressed', 'false');
  await expect(brake).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.up('KeyA');
  await page.dispatchEvent('body', 'blur', { bubbles: true });
  await expect(page.getByRole('button', { name: 'Resume driving', exact: true })).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(result.violations).toEqual([]);
  const musicButton = (await page.getByRole('button', { name: 'Mute music' }).boundingBox())!;
  expect(musicButton.y + musicButton.height).toBeLessThanOrEqual(740);
  await page.setViewportSize({ width: 844, height: 390 });
  const landscapePedal = (await gas.boundingBox())!;
  expect(landscapePedal.y + landscapePedal.height).toBeLessThanOrEqual(390);
});

test('reduced motion freezes decorative scenery while the car drives, and pause freezes the scene', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/originals/ridge-run/');
  await page.getByRole('button', { name: 'Start driving', exact: true }).click();
  const canvas = page.getByRole('img', { name: /Pip, a helmeted driver/ });
  // Canvas screenshots stay valid even when focus/scroll leaves the player offscreen.
  await page.evaluate(() => scrollTo(0, document.body.scrollHeight));
  const sky = async () => {
    const image = sharp(await canvas.screenshot());
    const { width, height } = await image.metadata();
    return image.extract({ left: 0, top: 0, width: width!, height: Math.floor(height! * 0.3) }).png().toBuffer();
  };
  const stillSky = await sky();
  await page.keyboard.down('ArrowRight');
  await expect.poll(async () => parseInt(await page.getByTestId('ridge-distance').innerText())).toBeGreaterThan(5);
  expect((await sky()).equals(stillSky)).toBe(true);
  await page.keyboard.up('ArrowRight');
  await page.emulateMedia({ reducedMotion: 'no-preference' });
  await expect.poll(async () => (await sky()).equals(stillSky)).toBe(false);
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  const paused = await canvas.screenshot();
  await page.waitForTimeout(200);
  expect((await canvas.screenshot()).equals(paused)).toBe(true);
});

declare global { interface Window { __ridgeAudioContexts: AudioContext[] } }

test('soft music starts with a gesture, mutes, pauses, resumes, and closes on navigation', async ({ page }) => {
  await page.addInitScript(() => {
    const Original = window.AudioContext;
    window.__ridgeAudioContexts = [];
    window.AudioContext = new Proxy(Original, {
      construct(Target, args) {
        const context = Reflect.construct(Target, args) as AudioContext;
        window.__ridgeAudioContexts.push(context); return context;
      },
    });
  });
  await page.goto('/originals/ridge-run/');
  await expect(page.getByRole('button', { name: 'Start driving', exact: true })).toBeEnabled();
  expect(await page.evaluate(() => window.__ridgeAudioContexts.length)).toBe(0);
  await page.getByRole('button', { name: 'Start driving', exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.__ridgeAudioContexts.map(context => context.state))).toEqual(['running']);
  await page.getByRole('button', { name: 'Mute music' }).click();
  await expect.poll(() => page.evaluate(() => window.__ridgeAudioContexts[0].state)).toBe('suspended');
  await page.getByRole('button', { name: 'Enable music' }).click();
  await expect.poll(() => page.evaluate(() => window.__ridgeAudioContexts[0].state)).toBe('running');
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.__ridgeAudioContexts[0].state)).toBe('suspended');
  await page.getByRole('button', { name: 'Resume driving', exact: true }).click();
  await expect.poll(() => page.evaluate(() => window.__ridgeAudioContexts.map(context => context.state))).toEqual(['running']);
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  await page.dispatchEvent('body', 'pagehide', { bubbles: true });
  await expect.poll(() => page.evaluate(() => window.__ridgeAudioContexts[0].state)).toBe('closed');
  await page.getByRole('link', { name: 'DEBRIX GAMES', exact: true }).click();
  await page.goBack();
  await expect(page.getByRole('button', { name: 'Start driving', exact: true })).toBeVisible();
  await expect(page.getByTestId('ridge-distance')).toHaveText('0 m');
});

test('audio failure leaves the endless game playable', async ({ page }) => {
  await page.addInitScript(() => {
    window.AudioContext = new Proxy(window.AudioContext, { construct() { throw new Error('Audio unavailable for this test'); } });
  });
  await page.goto('/originals/ridge-run/');
  await page.getByRole('button', { name: 'Start driving', exact: true }).click();
  await expect(page.getByText('Music is unavailable right now. You can keep driving.')).toBeVisible();
  await page.keyboard.down('ArrowRight');
  await expect.poll(async () => parseInt(await page.getByTestId('ridge-distance').innerText())).toBeGreaterThan(3);
  await page.keyboard.up('ArrowRight');
});

test('an empty tank ends a stationary run and retry resets fuel and distance', async ({ page }) => {
  await page.clock.install();
  await page.goto('/originals/ridge-run/');
  await page.getByRole('button', { name: 'Start driving', exact: true }).click();
  await page.getByRole('button', { name: 'Mute music' }).click();
  await page.clock.runFor(80000);
  await expect(page.getByRole('heading', { name: 'Out of fuel. A good little run.' })).toBeVisible();
  await expect(page.getByTestId('ridge-fuel')).toHaveText('0%');
  await page.getByRole('button', { name: 'Try again', exact: true }).click();
  await expect(page.getByTestId('ridge-fuel')).toHaveText('100%');
  await expect(page.getByTestId('ridge-distance')).toHaveText('0 m');
});

test('landing bonus pops, pauses with the run, expires and resets with restart and reload', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-29T00:00:00Z') });
  await page.addInitScript(() => { Math.random = () => 7 / 0x100000000; });
  await page.goto('/originals/ridge-run/');
  await expect(page.getByRole('button', { name: 'Start driving', exact: true })).toBeEnabled();
  await page.clock.pauseAt(new Date('2026-11-29T00:00:10Z'));
  await page.getByRole('button', { name: 'Start driving', exact: true }).click();
  await page.keyboard.down('ArrowRight'); await page.clock.runFor(4704);
  await page.keyboard.up('ArrowRight'); await page.clock.runFor(1072);
  await page.keyboard.down('ArrowLeft'); await page.clock.runFor(304);
  await page.keyboard.up('ArrowLeft');
  await expect(page.getByTestId('landing-popup')).toHaveCount(0);
  expect(parseInt(await page.getByTestId('ridge-score').innerText())).toBe(parseInt(await page.getByTestId('ridge-distance').innerText()));
  await page.clock.runFor(1408);
  const popup = page.getByTestId('landing-popup');
  await expect(popup).toContainText('+100');
  await expect(popup).toContainText('2.0s airtime');
  expect(parseInt(await page.getByTestId('ridge-score').innerText()) - parseInt(await page.getByTestId('ridge-distance').innerText())).toBe(100);
  await page.getByRole('button', { name: 'Pause', exact: true }).click();
  const score = await page.getByTestId('ridge-score').innerText();
  await page.clock.runFor(1000);
  await expect(page.getByTestId('ridge-score')).toHaveText(score);
  await expect(popup).toHaveCSS('animation-play-state', 'paused');
  await page.getByRole('button', { name: 'Resume driving', exact: true }).click();
  await page.clock.runFor(2000);
  await expect(popup).toHaveCount(0);
  await page.getByRole('button', { name: 'Restart run' }).click();
  if (await page.getByRole('dialog').isVisible()) await page.getByRole('button', { name: 'Start fresh' }).click();
  await expect(page.getByTestId('ridge-score')).toHaveText('0');
  await expect(page.getByTestId('landing-popup')).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId('ridge-score')).toHaveText('0');
  const storage = await page.context().storageState();
  expect(storage.cookies).toEqual([]);
  expect(storage.origins.every(origin => origin.localStorage.length === 0)).toBe(true);
});

test('landing popup is static with reduced motion and stays clear of the mobile pedals', async ({ page }) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.setViewportSize({ width: 320, height: 740 });
  await page.clock.install({ time: new Date('2026-11-29T00:00:00Z') });
  await page.addInitScript(() => { Math.random = () => 7 / 0x100000000; });
  await page.goto('/originals/ridge-run/');
  await expect(page.getByRole('button', { name: 'Start driving', exact: true })).toBeEnabled();
  await page.clock.pauseAt(new Date('2026-11-29T00:00:10Z'));
  await page.getByRole('button', { name: 'Start driving', exact: true }).click();
  await page.keyboard.down('ArrowRight'); await page.clock.runFor(4704);
  await page.keyboard.up('ArrowRight'); await page.clock.runFor(1072);
  await page.keyboard.down('ArrowLeft'); await page.clock.runFor(304);
  await page.keyboard.up('ArrowLeft'); await page.clock.runFor(1408);
  const popup = page.getByTestId('landing-popup');
  await expect(popup).toBeVisible();
  await expect(popup).toHaveCSS('animation-name', 'none');
  const box = (await popup.boundingBox())!;
  const pedals = (await page.locator('.ridge-pedals').boundingBox())!;
  expect(box.y + box.height).toBeLessThan(pedals.y);
  expect(box.x).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width).toBeLessThanOrEqual(320);
  await page.setViewportSize({ width: 844, height: 390 });
  const landscapeBox = (await popup.boundingBox())!;
  const landscapePedals = (await page.locator('.ridge-pedals').boundingBox())!;
  expect(landscapeBox.y + landscapeBox.height).toBeLessThan(landscapePedals.y);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('expanded mobile play prompts rotation, fits controls, and pauses on rotation and exit', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  // A desktop Chromium window cannot be resized while natively fullscreen.
  // Exercise phone rotation through the browser-window fallback; test native fullscreen separately.
  await page.addInitScript(() => { Object.defineProperty(Element.prototype, 'requestFullscreen', { value: undefined }); });
  await page.goto('/originals/ridge-run/');
  await expect(page.getByText('Expand the game and rotate your phone sideways for a wider view.')).toBeVisible();
  await page.getByRole('button', { name: 'Expand game', exact: true }).click();
  await expect(page.locator('.ridge-prototype')).toHaveAttribute('data-expanded', 'true');
  await expect(page.getByText('Rotate your phone sideways for a wider view.', { exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'Start driving', exact: true }).click();
  await page.keyboard.down('ArrowRight');
  await expect.poll(async () => parseInt(await page.getByTestId('ridge-distance').innerText())).toBeGreaterThan(2);
  await page.setViewportSize({ width: 844, height: 390 });
  await page.keyboard.up('ArrowRight');
  await expect(page.getByRole('button', { name: 'Resume driving', exact: true })).toBeVisible();
  await expect(page.locator('[data-pedal="gas"]')).toHaveAttribute('aria-pressed', 'false');
  const gas = (await page.locator('[data-pedal="gas"]').boundingBox())!;
  expect(gas.y + gas.height).toBeLessThanOrEqual(390);
  const exit = (await page.getByRole('button', { name: 'Exit expanded view', exact: true }).boundingBox())!;
  const resume = (await page.getByRole('button', { name: 'Resume', exact: true }).boundingBox())!;
  expect(resume.x + resume.width).toBeLessThanOrEqual(exit.x);
  expect(exit.x + exit.width).toBeLessThanOrEqual(844);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.getByRole('button', { name: 'Resume driving', exact: true }).click();
  await page.getByRole('button', { name: 'Exit expanded view', exact: true }).click();
  await expect(page.locator('.ridge-prototype')).toHaveAttribute('data-expanded', 'false');
  await expect(page.getByRole('button', { name: 'Resume driving', exact: true })).toBeVisible();
});

test('expanded play works when native fullscreen is unavailable or rejected', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.addInitScript(() => {
    Element.prototype.requestFullscreen = () => Promise.reject(new Error('Fullscreen unavailable'));
  });
  await page.goto('/originals/ridge-run/');
  await page.getByRole('button', { name: 'Expand game', exact: true }).click();
  await expect(page.locator('.ridge-prototype')).toHaveAttribute('data-expanded', 'true');
  await expect(page.getByRole('button', { name: 'Start driving', exact: true })).toBeVisible();
  const start = (await page.getByRole('button', { name: 'Start driving', exact: true }).boundingBox())!;
  expect(start.y + start.height).toBeLessThanOrEqual(740);
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(result.violations).toEqual([]);
  await page.getByRole('button', { name: 'Exit expanded view', exact: true }).click();
  expect(await page.evaluate(() => document.body.style.overflow)).not.toBe('hidden');
  await page.getByRole('button', { name: 'Expand game', exact: true }).click();
  await page.getByRole('button', { name: 'Start driving', exact: true }).click();
  await page.getByRole('button', { name: 'Restart run', exact: true }).click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).not.toBeVisible();
  await expect(page.locator('.ridge-prototype')).toHaveAttribute('data-expanded', 'true');
  await page.keyboard.press('Escape');
  await expect(page.locator('.ridge-prototype')).toHaveAttribute('data-expanded', 'false');
});


test('native fullscreen enters and exits without resuming a paused run', async ({ page }) => {
  await page.goto('/originals/ridge-run/');
  const supported = await page.evaluate(() => !!document.fullscreenEnabled && !!Element.prototype.requestFullscreen);
  await page.getByRole('button', { name: 'Start driving', exact: true }).click();
  await page.getByRole('button', { name: 'Expand game', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Resume driving', exact: true })).toBeVisible();
  if (supported) await expect.poll(() => page.evaluate(() => document.fullscreenElement?.id)).toBe('main');
  await page.getByRole('button', { name: 'Exit expanded view', exact: true }).click();
  await expect(page.locator('.ridge-prototype')).toHaveAttribute('data-expanded', 'false');
  expect(await page.evaluate(() => document.fullscreenElement)).toBeNull();
  await expect(page.getByRole('button', { name: 'Resume driving', exact: true })).toBeVisible();
  if (supported) {
    await page.getByRole('button', { name: 'Expand game', exact: true }).click();
    await expect.poll(() => page.evaluate(() => document.fullscreenElement?.id)).toBe('main');
    await page.getByRole('button', { name: 'Resume driving', exact: true }).click();
    await page.evaluate(() => document.exitFullscreen());
    await expect(page.locator('.ridge-prototype')).toHaveAttribute('data-expanded', 'false');
    await expect(page.getByRole('button', { name: 'Resume driving', exact: true })).toBeVisible();
  }
});

test('share score pauses and snapshots the live run, copies its link, and clears on restart', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'share', { value: undefined });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async (text: string) => { (window as any).__copiedScore = text; } } });
  });
  await page.goto('/originals/ridge-run/?score=999999#old-run');
  await expect(page.getByRole('button', { name: 'Share score', exact: true, includeHidden: true })).toBeDisabled();
  await page.getByRole('button', { name: 'Start driving', exact: true }).click();
  await page.keyboard.down('ArrowRight');
  await expect.poll(async () => parseInt(await page.getByTestId('ridge-distance').innerText())).toBeGreaterThan(2);
  await page.getByRole('button', { name: 'Share score', exact: true }).click();
  await page.keyboard.up('ArrowRight');
  const dialog = page.getByRole('dialog', { name: 'Share your run' });
  await expect(dialog).toBeVisible();
  await expect(page.locator('.ridge-player')).toHaveAttribute('data-mode', 'paused');
  const message = await page.getByRole('textbox', { name: 'Score and game link' }).inputValue();
  const score = await page.getByTestId('ridge-score').innerText();
  expect(message).toContain(`I scored ${score} points`);
  expect(message).not.toContain('999999');
  const url = new URL(await dialog.getByRole('link', { name: 'WhatsApp', exact: true }).getAttribute('href') as string);
  expect(url.origin + url.pathname).toBe('https://wa.me/');
  expect(url.searchParams.get('text')).toBe(message);
  await dialog.getByRole('button', { name: 'Copy score & link' }).click();
  expect(await page.evaluate(() => (window as any).__copiedScore)).toBe(message);
  await expect(dialog.getByRole('status')).toHaveText('Score and link copied.');
  const downloadPromise = page.waitForEvent('download');
  await dialog.getByRole('button', { name: 'Save image', exact: true }).click();
  const download = await downloadPromise;
  expect(download.suggestedFilename()).toBe('ridge-run-score.png');
  await dialog.getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('button', { name: 'Restart run', exact: true }).click();
  await page.getByRole('button', { name: 'Start fresh' }).click();
  await expect(page.getByTestId('ridge-score')).toHaveText('0');
  await expect(page.getByRole('button', { name: 'Share score', exact: true, includeHidden: true })).toBeDisabled();
});

test('native share includes score and URL, handles cancellation, and can share the PNG card', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.addInitScript(() => {
    (window as any).__shares = [];
    (window as any).__shareError = 'AbortError';
    Object.defineProperty(navigator, 'canShare', { value: () => true });
    Object.defineProperty(navigator, 'share', { value: async (data: ShareData) => {
      const error = (window as any).__shareError;
      if (error) throw new DOMException('Test share result', error);
      (window as any).__shares.push(data);
    } });
  });
  await page.goto('/originals/ridge-run/');
  await page.evaluate(() => {
    document.querySelector('link[rel="canonical"]')?.remove();
    const canonical = document.createElement('link'); canonical.rel = 'canonical';
    canonical.href = 'https://games.debrix.io/originals/ridge-run/'; document.head.append(canonical);
  });
  await page.getByRole('button', { name: 'Start driving', exact: true }).click();
  await page.keyboard.down('ArrowRight');
  await expect.poll(async () => parseInt(await page.getByTestId('ridge-distance').innerText())).toBeGreaterThan(2);
  await page.getByRole('button', { name: 'Share score', exact: true }).click();
  await page.keyboard.up('ArrowRight');
  const dialog = page.getByRole('dialog', { name: 'Share your run' });
  const score = await page.getByTestId('ridge-score').innerText();
  await dialog.getByRole('button', { name: 'Share…', exact: true }).click();
  await expect(dialog.getByRole('status')).toBeEmpty();
  await expect(page.locator('.ridge-player')).toHaveAttribute('data-mode', 'paused');
  await page.evaluate(() => { (window as any).__shareError = 'NotAllowedError'; });
  await dialog.getByRole('button', { name: 'Share…', exact: true }).click();
  await expect(dialog.getByRole('status')).toContainText('Sharing unavailable.');
  await page.evaluate(() => { (window as any).__shareError = ''; });
  await dialog.getByRole('button', { name: 'Share…', exact: true }).click();
  const data = await page.evaluate(() => (window as any).__shares[0]);
  expect(data.text).toContain(`I scored ${score} points`);
  expect(data.url).toBe('https://games.debrix.io/originals/ridge-run/');
  await dialog.getByRole('button', { name: 'Share image…', exact: true }).click();
  const image = await page.evaluate(async () => {
    const file = (window as any).__shares[1].files[0] as File;
    const image = await createImageBitmap(file);
    const details = { name: file.name, type: file.type, width: image.width, height: image.height, bytes: file.size };
    image.close(); return details;
  });
  expect(image.name).toBe('ridge-run-score.png'); expect(image.type).toBe('image/png');
  expect(image.width).toBe(1080); expect(image.height).toBe(1920); expect(image.bytes).toBeGreaterThan(1000);
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  const result = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
  expect(result.violations).toEqual([]);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  const state = await page.context().storageState();
  expect(state.cookies).toEqual([]); expect(state.origins.every(origin => !origin.localStorage.length)).toBe(true);
});

test('blocked clipboard leaves a selectable score message and expanded landscape can close sharing', async ({ page }) => {
  await page.setViewportSize({ width: 667, height: 375 });
  await page.addInitScript(() => {
    Object.defineProperty(Element.prototype, 'requestFullscreen', { value: undefined });
    Object.defineProperty(navigator, 'clipboard', { value: { writeText: async () => { throw new Error('Denied'); } } });
  });
  await page.goto('/originals/ridge-run/');
  await page.getByRole('button', { name: 'Expand game', exact: true }).click();
  await page.getByRole('button', { name: 'Start driving', exact: true }).click();
  await page.getByRole('button', { name: 'Share score', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Share your run' });
  await dialog.getByRole('button', { name: 'Copy score & link' }).click();
  await expect(dialog.getByRole('status')).toHaveText('Copy unavailable. Select and copy the text above.');
  const box = (await dialog.boundingBox())!;
  expect(box.y).toBeGreaterThanOrEqual(0); expect(box.y + box.height).toBeLessThanOrEqual(375);
  await page.getByRole('textbox', { name: 'Score and game link' }).focus();
  expect(await page.getByRole('textbox', { name: 'Score and game link' }).evaluate((input: HTMLTextAreaElement) => input.selectionEnd - input.selectionStart)).toBeGreaterThan(20);
  await page.keyboard.press('Escape');
  await expect(dialog).not.toBeVisible();
  await expect(page.locator('.ridge-prototype')).toHaveAttribute('data-expanded', 'true');
  await expect(page.getByRole('button', { name: 'Resume driving', exact: true })).toBeVisible();
});

test('mobile setup offers expansion and rotation before Start, and the result offers sharing beside retry', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/originals/ridge-run/');
  const setup = page.getByRole('region', { name: 'Get ready to drive' });
  await expect(setup).toBeVisible();
  await expect(setup.getByRole('button', { name: 'Expand game', exact: true })).toBeVisible();
  await expect(setup).toContainText('rotate your phone sideways');
  const expand = (await setup.getByRole('button', { name: 'Expand game', exact: true }).boundingBox())!;
  const start = (await setup.getByRole('button', { name: 'Start driving', exact: true }).boundingBox())!;
  expect(expand.y + expand.height).toBeLessThanOrEqual(start.y);
  await page.clock.install();
  await setup.getByRole('button', { name: 'Start driving', exact: true }).click();
  await page.getByRole('button', { name: 'Mute music' }).click();
  await page.clock.runFor(80000);
  const result = page.locator('.ridge-overlay-panel');
  await expect(result.getByRole('button', { name: 'Try again', exact: true })).toBeVisible();
  await expect(result.getByRole('button', { name: 'Share score', exact: true })).toBeVisible();
  await result.getByRole('button', { name: 'Share score', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Share your run' })).toBeVisible();
  expect(await page.getByRole('textbox', { name: 'Score and game link' }).inputValue()).toContain('I scored 0 points');
});

test('mobile Touch Events hold both pedals and release or cancel each finger independently', async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/originals/ridge-run/');
  await page.getByRole('button', { name: 'Start driving', exact: true }).click();
  const touch = async (type: string, pedal: string, identifier: number) => page.evaluate(({ type, pedal, identifier }) => {
    const target = document.querySelector(`[data-pedal="${pedal}"]`)!;
    const event = new Event(type, { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'changedTouches', { value: [{ identifier, target }] });
    return !target.dispatchEvent(event);
  }, { type, pedal, identifier });
  expect(await touch('touchstart', 'gas', 41)).toBe(true);
  expect(await touch('touchstart', 'brake', 42)).toBe(true);
  await expect(page.locator('[data-pedal="gas"]')).toHaveAttribute('aria-pressed', 'true');
  await expect(page.locator('[data-pedal="brake"]')).toHaveAttribute('aria-pressed', 'true');
  await touch('touchend', 'gas', 41);
  await expect(page.locator('[data-pedal="gas"]')).toHaveAttribute('aria-pressed', 'false');
  await expect(page.locator('[data-pedal="brake"]')).toHaveAttribute('aria-pressed', 'true');
  await touch('touchcancel', 'brake', 42);
  await expect(page.locator('[data-pedal="brake"]')).toHaveAttribute('aria-pressed', 'false');
  await touch('touchstart', 'gas', 43);
  await page.keyboard.press('p');
  await expect(page.locator('[data-pedal="gas"]')).toHaveAttribute('aria-pressed', 'false');
});


test('small portrait gameplay keeps both mobile pedals visible and touch focus does not release another finger', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/originals/ridge-run/');
  const start = (await page.getByRole('button', { name: 'Start driving', exact: true }).boundingBox())!;
  expect(start.y + start.height).toBeLessThanOrEqual(568);
  await page.evaluate(() => scrollTo(0, 450));
  await page.getByRole('button', { name: 'Start driving', exact: true }).click();
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(0);
  for (const pedal of ['gas', 'brake']) {
    const button = page.locator(`[data-pedal="${pedal}"]`);
    const box = (await button.boundingBox())!;
    expect(box.y).toBeGreaterThanOrEqual(0); expect(box.y + box.height).toBeLessThanOrEqual(568);
    expect(await button.evaluate(element => {
      const box = element.getBoundingClientRect();
      return document.elementFromPoint(box.x + box.width / 2, box.y + box.height / 2)?.closest('button') === element;
    })).toBe(true);
  }
  await page.locator('[data-pedal="gas"]').evaluate(target => {
    const event = new Event('touchstart', { bubbles: true, cancelable: true });
    Object.defineProperty(event, 'changedTouches', { value: [{ identifier: 61, target }] });
    target.dispatchEvent(event);
  });
  await page.locator('[data-pedal="gas"]').focus();
  await page.locator('[data-pedal="brake"]').focus();
  await expect(page.locator('[data-pedal="gas"]')).toHaveAttribute('aria-pressed', 'true');
  await page.keyboard.press('p');
});


test('a slow first driving frame is a fresh start, while a later stall pauses deliberately', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-29T00:00:00Z') });
  await page.goto('/originals/ridge-run/');
  await expect(page.getByRole('button', { name: 'Start driving', exact: true })).toBeEnabled();
  await page.clock.pauseAt(new Date('2026-11-29T00:00:10Z'));
  await page.getByRole('button', { name: 'Start driving', exact: true }).click();
  await page.clock.fastForward(500);
  await expect(page.locator('.ridge-player')).toHaveAttribute('data-mode', 'driving');
  await page.clock.runFor(100);
  await page.clock.fastForward(500);
  await expect(page.getByRole('button', { name: 'Resume driving', exact: true })).toBeVisible();
});

test('initial canvas warmup does not pause the run before mobile controls can move the car', async ({ page }) => {
  await page.addInitScript(() => {
    const fill = CanvasRenderingContext2D.prototype.fillRect;
    let delayed = false;
    CanvasRenderingContext2D.prototype.fillRect = function (...args) {
      if (!delayed && this.canvas.closest('.ridge-player')?.getAttribute('data-mode') === 'driving') {
        delayed = true;
        const until = performance.now() + 400;
        while (performance.now() < until) { /* Simulate a slow first mobile canvas render. */ }
      }
      return fill.apply(this, args);
    };
  });
  await page.goto('/originals/ridge-run/');
  await page.getByRole('button', { name: 'Start driving', exact: true }).click();
  await page.keyboard.down('ArrowRight');
  await expect.poll(async () => parseInt(await page.getByTestId('ridge-distance').innerText())).toBeGreaterThan(2);
  await page.keyboard.up('ArrowRight');
});

test('slow initial frame presentation preserves held input before the driving clock starts', async ({ page }) => {
  await page.clock.install({ time: new Date('2026-11-29T00:00:00Z') });
  await page.goto('/originals/ridge-run/');
  await expect(page.getByRole('button', { name: 'Start driving', exact: true })).toBeEnabled();
  await page.clock.pauseAt(new Date('2026-11-29T00:00:10Z'));
  await page.getByRole('button', { name: 'Start driving', exact: true }).click();
  await page.keyboard.down('ArrowRight');
  await page.clock.runFor(16);
  await page.clock.fastForward(500);
  await expect(page.locator('.ridge-player')).toHaveAttribute('data-mode', 'driving');
  await page.clock.runFor(1600);
  expect(parseInt(await page.getByTestId('ridge-distance').innerText())).toBeGreaterThan(2);
  await page.keyboard.up('ArrowRight');
  await page.clock.fastForward(500);
  await expect(page.getByRole('button', { name: 'Resume driving', exact: true })).toBeVisible();
});
