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
      <div className="rounded-2xl border border-dashed border-neutral-300 p-8 text-center text-sm text-neutral-500">
        还没有习惯，先添加一个
      </div>
    );
  }

  return (
    <ul className="flex flex-col gap-3">
      {habits.map((habit) => (
        <li
          key={habit.id}
          className="rounded-2xl border border-neutral-200 bg-white p-4 shadow-sm"
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <p className="text-base font-medium text-neutral-900">
                {habit.name}
              </p>
              <p className="mt-1 text-xs text-neutral-500">
                {habit.frequency === "weekly" ? "每周" : "每日"} · 连续{" "}
                {habit.streak} 天
              </p>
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
                className="rounded-xl border border-neutral-300 px-3 py-1.5 text-sm text-neutral-600"
              >
                编辑
              </button>
              <button
                type="button"
                onClick={() => onDelete(habit.id)}
                className="rounded-xl border border-neutral-300 px-3 py-1.5 text-sm text-red-600"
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
