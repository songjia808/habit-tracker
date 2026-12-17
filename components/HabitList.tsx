"use client";

import CheckButton from "@/components/CheckButton";
import type { CompletionRate } from "@/lib/completion";
import { categoryOf } from "@/lib/categories";

export type WeekDot = {
  label: string;
  date: string;
  checked: boolean;
  isToday: boolean;
  future: boolean;
  canBackfill: boolean;
};

export type HabitRow = {
  id: string;
  name: string;
  frequency: string;
  category: string;
  streak: number;
  checkedToday: boolean;
  week: WeekDot[];
  rates: { week: CompletionRate; month: CompletionRate };
};

type Props = {
  habits: HabitRow[];
  pendingId: string;
  onToggle: (habitId: string, checkedToday: boolean) => void;
  onEdit: (habitId: string) => void;
  onDelete: (habitId: string) => void;
  onBackfill: (habitId: string, date: string) => void;
};

function HabitRate({ label, rate }: { label: string; rate: CompletionRate }) {
  return (
    <span className="inline-flex items-center gap-1.5">
      <span>{label}</span>
      <span className="font-medium text-emerald-700">
        {rate.percent === null ? "—" : `${rate.percent}%`}
      </span>
      <span className="inline-flex h-1 w-8 overflow-hidden rounded-full bg-emerald-900/10">
        <span
          className="block h-full rounded-full bg-emerald-400"
          style={{ width: `${rate.percent ?? 0}%` }}
        />
      </span>
      <span className="tabular-nums text-emerald-900/35">
        {rate.percent === null ? "暂无" : `${rate.done}/${rate.expected}${rate.unit}`}
      </span>
    </span>
  );
}

export default function HabitList({
  habits,
  pendingId,
  onToggle,
  onEdit,
  onDelete,
  onBackfill,
}: Props) {
  if (habits.length === 0) {
    return (
      <div className="glass-card border-dashed p-8 text-center text-sm text-emerald-900/50">
        还没有习惯，先添加一个
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {habits.map((habit) => (
        <li
          key={habit.id}
          className={
            habit.checkedToday
              ? "glass-card glass-card-done p-4 transition duration-200 hover:-translate-y-0.5"
              : "glass-card p-4 transition duration-200 hover:-translate-y-0.5"
          }
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-3">
              <span
                className={
                  habit.checkedToday
                    ? "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-emerald-500 text-sm font-semibold text-white shadow-sm shadow-emerald-500/30"
                    : "flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-white/70 text-sm font-semibold text-emerald-600 ring-1 ring-emerald-200"
                }
              >
                {habit.checkedToday ? (
                  <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
                    <path d="M4 12.5 9 17.5 20 6.5" />
                  </svg>
                ) : (
                  habit.name.slice(0, 1)
                )}
              </span>
              <div className="min-w-0">
                <p
                  className={
                    habit.checkedToday
                      ? "text-base font-medium text-emerald-900/70"
                      : "text-base font-medium text-emerald-950"
                  }
                >
                  {habit.name}
                </p>
                <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-emerald-900/45">
                  <span>
                    {habit.frequency === "weekly" ? "每周" : "每日"} · 连续{" "}
                    {habit.streak} 天
                  </span>
                  <span
                    className={`rounded-full px-2 py-0.5 text-[11px] ring-1 ${categoryOf(habit.category).tag}`}
                  >
                    {categoryOf(habit.category).label}
                  </span>
                  {habit.checkedToday ? (
                    <span className="rounded-full bg-emerald-100/90 px-2 py-0.5 text-[11px] font-medium text-emerald-700">
                      今天已完成
                    </span>
                  ) : null}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-2">
              <CheckButton
                checked={habit.checkedToday}
                disabled={pendingId === habit.id}
                onClick={() => onToggle(habit.id, habit.checkedToday)}
              />
              <button
                type="button"
                onClick={() => onEdit(habit.id)}
                className="rounded-full border border-emerald-100 bg-white/70 px-3 py-1.5 text-sm text-emerald-900/70 transition hover:bg-white"
              >
                编辑
              </button>
              <button
                type="button"
                onClick={() => onDelete(habit.id)}
                className="rounded-full border border-rose-100 bg-white/70 px-3 py-1.5 text-sm text-rose-500 transition hover:bg-white"
              >
                删除
              </button>
            </div>
          </div>

          <div className="mt-3 border-t border-emerald-900/5 pt-2.5">
            <div className="flex items-center gap-1">
              {habit.week.map((dot) => {
                const dotClass = dot.checked
                  ? dot.isToday
                    ? "h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-300 ring-offset-1"
                    : "h-2.5 w-2.5 rounded-full bg-emerald-400"
                  : dot.future
                    ? "h-2.5 w-2.5 rounded-full border border-dashed border-emerald-900/25"
                    : dot.isToday
                      ? "h-2.5 w-2.5 rounded-full bg-white ring-2 ring-emerald-400"
                      : dot.canBackfill
                        ? "h-2.5 w-2.5 rounded-full border border-dashed border-emerald-500/70 bg-white"
                        : "h-2.5 w-2.5 rounded-full bg-emerald-900/15";

                return (
                  <div
                    key={dot.date}
                    className="flex flex-1 flex-col items-center gap-1"
                  >
                    <span
                      className={
                        dot.isToday
                          ? "text-[10px] font-medium text-emerald-700"
                          : "text-[10px] text-emerald-900/35"
                      }
                    >
                      {dot.label}
                    </span>
                    {dot.canBackfill ? (
                      <button
                        type="button"
                        onClick={() => onBackfill(habit.id, dot.date)}
                        disabled={pendingId === habit.id}
                        title={`补打卡 ${dot.date}`}
                        aria-label={`补打卡 ${dot.date}`}
                        className={`${dotClass} transition hover:scale-125 hover:border-emerald-500 hover:bg-emerald-100 disabled:opacity-50`}
                      />
                    ) : (
                      <span className={dotClass} />
                    )}
                  </div>
                );
              })}
            </div>
            {habit.week.some((dot) => dot.canBackfill) ? (
              <p className="mt-1.5 text-right text-[10px] text-emerald-900/35">
                点虚线圆圈可补打卡（限最近 2 天）
              </p>
            ) : null}
          </div>

          <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1.5 text-[11px] text-emerald-900/45">
            <HabitRate label="本周" rate={habit.rates.week} />
            <HabitRate label="本月" rate={habit.rates.month} />
          </div>
        </li>
      ))}
    </ul>
  );
}
