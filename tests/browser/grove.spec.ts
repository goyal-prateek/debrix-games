import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { newGrove, placePiece } from "../../src/games/grove/rules";
test("Block Grove previews, clears a real row, deals and restarts without saved progress", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto("/originals/block-grove/");
  await expect(
    page.getByRole("button", { name: "Shape 1: Seed", exact: true }),
  ).toBeEnabled();
  const cell = page.locator('[data-cell="0"]');
  const before = await cell.boundingBox();
  for (let col = 0; col < 8; col++) {
    await page
      .getByRole("button", {
        name: `Shape ${(col % 3) + 1}: Seed`,
        exact: true,
      })
      .click();
    await page.locator(`[data-cell="${col}"]`).click();
    await expect(page.locator('[data-preview="valid"]')).toHaveCount(1);
    await page
      .getByRole("button", { name: "Place piece", exact: true })
      .click();
    if (col === 0) {
      await cell.click();
      await expect(
        page.getByRole("button", { name: "Place piece", exact: true }),
      ).toBeDisabled();
      await expect(page.locator('[data-preview="invalid"]')).toHaveCount(1);
    }
  }
  await expect(page.getByTestId("score")).toHaveText("18");
  await expect(
    page.locator(".original-scores > div").nth(1).locator("strong"),
  ).toHaveText("1");
  await expect(page.locator(".grove-cell[data-value]")).toHaveCount(0);
  await expect(page.locator(".grove-ghost")).toHaveCount(8);
  const after = await cell.boundingBox();
  expect(after!.width).toBeCloseTo(before!.width, 3);
  expect(after!.height).toBeCloseTo(before!.height, 3);
  await page.getByRole("button", { name: "Pause game", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Place piece", exact: true }),
  ).toBeDisabled();
  await page
    .getByRole("button", { name: "Resume game", exact: true })
    .last()
    .click();
  await cell.focus();
  await page.keyboard.press("ArrowDown");
  await expect(page.locator('[data-cell="8"]')).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(page.getByTestId("score")).toHaveText("19");
  await page.reload();
  await expect(page.getByTestId("score")).toHaveText("0");
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
});
test("Block Grove reaches game over through actual placements and retries", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Math.random = () => 0.999;
  });
  await page.goto("/originals/block-grove/");
  let state = newGrove(() => 0.999);
  while (!state.over) {
    let found = false;
    for (let slot = 0; slot < 3 && !found; slot++)
      for (let row = 0; row < 8 && !found; row++)
        for (let col = 0; col < 8 && !found; col++) {
          const next = placePiece(state, slot, col, row, () => 0.999);
          if (next === state) continue;
          await page
            .getByRole("button", {
              name: `Shape ${slot + 1}: Cross`,
              exact: true,
            })
            .click();
          await page.locator(`[data-cell="${row * 8 + col}"]`).click();
          await page
            .getByRole("button", { name: "Place piece", exact: true })
            .click();
          state = next;
          found = true;
        }
    expect(found).toBe(true);
  }
  await expect(
    page.getByRole("heading", { name: "A lovely little grove." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Play again", exact: true }).click();
  await expect(page.getByTestId("score")).toHaveText("0");
  await expect(page.locator(".grove-cell[data-value]")).toHaveCount(0);
});
test("Block Grove fits a narrow player, drags above the finger, cancels and supports accessibility", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/qa/originals/block-grove/");
  await page.getByRole("button", { name: "Play now" }).click();
  const f = page.frameLocator("iframe");
  await expect(
    f.getByRole("button", { name: "Shape 1: Seed", exact: true }),
  ).toBeEnabled();
  await expect(f.locator(".original-game")).toHaveAttribute(
    "data-embedded",
    "true",
  );
  expect(
    await f
      .locator("body")
      .evaluate(
        (el) => el.scrollHeight <= innerHeight && el.scrollWidth <= innerWidth,
      ),
  ).toBe(true);
  const shape = f.getByRole("button", { name: "Shape 1: Seed", exact: true }),
    offer = (await shape.boundingBox())!,
    board = (await f.locator(".grove-board").boundingBox())!;
  expect(offer.height).toBeGreaterThanOrEqual(44);
  expect(offer.width).toBeGreaterThanOrEqual(44);
  await page.mouse.move(offer.x + offer.width / 2, offer.y + offer.height / 2);
  await page.mouse.down();
  await page.mouse.move(
    board.x + board.width * 0.2,
    board.y + board.height * 0.2 + 32,
    { steps: 5 },
  );
  await page.mouse.up();
  await expect(f.getByTestId("score")).toHaveText("1");
  const second = (await f
    .getByRole("button", { name: "Shape 2: Seed", exact: true })
    .boundingBox())!;
  await page.mouse.move(
    second.x + second.width / 2,
    second.y + second.height / 2,
  );
  await page.mouse.down();
  await page.mouse.move(board.x - 12, board.y - 12, { steps: 5 });
  await page.mouse.up();
  await expect(f.getByTestId("score")).toHaveText("1");
  await page.getByRole("button", { name: "Restart", exact: true }).click();
  await page.getByRole("button", { name: "Restart game", exact: true }).click();
  await expect(f.getByTestId("score")).toHaveText("0");
  await page.getByRole("button", { name: "Expand", exact: true }).click();
  expect(
    await f
      .locator("body")
      .evaluate(
        (el) => el.scrollHeight <= innerHeight && el.scrollWidth <= innerWidth,
      ),
  ).toBe(true);
  await page.getByRole("button", { name: "Stop game", exact: true }).click();
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.goto("/originals/block-grove/");
  expect(
    (
      await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze()
    ).violations,
  ).toEqual([]);
  await page.setViewportSize({ width: 844, height: 390 });
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollHeight <= innerHeight &&
        document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator('[data-cell="0"]').click();
  await page.getByRole("button", { name: "Place piece", exact: true }).click();
  expect(
    await page
      .locator(".grove-cell[data-placed]")
      .evaluate((el) => getComputedStyle(el).animationName),
  ).toBe("none");
});
