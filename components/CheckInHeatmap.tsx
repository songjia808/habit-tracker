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
  if (count <= 0) return "bg-emerald-900/5";
  if (count === 1) return "bg-emerald-200";
  if (count <= 3) return "bg-emerald-300";
  return "bg-emerald-500";
}

export default function CheckInHeatmap({ days, activeDays }: Props) {
  return (
    <div className="glass-card p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-sm font-medium text-emerald-950">打卡热力图</p>
        <p className="text-xs text-emerald-900/45">
          最近 12 周 · 有打卡 {activeDays} 天
        </p>
      </div>

      <div className="mt-3 flex gap-2">
        <div className="flex shrink-0 flex-col justify-between pb-0.5 pt-0.5">
          {WEEKDAY_LABELS.map((label, index) => (
            <span key={index} className="h-3 text-[9px] leading-none text-emerald-900/35">
              {label}
            </span>
          ))}
        </div>

        <div className="-mx-0.5 flex-1 overflow-x-auto pb-1">
          <div
            className="mx-0.5 grid w-max grid-flow-col grid-rows-7 gap-1"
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
                    ? "h-3 w-3 rounded-[3px] bg-transparent"
                    : `h-3 w-3 rounded-[3px] ${levelClass(day.count)} ring-1 ring-inset ring-emerald-900/5`
                }
              />
            ))}
          </div>
        </div>
      </div>

      <div className="mt-2 flex items-center justify-end gap-1 text-[10px] text-emerald-900/35">
        <span>少</span>
        <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-900/5" />
        <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-200" />
        <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-300" />
        <span className="h-2.5 w-2.5 rounded-[2px] bg-emerald-500" />
        <span>多</span>
      </div>
    </div>
  );
}
