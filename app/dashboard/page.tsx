"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/client";
import {
  calcStreak,
  heatmapDates,
  shiftDate,
  todayString,
  weekDates,
} from "@/lib/streak";
import {
  aggregateCompletion,
  completionRate,
  monthPeriod,
  weekPeriod,
} from "@/lib/completion";
import { CATEGORIES, normalizeCategory } from "@/lib/categories";
import AddHabitForm, { type HabitFormValues } from "@/components/AddHabitForm";
import HabitList, { type HabitRow } from "@/components/HabitList";
import Stats from "@/components/Stats";
import BadgeGrid from "@/components/BadgeGrid";
import CheckInHeatmap from "@/components/CheckInHeatmap";
import CompletionRates from "@/components/CompletionRates";

type Habit = {
  id: string;
  name: string;
  frequency: string;
  category: string;
  created_at: string;
};

type CheckIn = {
  habit_id: string;
  check_date: string;
};

const MAX_HABITS = 10;
const WEEK_LABELS = ["一", "二", "三", "四", "五", "六", "日"];
const BACKFILL_DAYS = 2;

export default function DashboardPage() {
  const router = useRouter();
  const [userId, setUserId] = useState("");
  const [habits, setHabits] = useState<Habit[]>([]);
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
  const [editingId, setEditingId] = useState("");
  const [pendingId, setPendingId] = useState("");
  const [category, setCategory] = useState("all");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);

  const today = todayString();

  const load = useCallback(async () => {
    const supabase = createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      router.replace("/login");
      return;
    }
    setUserId(user.id);

    const [habitResult, checkResult] = await Promise.all([
      supabase
        .from("habits")
        .select("*")
        .order("created_at", { ascending: true }),
      supabase.from("check_ins").select("habit_id, check_date"),
    ]);

    if (habitResult.error || checkResult.error) {
      setError("数据加载失败，请刷新页面重试");
      setLoading(false);
      return;
    }

    setHabits((habitResult.data ?? []) as Habit[]);
    setCheckIns((checkResult.data ?? []) as CheckIn[]);
    setLoading(false);
  }, [router]);

  useEffect(() => {
    load();
  }, [load]);

  const week = useMemo(() => weekDates(today), [today]);

  // 补打卡只允许最近 BACKFILL_DAYS 天，且不含今天（今天用打卡按钮）
  const backfillFloor = useMemo(() => shiftDate(today, -BACKFILL_DAYS), [today]);

  const thisWeek = useMemo(() => weekPeriod(today), [today]);
  const thisMonth = useMemo(() => monthPeriod(today), [today]);

  const rows: HabitRow[] = useMemo(
    () =>
      habits.map((habit) => {
        const dates = checkIns
          .filter((item) => item.habit_id === habit.id)
          .map((item) => item.check_date);
        return {
          id: habit.id,
          name: habit.name,
          frequency: habit.frequency,
          category: normalizeCategory(habit.category),
          streak: calcStreak(dates, today),
          checkedToday: dates.includes(today),
          week: week.map((date, index) => ({
            label: WEEK_LABELS[index],
            date,
            checked: dates.includes(date),
            isToday: date === today,
            future: date > today,
            canBackfill:
              date >= backfillFloor && date < today && !dates.includes(date),
          })),
          rates: {
            week: completionRate(dates, habit.frequency, thisWeek, today),
            month: completionRate(dates, habit.frequency, thisMonth, today),
          },
        };
      }),
    [habits, checkIns, today, week, backfillFloor, thisWeek, thisMonth]
  );

  const overallRates = useMemo(
    () => ({
      week: aggregateCompletion(rows.map((row) => row.rates.week)),
      month: aggregateCompletion(rows.map((row) => row.rates.month)),
    }),
    [rows]
  );

  const totalCheckIns = checkIns.length;
  const todayDone = rows.filter((row) => row.checkedToday).length;
  const maxStreak = rows.reduce((max, row) => Math.max(max, row.streak), 0);
  const editing = habits.find((habit) => habit.id === editingId);

  // 分类筛选只作用于习惯列表；分类计数为 0 时自动回到"全部"
  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = {};
    rows.forEach((row) => {
      counts[row.category] = (counts[row.category] ?? 0) + 1;
    });
    return counts;
  }, [rows]);

  const activeCategory =
    category === "all" || !categoryCounts[category] ? "all" : category;
  const visibleRows =
    activeCategory === "all"
      ? rows
      : rows.filter((row) => row.category === activeCategory);

  const heatmapDays = useMemo(() => {
    const counts = new Map<string, number>();
    checkIns.forEach((item) => {
      counts.set(item.check_date, (counts.get(item.check_date) ?? 0) + 1);
    });
    return heatmapDates(today, 12).map((day) => ({
      date: day.date,
      future: day.future,
      count: counts.get(day.date) ?? 0,
    }));
  }, [checkIns, today]);

  const heatmapActiveDays = heatmapDays.filter((day) => day.count > 0).length;

  async function handleCreate(values: HabitFormValues): Promise<string | null> {
    if (habits.length >= MAX_HABITS) return "最多添加 10 个习惯";

    const supabase = createClient();
    const { error: insertError } = await supabase.from("habits").insert({
      user_id: userId,
      name: values.name,
      frequency: values.frequency,
      category: values.category,
    });

    if (insertError) return "保存失败，请稍后重试";
    await load();
    return null;
  }

  async function handleUpdate(values: HabitFormValues): Promise<string | null> {
    if (!editing) return null;

    const supabase = createClient();
    const { error: updateError } = await supabase
      .from("habits")
      .update({
        name: values.name,
        frequency: values.frequency,
        category: values.category,
      })
      .eq("id", editing.id);

    if (updateError) return "保存失败，请稍后重试";
    setEditingId("");
    await load();
    return null;
  }

  async function handleDelete(habitId: string) {
    const confirmed = window.confirm(
      "删除后该习惯的所有打卡记录会一并清除，确定吗？"
    );
    if (!confirmed) return;

    const supabase = createClient();
    const { error: deleteError } = await supabase
      .from("habits")
      .delete()
      .eq("id", habitId);

    if (deleteError) {
      setError("删除失败，请稍后重试");
      return;
    }
    if (editingId === habitId) setEditingId("");
    await load();
  }

  async function handleToggle(habitId: string, checkedToday: boolean) {
    setPendingId(habitId);
    const supabase = createClient();

    if (checkedToday) {
      const { error: deleteError } = await supabase
        .from("check_ins")
        .delete()
        .eq("habit_id", habitId)
        .eq("check_date", today);
      if (deleteError) setError("操作失败，请稍后重试");
    } else {
      const { error: insertError } = await supabase
        .from("check_ins")
        .insert({ user_id: userId, habit_id: habitId, check_date: today });
      if (insertError && insertError.code !== "23505") {
        setError("操作失败，请稍后重试");
      }
    }

    await load();
    setPendingId("");
  }

  // 补打卡：仅为最近 BACKFILL_DAYS 天的漏打日期写入，date 已由 UI 限制在该区间
  async function handleBackfill(habitId: string, date: string) {
    if (date >= today || date < shiftDate(today, -BACKFILL_DAYS)) return;

    setPendingId(habitId);
    const supabase = createClient();
    const { error: insertError } = await supabase
      .from("check_ins")
      .insert({ user_id: userId, habit_id: habitId, check_date: date });
    if (insertError && insertError.code !== "23505") {
      setError("补打卡失败，请稍后重试");
    }
    await load();
    setPendingId("");
  }

  if (loading) {
    return (
      <main className="habit-page-bg relative min-h-screen">
        <div aria-hidden className="habit-page-photo pointer-events-none fixed inset-0" />
        <p className="relative mx-auto max-w-2xl px-4 py-10 text-sm text-emerald-900/50">
          加载中…
        </p>
      </main>
    );
  }

  return (
    <main className="habit-page-bg relative min-h-screen">
      <div aria-hidden className="habit-page-photo pointer-events-none fixed inset-0" />
      <div className="relative mx-auto flex w-full max-w-2xl flex-col gap-5 px-4 pb-14 pt-8">
        <header className="flex items-start justify-between gap-3">
          <div>
            <h1 className="bg-gradient-to-r from-emerald-700 via-teal-600 to-sky-600 bg-clip-text text-2xl font-semibold tracking-tight text-transparent">
              我的习惯
            </h1>
            <p className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-white/70 px-3 py-1 text-xs text-emerald-800/70 ring-1 ring-white/80 backdrop-blur">
              今天是 {today}
            </p>
          </div>
          <Link
            href="/settings"
            className="rounded-full border border-white/80 bg-white/75 px-3.5 py-1.5 text-sm text-emerald-900/80 shadow-sm backdrop-blur transition hover:bg-white"
          >
            账号设置
          </Link>
        </header>

        {error ? (
          <p className="rounded-2xl bg-red-50/90 px-3 py-2 text-sm text-red-600 ring-1 ring-red-100 backdrop-blur">
            {error}
          </p>
        ) : null}

        <Stats
          totalCheckIns={totalCheckIns}
          todayDone={todayDone}
          todayTotal={habits.length}
          maxStreak={maxStreak}
        />

        <CompletionRates
          week={overallRates.week}
          month={overallRates.month}
          hasHabits={habits.length > 0}
        />

        {editing ? (
          <AddHabitForm
            key={editing.id}
            mode="edit"
            initial={{
              name: editing.name,
              frequency: editing.frequency,
              category: editing.category,
            }}
            habitCount={habits.length}
            onSubmit={handleUpdate}
            onCancel={() => setEditingId("")}
          />
        ) : (
          <AddHabitForm
            mode="create"
            habitCount={habits.length}
            onSubmit={handleCreate}
          />
        )}

        {habits.length > 0 ? (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setCategory("all")}
              className={
                activeCategory === "all"
                  ? "rounded-full bg-emerald-500 px-3 py-1 text-xs font-medium text-white shadow-sm shadow-emerald-500/30"
                  : "rounded-full border border-white/80 bg-white/70 px-3 py-1 text-xs text-emerald-900/70 backdrop-blur transition hover:bg-white"
              }
            >
              全部 {rows.length}
            </button>
            {CATEGORIES.filter((item) => categoryCounts[item.id]).map(
              (item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setCategory(item.id)}
                  className={
                    activeCategory === item.id
                      ? "rounded-full bg-emerald-500 px-3 py-1 text-xs font-medium text-white shadow-sm shadow-emerald-500/30"
                      : "rounded-full border border-white/80 bg-white/70 px-3 py-1 text-xs text-emerald-900/70 backdrop-blur transition hover:bg-white"
                  }
                >
                  {item.label} {categoryCounts[item.id]}
                </button>
              )
            )}
          </div>
        ) : null}

        <HabitList
          habits={visibleRows}
          pendingId={pendingId}
          onToggle={handleToggle}
          onEdit={(habitId) => setEditingId(habitId)}
          onDelete={handleDelete}
          onBackfill={handleBackfill}
        />

        <CheckInHeatmap days={heatmapDays} activeDays={heatmapActiveDays} />

        <BadgeGrid totalCheckIns={totalCheckIns} maxStreak={maxStreak} />
      </div>
    </main>
  );
}
