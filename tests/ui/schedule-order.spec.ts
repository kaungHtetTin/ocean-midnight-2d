import { test, expect } from "@playwright/test";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { DailyGrid, HistoryCard } from "../../frontend/src/components/Results";
import { sortByScheduleTime } from "../../frontend/src/lib/scheduleOrder";
import { selectHomeBoard } from "../../frontend/src/lib/homeBoard";
import type { Day } from "../../frontend/src/lib/types";

const date = "2026-12-05";
const times = ["00:59", "23:59", "00:00", "01:00", "00:30", "12:00"];
const schedules = times.map((time, id) => ({ id, time, label: time, active: true }));
const results = schedules.map((schedule) => ({
  id: schedule.id, scheduleId: schedule.id, date, time: schedule.time,
  label: schedule.label, number: String(schedule.id).padStart(2, "0"),
  publishedAt: `${schedule.time < "01:00" ? "2026-12-06" : date}T${schedule.time}:00+06:30`,
  updatedAt: `${date}T${schedule.time}:00+06:30`,
}));
const day: Day = {
  date, today: date, serverNow: `${date}T23:59:00+06:30`, timezone: "Asia/Yangon",
  schedules, results, latest: results[1], next: null, pollSeconds: 3,
};

test("schedule order matches the backend's 01:00 boundary without mutating API data", () => {
  expect(sortByScheduleTime(schedules).map((item) => item.time)).toEqual([
    "01:00", "12:00", "23:59", "00:00", "00:30", "00:59",
  ]);
  expect(schedules.map((item) => item.time)).toEqual(times);
});

test("daily grids and history cards put after-midnight slots after evening draws", () => {
  const grid = renderToStaticMarkup(createElement(MemoryRouter, null,
    createElement(DailyGrid, { day })));
  const history = renderToStaticMarkup(createElement(MemoryRouter, null,
    createElement(HistoryCard, { day })));
  const expectedIds = [3, 5, 1, 2, 4, 0];
  expect([...grid.matchAll(/href="\/results\/(\d+)"/g)].map((match) => Number(match[1])))
    .toEqual(expectedIds);
  expect([...history.matchAll(/<strong>(\d+)<\/strong>/g)].map((match) => Number(match[1])))
    .toEqual(expectedIds);
});

test("home board releases after-midnight draws on the following calendar date", () => {
  const at = (time: string) => Date.parse(`${date}T${time}:00+06:30`);
  expect(selectHomeBoard(day, Date.parse("2026-12-06T00:30:00+06:30"))).toMatchObject({
    mode: "winning", result: { time: "00:30" }, nextTime: "00:59",
  });
  expect(selectHomeBoard(day, at("01:00"))).toMatchObject({
    mode: "winning", result: { time: "01:00" }, nextTime: "12:00",
  });
  expect(selectHomeBoard(day, at("23:59"))).toMatchObject({
    mode: "winning", result: { time: "23:59" }, nextTime: "00:00",
  });
});

test("random display continues after 22:00 between draws through next-day 00:30", () => {
  const nightTimes = ["22:00", "23:00", "00:00", "00:30"];
  const night: Day = {
    ...day,
    schedules: nightTimes.map((time, id) => ({ id, time, label: "", active: true })),
    results: nightTimes.map((time, id) => ({
      ...results[0], id, scheduleId: id, time, number: String(id).padStart(2, "0"),
      publishedAt: `${time < "01:00" ? "2026-12-06" : date}T${time}:00+06:30`,
    })),
  };
  for (const [stamp, mode, nextTime] of [
    ["2026-12-05T22:00:00", "winning", "23:00"],
    ["2026-12-05T22:10:00", "random", "23:00"],
    ["2026-12-05T23:10:00", "random", "00:00"],
    ["2026-12-06T00:00:00", "winning", "00:30"],
    ["2026-12-06T00:10:00", "random", "00:30"],
    ["2026-12-06T00:29:59", "random", "00:30"],
    ["2026-12-06T00:30:00", "winning", undefined],
    ["2026-12-06T00:59:59", "winning", undefined],
    ["2026-12-06T01:00:00", "random", undefined],
  ] as const) {
    const board = selectHomeBoard(night, Date.parse(`${stamp}+06:30`));
    expect(board.mode, stamp).toBe(mode);
    expect(board.nextTime, stamp).toBe(nextTime);
  }
  expect(selectHomeBoard({ ...night, results: [] }, Date.parse("2026-12-05T22:10:00+06:30")))
    .toMatchObject({ mode: "random", nextTime: "23:00" });
  expect(selectHomeBoard({ ...night, results: [] }, Date.parse("2026-12-06T00:30:00+06:30")))
    .toMatchObject({ mode: "waiting", nextTime: "00:30" });
});
