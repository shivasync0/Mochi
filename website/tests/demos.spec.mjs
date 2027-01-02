import { expect, test } from "@playwright/test";

test("the four feature demos pause, resume, complete and replay", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  // Leave enough content below the first card to scroll it fully out of view.
  await page.setViewportSize({ width: page.viewportSize().width, height: 600 });
  await page.goto("/features");
  const focus = page.locator(".demo.focus");
  await focus.locator("button").click();
  await expect(focus.locator(".controls span")).toHaveText("5s");
  await page.evaluate(() =>
    window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }),
  );
  await expect(focus).not.toBeInViewport();
  await expect(focus.locator("button")).toHaveText("Resume");
  await expect(focus.locator("img")).toHaveCSS(
    "animation-play-state",
    "paused",
  );
  const done = ["Break time!", "Level 4!", "Four in a row!", "Sip now, debug later."];
  for (const [i, label] of done.entries()) {
    const card = page.locator(".demo").nth(i);
    const control = card.locator("button");
    await control.click();
    await expect(control).toHaveText("Pause");
    await expect(card.locator(".illustration b")).toHaveText(label, {
      timeout: 10000,
    });
    await expect(control).toHaveText("Replay");
  }
  const replay = page.locator(".demo.reminder button");
  await replay.click();
  await expect(replay).toHaveText("Pause");
  await replay.click();
  await expect(replay).not.toHaveText("Replay");
});

test("the guided tour can be played manually from download to level up", async ({
  page,
}) => {
  await page.goto("/how-it-works");
  const player = page.locator("#tour-player");
  const play = player.locator(".tour-play");
  const next = player.locator(".tour-next");
  for (const result of [
    "Download preview complete",
    "Pip selected",
    "Time for a five-minute break",
    "30 XP earned",
  ]) {
    await expect(play).toHaveAttribute("title", "Play");
    await play.click();
    if (result === "Pip selected")
      await player.locator('button[title="Pip"]').click();
    await expect(play).toHaveAttribute("title", "Replay", { timeout: 14000 });
    await expect(player.getByRole("status")).toContainText(result);
    await next.click();
  }
  await expect(player.locator(".study-download")).toBeVisible();
  await expect(play).toHaveAttribute("title", "Play");
});

// Listen to real browser playback while leaving the user's output settings alone.
test("sound is opt-in, plays after a demo, and stops on mute", async ({
  page,
}) => {
  await page.addInitScript(() => {
    window.sounds = [];
    const play = HTMLMediaElement.prototype.play;
    HTMLMediaElement.prototype.play = function () {
      this.addEventListener("playing", () => window.sounds.push("playing"), {
        once: true,
      });
      this.addEventListener("ended", () => window.sounds.push("ended"), {
        once: true,
      });
      return play.call(this);
    };
  });
  const audio = page.locator("header .audio");
  const effects = () => page.evaluate(() => window.sounds);
  await page.goto("/features");
  await expect(audio).toHaveAttribute("aria-pressed", "false");
  await audio.click();
  await expect(audio).toHaveAttribute("aria-pressed", "true");
  await expect.poll(effects, { timeout: 15000 }).toContain("playing");
  await page.locator(".xp button").click();
  await expect(page.locator(".xp button")).toHaveText("Replay", {
    timeout: 8000,
  });
  await expect
    .poll(async () => (await effects()).filter((e) => e === "playing").length)
    .toBeGreaterThanOrEqual(4);
  await audio.click();
  await expect(audio).toHaveAttribute("aria-pressed", "false");
  await page.evaluate(() => (window.sounds = []));
  await page.locator(".xp button").click();
  await expect(page.locator(".xp button")).toHaveText("Replay", {
    timeout: 8000,
  });
  expect(await effects()).toEqual([]);
});
