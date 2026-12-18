"use client";

import Link from "next/link";

type Props = {
  totalCheckIns: number;
  todayDone: number;
  todayTotal: number;
  maxStreak: number;
  weekPercent: number | null;
};

function MetricCard({
  value,
  unit,
  label,
}: {
  value: string;
  unit?: string;
  label: string;
}) {
  return (
    <Link
      href="/history"
      className="panel-soft px-3 py-3.5 transition duration-200 hover:-translate-y-0.5 hover:bg-emerald-50/60"
    >
      <p className="text-[22px] font-semibold leading-none text-emerald-700">
        {value}
        {unit ? (
          <span className="ml-0.5 text-xs font-normal text-slate-400">
            {unit}
          </span>
        ) : null}
      </p>
      <p className="mt-1.5 text-xs text-slate-500">{label}</p>
    </Link>
  );
}

export default function Stats({
  totalCheckIns,
  todayDone,
  todayTotal,
  maxStreak,
  weekPercent,
}: Props) {
  return (
    <div className="grid grid-cols-2 gap-2.5">
      <MetricCard
        value={String(todayDone)}
        unit={`/ ${todayTotal}`}
        label="今日完成"
      />
      <MetricCard value={String(maxStreak)} unit="天" label="最长连续" />
      <MetricCard
        value={weekPercent === null ? "—" : String(weekPercent)}
        unit={weekPercent === null ? undefined : "%"}
        label="本周完成率"
      />
      <MetricCard value={String(totalCheckIns)} label="总打卡" />
    </div>
  );
}
