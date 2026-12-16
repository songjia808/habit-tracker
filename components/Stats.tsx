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
          className="glass-card px-4 py-5 text-center transition duration-200 hover:-translate-y-0.5"
        >
          <p className="bg-gradient-to-br from-emerald-600 to-teal-500 bg-clip-text text-2xl font-semibold text-transparent">
            {item.value}
          </p>
          <p className="mt-1 text-xs text-emerald-900/45">{item.label}</p>
        </div>
      ))}
    </div>
  );
}
