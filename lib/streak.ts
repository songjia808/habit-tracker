// 连续打卡天数计算，纯函数；日期一律按浏览器本地日期处理。

export function todayString(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function shiftDate(dateString: string, days: number): string {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + days);
  return todayString(date);
}

/**
 * 当前连续天数：今天已打卡则从今天起算，今天未打卡则从昨天起算；
 * 向前逐日检查，缺一天即停止。今天与昨天都没有记录时返回 0。
 */
export function calcStreak(checkDates: string[], today = todayString()): number {
  const dates = new Set(checkDates);
  let cursor = dates.has(today) ? today : shiftDate(today, -1);

  if (!dates.has(cursor)) return 0;

  let streak = 0;
  while (dates.has(cursor)) {
    streak += 1;
    cursor = shiftDate(cursor, -1);
  }
  return streak;
}

/** 返回 today 所在自然周（周一至周日）的 7 个日期字符串。 */
export function weekDates(today = todayString()): string[] {
  const [year, month, day] = today.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  const offset = (date.getDay() + 6) % 7; // 周一为 0
  date.setDate(date.getDate() - offset);

  const result: string[] = [];
  for (let i = 0; i < 7; i += 1) {
    result.push(todayString(date));
    date.setDate(date.getDate() + 1);
  }
  return result;
}
