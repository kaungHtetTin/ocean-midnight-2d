import { test, expect } from "@playwright/test";

test("admin announcement persists, scrolls below the app bar and updates without reloading", async ({ page, context }) => {
  await page.goto("/admin/settings");
  await page.locator("#password").fill(process.env.ADMIN_INITIAL_PASSWORD!);
  await page.locator('form button[type="submit"]').click();
  const editor = page.locator(".announcement-editor");
  const input = editor.locator("textarea");
  const message = "တပင်ရွှေထီး ကြေညာချက် <img src=x onerror=alert(1)>";
  await input.fill(message);
  await editor.getByRole("button").click();
  await expect(editor.getByRole("status")).toBeVisible();
  await page.reload();
  await expect(input).toHaveValue(message);

  const home = await context.newPage();
  await home.goto("/");
  const banner = home.locator(".announcement-banner");
  await expect(banner).toHaveText(message);
  await expect(banner.locator("img")).toHaveCount(0);
  const bounds = await banner.boundingBox();
  const appBar = await home.locator(".topbar").boundingBox();
  expect(bounds!.y).toBeCloseTo(appBar!.y + appBar!.height, 0);
  await expect(home.locator(".announcement-marquee")).toHaveCSS("animation-name", "announcement-scroll");
  await banner.focus();
  await expect(home.locator(".announcement-marquee")).toHaveCSS("animation-play-state", "paused");
  await home.emulateMedia({ reducedMotion: "reduce" });
  await expect(home.locator(".announcement-marquee")).toHaveCSS("animation-name", "none");
  await home.emulateMedia({ reducedMotion: "no-preference" });

  await page.bringToFront();
  const updated = "အသိပေးကြေညာချက် ".repeat(30).trim();
  await input.fill(updated);
  await editor.getByRole("button").click();
  await expect(editor.getByRole("status")).toBeVisible();
  await home.bringToFront();
  await expect(banner).toHaveText(updated, { timeout: 10000 });
  expect(await home.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);

  await page.bringToFront();
  await input.fill("");
  await editor.getByRole("button").click();
  await expect(editor.getByRole("status")).toBeVisible();
  await home.bringToFront();
  await expect(banner).toHaveCount(0, { timeout: 10000 });
});
