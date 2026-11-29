import { test, expect, type Locator } from "@playwright/test";

// Touch-only events model browsers that cancel/omit compatibility pointer events.
// These are handler regressions, not physical-device touch certification.
async function touch(
  board: Locator,
  type: string,
  points: { identifier: number; clientX: number; clientY: number }[],
  changed = points,
) {
  await board.evaluate(
    (element, { type, points, changed }) => {
      const event = new Event(type, { bubbles: true, cancelable: true });
      Object.defineProperties(event, {
        touches: { value: points },
        changedTouches: { value: changed },
      });
      element.dispatchEvent(event);
    },
    { type, points, changed },
  );
}
const cells = (board: Locator) =>
  board
    .locator(":scope > .merge-tile")
    .evaluateAll((tiles) =>
      tiles.map((tile) => tile.getAttribute("data-value")),
    );

for (const [direction, dx, dy] of [
  ["left", -90, 0],
  ["right", 90, 0],
  ["up", 0, -90],
  ["down", 0, 90],
] as const) {
  test(`touch-only ${direction} swipe moves the embedded board`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.addInitScript(() => {
      Math.random = () => 0.45;
    });
    await page.goto("/play/merge-2048/");
    await page.getByRole("button", { name: "Play now" }).click();
    const inner = page.frameLocator("iframe");
    await expect(
      inner.getByRole("button", { name: "Move left", exact: true }),
    ).toBeEnabled();
    const board = inner.getByTestId("merge-board");
    const before = await cells(board);
    const start = { identifier: 7, clientX: 160, clientY: 160 };
    const end = { identifier: 7, clientX: 160 + dx, clientY: 160 + dy };
    await touch(board, "touchstart", [start]);
    await touch(board, "touchmove", [end]);
    await touch(board, "touchend", [], [end]);
    await expect.poll(() => cells(board)).not.toEqual(before);
    await expect(
      inner.getByRole("button", { name: "Undo move", exact: true }),
    ).toBeEnabled();
  });
}

test("touch and compatibility pointer events apply only one move", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto("/originals/merge-2048/");
  const board = page.getByTestId("merge-board");
  await expect(
    page.getByRole("button", { name: "Move down", exact: true }),
  ).toBeEnabled();
  await board.dispatchEvent("pointerdown", {
    pointerType: "touch",
    pointerId: 1,
    clientX: 160,
    clientY: 110,
  });
  await touch(board, "touchstart", [
    { identifier: 1, clientX: 160, clientY: 110 },
  ]);
  await touch(board, "touchmove", [
    { identifier: 1, clientX: 160, clientY: 210 },
  ]);
  await touch(
    board,
    "touchend",
    [],
    [{ identifier: 1, clientX: 160, clientY: 210 }],
  );
  await board.dispatchEvent("pointerup", {
    pointerType: "touch",
    pointerId: 1,
    clientX: 160,
    clientY: 210,
  });
  await expect(
    page.getByRole("button", { name: "Undo move", exact: true }),
  ).toBeEnabled();
  await page.waitForTimeout(450);
  await expect(page.getByTestId("score")).toHaveText("0");
  await expect(
    board.locator(':scope > .merge-tile[data-value="2"]'),
  ).toHaveCount(3);
});

test("cancelled, short and multi-touch gestures do not move or poison the next swipe", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto("/originals/merge-2048/");
  const board = page.getByTestId("merge-board");
  await expect(
    page.getByRole("button", { name: "Move left", exact: true }),
  ).toBeEnabled();
  const before = await cells(board);
  const start = { identifier: 1, clientX: 160, clientY: 160 };
  const end = { identifier: 1, clientX: 60, clientY: 160 };
  await touch(board, "touchstart", [start]);
  await touch(board, "touchcancel", [], [end]);
  await touch(board, "touchend", [], [end]);
  await touch(board, "touchstart", [start]);
  await touch(board, "touchend", [], [{ ...start, clientX: 165 }]);
  await touch(board, "touchstart", [start]);
  await touch(board, "touchstart", [start, { ...start, identifier: 2 }]);
  await touch(board, "touchend", [], [end]);
  expect(await cells(board)).toEqual(before);
  await touch(board, "touchstart", [start]);
  await touch(board, "touchend", [], [end]);
  await expect(page.getByTestId("score")).toHaveText("4");
});

test("pause clears an unfinished touch and the next swipe still works", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto("/originals/merge-2048/");
  const board = page.getByTestId("merge-board");
  await expect(
    page.getByRole("button", { name: "Move left", exact: true }),
  ).toBeEnabled();
  const start = { identifier: 1, clientX: 160, clientY: 160 };
  const end = { identifier: 1, clientX: 60, clientY: 160 };
  await touch(board, "touchstart", [start]);
  await page.getByRole("button", { name: "Pause game", exact: true }).click();
  await page
    .getByRole("button", { name: "Resume game", exact: true })
    .last()
    .click();
  await touch(board, "touchend", [], [end]);
  await expect(page.getByTestId("score")).toHaveText("0");
  await touch(board, "touchstart", [start]);
  await touch(board, "touchmove", [end]);
  await touch(board, "touchend", [], []);
  await expect(page.getByTestId("score")).toHaveText("4");
  expect(
    await board.evaluate((el) => getComputedStyle(el).webkitUserSelect),
  ).toBe("none");
});

test("mouse dragging still moves the board", async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto("/originals/merge-2048/");
  await expect(
    page.getByRole("button", { name: "Move left", exact: true }),
  ).toBeEnabled();
  const box = (await page.getByTestId("merge-board").boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.8, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.2, box.y + box.height / 2, {
    steps: 6,
  });
  await page.mouse.up();
  await expect(page.getByTestId("score")).toHaveText("4");
});

test("trusted Chromium touch gestures move all four directions without scrolling the page", async ({
  browser,
  browserName,
  baseURL,
}) => {
  test.skip(
    browserName !== "chromium",
    "WebKit automation supplies taps but not native touch drags; handler regressions cover its touch path above.",
  );
  const { devices } = await import("@playwright/test");
  const context = await browser.newContext({ ...devices["Pixel 5"] });
  const page = await context.newPage();
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.addInitScript(() => {
    Math.random = () => 0.45;
  });
  const session = await context.newCDPSession(page);
  for (const [dx, dy] of [
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ]) {
    await page.goto(`${baseURL}/play/merge-2048/`);
    await page.getByRole("button", { name: "Play now" }).tap();
    const inner = page.frameLocator("iframe");
    await expect(
      inner.getByRole("button", { name: "Move left", exact: true }),
    ).toBeEnabled();
    const board = inner.getByTestId("merge-board");
    // CDP touch coordinates do not auto-scroll like Playwright's pointer actions.
    await board.scrollIntoViewIfNeeded();
    await expect(board).toBeInViewport({ ratio: 1 });
    const before = await cells(board);
    const box = (await board.boundingBox())!;
    const start = {
      x: box.x + box.width * (0.5 - dx * 0.3),
      y: box.y + box.height * (0.5 - dy * 0.3),
    };
    const scroll = await page.evaluate(() => scrollY);
    await session.send("Input.dispatchTouchEvent", {
      type: "touchStart",
      touchPoints: [start],
    });
    for (let i = 1; i <= 6; i++)
      await session.send("Input.dispatchTouchEvent", {
        type: "touchMove",
        touchPoints: [
          {
            x: start.x + (dx * box.width * 0.6 * i) / 6,
            y: start.y + (dy * box.height * 0.6 * i) / 6,
          },
        ],
      });
    await session.send("Input.dispatchTouchEvent", {
      type: "touchEnd",
      touchPoints: [],
    });
    await expect.poll(() => cells(board)).not.toEqual(before);
    expect(await page.evaluate(() => scrollY)).toBe(scroll);
  }
  expect(errors).toEqual([]);
  await context.close();
});

test("pointer-only touch screens retain swipe support", async ({ page }) => {
  await page.addInitScript(() => {
    Math.random = () => 0;
  });
  await page.goto("/originals/merge-2048/");
  const board = page.getByTestId("merge-board");
  await expect(
    page.getByRole("button", { name: "Move left", exact: true }),
  ).toBeEnabled();
  await board.dispatchEvent("pointerdown", {
    pointerType: "touch",
    pointerId: 8,
    button: 0,
    clientX: 160,
    clientY: 160,
  });
  await board.dispatchEvent("pointerup", {
    pointerType: "touch",
    pointerId: 8,
    button: 0,
    clientX: 60,
    clientY: 160,
  });
  await expect(page.getByTestId("score")).toHaveText("4");
});
