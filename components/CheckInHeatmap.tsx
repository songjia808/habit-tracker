"use client";

type Day = {
  date: string;
  count: number;
  future: boolean;
};

type Props = {
  days: Day[];
  activeDays: number;
};

const WEEKDAY_LABELS = ["一", "", "三", "", "五", "", "日"];

function levelClass(count: number): string {
  if (count <= 0) return "bg-slate-100";
  if (count === 1) return "bg-emerald-200";
  if (count <= 3) return "bg-emerald-300";
  return "bg-emerald-500";
}

export default function CheckInHeatmap({ days, activeDays }: Props) {
  return (
    <div className="panel p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[15px] font-medium text-slate-900">打卡热力图</p>
        <p className="text-xs text-slate-500">
          最近 12 周 · 有打卡 {activeDays} 天
        </p>
      </div>

      <div className="mt-3 flex gap-2">
        <div className="flex shrink-0 flex-col justify-between py-0.5 text-[11px] leading-none text-slate-400">
          {WEEKDAY_LABELS.map((label, index) => (
            <span key={index} className="h-4">
              {label}
            </span>
          ))}
        </div>

        <div className="min-w-0 flex-1 pb-1">
          <div
            className="grid w-full grid-flow-col grid-rows-7 gap-1.5"
            role="img"
            aria-label="最近 12 周的打卡热力图"
          >
            {days.map((day) => (
              <span
                key={day.date}
                title={
                  day.future ? "" : `${day.date} · ${day.count > 0 ? `${day.count} 次打卡` : "未打卡"}`
                }
                className={
                  day.future
                    ? "aspect-square w-full rounded-[3px] bg-transparent"
                    : `aspect-square w-full rounded-[3px] ${levelClass(day.count)} ring-1 ring-inset ring-emerald-900/5`
                }
              />
            ))}
          </div>
        </div>
      </div>

      <div className="mt-2.5 flex items-center justify-end gap-1 text-xs text-slate-500">
        <span>少</span>
        <span className="h-3.5 w-3.5 rounded-[2px] bg-slate-100" />
        <span className="h-3.5 w-3.5 rounded-[2px] bg-emerald-200" />
        <span className="h-3.5 w-3.5 rounded-[2px] bg-emerald-300" />
        <span className="h-3.5 w-3.5 rounded-[2px] bg-emerald-500" />
        <span>多</span>
      </div>
    </div>
  );
}
