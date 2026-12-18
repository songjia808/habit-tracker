// 看板周期（周/月/年）的区间、平移与日历格子，纯函数；
// 与 streak.ts 的 todayString / shiftDate / weekDates 同源，口径与 completion.ts 一致。

import { shiftDate, todayString, weekDates } from "./streak";
import { monthPeriod, weekPeriod, type Period } from "./completion";

export type PeriodKind = "week" | "month" | "year";

export const PERIOD_LABELS: Record<PeriodKind, string> = {
  week: "周",
  month: "月",
  year: "年",
};

/** 以 anchor 为基准，取所在周/月/年的完整区间。 */
export function periodOf(kind: PeriodKind, anchor: string): Period {
  if (kind === "week") return weekPeriod(anchor);
  if (kind === "month") return monthPeriod(anchor);
  const year = Number(anchor.slice(0, 4));
  return { start: `${year}-01-01`, end: `${year}-12-31` };
}

/** 按周期前后平移 anchor（offset 为负表示往前）。 */
export function shiftPeriodAnchor(
  kind: PeriodKind,
  anchor: string,
  offset: number
): string {
  if (kind === "week") return shiftDate(anchor, offset * 7);
  const year = Number(anchor.slice(0, 4));
  if (kind === "month") {
    const month = Number(anchor.slice(5, 7));
    return todayString(new Date(year, month - 1 + offset, 1));
  }
  return todayString(new Date(year + offset, 0, 1));
}

/** 周期标题，如 12月14日 - 12月20日 / 2026年12月 / 2026年。 */
export function periodTitle(kind: PeriodKind, anchor: string): string {
  const [year, month] = anchor.split("-").map(Number);
  if (kind === "year") return `${year}年`;
  if (kind === "month") return `${year}年${month}月`;
  const week = weekDates(anchor);
  const [, sm, sd] = week[0].split("-").map(Number);
  const [, em, ed] = week[6].split("-").map(Number);
  return `${sm}月${sd}日 - ${em}月${ed}日`;
}

export type CalendarCell = {
  key: string;
  label: string;
  count: number;
  isToday: boolean;
  blank: boolean;
};

export type MonthGridCell = {
  key: string;
  day: number;
  date: string;
  count: number;
  isToday: boolean;
  blank: boolean;
};

/** 周视图的 7 个格子（周一至周日）。 */
export function weekCells(
  anchor: string,
  countOf: (date: string) => number,
  today = todayString()
): CalendarCell[] {
  const labels = ["一", "二", "三", "四", "五", "六", "日"];
  return weekDates(anchor).map((date, index) => ({
    key: date,
    label: labels[index],
    count: countOf(date),
    isToday: date === today,
    blank: false,
  }));
}

/** 月视图的日历格：按周一开头补齐空白格，每格带当天打卡次数。 */
export function monthCells(
  anchor: string,
  countOf: (date: string) => number,
  today = todayString()
): MonthGridCell[] {
  const period = monthPeriod(anchor);
  const [year, month] = anchor.split("-").map(Number);
  const first = `${period.start}`;
  const offset = (new Date(year, month - 1, 1).getDay() + 6) % 7; // 周一为 0
  const cells: MonthGridCell[] = [];

  for (let i = 0; i < offset; i += 1) {
    cells.push({
      key: `blank-${i}`,
      day: 0,
      date: "",
      count: 0,
      isToday: false,
      blank: true,
    });
  }

  let cursor = first;
  while (cursor <= period.end) {
    cells.push({
      key: cursor,
      day: Number(cursor.slice(8, 10)),
      date: cursor,
      count: countOf(cursor),
      isToday: cursor === today,
      blank: false,
    });
    cursor = shiftDate(cursor, 1);
  }

  return cells;
}

/** 年视图的 12 个格子，每格统计当月打卡次数。 */
export function yearCells(
  anchor: string,
  countOfMonth: (prefix: string) => number,
  today = todayString()
): CalendarCell[] {
  const year = Number(anchor.slice(0, 4));
  const currentMonth = Number(today.slice(0, 7).replace("-", ""));
  return Array.from({ length: 12 }, (_, index) => {
    const month = index + 1;
    const prefix = `${year}-${String(month).padStart(2, "0")}`;
    return {
      key: prefix,
      label: `${month}月`,
      count: countOfMonth(prefix),
      isToday: Number(`${year}${String(month).padStart(2, "0")}`) === currentMonth,
      blank: false,
    };
  });
}

/** 次数对应的着色档位（0-4），用于日历格。 */
export function levelOfCount(count: number): 0 | 1 | 2 | 3 | 4 {
  if (count <= 0) return 0;
  if (count === 1) return 1;
  if (count === 2) return 2;
  if (count <= 4) return 3;
  return 4;
}
