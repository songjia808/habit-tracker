"use client";

import { useState } from "react";
import type { CategoryOption } from "@/lib/categories";

export type HabitFormValues = {
  name: string;
  frequency: "daily" | "weekly";
  category: string;
};

type Props = {
  mode: "create" | "edit";
  initial?: { name: string; frequency: string; category?: string };
  habitCount: number;
  categories: CategoryOption[];
  onSubmit: (values: HabitFormValues) => Promise<string | null>;
  onCancel?: () => void;
  onClose?: () => void;
};

const MAX_HABITS = 10;

export default function AddHabitForm({
  mode,
  initial,
  habitCount,
  categories,
  onSubmit,
  onCancel,
  onClose,
}: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [frequency, setFrequency] = useState<"daily" | "weekly">(
    initial?.frequency === "weekly" ? "weekly" : "daily"
  );
  const [category, setCategory] = useState<string>(
    initial?.category && initial.category !== "" ? initial.category : "other"
  );
  const [error, setError] = useState("");
  const [submitting, setSubmitting] = useState(false);

  const presets = categories.filter((item) => !item.custom);
  const mine = categories.filter((item) => item.custom);
  // 编辑一个已被删除分类的习惯时，仍要能显示原值，避免静默改成别的分类
  const missing = categories.every((item) => item.value !== category);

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
          onChange={(event) => setCategory(event.target.value)}
          aria-label="习惯分类"
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-[15px] text-slate-900 outline-none transition focus:border-emerald-400 focus:bg-white"
        >
          <optgroup label="预设分类">
            {presets.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </optgroup>
          {mine.length > 0 ? (
            <optgroup label="我的分类">
              {mine.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </optgroup>
          ) : null}
          {missing ? <option value={category}>{category}</option> : null}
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
