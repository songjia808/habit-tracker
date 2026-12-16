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
    <div className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-neutral-900">
          Lv.{level} · 签到积分 {points}
        </p>
        <p className="text-xs text-neutral-500">共 {BADGES.length} 枚徽章</p>
      </div>
      <ul className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {BADGES.map((badge) => {
          const unlocked = isBadgeUnlocked(badge, maxStreak, totalCheckIns);
          return (
            <li
              key={badge.id}
              className={
                unlocked
                  ? "rounded-xl border border-brand bg-brand-light px-2 py-2 text-center text-xs font-medium text-brand-dark"
                  : "rounded-xl border border-neutral-200 bg-neutral-100 px-2 py-2 text-center text-xs text-neutral-400"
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
