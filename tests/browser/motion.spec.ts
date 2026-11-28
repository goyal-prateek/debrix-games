import { test, expect } from "@playwright/test";

test("stack uses compositor movement, lands blocks, sheds overhang and pauses feedback", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/originals/perfect-stack/");
  await page
    .getByRole("button", { name: "Start stacking", exact: true })
    .click();
  const moving = page.locator(".moving-block");
  const before = await moving.getAttribute("style");
  await page.clock.runFor(64);
  expect(await moving.getAttribute("style")).not.toBe(before);
  expect(await moving.evaluate((el) => el.style.left)).toBe("0px");
  expect(
    await moving.evaluate((el) => getComputedStyle(el).transform),
  ).not.toBe("none");
  await page.addStyleTag({
    content:
      ".stack-landed, .stack-offcut { animation-duration: 2s !important; }",
  });
  await page.getByRole("button", { name: "Drop block", exact: true }).click();
  await expect(page.getByTestId("score")).toHaveText("1");
  expect(
    await page
      .locator(".stack-landed")
      .evaluate((el) => getComputedStyle(el).animationName),
  ).toBe("stack-land");
  expect(
    await page
      .locator(".stack-offcut")
      .evaluate((el) => getComputedStyle(el).animationName),
  ).toBe("stack-fall");
  await page.getByRole("button", { name: "Pause game", exact: true }).click();
  const times = () =>
    page.locator(".stack-scene").evaluate((el) =>
      el
        .getAnimations({ subtree: true })
        .filter((a) => a.playState === "paused")
        .map((a) => a.currentTime),
    );
  const frozen = await times();
  expect(frozen.length).toBeGreaterThan(0);
  await page.waitForTimeout(100);
  expect(await times()).toEqual(frozen);
});

test("snake interpolates movement, celebrates fruit and freezes transitions while paused", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/originals/pocket-snake/");
  await page.getByRole("button", { name: "Start game", exact: true }).click();
  const head = page.locator(".snake-head");
  expect(
    await head.evaluate((el) => getComputedStyle(el).transitionDuration),
  ).toBe("0.16s");
  // Keep the transition observable under slow CI without changing game timers.
  await page.addStyleTag({
    content: ".snake-segment { transition-duration: 2s !important; }",
  });
  await page.clock.runFor(180);
  expect(
    await head.evaluate((el) => getComputedStyle(el).transitionProperty),
  ).toContain("transform");
  const movement = await head.evaluate((el) => {
    const animation = el.getAnimations()[0];
    animation.pause();
    animation.currentTime = 0;
    const start = el.getBoundingClientRect().x;
    animation.currentTime = 1000;
    const middle = el.getBoundingClientRect().x;
    animation.currentTime = 2000;
    return { start, middle, end: el.getBoundingClientRect().x };
  });
  expect(movement.middle).toBeGreaterThan(movement.start);
  expect(movement.middle).toBeLessThan(movement.end);
  await page.clock.runFor(540);
  await expect(page.getByTestId("score")).toHaveText("1");
  await expect(page.locator(".snake-bite")).toHaveCount(1);
  expect(
    await page
      .locator(".snake-bite span")
      .evaluate((el) => getComputedStyle(el).animationName),
  ).toBe("snake-bite");
  await page.clock.runFor(180);
  await page.getByRole("button", { name: "Pause game", exact: true }).click();
  const position = await head.boundingBox();
  await page.waitForTimeout(120);
  expect(await head.boundingBox()).toEqual(position);
  await page
    .getByRole("button", { name: "Resume game", exact: true })
    .last()
    .click();
  await expect
    .poll(() =>
      head.evaluate((el) =>
        el.getAnimations().some((a) => a.playState === "running"),
      ),
    )
    .toBe(true);
});

test("garden flips both faces, celebrates matches and resets without revealing the new deck", async ({
  page,
}) => {
  await page.clock.install();
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto("/originals/pair-garden/");
  await expect(page.locator(".garden-card-front")).toHaveCount(12);
  await expect(page.locator(".garden-card-back")).toHaveCount(12);
  expect(
    await page
      .locator(".garden-card-front")
      .evaluateAll((faces) =>
        faces.every((face) => getComputedStyle(face).visibility === "hidden"),
      ),
  ).toBe(true);
  await page.addStyleTag({
    content: ".garden-card-turner { transition-duration: 2s !important; }",
  });
  await page
    .getByRole("button", { name: "Reveal card 1", exact: true })
    .click();
  const turner = page.locator(".garden-card-turner").first();
  expect(
    await turner.evaluate((el) => getComputedStyle(el).transitionProperty),
  ).toBe("transform");
  expect(
    await turner.evaluate((el) => getComputedStyle(el).transformStyle),
  ).toBe("preserve-3d");
  const rotations = await turner.evaluate((el) => {
    const animation = el.getAnimations()[0];
    animation.pause();
    animation.currentTime = 0;
    const start = getComputedStyle(el).transform;
    animation.currentTime = 1000;
    const middle = getComputedStyle(el).transform;
    animation.finish();
    return { start, middle, end: getComputedStyle(el).transform };
  });
  expect(rotations.middle).not.toBe(rotations.start);
  expect(rotations.middle).not.toBe(rotations.end);
  await page
    .getByRole("button", { name: "Reveal card 7", exact: true })
    .click();
  await page.getByRole("button", { name: "Pause game", exact: true }).click();
  const secondTurner = page.locator(".garden-card-turner").nth(6);
  const rotation = await secondTurner.evaluate(
    (el) => getComputedStyle(el).transform,
  );
  await page.waitForTimeout(120);
  expect(
    await secondTurner.evaluate((el) => getComputedStyle(el).transform),
  ).toBe(rotation);
  await page
    .getByRole("button", { name: "Resume game", exact: true })
    .last()
    .click();
  await expect(page.getByTestId("score")).toHaveText("1");
  expect(
    await page
      .locator(".card-matched .botanical")
      .first()
      .evaluate((el) => getComputedStyle(el).animationName),
  ).toBe("garden-match");
  await page.getByRole("button", { name: "New game", exact: true }).click();
  await page
    .getByRole("button", { name: "Start new game", exact: true })
    .click();
  await expect(page.getByTestId("score")).toHaveText("0");
  await expect(page.getByRole("button", { name: /^Reveal card / })).toHaveCount(
    12,
  );
  expect(
    await page
      .locator(".garden-card-turner")
      .evaluateAll((cards) =>
        cards.every((c) => c.getAnimations().length === 0),
      ),
  ).toBe(true);
});

test("all three games remove decorative movement for reduced motion", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/originals/perfect-stack/");
  await page
    .getByRole("button", { name: "Start stacking", exact: true })
    .click();
  await page.getByRole("button", { name: "Drop block", exact: true }).click();
  await expect(page.getByTestId("score")).toHaveText("1");
  expect(
    await page
      .locator(".stack-scene")
      .evaluate((el) => el.getAnimations({ subtree: true }).length),
  ).toBe(0);
  await page.goto("/originals/pocket-snake/");
  await page.getByRole("button", { name: "Start game", exact: true }).click();
  await expect(page.getByTestId("score")).toHaveText("1");
  expect(
    await page
      .locator(".snake-head")
      .evaluate((el) => getComputedStyle(el).transitionDuration),
  ).toBe("0s");
  expect(
    await page
      .locator(".snake-board")
      .evaluate((el) => el.getAnimations({ subtree: true }).length),
  ).toBe(0);
  await page.goto("/originals/pair-garden/");
  await page
    .getByRole("button", { name: "Reveal card 1", exact: true })
    .click();
  expect(
    await page
      .locator(".garden-card-turner")
      .first()
      .evaluate((el) => getComputedStyle(el).transitionDuration),
  ).toBe("0s");
});

test("a taller stack keeps the moving block visible inside the mobile player", async ({
  page,
}) => {
  test.setTimeout(60000);
  await page.clock.install();
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/play/perfect-stack/");
  await page.getByRole("button", { name: "Play now" }).click();
  const inner = page.frameLocator("iframe");
  await inner
    .getByRole("button", { name: "Start stacking", exact: true })
    .click();
  const scene = inner.locator(".stack-scene");
  for (let level = 0; level < 12; level++) {
    let gap = Infinity;
    for (let frame = 0; frame < 180; frame++) {
      gap = await scene.evaluate((element) => {
        const moving = element.querySelector(".moving-block")!.getBoundingClientRect();
        const blocks = element.querySelectorAll(".stack-block:not(.moving-block):not(.stack-offcut)");
        const target = blocks[blocks.length - 1].getBoundingClientRect();
        return Math.abs(moving.x - target.x);
      });
      if (gap < 1.5) break;
      await page.clock.runFor(16);
    }
    expect(gap).toBeLessThan(1.5);
    await inner
      .getByRole("button", { name: "Drop block", exact: true })
      .click();
    await expect(inner.getByTestId("score")).toHaveText(String(level + 1));
    const bounds = (await scene.boundingBox())!;
    const moving = (await inner.locator(".moving-block").boundingBox())!;
    expect(moving.y).toBeGreaterThanOrEqual(bounds.y - 1);
    expect(moving.y + moving.height).toBeLessThanOrEqual(
      bounds.y + bounds.height,
    );
  }
  await expect(inner.locator(".stack-blocks")).toHaveAttribute(
    "data-camera",
    "true",
  );
  await page.setViewportSize({ width: 844, height: 390 });
  await expect
    .poll(async () => {
      const bounds = (await scene.boundingBox())!;
      const block = (await inner.locator(".moving-block").boundingBox())!;
      return (
        block.y >= bounds.y - 1 &&
        block.y + block.height <= bounds.y + bounds.height
      );
    })
    .toBe(true);
});
