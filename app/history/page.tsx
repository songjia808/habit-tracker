"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";
import { todayString } from "@/lib/streak";
import PeriodPanel from "@/components/PeriodPanel";
import TopNav from "@/components/TopNav";

type Habit = {
  id: string;
  name: string;
  frequency: string;
  category: string;
};

type CheckIn = {
  habit_id: string;
  check_date: string;
};

export default function HistoryPage() {
  const router = useRouter();
  const [habits, setHabits] = useState<Habit[]>([]);
  const [checkIns, setCheckIns] = useState<CheckIn[]>([]);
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

    const [habitResult, checkResult] = await Promise.all([
      supabase
        .from("habits")
        .select("id, name, frequency, category")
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

  const panelHabits = useMemo(
    () =>
      habits.map((habit) => ({
        id: habit.id,
        name: habit.name,
        category: habit.category,
        frequency: habit.frequency,
        dates: checkIns
          .filter((item) => item.habit_id === habit.id)
          .map((item) => item.check_date),
      })),
    [habits, checkIns]
  );

  return (
    <main className="habit-page-bg relative min-h-screen pb-14">
      <div aria-hidden className="habit-page-photo pointer-events-none fixed inset-0" />

      <div className="relative">
        <TopNav />

        <div className="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 py-5">
          <div>
            <h1 className="bg-gradient-to-r from-emerald-700 via-teal-600 to-sky-600 bg-clip-text text-2xl font-semibold tracking-tight text-transparent">
              打卡历史
            </h1>
            <p className="mt-2 text-[13px] text-slate-500">
              回看每天的打卡情况，按周 / 月 / 年切换周期
            </p>
          </div>

          {error ? (
            <p className="rounded-2xl bg-rose-50/90 px-3.5 py-2 text-[13px] font-medium text-rose-600 ring-1 ring-rose-100">
              {error}
            </p>
          ) : null}

          {loading ? (
            <p className="text-sm text-slate-400">加载中…</p>
          ) : (
            <PeriodPanel habits={panelHabits} today={today} />
          )}
        </div>
      </div>
    </main>
  );
}
