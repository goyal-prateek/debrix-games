import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import {
  garden,
  hint,
  clearArrow,
  canExit,
} from "../../src/games/arrows/rules";

test("Arrow Garden explains blocked tips, animates a clear exit, hints and pauses", async ({
  page,
}) => {
  await page.goto("/originals/arrow-garden/");
  let state = garden(0);
  const blocked = state.arrows.find((a) => !canExit(state, a.id))!;
  await page.locator(`[data-arrow-id="${blocked.id}"]`).click();
  await expect(page.getByTestId("score")).toHaveText("0");
  await expect(
    page
      .getByText("That path is blocked. Try another tip.", { exact: true })
      .first(),
  ).toBeVisible();
  await page.getByRole("button", { name: "Show a hint", exact: true }).click();
  const id = hint(state)!;
  await expect(page.locator(`[data-arrow-id="${id}"]`)).toHaveClass(
    /arrow-hint/,
  );
  await page.locator(`[data-arrow-id="${id}"]`).focus();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("score")).toHaveText("1");
  await expect(page.locator(".arrow-exiting")).toHaveCount(0);
  await page.getByRole("button", { name: "Pause game", exact: true }).click();
  await expect(page.locator(".arrow-tip:enabled")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Resume game", exact: true })
    .last()
    .click();
  state = clearArrow(state, id);
  while (hint(state) !== null) {
    const next = hint(state)!;
    await page.locator(`[data-arrow-id="${next}"]`).click();
    state = clearArrow(state, next);
  }
  await expect(
    page.getByRole("button", { name: "Next garden", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Next garden", exact: true }).click();
  await expect(
    page.locator(".original-scores > div").nth(1).locator("strong"),
  ).toHaveText("2 / 20");
  await page.reload();
  await expect(page.getByTestId("score")).toHaveText("0");
  await expect(
    page.locator(".original-scores > div").nth(1).locator("strong"),
  ).toHaveText("1 / 20");
  expect(
    await page.evaluate(() => ({
      local: localStorage.length,
      session: sessionStorage.length,
    })),
  ).toEqual({ local: 0, session: 0 });
});

test("Arrow Garden completes all twenty verified layouts with reduced motion", async ({
  page,
}) => {
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/originals/arrow-garden/");
  for (let level = 0; level < 20; level++) {
    let state = garden(level);
    while (hint(state) !== null) {
      const id = hint(state)!;
      await page.locator(`[data-arrow-id="${id}"]`).click();
      state = clearArrow(state, id);
    }
    await expect(page.getByTestId("score")).toHaveText(
      String(state.arrows.length),
    );
    if (level < 19)
      await page
        .getByRole("button", { name: "Next garden", exact: true })
        .click();
  }
  await expect(
    page.getByRole("heading", { name: "Every garden, a little clearer." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Play again", exact: true }).click();
  await expect(page.getByTestId("score")).toHaveText("0");
});

test("Arrow Garden mobile targets, candidate player, accessibility and restart work", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/qa/originals/arrow-garden/");
  await page.getByRole("button", { name: "Play now" }).click();
  const inner = page.frameLocator("iframe");
  await expect(inner.getByRole("button", { name: "Show a hint", exact: true })).toBeEnabled();
  await expect(inner.locator(".original-game")).toHaveAttribute("data-embedded", "true");
  expect(
    await inner
      .locator(".arrow-tip")
      .evaluateAll((tips) =>
        tips.every(
          (t) =>
            t.getBoundingClientRect().width >= 44 &&
            t.getBoundingClientRect().height >= 44,
        ),
      ),
  ).toBe(true);
  expect(
    await inner
      .locator("body")
      .evaluate(
        (el) => el.scrollHeight <= innerHeight && el.scrollWidth <= innerWidth,
      ),
  ).toBe(true);
  const id = hint(garden(0))!;
  await inner.locator(`[data-arrow-id="${id}"]`).click();
  await expect(inner.getByTestId("score")).toHaveText("1");
  await page.getByRole("button", { name: "Restart", exact: true }).click();
  await page.getByRole("button", { name: "Restart game", exact: true }).click();
  await expect(inner.getByTestId("score")).toHaveText("0");
  await page.getByRole("button", { name: "Expand", exact: true }).click();
  await expect(inner.getByTestId("arrow-board")).toBeVisible();
  await page.getByRole("button", { name: "Stop game", exact: true }).click();
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.goto("/originals/arrow-garden/");
  const results = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(results.violations).toEqual([]);
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(
    page.getByRole("button", { name: "New game", exact: true }),
  ).toBeInViewport();
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollWidth <= innerWidth &&
        document.documentElement.scrollHeight <= innerHeight,
    ),
  ).toBe(true);
});
