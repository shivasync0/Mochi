import { expect, test } from "@playwright/test";
import { createRequire } from "node:module";

import { readFileSync } from "node:fs";

const profiles = JSON.parse(
  readFileSync(new URL("../generated/profiles.json", import.meta.url), "utf8"),
);
const axe = createRequire(import.meta.url).resolve("axe-core/axe.min.js");
const paths = ["/", "/features", "/pets", "/how-it-works", "/setup"];
const footerLinks = ["Feedback", "Bug%20report"].map(
  (title) => "https://github.com/shivasync0/Mochi/issues/new?title=" + title,
);
const releases = "https://github.com/shivasync0/Mochi/releases";
const beta = releases + "/tag/v0.1.4";
const installer = releases + "/download/v0.1.4/Mochi_0.1.4_x64-setup.exe";

async function checkAccessibility(page) {
  const issues = await page.evaluate(async () => {
    const report = await window.axe.run({
      runOnly: {
        type: "tag",
        values: [
          "wcag2a",
          "wcag2aa",
          "wcag21a",
          "wcag21aa",
          "wcag22aa",
          "best-practice",
        ],
      },
    });
    return report.violations.map((v) => [v.id, v.nodes.map((n) => n.target)]);
  });
  expect(issues, page.url()).toEqual([]);
}

test("both themes, internal links and portrait mode on every page", async ({
  page,
  baseURL,
}) => {
  const assets = [],
    errors = [],
    links = new Set(),
    ids = new Map();
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (r) => {
    const url = new URL(r.url());
    if (url.protocol.startsWith("http") && url.origin !== baseURL)
      errors.push("Unexpected external request to " + url.origin);
    if (/\.(glb|wav)(\?|$)/.test(r.url())) assets.push(r.url());
  });
  page.on("response", (r) => {
    if (r.status() >= 400) errors.push(r.url());
  });

  for (const path of [...paths, "/privacy"]) {
    const response = await page.goto(path);
    expect(response.status()).toBe(200);
    await expect(page.locator("h1")).toBeVisible();
    if (path !== "/privacy")
      await expect(page.locator('nav a[aria-current="page"]')).toHaveAttribute(
        "href",
        path,
      );
    if (["/", "/setup", "/how-it-works"].includes(path)) {
      const download = page.getByRole("link", {
        name: "Download for Windows",
        exact: true,
      });
      await expect(page.locator(".beta-details")).toContainText(
        /v0\.1\.4 · x64 · [\d.]+ MiB/,
      );
      await expect(download).toBeVisible();
      await expect(download).toHaveAttribute("href", installer);
      await expect(page.locator(".beta-details a")).toHaveAttribute(
        "href",
        beta,
      );
      await expect(page.locator(".beta-details")).toContainText(
        "Test signature",
      );
    }
    await page.addScriptTag({ path: axe });
    await page.evaluate(() => document.fonts.ready);
    await checkAccessibility(page);
    await page.getByRole("button", { name: "Switch to dark mode" }).click();
    await expect(page.locator("main")).toHaveClass("night");
    await checkAccessibility(page);
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth,
      ),
      path,
    ).toBe(true);
    if (path === "/setup") {
      for (const summary of await page.locator("summary").all())
        await summary.click();
      await expect(page.locator("details:not([open])")).toHaveCount(0);
      await checkAccessibility(page);
    }
    ids.set(
      path,
      await page.locator("[id]").evaluateAll((nodes) => nodes.map((n) => n.id)),
    );
    for (const href of await page
      .locator("a[href]")
      .evaluateAll((nodes) => nodes.map((n) => n.href)))
      links.add(href);
  }
  for (const href of links) {
    const url = new URL(href);
    if (url.origin !== baseURL) {
      if ([installer, beta, ...footerLinks].includes(href)) continue;
      expect(url.origin).toMatch(
        /^https:\/\/(support|developer)\.microsoft\.com$/,
      );
      continue;
    }
    expect([...paths, "/privacy"]).toContain(url.pathname);
    if (url.hash)
      expect(ids.get(url.pathname), href).toContain(url.hash.slice(1));
  }
  expect(assets).toEqual([]);
  expect(errors).toEqual([]);
});

test("menu navigation preserves the theme and closes after each selection", async ({
  page,
  isMobile,
}) => {
  await page.emulateMedia({ colorScheme: "dark" });
  await page.goto("/");
  const menu = page.getByRole("button", { name: "Open menu" });
  await expect(page.locator("main")).toHaveClass("night");
  for (const path of paths.slice(1).concat("/")) {
    if (isMobile) await menu.click();
    await page.locator('nav a[href="' + path + '"]').click();
    await expect(page).toHaveURL(path);
    if (isMobile) await expect(menu).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("main")).toHaveClass("night");
  }
});

async function tryHandoff(link) {
  // Exercise the fallback without opening or changing an installed pet.
  await link.evaluate((a) =>
    a.addEventListener("click", (e) => e.preventDefault(), { once: true }),
  );
  await link.click();
}

test("all pet handoffs offer setup help and keep browser favorites local", async ({
  page,
  isMobile,
}) => {
  await page.goto("/pets");
  const cards = page.locator(".petcard");
  await expect(cards).toHaveCount(profiles.length);
  await page.addScriptTag({ path: axe });
  for (const [index, { name, id }] of profiles.entries()) {
    const card = cards.nth(index);
    await card.click();
    await expect(page.locator(".profile h2")).toHaveText(name);
    await expect(page.getByText("Enable 3D")).toBeVisible();
    const link = page.locator("a.favorite");
    await expect(link).toHaveAttribute("href", "mochi://pet/" + id);
    await tryHandoff(link);
    await expect(page.locator(".getWindows")).toHaveAttribute(
      "href",
      installer,
    );
    await expect(page.locator(".launchInfo")).toContainText("test certificate");
    await expect(page.locator(".setupHelp")).toHaveAttribute(
      "href",
      "/setup#troubleshooting",
    );
    if (index === 0) await checkAccessibility(page);
    await page.locator(".savePet").click();
    await expect(card.locator(".chosen")).toBeVisible();
    await expect(page.locator(".chosen")).toHaveCount(1);
    if (!isMobile) await expect(card).toBeFocused();
  }
  await page.goto("/");
  await expect(page.locator(".hello")).toContainText(profiles.at(-1).name);
  await page.goto("/pets");
  await page.locator(".petcard").first().click();
  await tryHandoff(page.locator("a.favorite"));
  await page.locator(".setupHelp").click();
  await expect(page).toHaveURL("/setup#troubleshooting");
  await expect(page.locator("#troubleshooting")).toBeInViewport();
});
