"use client";

import type { AggregateRate } from "@/lib/completion";

type Props = {
  week: AggregateRate;
  month: AggregateRate;
  hasHabits: boolean;
};

function RateRow({ label, rate }: { label: string; rate: AggregateRate }) {
  return (
    <div className="flex items-center gap-3">
      <span className="w-8 shrink-0 text-xs text-emerald-900/50">{label}</span>
      <span className="w-11 shrink-0 text-sm font-semibold text-emerald-700">
        {rate.percent === null ? "—" : `${rate.percent}%`}
      </span>
      <span className="h-1.5 min-w-0 flex-1 overflow-hidden rounded-full bg-emerald-900/10">
        <span
          className="block h-full rounded-full bg-gradient-to-r from-emerald-300 to-emerald-500 transition-[width] duration-300"
          style={{ width: `${rate.percent ?? 0}%` }}
        />
      </span>
      <span className="shrink-0 text-[11px] tabular-nums text-emerald-900/40">
        {rate.percent === null ? "暂无" : `${rate.done}/${rate.expected}`}
      </span>
    </div>
  );
}

export default function CompletionRates({ week, month, hasHabits }: Props) {
  return (
    <div className="glass-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-emerald-950">完成率</p>
        <p className="text-xs text-emerald-900/45">每日按已过天数、每周按已过周数，含补打卡</p>
      </div>

      {hasHabits ? (
        <div className="mt-3 flex flex-col gap-3">
          <RateRow label="本周" rate={week} />
          <RateRow label="本月" rate={month} />
        </div>
      ) : (
        <p className="mt-3 text-xs text-emerald-900/45">
          还没有习惯，添加后开始统计
        </p>
      )}
    </div>
  );
}
