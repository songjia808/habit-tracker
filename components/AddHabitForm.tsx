"use client";

import { useState } from "react";

export type HabitFormValues = {
  name: string;
  frequency: "daily" | "weekly";
};

type Props = {
  mode: "create" | "edit";
  initial?: { name: string; frequency: string };
  habitCount: number;
  onSubmit: (values: HabitFormValues) => Promise<string | null>;
  onCancel?: () => void;
};

const MAX_HABITS = 10;

export default function AddHabitForm({
  mode,
  initial,
  habitCount,
  onSubmit,
  onCancel,
}: Props) {
  const [name, setName] = useState(initial?.name ?? "");
  const [frequency, setFrequency] = useState<"daily" | "weekly">(
    initial?.frequency === "weekly" ? "weekly" : "daily"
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
    const message = await onSubmit({ name: trimmed, frequency });
    setSubmitting(false);

    if (message) {
      setError(message);
      return;
    }
    if (mode === "create") {
      setName("");
      setFrequency("daily");
    }
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="glass-card p-4"
    >
      <div className="flex flex-col gap-3 sm:flex-row">
        <input
          value={name}
          onChange={(event) => setName(event.target.value)}
          placeholder="习惯名称"
          className="flex-1 rounded-xl border border-white/80 bg-white/80 px-3 py-2 text-sm text-emerald-950 outline-none transition placeholder:text-emerald-900/30 focus:border-emerald-300 focus:bg-white"
        />
        <select
          value={frequency}
          onChange={(event) =>
            setFrequency(event.target.value === "weekly" ? "weekly" : "daily")
          }
          className="rounded-xl border border-white/80 bg-white/80 px-3 py-2 text-sm text-emerald-950 outline-none transition focus:border-emerald-300 focus:bg-white"
        >
          <option value="daily">每日</option>
          <option value="weekly">每周</option>
        </select>
        <button
          type="submit"
          disabled={submitting}
          className="rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 px-4 py-2 text-sm font-medium text-white shadow-sm transition hover:from-emerald-600 hover:to-teal-600 disabled:opacity-60"
        >
          {mode === "create" ? "添加习惯" : "保存修改"}
        </button>
        {onCancel ? (
          <button
            type="button"
            onClick={onCancel}
            className="rounded-xl border border-white/90 bg-white/70 px-4 py-2 text-sm text-emerald-900/70 transition hover:bg-white"
          >
            取消
          </button>
        ) : null}
      </div>
      {error ? <p className="mt-2 text-sm text-rose-500">{error}</p> : null}
    </form>
  );
}
