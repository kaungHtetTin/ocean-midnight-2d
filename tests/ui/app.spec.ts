import { test, expect } from "@playwright/test";
import type { Page } from "@playwright/test";
import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";

test.beforeEach(() => {
  execFileSync("php", ["tests/lottery-fixture.php", "ui-reset"], {
    env: process.env,
    windowsHide: true,
  });
});
async function login(page: Page) {
  await page.goto("/admin");
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.getByLabel("အကောင့်အမည်", { exact: true }).fill("admin");
  await page
    .getByLabel("စကားဝှက်", { exact: true })
    .fill(process.env.ADMIN_INITIAL_PASSWORD!);
  await page.getByRole("button", { name: "ဝင်ရောက်မည်", exact: true }).click();
  await expect(page).toHaveURL(/\/admin$/);
  await expect(page.getByRole("tab", { name: "Add Result" })).toBeVisible();
}
async function noOverflow(page: Page) {
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
}

test("public calendar, history, cumulative PNG download and navigation", async ({
  page,
}, testInfo) => {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  await page.goto("/");
  await expect(page.locator(".big-result")).toHaveText("72");
  const ticker = page.locator(".market-ticker");
  await expect(ticker).toContainText("တကယ့် SET/VALUE အချက်အလက် မဟုတ်ပါ");
  const initialTicker = await ticker
    .locator(".market-ticker-values")
    .innerText();
  await expect
    .poll(() => ticker.locator(".market-ticker-values").innerText())
    .not.toBe(initialTicker);
  await expect(page.locator(".big-result")).toHaveText("72");
  await expect(page.locator(".draw-card")).toHaveCount(6);
  await expect(page.locator(".latest-dot")).toHaveCount(1);
  await page.evaluate(() => document.fonts.ready);
  await noOverflow(page);
  await page.screenshot({
    path: testInfo.outputPath("home.png"),
    fullPage: true,
  });
  await page
    .getByRole("button", { name: "ထွက်စဉ်ပုံ သိမ်းမယ်", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toBeVisible();
  const downloadEvent = page.waitForEvent("download");
  await page.getByRole("link", { name: "PNG ပုံသိမ်းရန်" }).click();
  const download = await downloadEvent;
  const output = testInfo.outputPath("daily-results.png");
  await download.saveAs(output);
  const png = await readFile(output);
  expect(png.subarray(1, 4).toString()).toBe("PNG");
  expect(png.readUInt32BE(16)).toBe(1080);
  expect(png.readUInt32BE(20)).toBe(1620);
  expect(png.readUInt32BE(16) / png.readUInt32BE(20)).toBeCloseTo(4 / 6);
  await page.getByRole("button", { name: "ပိတ်ရန်", exact: true }).click();
  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "Calendar", exact: true })
    .click();
  await page
    .getByRole("button", { name: "21 October 2026", exact: true })
    .click();
  await expect(page.locator(".draw-card")).toHaveCount(6);
  await expect(page.locator(".draw-number")).toContainText([
    "58",
    "63",
    "71",
    "45",
    "09",
    "76",
  ]);
  await page.screenshot({
    path: testInfo.outputPath("calendar.png"),
    fullPage: true,
  });
  await page.reload();
  await expect(page.locator(".draw-card")).toHaveCount(6);
  await expect(
    page.getByRole("button", { name: "နောက်လ", exact: true }),
  ).toBeDisabled();
  await noOverflow(page);
  await page
    .getByRole("navigation", { name: "Main navigation" })
    .getByRole("link", { name: "History", exact: true })
    .click();
  await expect(page.locator(".history-card")).toHaveCount(2);
  await page.goBack();
  await expect(page).toHaveURL(/date=2026-10-21/);
  await expect(page.locator(".draw-card")).toHaveCount(6);
  expect(errors).toEqual([]);
});

test("admin creates, edits, disables and deletes schedule times", async ({
  page,
}, testInfo) => {
  await login(page);
  await page
    .getByRole("navigation", { name: "Admin navigation" })
    .getByRole("link", { name: "Schedules", exact: true })
    .click();
  await page
    .getByRole("button", { name: "အချိန်အသစ် ထည့်မယ်", exact: true })
    .click();
  await page.getByLabel("ထီထွက်မည့်အချိန်").fill("07:00");
  await page.getByLabel("ခေါင်းစဉ်").fill("နံနက်ပိုင်း");
  await page.getByRole("button", { name: "သိမ်းဆည်းမည်", exact: true }).click();
  await expect(page.locator(".schedule-row")).toHaveCount(7);
  await page
    .getByRole("button", { name: "07:00 AM အချိန်ပြင်ရန်", exact: true })
    .click();
  await page.getByLabel("ထီထွက်မည့်အချိန်").fill("07:30");
  await page.locator(".switch-row input").uncheck();
  await page.getByRole("button", { name: "သိမ်းဆည်းမည်", exact: true }).click();
  await expect(page.locator(".schedule-inactive")).toContainText("07:30 AM");
  await page.screenshot({
    path: testInfo.outputPath("schedules.png"),
    fullPage: true,
  });
  await noOverflow(page);
  await page
    .getByRole("button", { name: "07:30 AM အချိန်ဖျက်ရန်", exact: true })
    .click();
  await page
    .getByRole("button", { name: "အတည်ပြုပြီး ဖျက်မည်", exact: true })
    .click();
  await expect(page.locator(".schedule-row")).toHaveCount(6);
  await page.reload();
  await expect(page.locator(".schedule-row")).toHaveCount(6);
});

test("admin publishes leading zeroes, edits, deletes and logs out", async ({
  page,
}, testInfo) => {
  await login(page);
  await page.getByLabel("2D Result").fill("07");
  await expect(
    page.getByRole("button", { name: "Save Result", exact: true }),
  ).toBeDisabled();
  await page.screenshot({
    path: testInfo.outputPath("admin-results.png"),
    fullPage: true,
  });
  const session = await (await page.request.get("/api/session")).json();
  await page.request.post("/api/admin/schedules", {
    data: { time: "07:00", active: true },
    headers: { "X-CSRF-Token": session.csrfToken },
  });
  await page.reload();
  await page.getByLabel("2D Result").fill("07");
  await page.getByRole("button", { name: "Save Result", exact: true }).click();
  await expect(page.locator(".confirm-result strong")).toHaveText("07");
  await page
    .getByRole("button", { name: "အတည်ပြုပြီး ထုတ်ပြန်မည်", exact: true })
    .click();
  await expect(page.getByRole("status")).toContainText(
    "07 ကို ထုတ်ပြန်ပြီးပါပြီ",
  );
  await page.getByRole("tab", { name: "Edit / Delete", exact: true }).click();
  await expect(page.locator(".admin-result-row")).toHaveCount(3);
  await page
    .getByRole("button", { name: "07:00 AM ဂဏန်းပြင်ရန်", exact: true })
    .click();
  await page.getByLabel("2D Result", { exact: true }).fill("09");
  await page
    .getByRole("button", { name: "Update Result", exact: true })
    .click();
  await expect(
    page.locator(".admin-result-row").filter({ hasText: "07:00 AM" }),
  ).toContainText("09");
  await page
    .getByRole("button", { name: "07:00 AM ဂဏန်းဖျက်ရန်", exact: true })
    .click();
  await page
    .getByRole("button", { name: "အတည်ပြုပြီး ဖျက်မည်", exact: true })
    .click();
  await expect(page.locator(".admin-result-row")).toHaveCount(2);
  await noOverflow(page);
  await page
    .getByRole("navigation", { name: "Admin navigation" })
    .getByRole("link", { name: "Settings", exact: true })
    .click();
  await page.getByRole("button", { name: "Logout", exact: true }).click();
  await expect(page).toHaveURL(/\/admin\/login$/);
  await page.goto("/admin/schedules");
  await expect(page).toHaveURL(/\/admin\/login$/);
});

test("empty historical days display no invented numbers or image", async ({
  page,
}) => {
  await page.goto("/calendar?date=2026-10-20");
  await expect(page.locator(".empty-state")).toBeVisible();
  await expect(page.locator(".draw-card")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "ထွက်စဉ်ပုံ သိမ်းမယ်", exact: true }),
  ).toHaveCount(0);
  await noOverflow(page);
});

test("public screen automatically receives a newly published result", async ({
  page,
  browser,
}, testInfo) => {
  test.skip(
    testInfo.project.name !== "mobile-build",
    "The polling implementation is shared by every viewport.",
  );
  let navigations = 0;
  page.on("request", (request) => {
    if (request.isNavigationRequest()) navigations++;
  });
  await page.goto("/");
  await expect(page.locator(".big-result")).toHaveText("72");
  await expect(page.getByRole("timer")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Refresh now", exact: true }),
  ).toHaveCount(0);
  const adminContext = await browser.newContext({
    baseURL: String(testInfo.project.use.baseURL),
  });
  try {
    const session = await (
      await adminContext.request.get("/api/session")
    ).json();
    const login = await (
      await adminContext.request.post("/api/admin/login", {
        data: {
          username: "admin",
          password: process.env.ADMIN_INITIAL_PASSWORD,
        },
        headers: { "X-CSRF-Token": session.csrfToken },
      })
    ).json();
    const headers = { "X-CSRF-Token": login.csrfToken };
    const schedule = await (
      await adminContext.request.post("/api/admin/schedules", {
        data: { time: "18:15", active: true },
        headers,
      })
    ).json();
    expect(
      (
        await adminContext.request.post("/api/admin/results", {
          data: {
            scheduleId: schedule.schedule.id,
            date: "2026-10-22",
            number: "80",
          },
          headers,
        })
      ).status(),
    ).toBe(201);
    await expect(page.locator(".big-result")).toHaveText("80", {
      timeout: 7_000,
    });
    await expect(page.locator(".draw-card")).toHaveCount(7);
    expect(navigations).toBe(1);
  } finally {
    await adminContext.close();
  }
});

test("background data refresh preserves the selected calendar date without navigation", async ({
  page,
}, testInfo) => {
  let navigations = 0;
  page.on("request", (request) => {
    if (request.isNavigationRequest()) navigations++;
  });
  await page.goto("/calendar?date=2026-10-21");
  await expect(page.locator(".draw-number").first()).toHaveText("58");
  await expect(page.getByRole("timer")).toHaveCount(0);
  const response = await page.request.get("/api/results?date=2026-10-21");
  const updated = await response.json();
  updated.results[0].number = "07";
  await page.route("**/api/results?date=2026-10-21", (route) =>
    route.fulfill({ json: updated }),
  );
  await expect(page.locator(".draw-number").first()).toHaveText("07", {
    timeout: 7_000,
  });
  await expect(
    page.getByRole("button", { name: "21 October 2026", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await expect(page).toHaveURL(/\/calendar\?date=2026-10-21$/);
  expect(navigations).toBe(1);
  await noOverflow(page);
  await page.screenshot({
    path: testInfo.outputPath("live-refresh.png"),
    fullPage: false,
  });
});

test("refresh retains data on failure and deduplicates slow requests", async ({
  page,
  context,
}) => {
  await page.clock.install();
  let navigations = 0;
  page.on("request", (request) => {
    if (request.isNavigationRequest()) navigations++;
  });
  await page.goto("/");
  await expect(page.locator(".big-result")).toHaveText("72");
  await page.route("**/api/results", (route) =>
    route.fulfill({ status: 500, json: { message: "Temporary server error" } }),
  );
  await page.clock.fastForward(3_000);
  await expect(page.getByRole("alert")).toContainText("Temporary server error");
  await expect(page.locator(".big-result")).toHaveText("72");
  await page.unroute("**/api/results");

  let requests = 0;
  let release!: () => void;
  const held = new Promise<void>((resolve) => {
    release = resolve;
  });
  await page.route("**/api/results", async (route) => {
    requests++;
    await held;
    await route.continue();
  });
  try {
    await page.clock.fastForward(3_000);
    await expect.poll(() => requests).toBe(1);
    await page.evaluate(() => {
      window.dispatchEvent(new Event("focus"));
      window.dispatchEvent(new Event("focus"));
    });
    // Exercise duplicate focus events while staying inside the 15-second request timeout.
    await page.clock.fastForward(10_000);
    expect(requests).toBe(1);
    await expect(page.locator(".big-result")).toHaveText("72");
  } finally {
    release();
  }
  await expect(page.getByRole("alert")).toHaveCount(0);
  await page.unroute("**/api/results");
  let backgroundRequests = 0;
  page.on("request", (request) => {
    if (new URL(request.url()).pathname === "/api/results")
      backgroundRequests++;
  });
  await context.setOffline(true);
  await page.clock.fastForward(6_000);
  expect(backgroundRequests).toBe(0);
  const resumed = page.waitForResponse(
    (response) => new URL(response.url()).pathname === "/api/results",
  );
  await context.setOffline(false);
  await resumed;
  await expect(page.locator(".big-result")).toHaveText("72");
  await expect(page.getByRole("timer")).toHaveCount(0);
  expect(navigations).toBe(1);
});
