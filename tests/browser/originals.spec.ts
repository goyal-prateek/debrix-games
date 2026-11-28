import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("2048 merges, undoes, starts fresh on reload and confirms a new game", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto("/originals/merge-2048/");
  await expect(page.getByTestId("merge-board")).toBeVisible();
  await page.getByRole("button", { name: "Move left", exact: true }).click();
  await expect(page.getByTestId("score")).toHaveText("4");
  await page.getByRole("button", { name: "Undo move", exact: true }).click();
  await expect(page.getByTestId("score")).toHaveText("0");
  await page.getByRole("button", { name: "Move left", exact: true }).click();
  await page.reload();
  await expect(page.getByTestId("score")).toHaveText("0");
  await expect(
    page.getByRole("button", { name: "Undo move", exact: true }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Move left", exact: true }).click();
  await page.getByRole("button", { name: "Pause game", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Move left", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "Resume game", exact: true })
    .last()
    .click();
  await page.getByRole("button", { name: "New game", exact: true }).click();
  await page.getByRole("button", { name: "Keep playing", exact: true }).click();
  await expect(page.getByTestId("score")).toHaveText("4");
  await page.getByRole("button", { name: "New game", exact: true }).click();
  await page
    .getByRole("button", { name: "Start new game", exact: true })
    .click();
  await expect(page.getByTestId("score")).toHaveText("0");
  expect(
    await page.evaluate(() => ({
      local: localStorage.length,
      session: sessionStorage.length,
    })),
  ).toEqual({ local: 0, session: 0 });
});

test("2048 board fits narrow screens and passes accessibility checks", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/originals/merge-2048/");
  await expect(page.getByTestId("merge-board")).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(results.violations).toEqual([]);
});

test("stack starts, scores a landing, freezes while paused and resets", async ({
  page,
}) => {
  await page.goto("/originals/perfect-stack/");
  await page
    .getByRole("button", { name: "Start stacking", exact: true })
    .click();
  await page.getByRole("button", { name: "Drop block", exact: true }).click();
  await expect(page.getByTestId("score")).toHaveText("1");
  await page.getByRole("button", { name: "Pause game", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Drop block", exact: true }),
  ).toBeDisabled();
  const position = await page.locator(".moving-block").getAttribute("style");
  await page.waitForTimeout(150);
  expect(await page.locator(".moving-block").getAttribute("style")).toBe(
    position,
  );
  await page
    .getByRole("button", { name: "Resume game", exact: true })
    .last()
    .click();
  await page.getByRole("button", { name: "New game", exact: true }).click();
  await page
    .getByRole("button", { name: "Start new game", exact: true })
    .click();
  await expect(page.getByTestId("score")).toHaveText("0");
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(results.violations).toEqual([]);
});

test("snake starts, collects fruit, pauses movement and ends at a wall", async ({
  page,
}) => {
  await page.goto("/originals/pocket-snake/");
  await page.getByRole("button", { name: "Start game", exact: true }).click();
  await expect(page.getByTestId("score")).toHaveText("1", { timeout: 2500 });
  await page.getByRole("button", { name: "Pause game", exact: true }).click();
  const label = await page
    .getByTestId("snake-board")
    .getAttribute("aria-label");
  await page.waitForTimeout(250);
  expect(await page.getByTestId("snake-board").getAttribute("aria-label")).toBe(
    label,
  );
  await page
    .getByRole("button", { name: "Resume game", exact: true })
    .last()
    .click();
  await expect(
    page.getByRole("button", { name: "Play again", exact: true }),
  ).toBeVisible({ timeout: 3000 });
  await page.getByRole("button", { name: "Play again", exact: true }).click();
  await expect(page.getByTestId("score")).toHaveText("0");
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(results.violations).toEqual([]);
});

test("pair garden resolves mismatches, finishes a full game and refreshes without saved progress", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto("/originals/pair-garden/");
  await expect(page.locator(".garden-card")).toHaveCount(12);
  // Fisher-Yates with this fixed random seed produces a repeatable complete deck.
  const { newPairs } = await import("../../src/games/pairs/rules");
  const deck = newPairs(() => 0).deck;
  const other = deck.findIndex((v) => v !== deck[0]);
  await page
    .getByRole("button", { name: "Reveal card 1", exact: true })
    .click();
  await page
    .getByRole("button", { name: `Reveal card ${other + 1}`, exact: true })
    .click();
  await expect(page.locator(".garden-card.card-open")).toHaveCount(2);
  await page.getByRole("button", { name: "Pause game", exact: true }).click();
  await page.waitForTimeout(900);
  await expect(page.locator(".garden-card.card-open")).toHaveCount(2);
  await page
    .getByRole("button", { name: "Resume game", exact: true })
    .last()
    .click();
  await expect(page.locator(".garden-card.card-open")).toHaveCount(0);
  for (const symbol of new Set(deck)) {
    const ids = deck.flatMap((v, i) => (v === symbol ? [i] : []));
    for (const i of ids)
      await page
        .getByRole("button", { name: `Reveal card ${i + 1}`, exact: true })
        .click();
  }
  await expect(
    page.getByRole("heading", { name: "A garden in good company." }),
  ).toBeVisible();
  await expect(page.getByTestId("score")).toHaveText("6");
  await page.reload();
  await expect(page.getByTestId("score")).toHaveText("0");
  expect(await page.evaluate(() => localStorage.length)).toBe(0);
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(results.violations).toEqual([]);
});

test("game controls stay inactive before JavaScript attaches", async ({
  browser,
}) => {
  const context = await browser.newContext({ javaScriptEnabled: false });
  const page = await context.newPage();
  await page.goto("/originals/perfect-stack/");
  await expect(
    page.getByRole("button", { name: "Start stacking", exact: true }),
  ).toBeDisabled();
  await page.goto("/originals/pocket-snake/");
  await expect(
    page.getByRole("button", { name: "Start game", exact: true }),
  ).toBeDisabled();
  await context.close();
});

test("all originals fit a phone rotated to landscape without losing their controls", async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 390 });
  for (const slug of [
    "merge-2048",
    "perfect-stack",
    "pocket-snake",
    "pair-garden",
  ]) {
    await page.goto(`/originals/${slug}/`);
    await expect(page.locator(".original-scores")).toBeVisible();
    expect(
      await page.evaluate(() => ({
        width: document.documentElement.scrollWidth,
        height: document.documentElement.scrollHeight,
      })),
      slug,
    ).toEqual({ width: 844, height: 390 });
    await expect(
      page.getByRole("button", { name: "New game", exact: true }),
    ).toBeInViewport();
  }
});

test("2048 keeps equal square cells and animates only merge destinations", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto("/originals/merge-2048/");
  await expect(page.locator(".merge-tile")).toHaveCount(16);
  const sizes = () =>
    page
      .locator(".merge-tile")
      .evaluateAll((cells) =>
        cells.map((cell) => ({
          width: (cell as HTMLElement).offsetWidth,
          height: (cell as HTMLElement).offsetHeight,
        })),
      );
  await expect
    .poll(async () => (await sizes())[0].width)
    .toBeGreaterThanOrEqual(44);
  const before = await sizes();
  expect(
    Math.max(...before.map((s) => s.height)) -
      Math.min(...before.map((s) => s.height)),
  ).toBeLessThanOrEqual(1);
  expect(before.every((s) => Math.abs(s.width - s.height) <= 1)).toBe(true);
  await page.getByRole("button", { name: "Move left", exact: true }).click();
  await expect(page.getByTestId("score")).toHaveText("4");
  await expect(page.locator('.merge-tile[data-merged="true"]')).toHaveCount(1);
  expect(
    await page
      .locator('.merge-tile[data-merged="true"] span')
      .evaluate((el) => getComputedStyle(el).animationName),
  ).toBe("merge-pop");
  await page.locator(".merge-tile").evaluateAll((cells) =>
    cells.forEach((cell, i) => {
      const value = ["2", "128", "2048", "131072"][i % 4];
      if (cell.firstElementChild) cell.firstElementChild.textContent = value;
      (cell as HTMLElement).dataset.large = String(Number(value) >= 128);
      (cell as HTMLElement).dataset.digits = String(value.length);
    }),
  );
  expect(await sizes()).toEqual(before);
  expect(
    await page
      .locator(".merge-tile")
      .evaluateAll((cells) =>
        cells.every(
          (c) =>
            c.scrollWidth <= c.clientWidth && c.scrollHeight <= c.clientHeight,
        ),
      ),
  ).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(
    await page
      .locator('.merge-tile[data-merged="true"] span')
      .evaluate((el) => getComputedStyle(el).animationName),
  ).toBe("none");
});
