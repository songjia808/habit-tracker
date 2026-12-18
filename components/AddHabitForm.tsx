"use client";

import { useState } from "react";
import {
  CATEGORIES,
  normalizeCategory,
  type CategoryId,
} from "@/lib/categories";

export type HabitFormValues = {
  name: string;
  frequency: "daily" | "weekly";
  category: CategoryId;
};

type Props = {
  mode: "create" | "edit";
  initial?: { name: string; frequency: string; category?: string };
  habitCount: number;
  onSubmit: (values: HabitFormValues) => Promise<string | null>;
  onCancel?: () => void;
  onClose?: () => void;
};

const MAX_HABITS = 10;

export default function AddHabitForm({
  mode,
  initial,
  habitCount,
  onSubmit,
  onCancel,
  onClose,
}: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [frequency, setFrequency] = useState<"daily" | "weekly">(
    initial?.frequency === "weekly" ? "weekly" : "daily"
  );
  const [category, setCategory] = useState<CategoryId>(
    normalizeCategory(initial?.category)
  );
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError("");

    const trimmed = name.trim();
    if (trimmed.length < 1 || trimmed.length > 30) {
      setError("习惯名称需要 1 至 30 个字");
      return;
    }
    if (mode === "create" && habitCount >= MAX_HABITS) {
      setError("最多添加 10 个习惯");
      return;
    }

    setSubmitting(true);
    const message = await onSubmit({ name: trimmed, frequency, category });
    setSubmitting(false);

    if (message) {
      setError(message);
      return;
    }
    if (mode === "create") {
      setName("");
      setFrequency("daily");
      setCategory("other");
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="panel p-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="习惯名称"
          className="flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[15px] text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-emerald-400 focus:bg-white"
        />
        <select
          value={category}
          onChange={(event) => setCategory(normalizeCategory(event.target.value))}
          aria-label="习惯分类"
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[15px] text-slate-900 outline-none transition focus:border-emerald-400 focus:bg-white"
        >
          {CATEGORIES.map((item) => (
            <option key={item.id} value={item.id}>
              {item.label}
            </option>
          ))}
        </select>
        <select
          value={frequency}
          onChange={(event) =>
            setFrequency(event.target.value === "weekly" ? "weekly" : "daily")
          }
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[15px] text-slate-900 outline-none transition focus:border-emerald-400 focus:bg-white"
        >
          <option value="daily">每日</option>
          <option value="weekly">每周</option>
        </select>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2 text-[15px] font-medium text-white shadow-sm transition hover:from-emerald-600 hover:to-teal-600 disabled:opacity-60"
        >
          {mode === "create" ? "添加习惯" : "保存修改"}
        </button>
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-[15px] text-slate-600 transition hover:bg-white"
          >
            取消
          </button>
        ) : null}
        {onClose ? (
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-slate-200 bg-white px-4 py-2 text-[15px] text-slate-600 transition hover:bg-white"
          >
            收起
          </button>
        ) : null}
      </div>
      {error ? <p className="mt-2 text-[13px] font-medium text-rose-600">{error}</p> : null}
    </form>
  );
}
