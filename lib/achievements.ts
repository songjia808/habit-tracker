// 等级、徽章、签到积分计算，纯函数，全部在读取时推导，不落库。

export type Badge = {
  id: string;
  label: string;
  kind: "streak" | "total";
  threshold: number;
};

export const BADGES: Badge[] = [
  { id: "streak-3", label: "连续 3 天", kind: "streak", threshold: 3 },
  { id: "streak-7", label: "连续 7 天", kind: "streak", threshold: 7 },
  { id: "streak-14", label: "连续 14 天", kind: "streak", threshold: 14 },
  { id: "streak-30", label: "连续 30 天", kind: "streak", threshold: 30 },
  { id: "streak-60", label: "连续 60 天", kind: "streak", threshold: 60 },
  { id: "streak-100", label: "连续 100 天", kind: "streak", threshold: 100 },
  { id: "streak-200", label: "连续 200 天", kind: "streak", threshold: 200 },
  { id: "streak-365", label: "连续 365 天", kind: "streak", threshold: 365 },
  { id: "total-10", label: "累计 10 次", kind: "total", threshold: 10 },
  { id: "total-50", label: "累计 50 次", kind: "total", threshold: 50 },
  { id: "total-100", label: "累计 100 次", kind: "total", threshold: 100 },
  { id: "total-300", label: "累计 300 次", kind: "total", threshold: 300 },
];

/** 等级 = floor(总打卡次数 ÷ 10) + 1，封顶 10 级。 */
export function levelOf(totalCheckIns: number): number {
  return Math.min(10, Math.floor(totalCheckIns / 10) + 1);
}

/** 签到积分恒等于总打卡次数。 */
export function pointsOf(totalCheckIns: number): number {
  return totalCheckIns;
}

export function isBadgeUnlocked(
  badge: Badge,
  maxStreak: number,
  totalCheckIns: number
): boolean {
  return badge.kind === "streak"
    ? maxStreak >= badge.threshold
    : totalCheckIns >= badge.threshold;
}

export function unlockedBadgeCount(
  maxStreak: number,
  totalCheckIns: number
): number {
  return BADGES.filter((badge) => isBadgeUnlocked(badge, maxStreak, totalCheckIns))
    .length;
}

/** 单个徽章的进度：当前值（不超过目标值）与百分比，用于进度条展示。 */
export function badgeProgress(
  badge: Badge,
  maxStreak: number,
  totalCheckIns: number
): { current: number; target: number; percent: number; unlocked: boolean } {
  const value = badge.kind === "streak" ? maxStreak : totalCheckIns;
  const target = badge.threshold;
  const current = Math.min(value, target);
  const percent = Math.min(100, Math.round((current / target) * 100));
  return { current, target, percent, unlocked: value >= target };
}
