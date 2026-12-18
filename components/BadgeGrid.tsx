"use client";

import { useMemo, useState } from "react";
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

/** 右栏只展示 4 枚：已获得的优先，其次进度高的。 */
const COLLAPSED_COUNT = 4;

export default function BadgeGrid({ totalCheckIns, maxStreak }: Props) {
  const [expanded, setExpanded] = useState(false);

  const level = levelOf(totalCheckIns);
  const points = pointsOf(totalCheckIns);

  const items = useMemo(
    () =>
      BADGES.map((badge) => ({
        badge,
        ...badgeProgress(badge, maxStreak, totalCheckIns),
      })).sort(
        (a, b) =>
          Number(b.unlocked) - Number(a.unlocked) || b.percent - a.percent
      ),
    [maxStreak, totalCheckIns]
  );

  const unlockedCount = items.filter((item) => item.unlocked).length;
  const visible = expanded ? items : items.slice(0, COLLAPSED_COUNT);

  return (
    <div className="panel p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[15px] font-medium text-slate-900">
          Lv.{level} · 签到积分 {points}
        </p>
        <p className="text-xs text-slate-500">
          已获得 {unlockedCount} / {BADGES.length} 枚
        </p>
      </div>

      <ul className="mt-3 grid grid-cols-2 gap-2">
        {visible.map(({ badge, current, target, percent, unlocked }) => (
          <li
            key={badge.id}
            className={
              unlocked
                ? "rounded-xl border border-emerald-200/80 bg-gradient-to-br from-emerald-50 to-teal-50 px-3 py-2.5 shadow-sm"
                : "rounded-xl bg-slate-50/70 px-3 py-2.5"
            }
          >
            <div className="flex items-center justify-between gap-1">
              <span
                className={
                  unlocked
                    ? "text-[13px] font-medium text-emerald-700"
                    : "text-[13px] text-slate-500"
                }
              >
                {badge.label}
              </span>
              <span
                className={
                  unlocked
                    ? "text-xs font-medium text-emerald-600"
                    : "text-xs text-slate-400"
                }
              >
                {unlocked ? "已获得" : `${current}/${target}`}
              </span>
            </div>
            <div className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-slate-200">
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
        ))}
      </ul>

      <button
        type="button"
        onClick={() => setExpanded((open) => !open)}
        className="mt-3 w-full rounded-xl bg-slate-50 py-2 text-[13px] font-medium text-emerald-700 transition hover:bg-emerald-50"
      >
        {expanded ? "收起徽章" : "查看全部徽章 ›"}
      </button>
    </div>
  );
}
