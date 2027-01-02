import { expect, test } from "@playwright/test";

test("the home pet reacts, survives scrolling and switches to a still", async ({
  page,
}) => {
  const glbs = [];
  page.on("request", (r) => {
    if (r.url().endsWith(".glb")) glbs.push(r.url());
  });
  await page.setViewportSize({ width: page.viewportSize().width, height: 600 });
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto("/");
  const canvas = page.locator(".model canvas");
  await expect(canvas).toHaveCSS("opacity", "1", { timeout: 20000 });
  await page.locator(".model").click();
  await expect(page.locator(".love")).toBeVisible();
  await page.evaluate(() =>
    window.scrollTo({ top: document.body.scrollHeight, behavior: "instant" }),
  );
  await expect(canvas).not.toBeInViewport();
  await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  await expect(canvas).toBeInViewport();
  await expect(page.locator(".love")).toHaveCount(0);
  expect(glbs).toHaveLength(1);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(canvas).toHaveCSS("opacity", "0");
  await expect(page.locator(".model img")).toHaveCSS("opacity", "1");
});

test("one 3D canvas handles rotation, picking up, expressions and all pets", async ({
  page,
}) => {
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/pets");
  const names = await page.locator(".petcard h2").allTextContents();
  await page.locator(".petcard").first().click();
  await page.getByText("Enable 3D").click();
  const canvas = page.locator(".turntable canvas");
  const original = await canvas.elementHandle();
  const moves = page.locator(".moves button");
  for (const [index, name] of names.entries()) {
    if (index) await page.getByRole("button", { name: "Next pet" }).click();
    await expect(page.locator(".profile h2")).toHaveText(name);
    await expect(canvas).toHaveCSS("opacity", "1", { timeout: 20000 });
    await expect(canvas).toHaveCount(1);
    expect(await original.evaluate((el) => el.isConnected)).toBe(true);
    await canvas.press("ArrowRight");
    await expect(moves).toHaveCount(8);
    for (const move of await moves.all()) {
      await move.click();
      await expect(move).toHaveAttribute("aria-pressed", "true");
    }
    await page.getByRole("button", { name: "Reset view" }).click();
    await expect(moves.first()).toHaveAttribute("aria-pressed", "true");
  }
  await page.getByRole("button", { name: "Next pet" }).click();
  await page
    .getByRole("button", { name: "Expressions" })
    .click({ timeout: 20000 });
  await expect(moves).toHaveCount(8);
  for (const face of await moves.all()) {
    await face.click();
    await expect(face).toHaveAttribute("aria-pressed", "true");
  }
  await page.getByRole("button", { name: "Animations" }).click();
  await page.getByRole("button", { name: "Pet Mochi", exact: true }).click();
  await expect(page.locator(".reaction-note")).toContainText("more");
  await page.getByRole("button", { name: "Shake", exact: true }).click();
  await expect(page.locator(".reaction-note")).toContainText("milkshake");
  await expect(page.locator(".reaction-note")).toContainText("scrambled");
  await expect(page.locator(".reaction-note")).toContainText("Make it up");
  await page.getByRole("button", { name: "Pet Mochi", exact: true }).click();
  await page.getByRole("button", { name: "Picked up" }).click();
  await canvas.dragTo(canvas, {
    sourcePosition: { x: 100, y: 120 },
    targetPosition: { x: 180, y: 85 },
  });
  await expect(moves.first()).toHaveAttribute("aria-pressed", "true");
  await page.keyboard.press("Escape");
  await expect(canvas).toHaveCount(0);
  expect(errors).toEqual([]);
});
