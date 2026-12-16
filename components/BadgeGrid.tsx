"use client";

import {
  BADGES,
  isBadgeUnlocked,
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

  return (
    <div className="glass-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-emerald-950">
          Lv.{level} · 签到积分 {points}
        </p>
        <p className="text-xs text-emerald-900/45">共 {BADGES.length} 枚徽章</p>
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {BADGES.map((badge) => {
          const unlocked = isBadgeUnlocked(badge, maxStreak, totalCheckIns);
          return (
            <li
              key={badge.id}
              className={
                unlocked
                  ? "rounded-xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50 to-teal-50 px-2 py-2 text-center text-xs font-medium text-emerald-700 shadow-sm"
                  : "rounded-xl border border-white/70 bg-white/50 px-2 py-2 text-center text-xs text-emerald-900/45"
              }
            >
              {badge.label}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
