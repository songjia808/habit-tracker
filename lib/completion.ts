// 完成率计算，纯函数；日期一律按浏览器本地日期、周一为一周起点，
// 与 streak.ts 的 todayString / shiftDate / weekDates 同源。
//
// 口径：只统计"已经过去"的部分（今天算在内，未来不计）。
// 每日习惯按天计，应完成数 = 已过去天数，已完成数 = 区间内 check_ins 条数；
// 每周习惯按周计，应完成数 = 已过去自然周数，已完成数 = 有打卡的自然周数。

import { shiftDate, todayString, weekDates } from "./streak";

export type Period = { start: string; end: string };

export type CompletionRate = {
  done: number;
  expected: number;
  percent: number | null;
  unit: "天" | "周";
};

export type AggregateRate = {
  done: number;
  expected: number;
  percent: number | null;
};

/** 本周区间：周一至周日。 */
export function weekPeriod(today = todayString()): Period {
  const week = weekDates(today);
  return { start: week[0], end: week[6] };
}

/** 本月区间：当月 1 日至当月最后一天。 */
export function monthPeriod(today = todayString()): Period {
  const [year, month] = today.split("-").map(Number);
  const prefix = `${year}-${String(month).padStart(2, "0")}`;
  const lastDay = new Date(year, month, 0).getDate();
  return { start: `${prefix}-01`, end: `${prefix}-${String(lastDay).padStart(2, "0")}` };
}

/** 周期内已过去的部分：结束日取 min(周期结束日, 今天)；今天早于周期起点时返回 null。 */
export function elapsedEnd(period: Period, today = todayString()): string | null {
  const end = period.end < today ? period.end : today;
  return end < period.start ? null : end;
}

/** 闭区间内的天数。 */
export function daysBetween(start: string, end: string): number {
  let count = 0;
  let cursor = start;
  while (cursor <= end) {
    count += 1;
    cursor = shiftDate(cursor, 1);
  }
  return count;
}

/** 闭区间内涉及的自然周数（以周一为起点去重）。 */
export function weeksBetween(start: string, end: string): number {
  const anchors = new Set<string>();
  let cursor = start;
  while (cursor <= end) {
    anchors.add(weekDates(cursor)[0]);
    cursor = shiftDate(cursor, 1);
  }
  return anchors.size;
}

function rateOf(done: number, expected: number, unit: "天" | "周"): CompletionRate {
  const percent =
    expected === 0 ? null : Math.min(100, Math.round((done / expected) * 100));
  return { done, expected, percent, unit };
}

/**
 * 单个习惯在给定周期内的完成率；应完成数为 0 时 percent 为 null（调用方展示空状态）。
 */
export function completionRate(
  checkDates: string[],
  frequency: string,
  period: Period,
  today = todayString()
): CompletionRate {
  const weekly = frequency === "weekly";
  const unit: "天" | "周" = weekly ? "周" : "天";
  const end = elapsedEnd(period, today);
  if (!end) return rateOf(0, 0, unit);

  const inWindow = checkDates.filter(
    (date) => date >= period.start && date <= end
  );

  if (weekly) {
    const doneWeeks = new Set<string>();
    inWindow.forEach((date) => doneWeeks.add(weekDates(date)[0]));
    return rateOf(doneWeeks.size, weeksBetween(period.start, end), unit);
  }

  return rateOf(inWindow.length, daysBetween(period.start, end), unit);
}

/** 把多个习惯的完成率合成整体完成率；没有习惯时 percent 为 null。 */
export function aggregateCompletion(rates: CompletionRate[]): AggregateRate {
  const expected = rates.reduce((sum, rate) => sum + rate.expected, 0);
  const done = rates.reduce((sum, rate) => sum + rate.done, 0);
  const percent =
    expected === 0 ? null : Math.min(100, Math.round((done / expected) * 100));
  return { done, expected, percent };
}
