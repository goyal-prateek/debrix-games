import { test, expect } from "@playwright/test";
import { probe } from "./helpers/audioProbe";
import { garden, hint, clearArrow } from "../../src/games/arrows/rules";
test.use({ hasTouch: true, viewport: { width: 390, height: 844 } });
const slugs = [
  "merge-2048",
  "perfect-stack",
  "pocket-snake",
  "pair-garden",
  "arrow-garden",
  "pocket-hoops",
  "orbit-dodge",
  "block-grove",
];
for (const slug of slugs)
  test(`${slug} has gesture-only quiet audio, a working mute, pause and fresh-session reset`, async ({
    page,
  }) => {
    await probe(page);
    await page.goto(`/originals/${slug}/`);
    const mute = page.getByRole("button", { name: "Mute sound", exact: true });
    await expect(mute).toBeEnabled();
    expect(await page.evaluate(() => window.__gameAudio.contexts.length)).toBe(
      0,
    );
    async function act(first: boolean) {
      if (slug === "merge-2048")
        await page
          .getByRole("button", {
            name: first ? "Move left" : "Move down",
            exact: true,
          })
          .tap();
      if (slug === "perfect-stack")
        await page
          .getByRole("button", {
            name: first ? "Start stacking" : "Drop block",
            exact: true,
          })
          .tap();
      if (slug === "pocket-snake") {
        if (first)
          await page
            .getByRole("button", { name: "Start game", exact: true })
            .tap();
        else await expect(page.getByTestId("score")).toHaveText("1");
      }
      if (slug === "pair-garden")
        await page
          .getByRole("button", {
            name: `Reveal card ${first ? 1 : 2}`,
            exact: true,
          })
          .tap();
      if (slug === "arrow-garden") {
        let state = garden(0);
        const initial = hint(state)!;
        if (!first) state = clearArrow(state, initial);
        await page.locator(`[data-arrow-id="${hint(state)}"]`).tap();
      }
      if (slug === "pocket-hoops") {
        if (!first) {
          await expect(page.getByTestId("score")).toHaveText("1");
          await page
            .getByRole("button", { name: "Next shot", exact: true })
            .tap();
        }
        await page.getByRole("button", { name: "Shoot", exact: true }).tap();
      }
      if (slug === "orbit-dodge") {
        if (first)
          await page
            .getByRole("button", { name: "Start dodging", exact: true })
            .tap();
        else await expect(page.getByTestId("score")).not.toHaveText("0");
      }
      if (slug === "block-grove") {
        await page.locator(`[data-cell="${first ? 0 : 1}"]`).tap();
        await page
          .getByRole("button", { name: "Place piece", exact: true })
          .tap();
      }
    }
    await act(true);
    await expect
      .poll(() => page.evaluate(() => window.__gameAudio.starts))
      .toBeGreaterThan(0);
    await expect
      .poll(() => page.evaluate(() => window.__gameAudio.peak))
      .toBeGreaterThan(0.0001);
    expect(await page.evaluate(() => window.__gameAudio.peak)).toBeLessThan(
      0.15,
    );
    await mute.tap();
    await expect(
      page.getByRole("button", { name: "Unmute sound", exact: true }),
    ).toHaveAttribute("aria-pressed", "true");
    await expect
      .poll(() =>
        page.evaluate(() => window.__gameAudio.contexts.map((c) => c.state)),
      )
      .toEqual(["suspended"]);
    const count = await page.evaluate(() => window.__gameAudio.starts);
    await act(false);
    await page.getByRole("button", { name: "Pause game", exact: true }).tap();
    await expect
      .poll(() => page.evaluate(() => window.__gameAudio.contexts[0].state))
      .toBe("suspended");
    expect(await page.evaluate(() => window.__gameAudio.starts)).toBe(count);
    await page.getByRole("button", { name: "Unmute sound", exact: true }).tap();
    await expect(
      page.getByRole("button", { name: "Mute sound", exact: true }),
    ).toHaveAttribute("aria-pressed", "false");
    expect(
      await page.evaluate(() => window.__gameAudio.contexts[0].state),
    ).toBe("suspended");
    expect(await page.evaluate(() => window.__gameAudio.starts)).toBe(count);
    await page
      .getByRole("button", { name: "Resume game", exact: true })
      .last()
      .tap();
    await expect
      .poll(() => page.evaluate(() => window.__gameAudio.contexts[0].state))
      .toBe("running");
    await page.dispatchEvent("body", "pagehide", { bubbles: true });
    await expect
      .poll(() => page.evaluate(() => window.__gameAudio.contexts[0].state))
      .toBe("closed");
    await page.reload();
    await expect(
      page.getByRole("button", { name: "Mute sound", exact: true }),
    ).toBeEnabled();
    expect(await page.evaluate(() => window.__gameAudio.contexts.length)).toBe(
      0,
    );
  });
test("audio API failure keeps gameplay and mute controls usable", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.AudioContext = class {
      constructor() {
        throw Error("Audio unavailable");
      }
    } as unknown as typeof AudioContext;
  });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/originals/pair-garden/");
  await page.getByRole("button", { name: "Reveal card 1", exact: true }).tap();
  await expect(page.locator(".card-open")).toHaveCount(1);
  await page.getByRole("button", { name: "Mute sound", exact: true }).tap();
  await page.getByRole("button", { name: "Unmute sound", exact: true }).tap();
  expect(errors).toEqual([]);
});
test("Ridge Run master mute silences music and effects without changing the drive", async ({
  page,
}) => {
  await probe(page);
  await page.goto("/originals/ridge-run/");
  await page.getByRole("button", { name: "Start driving", exact: true }).tap();
  await expect
    .poll(() =>
      page.evaluate(() => window.__gameAudio.contexts.map((c) => c.state)),
    )
    .toEqual(["running"]);
  await page.getByRole("button", { name: "Mute sound", exact: true }).tap();
  await expect
    .poll(() =>
      page.evaluate(() => window.__gameAudio.contexts.map((c) => c.state)),
    )
    .toEqual(["suspended"]);
  await expect(page.locator(".ridge-prototype")).toHaveAttribute(
    "data-mode",
    "driving",
  );
  await page.getByRole("button", { name: "Unmute sound", exact: true }).tap();
  await expect
    .poll(() =>
      page.evaluate(() => window.__gameAudio.contexts.map((c) => c.state)),
    )
    .toEqual(["running"]);
  await page.getByRole("button", { name: "Pause", exact: true }).tap();
  await expect
    .poll(() =>
      page.evaluate(() => window.__gameAudio.contexts.map((c) => c.state)),
    )
    .toEqual(["suspended"]);
});

test("2048 never replays muted queued moves when unmuted before tiles settle", async ({
  page,
}) => {
  await probe(page);
  await page.clock.install();
  await page.goto("/originals/merge-2048/");
  await page.addStyleTag({
    content: ".merge-moving { animation-play-state: paused !important; }",
  });
  await page.getByRole("button", { name: "Mute sound", exact: true }).tap();
  await page.getByRole("button", { name: "Move left", exact: true }).tap();
  await page.getByRole("button", { name: "Move down", exact: true }).tap();
  await page.getByRole("button", { name: "Unmute sound", exact: true }).tap();
  const board = page.getByTestId("merge-board");
  await expect
    .poll(async () => {
      await page.clock.runFor(250);
      return board.getAttribute("data-sliding");
    })
    .toBe("false");
  await expect(page.getByTestId("score")).toHaveText("4");
  expect(await page.evaluate(() => window.__gameAudio.starts)).toBe(0);
  await page.getByRole("button", { name: "Move up", exact: true }).tap();
  await expect(board).toHaveAttribute("data-sliding", "true");
  await expect
    .poll(async () => {
      await page.clock.runFor(250);
      return board.getAttribute("data-sliding");
    })
    .toBe("false");
  expect(await page.evaluate(() => window.__gameAudio.starts)).toBeGreaterThan(
    0,
  );
});
