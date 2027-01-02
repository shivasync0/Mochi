import { expect, test } from "@playwright/test";

test("a graphics interruption keeps the pet visible without reloading it", async ({
  page,
}) => {
  const models = [];
  const errors = [];
  page.on("request", (r) => {
    if (r.url().endsWith(".glb")) models.push(r.url());
  });
  page.on("pageerror", (error) => errors.push(error.message));
  await page.emulateMedia({ reducedMotion: "no-preference" });

  for (const [path, selector] of [
    ["/", ".model"],
    ["/pets", ".turntable"],
    ["/how-it-works", ".study-pet"],
  ]) {
    await page.goto(path);
    if (path === "/pets") await page.locator(".petcard").first().click();
    const preview = page.locator(selector);
    const canvas = preview.locator("canvas").first();
    await expect(canvas).toHaveCSS("opacity", "1", { timeout: 20000 });
    const before = models.length;
    const extension = await canvas.evaluateHandle((el) =>
      el.getContext("webgl2").getExtension("WEBGL_lose_context"),
    );
    await extension.evaluate((ext) => ext.loseContext());
    const portrait = preview.locator("img");
    await expect(portrait).toHaveCSS("opacity", "1");
    await expect(portrait).toHaveJSProperty("complete", true);
    expect(await portrait.evaluate((img) => img.naturalWidth)).toBeGreaterThan(
      0,
    );
    if (path === "/pets") await expect(page.locator(".moves")).toHaveCount(0);
    await extension.evaluate((ext) => ext.restoreContext());
    // At the end of a step the tour deliberately copies the frame to a 2D canvas.
    if (path === "/how-it-works") {
      await expect(portrait).toHaveCSS("opacity", "0", { timeout: 15000 });
      if ((await page.locator(".tour-play").getAttribute("title")) === "Replay")
        await page.locator(".tour-play").click();
    }
    await expect(canvas).toHaveCSS("opacity", "1");
    if (path === "/pets") await expect(page.locator(".moves")).toBeVisible();
    expect(models.length).toBe(before);
    await extension.dispose();
  }
  expect(errors).toEqual([]);
});
