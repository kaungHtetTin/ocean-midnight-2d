import { test, expect } from "@playwright/test";
import type { Day, DrawResult } from "../../frontend/src/lib/types";
import { selectHomeBoard } from "../../frontend/src/lib/homeBoard";

const date = "2026-11-02";
const times = ["08:00", "10:00", "17:00"];
const results: DrawResult[] = times.map((time, index) => ({
  id: index + 1, scheduleId: index + 1, date, time, label: "",
  number: ["00", "07", "99"][index],
  publishedAt: `${date}T${time}:00+06:30`,
  updatedAt: `${date}T01:00:00+06:30`,
}));
const day: Day = {
  date, today: date, serverNow: `${date}T00:00:00+06:30`, timezone: "Asia/Yangon",
  results, latest: results[2], next: null, pollSeconds: 3,
  schedules: times.map((time, index) => ({ id: index + 1, time, label: "", active: true })),
};
const at = (time: string) => Date.parse(`${date}T${time}+06:30`);

test("home board follows exact draw, ten-minute, final-draw and 01:00 boundaries", () => {
  for (const [time, mode, number] of [
    ["00:00:00", "random", undefined],
    ["07:59:59", "random", undefined],
    ["08:00:00", "winning", "00"],
    ["08:09:59", "winning", "00"],
    ["08:10:00", "random", undefined],
    ["09:59:59", "random", undefined],
    ["10:00:00", "winning", "07"],
    ["10:09:59", "winning", "07"],
    ["10:10:00", "random", undefined],
    ["16:59:59", "random", undefined],
    ["17:00:00", "winning", "99"],
    ["17:10:00", "winning", "99"],
    ["23:59:59", "winning", "99"],
  ] as const) {
    const board = selectHomeBoard(day, at(time));
    expect(board.mode, time).toBe(mode);
    expect(board.result?.number, time).toBe(number);
  }
  expect(selectHomeBoard(day, Date.parse("2026-11-03T00:00:00+06:30")).mode).toBe("winning");
  expect(selectHomeBoard(day, Date.parse("2026-11-03T01:00:00+06:30")).mode).toBe("random");
  expect(selectHomeBoard({ ...day, schedules: [], results: [] }, at("12:00:00")).mode).toBe("random");
});

test("missing or late results wait only in their due window and never reuse a previous win", () => {
  const missing = { ...day, results: [results[0]] };
  expect(selectHomeBoard(missing, at("10:00:00"))).toMatchObject({ mode: "waiting", result: null, nextTime: "10:00" });
  expect(selectHomeBoard(missing, at("10:10:00")).mode).toBe("random");
  expect(selectHomeBoard(missing, at("17:30:00"))).toMatchObject({ mode: "waiting", result: null });
  const late = { ...day, results: [{ ...results[1], publishedAt: `${date}T10:05:00+06:30` }] };
  expect(selectHomeBoard(late, at("10:04:59")).mode).toBe("waiting");
  expect(selectHomeBoard(late, at("10:05:00")).result?.number).toBe("07");
  expect(selectHomeBoard(late, at("10:10:00")).mode).toBe("random");
});

test("home switches periods without reload, randomizes every three seconds and keeps daily cards", async ({ page }) => {
  let now = at("08:09:59");
  await page.clock.install({ time: now });
  await page.clock.pauseAt(now);
  await page.route("**/api/results", async (route) => {
    const currentDate = new Date(now + 330 * 60 * 1000).toISOString().slice(0, 10);
    const released = day.results.filter((item) => item.date === currentDate && Date.parse(item.publishedAt) <= now);
    await route.fulfill({ json: {
      ...day, date: currentDate, today: currentDate,
      serverNow: new Date(now).toISOString(), results: released,
      latest: released.at(-1) ?? null,
    } });
  });
  await page.goto("/");
  await expect(page.locator(".big-result")).toHaveText("00");
  await expect(page.locator(".updated-line strong")).toHaveText("Updated : 08:00 AM");

  now += 1000;
  await page.clock.runFor(1000);
  await expect(page.locator(".updated-line")).toHaveCount(0);
  await expect(page.locator(".draw-card .draw-number").first()).toHaveText("00");
  const ticker = page.locator(".market-ticker-values");
  const initial = await ticker.innerText();
  now += 2900;
  await page.clock.runFor(2900);
  expect(await ticker.innerText()).toBe(initial);
  now += 100;
  await page.clock.runFor(100);
  expect(await ticker.innerText()).not.toBe(initial);

  let jump = at("10:00:00") - now;
  now += jump;
  await page.clock.fastForward(jump);
  await expect(page.locator(".big-result")).toHaveText("07");
  await expect(page.locator(".updated-line strong")).toHaveText("Updated : 10:00 AM");
  const frozen = await ticker.innerText();
  now += 6000;
  await page.clock.runFor(6000);
  expect(await ticker.innerText()).toBe(frozen);

  jump = at("23:59:59") - now;
  now += jump;
  await page.clock.fastForward(jump);
  await expect(page.locator(".big-result")).toHaveText("99");
  now += 1000;
  await page.clock.runFor(1000);
  await expect(page.locator(".big-result")).toHaveText("99");
  jump = Date.parse("2026-11-03T01:00:00+06:30") - now;
  now += jump;
  await page.clock.fastForward(jump);
  await expect(page.locator(".updated-line")).toHaveCount(0);
});
