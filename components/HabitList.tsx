"use client";

import CheckButton from "@/components/CheckButton";

export type HabitRow = {
  id: string;
  name: string;
  frequency: string;
  streak: number;
  checkedToday: boolean;
};

type Props = {
  habits: HabitRow[];
  pendingId: string;
  onToggle: (habitId: string, checkedToday: boolean) => void;
  onEdit: (habitId: string) => void;
  onDelete: (habitId: string) => void;
};

export default function HabitList({
  habits,
  pendingId,
  onToggle,
  onEdit,
  onDelete,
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
          className="glass-card p-4 transition duration-200 hover:-translate-y-0.5"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-400 to-teal-500 text-sm font-semibold text-white shadow-sm">
                {habit.name.slice(0, 1)}
              </span>
              <div>
                <p className="text-base font-medium text-emerald-950">
                  {habit.name}
                </p>
                <p className="mt-1 text-xs text-emerald-900/45">
                  {habit.frequency === "weekly" ? "每周" : "每日"} · 连续{" "}
                  {habit.streak} 天
                </p>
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
        </li>
      ))}
    </ul>
  );
}
