"use client";

import { useState } from "react";
import CheckButton from "@/components/CheckButton";
import type { CompletionRate } from "@/lib/completion";
import { categoryOf, type CustomCategory } from "@/lib/categories";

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
  categories: CustomCategory[];
  onToggle: (habitId: string, checkedToday: boolean) => void;
  onEdit: (habitId: string) => void;
  onDelete: (habitId: string) => void;
  onBackfill: (habitId: string, date: string) => void;
};

function rateText(label: string, rate: CompletionRate): string {
  const percent = rate.percent === null ? "—" : `${rate.percent}%`;
  return `${label} ${percent}`;
}

export default function HabitList({
  habits,
  pendingId,
  categories,
  onToggle,
  onEdit,
  onDelete,
  onBackfill,
}: Props) {
  // 行内二次确认，避免原生 window.confirm 无法在样式与截图中体现
  const [confirmId, setConfirmId] = useState("");

  if (habits.length === 0) {
    return (
      <div className="panel border-dashed p-6 text-center text-[15px] text-slate-500">
        还没有习惯，先添加一个
      </div>
    );
  }

  const showBackfillHint = habits.some((habit) =>
    habit.week.some((dot) => dot.canBackfill)
  );

  return (
    <div className="flex flex-col gap-2">
      {showBackfillHint ? (
        <p className="text-right text-xs text-slate-500">
          点虚线圆圈可补打卡（限最近 2 天）
        </p>
      ) : null}

      <ul className="flex flex-col gap-2.5">
        {habits.map((habit) => {
          const category = categoryOf(habit.category, categories);
          return (
            <li
              key={habit.id}
              className={
                habit.checkedToday
                  ? "panel panel-done px-4 py-3 transition duration-200 hover:-translate-y-0.5"
                  : "panel px-4 py-3 transition duration-200 hover:-translate-y-0.5"
              }
            >
              <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1.5">
                <span
                  className={
                    habit.checkedToday
                      ? "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-emerald-500 text-sm font-semibold text-white shadow-sm shadow-emerald-500/30"
                      : "flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-slate-50 text-sm font-semibold text-slate-500 ring-1 ring-slate-200"
                  }
                >
                  {habit.checkedToday ? (
                    <svg viewBox="0 0 24 24" className="h-4 w-4" fill="none" stroke="currentColor" strokeWidth="2.8" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M4 12.5 9 17.5 20 6.5" />
                    </svg>
                  ) : (
                    habit.name.slice(0, 1)
                  )}
                </span>

                <div className="min-w-0 flex-1 basis-36">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <p
                      className={
                        habit.checkedToday
                          ? "truncate text-[15px] font-medium text-slate-400"
                          : "truncate text-[15px] font-medium text-slate-900"
                      }
                    >
                      {habit.name}
                    </p>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-xs ring-1 ${category.tag}`}
                    >
                      {category.label}
                    </span>
                    {habit.checkedToday ? (
                      <span className="shrink-0 rounded-full bg-emerald-100/90 px-2 py-0.5 text-xs font-medium text-emerald-700">
                        今天已完成
                      </span>
                    ) : null}
                  </div>
                  <p className="mt-1 truncate text-[13px] text-slate-500">
                    {habit.frequency === "weekly" ? "每周" : "每日"} · 连续{" "}
                    {habit.streak} 天 · {rateText("本周", habit.rates.week)} ·{" "}
                    {rateText("本月", habit.rates.month)}
                  </p>
                </div>

                <div className="ml-auto flex shrink-0 items-center gap-1.5">
                  <CheckButton
                    checked={habit.checkedToday}
                    disabled={pendingId === habit.id}
                    onClick={() => onToggle(habit.id, habit.checkedToday)}
                  />
                  <button
                    type="button"
                    onClick={() => onEdit(habit.id)}
                    className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[13px] text-slate-600 transition hover:bg-white"
                  >
                    编辑
                  </button>
                  {confirmId === habit.id ? (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          setConfirmId("");
                          onDelete(habit.id);
                        }}
                        title="删除后该习惯的所有打卡记录会一并清除"
                        className="rounded-full bg-rose-500 px-3 py-1.5 text-[13px] font-medium text-white transition hover:bg-rose-600"
                      >
                        确认删除
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmId("")}
                        className="rounded-full border border-slate-200 bg-white px-3 py-1.5 text-[13px] text-slate-600 transition hover:bg-slate-50"
                      >
                        取消
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setConfirmId(habit.id)}
                      className="rounded-full border border-rose-100 bg-white px-3 py-1.5 text-[13px] text-rose-500 transition hover:bg-rose-50"
                    >
                      删除
                    </button>
                  )}
                </div>
              </div>

              <div className="mt-2 flex items-center gap-1">
                {habit.week.map((dot) => {
                  const dotClass = dot.checked
                    ? dot.isToday
                      ? "h-2.5 w-2.5 rounded-full bg-emerald-500 ring-2 ring-emerald-300 ring-offset-1"
                      : "h-2.5 w-2.5 rounded-full bg-emerald-400"
                    : dot.future
                      ? "h-2.5 w-2.5 rounded-full border border-dashed border-emerald-900/30"
                      : dot.isToday
                        ? "h-2.5 w-2.5 rounded-full bg-white ring-2 ring-emerald-400"
                        : dot.canBackfill
                          ? "h-2.5 w-2.5 rounded-full border border-dashed border-emerald-500/70 bg-white"
                          : "h-2.5 w-2.5 rounded-full bg-slate-300";

                  return (
                    <div
                      key={dot.date}
                      className="flex flex-1 flex-col items-center gap-1"
                    >
                      <span
                        className={
                          dot.isToday
                            ? "h-4 text-xs font-medium leading-none text-emerald-700"
                            : "h-4 text-xs leading-none text-slate-400"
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
            </li>
          );
        })}
      </ul>
    </div>
  );
}
