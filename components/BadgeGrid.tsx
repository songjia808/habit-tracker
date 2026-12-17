"use client";

import {
  BADGES,
  badgeProgress,
  levelOf,
  pointsOf,
} from "@/lib/achievements";

type Props = {
  totalCheckIns: number;
  maxStreak: number;
};

export default function BadgeGrid({ totalCheckIns, maxStreak }: Props) {
  const level = levelOf(totalCheckIns);
  const points = pointsOf(totalCheckIns);
  const unlockedCount = BADGES.filter(
    (badge) => badgeProgress(badge, maxStreak, totalCheckIns).unlocked
  ).length;

  return (
    <div className="glass-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-emerald-950">
          Lv.{level} · 签到积分 {points}
        </p>
        <p className="text-xs text-emerald-900/45">
          已获得 {unlockedCount} / {BADGES.length} 枚徽章
        </p>
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {BADGES.map((badge) => {
          const { current, target, percent, unlocked } = badgeProgress(
            badge,
            maxStreak,
            totalCheckIns
          );
          return (
            <li
              key={badge.id}
              className={
                unlocked
                  ? "rounded-xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50 to-teal-50 px-2.5 py-2 shadow-sm"
                  : "rounded-xl border border-white/70 bg-white/50 px-2.5 py-2"
              }
            >
              <div className="flex items-center justify-between gap-1">
                <span
                  className={
                    unlocked
                      ? "text-xs font-medium text-emerald-700"
                      : "text-xs text-emerald-900/45"
                  }
                >
                  {badge.label}
                </span>
                <span
                  className={
                    unlocked
                      ? "text-[10px] font-medium text-emerald-600"
                      : "text-[10px] text-emerald-900/35"
                  }
                >
                  {unlocked ? "已获得" : `${current}/${target}`}
                </span>
              </div>
              <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-emerald-900/10">
                <div
                  className={
                    unlocked
                      ? "h-full rounded-full bg-emerald-500"
                      : "h-full rounded-full bg-emerald-400/60"
                  }
                  style={{ width: `${percent}%` }}
                />
              </div>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
