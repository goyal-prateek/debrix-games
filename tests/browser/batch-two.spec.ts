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
  await expect(
    inner.getByRole("button", { name: "Show a hint", exact: true }),
  ).toBeEnabled();
  await expect(inner.locator(".original-game")).toHaveAttribute(
    "data-embedded",
    "true",
  );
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

test("Pocket Hoops scores a real basket, pauses flight and ends after three misses", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/originals/pocket-hoops/");
  await page.getByRole("button", { name: "Shoot", exact: true }).click();
  await page.clock.runFor(250);
  const ball = page.locator(".hoops-ball");
  expect(await ball.getAttribute("transform")).not.toBe("translate(80 262)");
  await page.getByRole("button", { name: "Pause game", exact: true }).click();
  const position = await ball.getAttribute("transform");
  await page.clock.runFor(1000);
  expect(await ball.getAttribute("transform")).toBe(position);
  await page
    .getByRole("button", { name: "Resume game", exact: true })
    .last()
    .click();
  await page.clock.runFor(1600);
  await expect(page.getByTestId("score")).toHaveText("1");
  await page.getByRole("button", { name: "Next shot", exact: true }).click();
  for (let miss = 0; miss < 3; miss++) {
    for (let aim = 0; aim < 12; aim++)
      await page
        .getByRole("button", { name: "Aim right", exact: true })
        .click();
    await page.getByRole("button", { name: "Shoot", exact: true }).click();
    await page.clock.runFor(4200);
    await expect(
      page.locator(".original-scores > div").nth(1).locator("strong"),
    ).toHaveText(`${miss + 1} / 3`);
    if (miss < 2)
      await page
        .getByRole("button", { name: "Try again", exact: true })
        .click();
  }
  await expect(
    page.getByRole("heading", { name: "A little more arc next time." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Play again", exact: true }).click();
  await expect(page.getByTestId("score")).toHaveText("0");
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
});

test("Pocket Hoops touch aiming, narrow frame, restart and accessibility work", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/qa/originals/pocket-hoops/");
  await page.getByRole("button", { name: "Play now" }).click();
  const inner = page.frameLocator("iframe");
  await expect(
    inner.getByRole("button", { name: "Shoot", exact: true }),
  ).toBeEnabled();
  await expect(inner.locator(".original-game")).toHaveAttribute(
    "data-embedded",
    "true",
  );
  expect(
    await inner
      .locator("body")
      .evaluate(
        (el) => el.scrollWidth <= innerWidth && el.scrollHeight <= innerHeight,
      ),
  ).toBe(true);
  const rect = (await inner.locator(".hoops-court").boundingBox())!;
  const xy = (x: number, y: number) => ({
    x: rect.x + (x / 320) * rect.width,
    y: rect.y + (y / 320) * rect.height,
  });
  const start = xy(80, 262),
    cancel = xy(80, 310),
    target = xy(115, 131);
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(cancel.x, cancel.y);
  await page.mouse.up();
  await expect(
    inner.getByRole("button", { name: "Shoot", exact: true }),
  ).toBeEnabled();
  await page.mouse.move(start.x, start.y);
  await page.mouse.down();
  await page.mouse.move(target.x, target.y, { steps: 5 });
  await page.mouse.up();
  await expect(inner.getByTestId("score")).toHaveText("1", { timeout: 4000 });
  await page.getByRole("button", { name: "Restart", exact: true }).click();
  await page.getByRole("button", { name: "Restart game", exact: true }).click();
  await expect(inner.getByTestId("score")).toHaveText("0");
  await page.goto("/originals/pocket-hoops/");
  const a11y = await new AxeBuilder({ page })
    .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
    .analyze();
  expect(a11y.violations).toEqual([]);
  await page.setViewportSize({ width: 844, height: 390 });
  await expect(
    page.getByRole("button", { name: "New game", exact: true }),
  ).toBeInViewport();
  expect(
    await page.evaluate(
      () =>
        document.documentElement.scrollHeight <= innerHeight &&
        document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.getByRole("button", { name: "Shoot", exact: true }).click();
  await expect(page.getByTestId("score")).toHaveText("1", { timeout: 4000 });
  expect(
    await page
      .locator(".hoops-scored")
      .evaluate((el) => getComputedStyle(el).animationName),
  ).toBe("none");
  await page.reload();
  await expect(page.getByTestId("score")).toHaveText("0");
});

test("Orbit Dodge moves, freezes on pause, clears held input and retries after collision", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/originals/orbit-dodge/");
  await page
    .getByRole("button", { name: "Start dodging", exact: true })
    .click();
  const arena = page.locator(".dodge-arena");
  await page.keyboard.down("ArrowRight");
  await page.clock.runFor(250);
  expect(await arena.getAttribute("aria-label")).not.toContain(
    "Orb at 160, 160",
  );
  await page.getByRole("button", { name: "Pause game", exact: true }).click();
  const position = await arena.getAttribute("aria-label");
  await page.clock.runFor(1500);
  expect(await arena.getAttribute("aria-label")).toBe(position);
  await page
    .getByRole("button", { name: "Resume game", exact: true })
    .last()
    .click();
  await page.clock.runFor(100);
  expect((await arena.getAttribute("aria-label"))!.split(". ")[1]).toBe(
    position!.split(". ")[1],
  );
  await page.keyboard.up("ArrowRight");
  await page.clock.runFor(8000);
  await expect(
    page.getByRole("button", { name: "Play again", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Play again", exact: true }).click();
  await expect(page.getByTestId("score")).toHaveText("0");
  await expect(arena).toHaveAttribute("aria-label", /Orb at 160, 160/);
  await page.reload();
  await expect(
    page.getByRole("button", { name: "Start dodging", exact: true }),
  ).toBeVisible();
  expect(
    await page.evaluate(() => localStorage.length + sessionStorage.length),
  ).toBe(0);
});

test("Orbit Dodge fits mobile, accepts arena dragging, parent restart and reduced motion", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/qa/originals/orbit-dodge/");
  await page.getByRole("button", { name: "Play now" }).click();
  const inner = page.frameLocator("iframe");
  await inner
    .getByRole("button", { name: "Start dodging", exact: true })
    .click();
  await expect(inner.locator(".original-game")).toHaveAttribute(
    "data-embedded",
    "true",
  );
  expect(
    await inner
      .locator("body")
      .evaluate(
        (el) => el.scrollHeight <= innerHeight && el.scrollWidth <= innerWidth,
      ),
  ).toBe(true);
  const arena = inner.locator(".dodge-arena"),
    box = (await arena.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height * 0.6, {
    steps: 4,
  });
  await expect(arena).not.toHaveAttribute("aria-label", /Orb at 160, 160/);
  await page.mouse.up();
  await page.getByRole("button", { name: "Restart", exact: true }).click();
  await page.getByRole("button", { name: "Restart game", exact: true }).click();
  await expect(
    inner.getByRole("button", { name: "Start dodging", exact: true }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Stop game", exact: true }).click();
  await expect(page.locator("iframe")).toHaveCount(0);
  await page.goto("/originals/orbit-dodge/");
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
  await page
    .getByRole("button", { name: "Start dodging", exact: true })
    .click();
  await expect(page.getByTestId("score")).not.toHaveText("0");
});
