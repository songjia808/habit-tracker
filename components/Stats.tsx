"use client";

type Props = {
  totalCheckIns: number;
  todayDone: number;
  todayTotal: number;
  maxStreak: number;
};

export default function Stats({
  totalCheckIns,
  todayDone,
  todayTotal,
  maxStreak,
}: Props) {
  const items = [
    { label: "总打卡次数", value: String(totalCheckIns) },
    { label: "今日完成", value: `${todayDone} / ${todayTotal}` },
    { label: "最长连续天数", value: String(maxStreak) },
  ];

  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
      {items.map((item) => (
        <div
          key={item.label}
          className="rounded-2xl border border-neutral-200 bg-white p-4 text-center shadow-sm"
        >
          <p className="text-2xl font-semibold text-brand">{item.value}</p>
          <p className="mt-1 text-xs text-neutral-500">{item.label}</p>
        </div>
      ))}
    </div>
  );
}
